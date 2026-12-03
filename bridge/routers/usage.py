"""Usage & .env management endpoints: /api/usage/* (api-contract.md §2 & §3.6, D-07, T-041)."""

from __future__ import annotations

import json
import os
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Optional

from fastapi import APIRouter, Header, Query, Response
from fastapi.responses import JSONResponse

from core import actions as core_actions
from core.file_store import (
    ETagConflictError,
    MissingIfMatchError,
    compute_etag,
    normalize_etag,
    read_file_with_etag,
    write_file_atomic,
)

router = APIRouter(prefix="/api/usage", tags=["usage"])

WIB = timezone(timedelta(hours=7))
_ENV_KEY_RE = re.compile(r"^[A-Z][A-Z0-9_]{0,63}$")


def _hermes_home() -> Path:
    return Path(os.environ.get("HERMES_HOME") or (Path.home() / ".hermes"))


def _env_path() -> Path:
    return _hermes_home() / ".env"


def _err(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


def mask_secret_value(val: str) -> str:
    """Never return full secret value — mask middle characters."""
    v = (val or "").strip()
    if not v:
        return ""
    if len(v) <= 8:
        return "****"
    return f"{v[:4]}...{v[-4:]}"


def _parse_env_lines(text: str) -> list[tuple[Optional[str], str]]:
    parsed: list[tuple[Optional[str], str]] = []
    for line in text.splitlines():
        s = line.strip()
        if not s or s.startswith("#") or "=" not in line:
            parsed.append((None, line))
        else:
            k, v = line.split("=", 1)
            parsed.append((k.strip(), v.strip().strip("\"\x27")))
    return parsed


def _execute_key_change(rec: dict[str, Any]) -> dict[str, Any]:
    payload = rec.get("payload") or {}
    updates: dict[str, str] = payload.get("updates") or {}
    if_match: str = payload["if_match"]
    path = _env_path()
    raw = path.read_text(encoding="utf-8") if path.exists() else ""
    lines = _parse_env_lines(raw)
    remaining = dict(updates)
    out_lines: list[str] = []
    for k, v in lines:
        if k is None:
            out_lines.append(v)
        elif k in remaining:
            out_lines.append(f"{k}={remaining.pop(k)}")
        else:
            out_lines.append(f"{k}={v}")
    for k, v in remaining.items():
        out_lines.append(f"{k}={v}")
    new_etag = write_file_atomic(
        path,
        "\n".join(out_lines) + "\n",
        if_match=if_match if path.exists() else None,
        file_mode=0o600,
    )
    return {"updated_keys": sorted(updates.keys()), "etag": new_etag}


core_actions.register_executor("key_change", _execute_key_change)


@router.get("/summary")
def get_usage_summary(refresh: int = Query(default=0)):
    today = datetime.now(WIB).strftime("%Y-%m-%d")
    usage_file = _hermes_home() / "logs" / "usage" / f"{today}.json"
    if not usage_file.exists():
        return {
            "date": today,
            "entries": [],
            "totals_by_agent": {},
            "rate_limit_snapshot": {},
            "budget_blocked": False,
        }
    data = json.loads(usage_file.read_text(encoding="utf-8"))
    data["budget_blocked"] = False
    return data


@router.get("/env")
def get_usage_env(response: Response):
    path = _env_path()
    if not path.exists():
        response.headers["ETag"] = compute_etag("")
        return {"keys": []}
    content, etag = read_file_with_etag(path)
    response.headers["ETag"] = etag
    keys = []
    for k, v in _parse_env_lines(content):
        if k is not None:
            keys.append({
                "key": k,
                "masked_value": mask_secret_value(v),
                "is_set": bool(v),
            })
    return {"keys": keys}


@router.put("/env")
def put_usage_env(
    payload: dict[str, Any],
    if_match: Optional[str] = Header(default=None),
):
    path = _env_path()
    if path.exists():
        if not if_match:
            raise MissingIfMatchError("Header If-Match wajib dikirim")
        _, current_etag = read_file_with_etag(path)
        if normalize_etag(if_match) != normalize_etag(current_etag):
            raise ETagConflictError("ETag tidak cocok")

    if not isinstance(payload, dict) or not payload:
        return _err(400, "bad_request", "Body harus berisi pasangan key: value")

    updates: dict[str, str] = {}
    for k, v in payload.items():
        ks = str(k).strip()
        if not _ENV_KEY_RE.match(ks):
            return _err(400, "bad_request", f"Nama key tidak valid: {ks}")
        updates[ks] = str(v)

    summary_keys = ", ".join(sorted(updates.keys()))
    return core_actions.enqueue_pending_action(
        action_class="key_change",
        summary=f"Ubah {summary_keys} di .env",
        origin_surface="web",
        payload={"updates": updates, "if_match": if_match or "*"},
    )
