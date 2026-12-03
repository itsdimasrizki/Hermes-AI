"""Vault memory endpoints: /api/memory and /api/memory/file (api-contract.md §3.4, D-04, T-039)."""

from __future__ import annotations

import os
import re
from pathlib import Path
from typing import Any, Optional

from fastapi import APIRouter, Header, Query, Response
from fastapi.responses import JSONResponse

from core.file_store import (
    ETagConflictError,
    MissingIfMatchError,
    _backup_existing_file,
    compute_etag,
    normalize_etag,
    read_file_with_etag,
    write_file_atomic,
)
from redaction import redact_text

router = APIRouter(prefix="/api/memory", tags=["memory"])

_IGNORED_NAMES = frozenset({".obsidian", ".stfolder", ".stignore", ".trash"})
_WIKILINK_RE = re.compile(r"\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]")
_TAG_RE = re.compile(r"(?:^|\s)#([A-Za-z0-9_-]{2,40})")


def _vault_root() -> Path:
    return Path(os.environ.get("OBSIDIAN_VAULT_PATH") or (Path.home() / "obsidian-vault")).resolve()


def _err(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


class InvalidVaultPathError(Exception):
    pass


def _resolve_vault_path(rel_path: str) -> tuple[Path, str]:
    """Resolve *rel_path* strictly inside vault root. Rejects .., absolute paths, and symlinks escaping vault."""
    raw = (rel_path or "").strip()
    if not raw:
        raise InvalidVaultPathError("Parameter path wajib diisi")
    if raw.startswith("/") or raw.startswith("\\") or "\\" in raw:
        raise InvalidVaultPathError("Path harus relatif terhadap root vault")
    parts = Path(raw).parts
    if any(p in ("..", "") for p in parts):
        raise InvalidVaultPathError("Path traversal (..) tidak diizinkan")

    root = _vault_root()
    candidate = root / raw
    # Check symlink & resolved target even if parent is symlinked
    resolved = candidate.resolve()
    if resolved == root or not resolved.is_relative_to(root):
        raise InvalidVaultPathError("Path atau symlink keluar dari root vault ditolak")
    if candidate.is_symlink():
        real_target = Path(os.path.realpath(candidate))
        if not real_target.is_relative_to(root):
            raise InvalidVaultPathError("Symlink keluar dari root vault ditolak")

    norm_rel = resolved.relative_to(root).as_posix()
    return resolved, norm_rel


def _iter_vault_files(root: Path) -> list[Path]:
    files: list[Path] = []
    if not root.exists():
        return files
    for dirpath, dirnames, filenames in os.walk(root, followlinks=False):
        dirnames[:] = sorted(d for d in dirnames if d not in _IGNORED_NAMES and not (Path(dirpath) / d).is_symlink())
        for fname in sorted(filenames):
            if fname in _IGNORED_NAMES:
                continue
            fpath = Path(dirpath) / fname
            if fpath.is_symlink():
                # Include only if symlink resolves inside root
                if not Path(os.path.realpath(fpath)).is_relative_to(root):
                    continue
            files.append(fpath)
    return files


def _build_tree(root: Path) -> list[dict[str, Any]]:
    def _walk(cur: Path) -> list[dict[str, Any]]:
        items: list[dict[str, Any]] = []
        if not cur.exists():
            return items
        for entry in sorted(cur.iterdir(), key=lambda p: (not p.is_dir(), p.name.lower())):
            if entry.name in _IGNORED_NAMES:
                continue
            if entry.is_symlink() and not Path(os.path.realpath(entry)).is_relative_to(root):
                continue
            rel = entry.relative_to(root).as_posix()
            if entry.is_dir():
                items.append({
                    "name": entry.name,
                    "path": rel,
                    "type": "dir",
                    "children": _walk(entry),
                })
            else:
                st = entry.stat()
                items.append({
                    "name": entry.name,
                    "path": rel,
                    "type": "file",
                    "size": st.st_size,
                    "mtime": int(st.st_mtime),
                    "is_sync_conflict": ".sync-conflict-" in entry.name,
                })
        return items

    return _walk(root)


def _build_calendar(root: Path) -> list[dict[str, Any]]:
    daily_dir = root / "01-Daily"
    if not daily_dir.exists():
        return []
    days: list[dict[str, Any]] = []
    for f in sorted(daily_dir.iterdir()):
        if not f.is_file() or f.name in _IGNORED_NAMES:
            continue
        m = re.match(r"^(\d{4}-\d{2}-\d{2})", f.stem)
        days.append({
            "date": m.group(1) if m else f.stem,
            "name": f.name,
            "path": f.relative_to(root).as_posix(),
            "is_sync_conflict": ".sync-conflict-" in f.name,
        })
    return days


def _build_graph(root: Path) -> dict[str, Any]:
    md_files = [f for f in _iter_vault_files(root) if f.suffix.lower() == ".md"]
    nodes: list[dict[str, Any]] = []
    stem_to_id: dict[str, str] = {}
    raw_links: list[tuple[str, str]] = []

    for f in md_files:
        rel = f.relative_to(root).as_posix()
        stem_to_id[f.stem.lower()] = rel
        text = f.read_text(encoding="utf-8", errors="replace")
        tags = sorted(set(_TAG_RE.findall(text)))
        nodes.append({"id": rel, "title": f.stem, "tags": tags})
        for target in _WIKILINK_RE.findall(text):
            raw_links.append((rel, target.strip().lower()))

    links: list[dict[str, str]] = []
    seen: set[tuple[str, str]] = set()
    for src, target_stem in raw_links:
        tgt = stem_to_id.get(target_stem)
        if tgt and tgt != src and (src, tgt) not in seen:
            seen.add((src, tgt))
            links.append({"source": src, "target": tgt})

    return {"nodes": nodes, "links": links}


@router.get("")
def get_memory(mode: str = Query(default="tree")):
    root = _vault_root()
    m = (mode or "tree").strip().lower()
    if m == "tree":
        return {"mode": "tree", "items": _build_tree(root)}
    if m == "calendar":
        return {"mode": "calendar", "days": _build_calendar(root)}
    if m == "graph":
        return _build_graph(root)
    return _err(400, "bad_request", f"Mode tidak dikenal: {mode}")


@router.get("/file")
def get_memory_file(response: Response, path: str = Query(...)):
    try:
        resolved, norm_rel = _resolve_vault_path(path)
    except InvalidVaultPathError as exc:
        return _err(400, "bad_request", str(exc))
    if not resolved.exists() or not resolved.is_file():
        return _err(404, "not_found", f"Catatan {norm_rel} tidak ditemukan")
    content, etag = read_file_with_etag(resolved)
    response.headers["ETag"] = etag
    return {"path": norm_rel, "content": content}


@router.put("/file")
def put_memory_file(
    payload: dict[str, Any],
    response: Response,
    path: str = Query(...),
    if_match: Optional[str] = Header(default=None),
):
    try:
        resolved, norm_rel = _resolve_vault_path(path)
    except InvalidVaultPathError as exc:
        return _err(400, "bad_request", str(exc))

    if "content" not in payload or not isinstance(payload["content"], str):
        return _err(400, "bad_request", "Field 'content' (string) wajib diisi")

    safe_content = redact_text(payload["content"])
    new_etag = write_file_atomic(resolved, safe_content, if_match=if_match)
    response.headers["ETag"] = new_etag
    return {"path": norm_rel, "saved": True}


@router.delete("/file")
def delete_memory_file(
    path: str = Query(...),
    if_match: Optional[str] = Header(default=None),
):
    try:
        resolved, norm_rel = _resolve_vault_path(path)
    except InvalidVaultPathError as exc:
        return _err(400, "bad_request", str(exc))
    if not resolved.exists() or not resolved.is_file():
        return _err(404, "not_found", f"Catatan {norm_rel} tidak ditemukan")
    if not if_match:
        raise MissingIfMatchError("Header If-Match wajib dikirim")

    _, current_etag = read_file_with_etag(resolved)
    if normalize_etag(if_match) != normalize_etag(current_etag):
        raise ETagConflictError("ETag tidak cocok")

    _backup_existing_file(resolved)
    resolved.unlink()
    return {"path": norm_rel, "deleted": True}
