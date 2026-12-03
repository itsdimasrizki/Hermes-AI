"""MCP & OAuth endpoints: /api/mcp/* (api-contract.md §2 & §3.5, D-06, T-041)."""

from __future__ import annotations

import os
import secrets
import threading
import time
import urllib.parse
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, Optional

import yaml
from fastapi import APIRouter, Header, Query, Response
from fastapi.responses import HTMLResponse, JSONResponse

from core import actions as core_actions
from core.file_store import (
    ETagConflictError,
    MissingIfMatchError,
    compute_etag,
    normalize_etag,
    read_file_with_etag,
    write_file_atomic,
)
from redaction import redact_text

router = APIRouter(prefix="/api/mcp", tags=["mcp"])

_OAUTH_TTL_SECONDS = 300
_OAUTH_LOCK = threading.Lock()
_OAUTH_STATES: dict[str, dict[str, Any]] = {}

# Pluggable token-exchange hook (overridden in tests)
_EXCHANGE_TOKEN_FN: Optional[Callable[[str, str, dict[str, Any]], dict[str, Any]]] = None


def _hermes_home() -> Path:
    return Path(os.environ.get("HERMES_HOME") or (Path.home() / ".hermes"))


def _config_path() -> Path:
    return _hermes_home() / "config.yaml"


