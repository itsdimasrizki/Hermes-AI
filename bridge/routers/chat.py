"""Chat, sessions, and SSE streaming router (api-contract.md §3.2, T-003 O-01, T-037)."""

from __future__ import annotations

import json
import os
import re
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, AsyncIterator, Callable, Optional

import httpx
from fastapi import APIRouter
from fastapi.responses import JSONResponse, StreamingResponse

from core import actions as core_actions
from redaction import redact_text

router = APIRouter(tags=["chat"])

_SESSIONS_LOCK = threading.Lock()
_GATEWAY_URL = os.environ.get("HERMES_GATEWAY_API_URL", "http://127.0.0.1:8642")

# Optional override for tests
_STREAM_BACKEND: Optional[Callable[..., AsyncIterator[dict[str, Any]]]] = None


def _hermes_home() -> Path:
    return Path(os.environ.get("HERMES_HOME") or (Path.home() / ".hermes"))


def _sessions_path() -> Path:
    return _hermes_home() / "state" / "web_sessions.json"


def _teams_path() -> Path:
    return _hermes_home() / "ui-teams.json"


def _err(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


def _iso_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def _load_env_key(name: str) -> str:
    val = os.environ.get(name, "").strip()
    if val:
        return val
    env_file = _hermes_home() / ".env"
    if env_file.exists():
        for raw in env_file.read_text(encoding="utf-8", errors="replace").splitlines():
            line = raw.strip()
            if line.startswith(f"{name}="):
                return line.split("=", 1)[1].strip().strip("\"\x27")
    return ""


def _load_agents() -> list[dict[str, Any]]:
    path = _teams_path()
    if not path.exists():
        return []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data.get("agents", []) if isinstance(data, dict) else []
    except Exception:
        return []


def _route_group_prompt(prompt: str, agents: list[dict[str, Any]]) -> tuple[str, str]:
    """Return (from_agent_id, to_agent_id) using ui-teams.json routing_keywords."""
    lead = next((a for a in agents if a.get("is_lead")), None)
    lead_id = lead["id"] if lead else "agent-lead-01"
    esc = next((a for a in agents if "escalation" in str(a.get("id", "")).lower()), None)
    esc_id = esc["id"] if esc else "agent-escalation-01"

    matches = []
    for a in agents:
        if a.get("is_lead") or "user" not in (a.get("invoked_by") or []):
            continue
        for kw in a.get("routing_keywords") or []:
            kw_clean = (kw or "").strip()
            if kw_clean and re.search(rf"(?<!\w){re.escape(kw_clean)}(?!\w)", prompt, re.IGNORECASE):
                matches.append(a)
                break

    if len(matches) == 1:
        return lead_id, matches[0]["id"]
    if len(matches) > 1:
        return lead_id, lead_id
    return lead_id, esc_id


def _load_sessions_locked() -> dict[str, dict[str, Any]]:
    path = _sessions_path()
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _save_sessions_locked(store: dict[str, dict[str, Any]]) -> None:
    path = _sessions_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(f".{path.name}.tmp.{os.getpid()}")
    tmp.write_text(json.dumps(store, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp.replace(path)


def _append_session_message(session_id: str, role: str, content: str, agent_id: str = "") -> None:
    with _SESSIONS_LOCK:
        store = _load_sessions_locked()
        sess = store.setdefault(
            session_id,
            {"session_id": session_id, "title": "Chat", "kind": "group", "created_at": _iso_now(), "messages": []},
        )
        sess.setdefault("messages", []).append({
            "ts": _iso_now(),
            "role": role,
            "agent_id": agent_id,
            "content": redact_text(content),
        })
        _save_sessions_locked(store)


def _sse(event: str, data: dict[str, Any]) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


async def _gateway_stream(
    *,
    session_id: str,
    message: str,
    target_agent: dict[str, Any],
    mode: Optional[str],
) -> AsyncIterator[dict[str, Any]]:
    """Stream response from hermes-gateway APIServerAdapter (127.0.0.1:8642) via HTTP+SSE."""
    api_key = _load_env_key("API_SERVER_KEY")
    if not api_key:
        yield {
            "event": "error",
            "data": {"code": "gateway_down", "message": "API_SERVER_KEY belum dikonfigurasi untuk gateway"},
        }
        yield {"event": "done", "data": {"usage": {"input_tokens": 0, "output_tokens": 0}}}
        return

    headers = {"Authorization": f"Bearer {api_key}", "Accept": "text/event-stream"}
    payload = {"message": message, "mode": mode or "fast"}
    url = f"{_GATEWAY_URL}/api/sessions/{session_id}/chat/stream"
    in_tok = 0
    out_tok = 0

    try:
        async with httpx.AsyncClient(timeout=None) as client:
            async with client.stream("POST", url, json=payload, headers=headers) as resp:
                if resp.status_code >= 400:
                    body = (await resp.aread()).decode("utf-8", errors="replace")
                    yield {"event": "error", "data": {"code": "gateway_down", "message": redact_text(body[:300])}}
                    yield {"event": "done", "data": {"usage": {"input_tokens": 0, "output_tokens": 0}}}
                    return

                async for line in resp.aiter_lines():
                    if not line.startswith("data:"):
                        continue
                    raw_data = line[5:].strip()
                    if not raw_data or raw_data == "[DONE]":
                        continue
                    try:
                        chunk = json.loads(raw_data)
                    except Exception:
                        chunk = {"text": raw_data}

                    if chunk.get("pending_action"):
                        pa = chunk["pending_action"]
                        yield {"event": "pending_action", "data": pa}
                    delta = chunk.get("text_delta") or chunk.get("delta") or chunk.get("text") or ""
                    if delta:
                        yield {
                            "event": "message",
                            "data": {
                                "agent_id": target_agent.get("id", "agent-lead-01"),
                                "avatar_url": target_agent.get("avatar_url", ""),
                                "text_delta": redact_text(str(delta)),
                            },
                        }
                    if isinstance(chunk.get("usage"), dict):
                        in_tok = int(chunk["usage"].get("input_tokens") or in_tok)
                        out_tok = int(chunk["usage"].get("output_tokens") or out_tok)
    except httpx.HTTPError as exc:
        yield {"event": "error", "data": {"code": "gateway_down", "message": redact_text(str(exc))}}

    yield {"event": "done", "data": {"usage": {"input_tokens": in_tok, "output_tokens": out_tok}}}


@router.get("/api/sessions")
def list_sessions():
    with _SESSIONS_LOCK:
        store = _load_sessions_locked()
        items = [
            {k: v for k, v in s.items() if k != "messages"}
            for s in store.values()
        ]
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return {"sessions": items}


@router.post("/api/sessions", status_code=201)
def create_session(payload: Optional[dict[str, Any]] = None):
    body = payload or {}
    sid = f"ses_{uuid.uuid4().hex[:12]}"
    record = {
        "session_id": sid,
        "title": str(body.get("title") or "New Chat"),
        "kind": str(body.get("kind") or "group"),
        "agent_id": body.get("agent_id"),
        "created_at": _iso_now(),
        "messages": [],
    }
    with _SESSIONS_LOCK:
        store = _load_sessions_locked()
        store[sid] = record
        _save_sessions_locked(store)
    return {k: v for k, v in record.items() if k != "messages"}


@router.get("/api/sessions/{session_id}")
def get_session(session_id: str):
    with _SESSIONS_LOCK:
        sess = _load_sessions_locked().get(session_id)
        if not sess:
            return _err(404, "not_found", f"Session {session_id} tidak ditemukan")
        return dict(sess)


async def _stream_chat(
    *,
    session_id: str,
    message: str,
    target_agent: dict[str, Any],
    mode: Optional[str],
    delegation: Optional[tuple[str, str]] = None,
) -> AsyncIterator[str]:
    _append_session_message(session_id, "user", message)
    if delegation:
        yield _sse("delegation", {"from_agent_id": delegation[0], "to_agent_id": delegation[1]})

    streamer = _STREAM_BACKEND or _gateway_stream
    collected_text: list[str] = []

    async for ev in streamer(session_id=session_id, message=message, target_agent=target_agent, mode=mode):
        ev_name = ev["event"]
        ev_data = ev["data"]
        if ev_name == "message":
            ev_data["text_delta"] = redact_text(str(ev_data.get("text_delta", "")))
            collected_text.append(ev_data["text_delta"])
        elif ev_name == "pending_action":
            # Ensure pending action is registered in confirmation gate for web origin
            if not ev_data.get("action_id"):
                pa_resp = core_actions.enqueue_pending_action(
                    action_class=ev_data.get("kind", "config_change"),
                    summary=ev_data.get("summary", "Aksi butuh konfirmasi"),
                    origin_surface="web",
                    payload=ev_data.get("payload") or {},
                )
                pa_body = json.loads(pa_resp.body.decode("utf-8"))
                ev_data = {
                    "action_id": pa_body["action_id"],
                    "kind": pa_body["kind"],
                    "summary": pa_body["summary"],
                    "expires_at": pa_body["expires_at"],
                }
        yield _sse(ev_name, ev_data)

    if collected_text:
        _append_session_message(session_id, "assistant", "".join(collected_text), agent_id=target_agent.get("id", ""))


@router.post("/api/chat/group")
async def chat_group(payload: dict[str, Any]):
    message = str(payload.get("message") or "").strip()
    if not message:
        return _err(400, "bad_request", "Field 'message' wajib diisi")
    session_id = str(payload.get("session_id") or f"ses_{uuid.uuid4().hex[:12]}")
    mode = payload.get("mode")

    agents = _load_agents()
    from_id, to_id = _route_group_prompt(message, agents)
    target = next((a for a in agents if a.get("id") == to_id), {"id": to_id, "avatar_url": ""})

    return StreamingResponse(
        _stream_chat(
            session_id=session_id,
            message=message,
            target_agent=target,
            mode=mode,
            delegation=(from_id, to_id),
        ),
        media_type="text/event-stream",
    )


@router.post("/api/chat/dm/{agent_id}")
async def chat_dm(agent_id: str, payload: dict[str, Any]):
    message = str(payload.get("message") or "").strip()
    if not message:
        return _err(400, "bad_request", "Field 'message' wajib diisi")
    session_id = str(payload.get("session_id") or f"ses_{uuid.uuid4().hex[:12]}")
    mode = payload.get("mode")

    agents = _load_agents()
    target = next((a for a in agents if a.get("id") == agent_id), None)
    if target is None:
        return _err(404, "not_found", f"Agent {agent_id} tidak ditemukan")

    if not target.get("dm_allowed", True) or "user" not in (target.get("invoked_by") or []):
        return _err(403, "forbidden", f"DM ke agent {agent_id} ditolak (invoked_by tidak memuat 'user')")

    return StreamingResponse(
        _stream_chat(session_id=session_id, message=message, target_agent=target, mode=mode),
        media_type="text/event-stream",
    )
