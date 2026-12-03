"""System health & service control endpoints: /api/system/* (security-and-budget.md §7, T-035)."""

from __future__ import annotations

import os
import shutil
import subprocess
from pathlib import Path
from typing import Any

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from core import actions as core_actions

router = APIRouter(prefix="/api/system", tags=["system"])

_SYSTEM_UNITS = {
    "moodle-bot": "moodle-bot.service",
    "syncthing": "syncthing@wortellemez.service",
    "tailscaled": "tailscaled.service",
}
_USER_UNITS = {
    "hermes-gateway": "hermes-gateway.service",
    "hermes-bridge": "hermes-bridge.service",
}
ALLOWED_SERVICES = frozenset({*_SYSTEM_UNITS.keys(), *_USER_UNITS.keys()})


def _hermes_home() -> Path:
    return Path(os.environ.get("HERMES_HOME") or (Path.home() / ".hermes"))


def _err(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


def _read_meminfo_mb() -> dict[str, dict[str, int]]:
    info: dict[str, int] = {}
    try:
        for line in Path("/proc/meminfo").read_text(encoding="utf-8").splitlines():
            if ":" not in line:
                continue
            key, rest = line.split(":", 1)
            info[key] = int(rest.strip().split()[0]) // 1024
    except Exception:
        return {"ram": {"used_mb": 0, "total_mb": 0}, "swap": {"used_mb": 0, "total_mb": 0}}
    mem_total = info.get("MemTotal", 0)
    mem_avail = info.get("MemAvailable", info.get("MemFree", 0))
    swap_total = info.get("SwapTotal", 0)
    swap_free = info.get("SwapFree", 0)
    return {
        "ram": {"used_mb": max(0, mem_total - mem_avail), "total_mb": mem_total},
        "swap": {"used_mb": max(0, swap_total - swap_free), "total_mb": swap_total},
    }


def _read_disk_gb() -> dict[str, float]:
    try:
        usage = shutil.disk_usage("/")
        gb = 1024 ** 3
        return {"used_gb": round(usage.used / gb, 2), "total_gb": round(usage.total / gb, 2)}
    except Exception:
        return {"used_gb": 0.0, "total_gb": 0.0}


def _unit_active(unit: str, *, user: bool = False) -> str:
    cmd = ["systemctl"] + (["--user"] if user else []) + ["is-active", unit]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=2)
        return "ok" if proc.returncode == 0 and proc.stdout.strip() == "active" else "down"
    except Exception:
        return "down"


def _restart_one(service: str) -> str:
    if service in _SYSTEM_UNITS:
        unit = _SYSTEM_UNITS[service]
        subprocess.run(["sudo", "-n", "/usr/bin/systemctl", "restart", unit], check=True, timeout=20)
        return f"restarted {unit}"
    if service in _USER_UNITS:
        unit = _USER_UNITS[service]
        if service == "hermes-bridge":
            # Delay self-restart so HTTP response is sent before bridge stops
            subprocess.Popen(
                ["bash", "-c", "sleep 1 && systemctl --user restart hermes-bridge.service"],
                start_new_session=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            return f"scheduled {unit}"
        subprocess.run(["/usr/bin/systemctl", "--user", "restart", unit], check=True, timeout=20)
        return f"restarted {unit}"
    raise ValueError(f"Service tidak diizinkan: {service}")


def _execute_service_restart(rec: dict[str, Any]) -> dict[str, Any]:
    payload = rec.get("payload") or {}
    if payload.get("all"):
        order = ["hermes-gateway", "moodle-bot", "syncthing", "tailscaled", "hermes-bridge"]
        results = [_restart_one(s) for s in order]
        return {"order": order, "results": results}
    svc = str(payload.get("service") or "")
    return {"result": _restart_one(svc)}


core_actions.register_executor("service_restart", _execute_service_restart)


@router.get("/health")
def system_health() -> dict[str, Any]:
    mem = _read_meminfo_mb()
    disk = _read_disk_gb()
    gw_status = _unit_active("hermes-gateway.service", user=True)
    services = {
        "hermes-gateway": gw_status,
        "hermes-bridge": "ok",
        "moodle-bot": _unit_active("moodle-bot.service", user=False),
        "syncthing": _unit_active("syncthing@wortellemez.service", user=False),
        "tailscaled": _unit_active("tailscaled.service", user=False),
    }
    gateway_link = "ok" if gw_status == "ok" else "down"
    return {
        "ram": mem["ram"],
        "swap": mem["swap"],
        "disk": disk,
        "services": services,
        "gateway_link": gateway_link,
        "read_only": gateway_link != "ok",
    }


@router.post("/restart/{service}")
def restart_service(service: str):
    if service not in ALLOWED_SERVICES:
        return _err(403, "forbidden", f"Service {service!r} tidak ada di whitelist")
    return core_actions.enqueue_pending_action(
        action_class="service_restart",
        summary=f"Restart service {service}",
        origin_surface="web",
        payload={"all": False, "service": service},
    )


@router.post("/restart-all")
def restart_all():
    return core_actions.enqueue_pending_action(
        action_class="service_restart",
        summary="Restart semua service (hermes-bridge paling akhir)",
        origin_surface="web",
        payload={"all": True},
    )


@router.post("/clear-cache")
def clear_cache():
    cache_dir = _hermes_home() / "cache"
    removed = 0
    if cache_dir.exists():
        for entry in cache_dir.iterdir():
            if entry.name == "session_state.json":
                continue
            if entry.is_file():
                entry.unlink()
                removed += 1
    return {"cleared_files": removed}


@router.post("/reload-config")
def reload_config():
    # Send SIGUSR1 to hermes-gateway to trigger graceful config/env reload
    pid_proc = subprocess.run(
        ["systemctl", "--user", "show", "hermes-gateway.service", "-p", "MainPID", "--value"],
        capture_output=True,
        text=True,
        timeout=3,
    )
    pid = (pid_proc.stdout or "").strip()
    if pid and pid.isdigit() and int(pid) > 0:
        subprocess.run(["kill", "-USR1", pid], check=False, timeout=3)
    return {"reloaded": True, "gateway_pid": pid}