def _err(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


def _load_config_dict() -> tuple[dict[str, Any], str]:
    path = _config_path()
    if not path.exists():
        return {}, compute_etag("")
    raw, etag = read_file_with_etag(path)
    data = yaml.safe_load(raw) or {}
    return (data if isinstance(data, dict) else {}), etag


def _execute_mcp_config_change(rec: dict[str, Any]) -> dict[str, Any]:
    payload = rec.get("payload") or {}
    if payload.get("op") == "mcp_toggle":
        name = payload["name"]
        enabled = bool(payload["enabled"])
        data, etag = _load_config_dict()
        mcps = data.setdefault("mcp_servers", {})
        if name not in mcps or not isinstance(mcps[name], dict):
            raise KeyError(name)
        mcps[name]["enabled"] = enabled
        new_etag = write_file_atomic(
            _config_path(),
            yaml.safe_dump(data, sort_keys=False, allow_unicode=True),
            if_match=etag if _config_path().exists() else None,
            file_mode=0o600,
        )
        return {"name": name, "enabled": enabled, "etag": new_etag}

    if payload.get("op") == "mcp_put_config":
        name = payload["name"]
        cfg = dict(payload["config"])
        cfg.setdefault("lazy", True)
        if "url" not in cfg:
            cfg.setdefault("idle_timeout_seconds", 300)
        data, _ = _load_config_dict()
        mcps = data.setdefault("mcp_servers", {})
        mcps[name] = cfg
        new_etag = write_file_atomic(
            _config_path(),
            yaml.safe_dump(data, sort_keys=False, allow_unicode=True),
            if_match=payload["if_match"] if _config_path().exists() else None,
            file_mode=0o600,
        )
        return {"name": name, "etag": new_etag}

    # Fallback to raw config_change if present
    new_etag = write_file_atomic(
        _config_path(),
        payload["content"],
        if_match=payload["if_match"],
        file_mode=0o600,
    )
    return {"etag": new_etag}


# Wrap existing config_change executor so both files.py and mcp.py work seamlessly
_PREV_CFG_EXECUTOR = core_actions._EXECUTORS.get("config_change")


def _unified_config_executor(rec: dict[str, Any]) -> dict[str, Any]:
    op = (rec.get("payload") or {}).get("op")
    if op in ("mcp_toggle", "mcp_put_config"):
        return _execute_mcp_config_change(rec)
    if _PREV_CFG_EXECUTOR is not None:
        return _PREV_CFG_EXECUTOR(rec)
    return _execute_mcp_config_change(rec)


core_actions.register_executor("config_change", _unified_config_executor)


@router.get("")
def list_mcps(response: Response):
    data, etag = _load_config_dict()
    response.headers["ETag"] = etag
    mcps = data.get("mcp_servers") or {}
    items = []
    if isinstance(mcps, dict):
        for name, cfg in mcps.items():
            if not isinstance(cfg, dict):
                continue
            items.append({
                "name": name,
                "enabled": bool(cfg.get("enabled", True)),
                "lazy": bool(cfg.get("lazy", True)),
                "idle_timeout_seconds": cfg.get("idle_timeout_seconds", 300),
                "transport": "http" if "url" in cfg else "stdio",
            })
    return {"servers": items}


@router.post("/toggle")
def toggle_mcp(payload: dict[str, Any]):
    name = str(payload.get("name") or "").strip()
    if not name or "enabled" not in payload:
        return _err(400, "bad_request", "Field 'name' dan 'enabled' wajib diisi")
    data, _ = _load_config_dict()
    mcps = data.get("mcp_servers") or {}
    if name not in mcps:
        return _err(404, "not_found", f"MCP server {name} tidak ditemukan")

    enabled = bool(payload["enabled"])
    return core_actions.enqueue_pending_action(
        action_class="config_change",
        summary=f"{'Aktifkan' if enabled else 'Matikan'} MCP {name}",
        origin_surface="web",
        payload={"op": "mcp_toggle", "name": name, "enabled": enabled},
    )


@router.get("/{name}/config")
def get_mcp_config(name: str, response: Response):
    data, etag = _load_config_dict()
    mcps = data.get("mcp_servers") or {}
    if name not in mcps:
        return _err(404, "not_found", f"MCP server {name} tidak ditemukan")
    response.headers["ETag"] = etag
    redacted_yaml = redact_text(yaml.safe_dump(mcps[name], sort_keys=False, allow_unicode=True))
    return {"name": name, "config": yaml.safe_load(redacted_yaml)}


@router.put("/{name}/config")
def put_mcp_config(
    name: str,
    payload: dict[str, Any],
    if_match: Optional[str] = Header(default=None),
):
    if not if_match:
        raise MissingIfMatchError("Header If-Match wajib dikirim")
    _, current_etag = _load_config_dict()
    if normalize_etag(if_match) != normalize_etag(current_etag):
        raise ETagConflictError("ETag tidak cocok")
    cfg = payload.get("config")
    if not isinstance(cfg, dict):
        return _err(400, "bad_request", "Field 'config' (object) wajib diisi")

    return core_actions.enqueue_pending_action(
        action_class="config_change",
        summary=f"Ubah config MCP {name}",
        origin_surface="web",
        payload={"op": "mcp_put_config", "name": name, "config": cfg, "if_match": if_match},
    )


def create_oauth_state(name: str, *, ttl_seconds: int = _OAUTH_TTL_SECONDS, now_ts: Optional[float] = None) -> dict[str, Any]:
    now = time.time() if now_ts is None else now_ts
    state = secrets.token_urlsafe(24)
    expires_at = now + max(1, ttl_seconds)
    rec = {"name": name, "state": state, "expires_at": expires_at}
    with _OAUTH_LOCK:
        _OAUTH_STATES[state] = rec
    return rec


def _consume_oauth_state(state: str, *, now_ts: Optional[float] = None) -> Optional[dict[str, Any]]:
    now = time.time() if now_ts is None else now_ts
    with _OAUTH_LOCK:
        rec = _OAUTH_STATES.pop(state, None)  # single-use: popped immediately!
    if rec is None or now >= float(rec["expires_at"]):
        return None
    return rec


@router.post("/{name}/reauth")
def start_mcp_reauth(name: str):
    rec = create_oauth_state(name)
    exp_iso = datetime.fromtimestamp(rec["expires_at"], tz=timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    return {
        "name": name,
        "state": rec["state"],
        "expires_at": exp_iso,
    }


def _complete_oauth(code: str, state: str, *, now_ts: Optional[float] = None) -> tuple[bool, str]:
    if not code or not state:
        return False, "Parameter OAuth tidak lengkap"
    rec = _consume_oauth_state(state, now_ts=now_ts)
    if rec is None:
        return False, "State OAuth tidak valid atau sudah kedaluwarsa"
    if _EXCHANGE_TOKEN_FN is not None:
        _EXCHANGE_TOKEN_FN(rec["name"], code, rec)
    return True, rec["name"]


@router.get("/oauth/callback", response_class=HTMLResponse)
def oauth_callback_get(
    code: Optional[str] = Query(default=None),
    state: Optional[str] = Query(default=None),
):
    ok, detail = _complete_oauth(code or "", state or "")
    if not ok:
        return HTMLResponse(
            status_code=400,
            content=f"<html><body><h3>OAuth Gagal</h3><p>{detail}</p></body></html>",
        )
    return HTMLResponse(
        status_code=200,
        content=f"<html><body><h3>OAuth Berhasil</h3><p>MCP {detail} terautentikasi. Anda dapat menutup tab ini.</p></body></html>",
    )


@router.post("/oauth/callback")
def oauth_callback_post(payload: dict[str, Any]):
    # IMPORTANT (D-06): NEVER log raw URL, code, or state!
    raw_url = str(payload.get("url") or "").strip()
    if not raw_url:
        return _err(400, "bad_request", "Field 'url' wajib diisi")
    parsed = urllib.parse.urlparse(raw_url)
    qs = urllib.parse.parse_qs(parsed.query)
    code = (qs.get("code") or [""])[0]
    state = (qs.get("state") or [""])[0]
    ok, detail = _complete_oauth(code, state)
    if not ok:
        return _err(400, "bad_request", detail)
    return {"status": "ok", "mcp": detail}
