"""Confirmation gate endpoints: /api/actions/* (api-contract.md §1 & §2, T-033)."""

from __future__ import annotations

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from core import actions as core_actions

router = APIRouter(prefix="/api/actions", tags=["actions"])


def _err(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


@router.get("/pending")
def get_pending_actions():
    return {"actions": core_actions.list_pending_actions()}


@router.post("/{action_id}/confirm")
def post_confirm_action(action_id: str, request: Request):
    surface = (request.headers.get("X-Action-Surface") or "web").strip().lower()
    try:
        res = core_actions.confirm_action(action_id, surface=surface)
    except KeyError:
        return _err(404, "not_found", f"Pending action {action_id} tidak ditemukan")
    except PermissionError as exc:
        return _err(403, "forbidden", str(exc))
    if res["status"] == "expired":
        return _err(409, "conflict", "Pending action sudah kedaluwarsa")
    if not res.get("executed") and res["status"] != "approved":
        return _err(409, "conflict", f"Pending action berstatus {res['status']}")
    return {"status": "approved", "action_id": action_id, "executed": True, "result": res.get("result")}


@router.post("/{action_id}/reject")
def post_reject_action(action_id: str, request: Request):
    surface = (request.headers.get("X-Action-Surface") or "web").strip().lower()
    try:
        res = core_actions.reject_action(action_id, surface=surface)
    except KeyError:
        return _err(404, "not_found", f"Pending action {action_id} tidak ditemukan")
    except PermissionError as exc:
        return _err(403, "forbidden", str(exc))
    if res["status"] == "expired":
        return _err(409, "conflict", "Pending action sudah kedaluwarsa")
    return {"status": res["status"], "action_id": action_id, "executed": False}
