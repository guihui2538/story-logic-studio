#!/usr/bin/env python3
"""
Story Logic Studio — Local WebUI & Audit API Server.

Zero third-party dependencies (Python 3.10+ stdlib only).
Serves the ComfyUI-style visual node-graph editor and integrates directly with
`engine.story_audit`.

Usage:
    uv run python webui/server.py --port 8765 [--open]
"""

from __future__ import annotations

import argparse
import hashlib
import json
import mimetypes
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, List, Optional

# Ensure project root is importable regardless of current working directory
WEBUI_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = WEBUI_DIR.parent
EXAMPLES_DIR = PROJECT_ROOT / "assets" / "examples"
BLUEPRINTS_DIR = PROJECT_ROOT / "assets" / "blueprints"
SAFE_SLUG_RE = re.compile(r"^[a-zA-Z0-9_-]{1,80}$")

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from engine import story_audit  # noqa: E402

SERVER_VERSION = "2.0"
MAX_REQUEST_BYTES = 10 * 1024 * 1024  # 10 MB

# Ensure modern MIME types on Windows
mimetypes.add_type("application/javascript; charset=utf-8", ".js")
mimetypes.add_type("text/css; charset=utf-8", ".css")
mimetypes.add_type("text/html; charset=utf-8", ".html")
mimetypes.add_type("application/json; charset=utf-8", ".json")
mimetypes.add_type("image/svg+xml", ".svg")


def _list_examples() -> List[Dict[str, Any]]:
    """Scan assets/examples/*.json and return lightweight metadata for the WebUI switcher."""
    items: List[Dict[str, Any]] = []
    if not EXAMPLES_DIR.is_dir():
        return items

    for path in sorted(EXAMPLES_DIR.glob("*.json")):
        is_tutorial = path.stem == "example_quickstart_tutorial"
        try:
            data = story_audit.load_ledger(path)
            meta = data.get("meta") if isinstance(data.get("meta"), dict) else {}
            items.append({
                "name": path.stem,
                "filename": path.name,
                "title": meta.get("title") or path.stem,
                "format": meta.get("format") or "novel",
                "genre": meta.get("genre") or "",
                "description": meta.get("description") or meta.get("logline") or "",
                "scenes_count": len(data.get("scenes") or []),
                "nodes_count": len(data.get("nodes") or []),
                "is_tutorial": is_tutorial,
            })
        except Exception as exc:
            items.append({
                "name": path.stem,
                "filename": path.name,
                "title": path.stem,
                "format": "novel",
                "genre": "",
                "description": f"读取失败: {exc}",
                "is_tutorial": is_tutorial,
            })

    # Always sort quickstart tutorial first for clean first-open onboarding
    items.sort(key=lambda x: (0 if x.get("is_tutorial") else 1, x.get("name", "")))
    return items


def _load_example_by_name(raw_name: str) -> Optional[Dict[str, Any]]:
    """Safely load an example ledger from assets/examples/ by stem or filename."""
    clean = urllib.parse.unquote(raw_name).strip()
    if not clean or "/" in clean or "\\" in clean or ".." in clean:
        return None
    if not clean.endswith(".json"):
        clean = f"{clean}.json"
    candidate = (EXAMPLES_DIR / clean).resolve()
    try:
        candidate.relative_to(EXAMPLES_DIR.resolve())
    except ValueError:
        return None
    if not candidate.is_file():
        return None
    return story_audit.load_ledger(candidate)


def _extract_ledger_from_body(body: Dict[str, Any]) -> Dict[str, Any]:
    """Accept either {ledger: {...}, ...} or a raw story_ledger dict directly."""
    if isinstance(body.get("ledger"), dict):
        return body["ledger"]
    return body


def _make_safe_blueprint_slug(raw_id: str, fallback_name: str = "") -> str:
    """Produce a filesystem-safe [a-zA-Z0-9_-] slug, avoiding overwrites of built-in blueprints."""
    candidate = re.sub(r"[^a-zA-Z0-9_-]+", "_", str(raw_id or "").strip()).strip("_-")
    if not candidate:
        ascii_from_name = re.sub(r"[^a-zA-Z0-9_-]+", "_", str(fallback_name or "").strip()).strip("_-")
        if ascii_from_name:
            candidate = f"bp_user_{ascii_from_name[:40]}"
        else:
            digest = hashlib.sha1(f"{fallback_name}:{datetime.now(timezone.utc).isoformat()}".encode("utf-8")).hexdigest()[:8]
            candidate = f"bp_user_{digest}"
    candidate = candidate[:72]
    if not SAFE_SLUG_RE.match(candidate):
        digest = hashlib.sha1(candidate.encode("utf-8")).hexdigest()[:8]
        candidate = f"bp_user_{digest}"
    return candidate


def _resolve_blueprint_path(raw_id: str) -> Optional[Path]:
    """Strictly validate blueprint ID against path traversal and resolve inside assets/blueprints/."""
    clean = urllib.parse.unquote(str(raw_id or "")).strip()
    if clean.endswith(".json"):
        clean = clean[:-5]
    if not SAFE_SLUG_RE.match(clean):
        return None
    BLUEPRINTS_DIR.mkdir(parents=True, exist_ok=True)
    target = (BLUEPRINTS_DIR / f"{clean}.json").resolve()
    try:
        target.relative_to(BLUEPRINTS_DIR.resolve())
    except ValueError:
        return None
    return target


def _list_blueprints() -> List[Dict[str, Any]]:
    """List all blueprints in assets/blueprints/ (user-saved first, then built-in)."""
    BLUEPRINTS_DIR.mkdir(parents=True, exist_ok=True)
    items: List[Dict[str, Any]] = []
    for path in sorted(BLUEPRINTS_DIR.glob("*.json")):
        if not SAFE_SLUG_RE.match(path.stem):
            continue
        try:
            bp = json.loads(path.read_text(encoding="utf-8"))
            if not isinstance(bp, dict):
                continue
            items.append({
                "id": path.stem,
                "name": bp.get("name") or path.stem,
                "format": bp.get("format") or "novel",
                "genre": bp.get("genre") or "",
                "source_work": bp.get("source_work") or "",
                "description": bp.get("description") or "",
                "tags": bp.get("tags") or [],
                "is_builtin": bool(bp.get("is_builtin", False)),
                "created_at": bp.get("created_at") or "",
                "slots": bp.get("slots") or {"roles": [], "locations": [], "props": []},
                "structure_dna": bp.get("structure_dna") or {},
            })
        except Exception:
            continue
    # Sort custom user-saved blueprints first (newest first), then curated built-ins
    items.sort(key=lambda x: (1 if x.get("is_builtin") else 0, x.get("id", "")))
    return items


def _save_blueprint_to_disk(bp: Dict[str, Any]) -> str:
    """Persist a user blueprint JSON cleanly under assets/blueprints/<safe_slug>.json."""
    BLUEPRINTS_DIR.mkdir(parents=True, exist_ok=True)
    bp_copy = json.loads(json.dumps(bp, ensure_ascii=False))
    bp_copy["is_builtin"] = False
    bp_copy.setdefault("blueprint_version", "1.0")
    bp_copy.setdefault("created_at", datetime.now(timezone.utc).isoformat())

    base_slug = _make_safe_blueprint_slug(str(bp_copy.get("id") or ""), str(bp_copy.get("name") or ""))
    slug = base_slug
    idx = 2
    while True:
        candidate_path = _resolve_blueprint_path(slug)
        if candidate_path is None:
            raise ValueError("Invalid blueprint slug")
        if not candidate_path.exists():
            break
        # Never overwrite an existing built-in blueprint; allow updating or versioning custom ones cleanly
        try:
            existing = json.loads(candidate_path.read_text(encoding="utf-8"))
            if not existing.get("is_builtin"):
                break
        except Exception:
            pass
        slug = f"{base_slug[:64]}_{idx}"
        idx += 1

    bp_copy["id"] = slug
    target_path = _resolve_blueprint_path(slug)
    assert target_path is not None
    target_path.write_text(json.dumps(bp_copy, ensure_ascii=False, indent=2), encoding="utf-8")
    return slug


class StoryStudioHandler(BaseHTTPRequestHandler):
    """HTTP handler for static WebUI assets and Story Logic Studio REST API."""

    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        # Clean concise log line (never logs headers or request payloads/API keys)
        sys.stderr.write(f"[webui] {self.address_string()} - {format % args}\n")

    def _send_json(self, data: Any, status: int = HTTPStatus.OK) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        try:
            self.wfile.write(raw)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _send_bytes(self, raw: bytes, content_type: str, status: int = HTTPStatus.OK) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        try:
            self.wfile.write(raw)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _read_json_body(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0:
            return {}
        if length > MAX_REQUEST_BYTES:
            raise ValueError(f"Request body exceeds limit ({MAX_REQUEST_BYTES} bytes)")
        raw = self.rfile.read(length)
        parsed = json.loads(raw.decode("utf-8"))
        if not isinstance(parsed, dict):
            raise ValueError("JSON request body must be an object")
        return parsed

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(HTTPStatus.NO_CONTENT)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlsplit(self.path)
        path = parsed.path

        # API routes
        if path == "/api/health":
            self._send_json({"status": "ok", "version": SERVER_VERSION})
            return

        if path == "/api/examples":
            self._send_json({"examples": _list_examples()})
            return

        if path.startswith("/api/examples/"):
            name = path[len("/api/examples/"):]
            ledger = _load_example_by_name(name)
            if ledger is None:
                self._send_json({"error": f"Example not found: {name}"}, HTTPStatus.NOT_FOUND)
                return
            self._send_json(ledger)
            return

        if path == "/api/blueprints":
            self._send_json({"blueprints": _list_blueprints()})
            return

        if path.startswith("/api/blueprints/"):
            bp_id = path[len("/api/blueprints/"):]
            bp_path = _resolve_blueprint_path(bp_id)
            if bp_path is None or not bp_path.is_file():
                self._send_json({"error": f"Blueprint not found: {bp_id}"}, HTTPStatus.NOT_FOUND)
                return
            try:
                bp = json.loads(bp_path.read_text(encoding="utf-8"))
                bp["id"] = bp_path.stem
                self._send_json(bp)
            except Exception as exc:
                self._send_json({"error": f"Failed to load blueprint: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)
            return

        # Static WebUI files
        self._serve_static(path)

    def do_DELETE(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlsplit(self.path)
        path = parsed.path
        if path.startswith("/api/blueprints/"):
            bp_id = path[len("/api/blueprints/"):]
            bp_path = _resolve_blueprint_path(bp_id)
            if bp_path is None:
                self._send_json({"error": "Invalid blueprint id"}, HTTPStatus.BAD_REQUEST)
                return
            if not bp_path.is_file():
                self._send_json({"error": f"Blueprint not found: {bp_id}"}, HTTPStatus.NOT_FOUND)
                return
            try:
                bp = json.loads(bp_path.read_text(encoding="utf-8"))
                if bool(bp.get("is_builtin", False)):
                    self._send_json({"error": "Cannot delete built-in starter blueprint"}, HTTPStatus.FORBIDDEN)
                    return
                bp_path.unlink()
                self._send_json({"deleted": bp_path.stem})
            except Exception as exc:
                self._send_json({"error": f"Delete failed: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)
            return
        self._send_json({"error": f"Unknown DELETE endpoint: {path}"}, HTTPStatus.NOT_FOUND)

    def do_POST(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlsplit(self.path)
        path = parsed.path

        try:
            body = self._read_json_body()
        except Exception as exc:
            self._send_json({"error": f"Invalid JSON body: {exc}"}, HTTPStatus.BAD_REQUEST)
            return

        if path == "/api/audit":
            self._handle_audit(body)
            return

        if path == "/api/context":
            self._handle_context(body)
            return

        if path == "/api/extract/paragraph":
            self._handle_extract_paragraph(body)
            return

        if path == "/api/merge/patch":
            self._handle_merge_patch(body)
            return

        if path == "/api/blueprints/extract":
            self._handle_blueprint_extract(body)
            return

        if path == "/api/blueprints/save":
            self._handle_blueprint_save(body)
            return

        if path == "/api/blueprints/apply":
            self._handle_blueprint_apply(body)
            return

        if path == "/api/generate/chapter-plan":
            self._handle_generate_chapter_plan(body)
            return

        if path == "/api/generate/prose-prompt":
            self._handle_generate_prose_prompt(body)
            return

        if path == "/api/export/outline":
            self._handle_export_outline(body)
            return

        if path == "/api/export/report":
            self._handle_export_report(body)
            return

        if path == "/api/llm/proxy":
            self._handle_llm_proxy(body)
            return

        self._send_json({"error": f"Unknown API endpoint: {path}"}, HTTPStatus.NOT_FOUND)

    def _serve_static(self, req_path: str) -> None:
        rel = req_path.lstrip("/") or "index.html"
        target = (WEBUI_DIR / rel).resolve()
        try:
            target.relative_to(WEBUI_DIR.resolve())
        except ValueError:
            self._send_json({"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
            return

        # Never serve server.py source over HTTP
        if target.name == "server.py" or not target.is_file():
            self._send_json({"error": f"Not found: {req_path}"}, HTTPStatus.NOT_FOUND)
            return

        ctype, _ = mimetypes.guess_type(str(target))
        if not ctype:
            ctype = "application/octet-stream"
        elif ctype.startswith("text/") and "charset" not in ctype:
            ctype = f"{ctype}; charset=utf-8"

        self._send_bytes(target.read_bytes(), ctype)

    def _handle_audit(self, body: Dict[str, Any]) -> None:
        try:
            ledger = _extract_ledger_from_body(body)
            top_k = int(body.get("top_k", 10))
            bridge_limit = int(body.get("bridge_limit", 10))
            result = story_audit.audit_ledger(ledger, top_k=top_k, bridge_limit=bridge_limit)
            self._send_json(result)
        except Exception as exc:
            self._send_json({"error": f"Audit failed: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def _handle_context(self, body: Dict[str, Any]) -> None:
        try:
            ledger = _extract_ledger_from_body(body)
            focus_ids = body.get("focus_node_ids")
            if isinstance(focus_ids, list):
                focus_ids = [str(x) for x in focus_ids if x]
            else:
                focus_ids = None
            raw_chars = int(body.get("raw_text_chars") or 0)
            ctx = story_audit.build_compact_graph_context(
                ledger,
                focus_node_ids=focus_ids,
                raw_text_chars=raw_chars,
            )
            self._send_json(ctx)
        except Exception as exc:
            self._send_json({"error": f"Context build failed: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def _handle_extract_paragraph(self, body: Dict[str, Any]) -> None:
        try:
            ledger = _extract_ledger_from_body(body)
            paragraph_text = str(body.get("paragraph_text") or "").strip()
            paragraph_id = str(body.get("paragraph_id") or "P01").strip() or "P01"
            paragraph_index = int(body.get("paragraph_index") or 0)
            scene_id = body.get("scene_id") or None
            raw_chars = int(body.get("raw_text_chars") or len(paragraph_text))
            top_k = int(body.get("top_k", 12))

            patch = story_audit.extract_paragraph_offline(
                ledger,
                paragraph_text=paragraph_text,
                paragraph_id=paragraph_id,
                scene_id=scene_id,
            )
            merge_result = story_audit.merge_incremental_patch(
                ledger,
                patch,
                paragraph_id=paragraph_id,
                paragraph_index=paragraph_index,
                auto_position=True,
            )
            updated_ledger = merge_result["ledger"]
            audit = story_audit.audit_ledger(updated_ledger, top_k=top_k)
            ctx = story_audit.build_compact_graph_context(
                updated_ledger,
                raw_text_chars=raw_chars,
            )
            self._send_json({
                "patch": patch,
                "merge_result": {
                    "added_character_ids": merge_result.get("added_character_ids", []),
                    "added_scene_ids": merge_result.get("added_scene_ids", []),
                    "added_node_ids": merge_result.get("added_node_ids", []),
                    "added_edge_ids": merge_result.get("added_edge_ids", []),
                    "id_remap": merge_result.get("id_remap", {}),
                },
                "ledger": updated_ledger,
                "audit": audit,
                "context": ctx,
                "context_stats": ctx.get("stats", {}),
            })
        except Exception as exc:
            self._send_json({"error": f"Paragraph extraction failed: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def _handle_merge_patch(self, body: Dict[str, Any]) -> None:
        try:
            ledger = _extract_ledger_from_body(body)
            patch = body.get("patch")
            if not isinstance(patch, dict):
                self._send_json({"error": "Missing patch object"}, HTTPStatus.BAD_REQUEST)
                return
            paragraph_id = str(body.get("paragraph_id") or "").strip()
            paragraph_index = int(body.get("paragraph_index") or 0)
            raw_chars = int(body.get("raw_text_chars") or 0)
            top_k = int(body.get("top_k", 12))

            merge_result = story_audit.merge_incremental_patch(
                ledger,
                patch,
                paragraph_id=paragraph_id,
                paragraph_index=paragraph_index,
                auto_position=True,
            )
            updated_ledger = merge_result["ledger"]
            audit = story_audit.audit_ledger(updated_ledger, top_k=top_k)
            ctx = story_audit.build_compact_graph_context(
                updated_ledger,
                raw_text_chars=raw_chars,
            )
            self._send_json({
                "merge_result": {
                    "added_character_ids": merge_result.get("added_character_ids", []),
                    "added_scene_ids": merge_result.get("added_scene_ids", []),
                    "added_node_ids": merge_result.get("added_node_ids", []),
                    "added_edge_ids": merge_result.get("added_edge_ids", []),
                    "id_remap": merge_result.get("id_remap", {}),
                },
                "ledger": updated_ledger,
                "audit": audit,
                "context": ctx,
                "context_stats": ctx.get("stats", {}),
            })
        except Exception as exc:
            self._send_json({"error": f"Patch merge failed: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def _handle_blueprint_extract(self, body: Dict[str, Any]) -> None:
        try:
            article_text = str(body.get("article_text") or "").strip()
            ledger = body.get("ledger")
            name = str(body.get("name") or "").strip()
            fmt = str(body.get("format") or "novel").strip() or "novel"
            genre = str(body.get("genre") or "").strip()
            source_work = str(body.get("source_work") or "").strip()
            description = str(body.get("description") or "").strip()
            tags = body.get("tags")
            if isinstance(tags, str):
                tags = [t.strip() for t in re.split(r"[,，]", tags) if t.strip()]
            elif not isinstance(tags, list):
                tags = []

            if article_text:
                bp = story_audit.extract_article_to_blueprint_offline(
                    article_text=article_text,
                    name=name or "自定义拆解模版",
                    fmt=fmt,
                    genre=genre,
                    source_work=source_work,
                    description=description,
                    tags=tags,
                )
            elif isinstance(ledger, dict):
                bp = story_audit.abstract_ledger_to_blueprint(
                    ledger=ledger,
                    name=name or f"{(ledger.get('meta') or {}).get('title') or '当前画布'}（骨架模版）",
                    description=description,
                    source_work=source_work or str((ledger.get("meta") or {}).get("title") or ""),
                    tags=tags,
                )
            else:
                self._send_json({"error": "Provide either article_text or ledger"}, HTTPStatus.BAD_REQUEST)
                return

            saved_id = None
            if body.get("save", True):
                saved_id = _save_blueprint_to_disk(bp)
                bp["id"] = saved_id
                bp["is_builtin"] = False

            self._send_json({"blueprint": bp, "saved_id": saved_id})
        except Exception as exc:
            self._send_json({"error": f"Blueprint extraction failed: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def _handle_blueprint_save(self, body: Dict[str, Any]) -> None:
        try:
            bp = body.get("blueprint") if isinstance(body.get("blueprint"), dict) else body
            if not isinstance(bp, dict) or not isinstance(bp.get("template_ledger"), dict):
                self._send_json({"error": "Blueprint JSON must contain a template_ledger object"}, HTTPStatus.BAD_REQUEST)
                return
            # Compute structure_dna if LLM omitted it
            tl = bp["template_ledger"]
            nodes = tl.get("nodes") or []
            if not bp.get("structure_dna"):
                bp["structure_dna"] = {
                    "scenes_count": len(tl.get("scenes") or []),
                    "nodes_count": len(nodes),
                    "edges_count": len(tl.get("edges") or []),
                    "foreshadows_count": sum(1 for n in nodes if isinstance(n, dict) and n.get("kind") == "Foreshadow"),
                    "claims_count": sum(1 for n in nodes if isinstance(n, dict) and n.get("kind") == "Claim"),
                    "rules_count": sum(1 for n in nodes if isinstance(n, dict) and n.get("kind") == "Rule"),
                    "questions_count": sum(1 for n in nodes if isinstance(n, dict) and n.get("kind") == "Question"),
                }
            saved_id = _save_blueprint_to_disk(bp)
            bp["id"] = saved_id
            bp["is_builtin"] = False
            self._send_json({"blueprint": bp, "saved_id": saved_id})
        except Exception as exc:
            self._send_json({"error": f"Blueprint save failed: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def _handle_blueprint_apply(self, body: Dict[str, Any]) -> None:
        try:
            bp = body.get("blueprint")
            if not isinstance(bp, dict):
                bp_id = str(body.get("blueprint_id") or "").strip()
                bp_path = _resolve_blueprint_path(bp_id)
                if bp_path is None or not bp_path.is_file():
                    self._send_json({"error": f"Blueprint not found: {bp_id}"}, HTTPStatus.NOT_FOUND)
                    return
                bp = json.loads(bp_path.read_text(encoding="utf-8"))

            bindings = body.get("bindings") if isinstance(body.get("bindings"), dict) else {}
            new_title = str(body.get("new_title") or "").strip()
            new_logline = str(body.get("new_logline") or "").strip()
            top_k = int(body.get("top_k", 12))

            instantiated = story_audit.instantiate_blueprint(
                bp,
                bindings=bindings,
                new_title=new_title,
                new_logline=new_logline,
            )
            audit = story_audit.audit_ledger(instantiated, top_k=top_k)
            ctx = story_audit.build_compact_graph_context(instantiated)
            self._send_json({
                "ledger": instantiated,
                "audit": audit,
                "context": ctx,
                "context_stats": ctx.get("stats", {}),
            })
        except Exception as exc:
            self._send_json({"error": f"Blueprint apply failed: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def _handle_generate_chapter_plan(self, body: Dict[str, Any]) -> None:
        try:
            ledger = _extract_ledger_from_body(body)
            scene_ids = body.get("scene_ids")
            if isinstance(scene_ids, list):
                scene_ids = [str(x).strip() for x in scene_ids if str(x).strip()] or None
            else:
                scene_ids = None
            style = str(body.get("style") or "novel").strip() or "novel"
            pov = str(body.get("pov") or "").strip()
            tone = str(body.get("tone") or "").strip()
            word_target = int(body.get("word_target") or 1500)

            plan = story_audit.build_chapter_outline_plan(
                ledger,
                scene_ids=scene_ids,
                style=style,
                pov=pov,
                tone=tone,
                word_target=word_target,
            )
            audit = story_audit.audit_ledger(ledger, top_k=10)
            audit_summary = {
                "stats": audit.get("stats", {}),
                "top_issues": (audit.get("focus_queue") or [])[:5],
            }
            self._send_json({
                "plan": plan,
                "audit_summary": audit_summary,
            })
        except Exception as exc:
            self._send_json({"error": f"Chapter plan generation failed: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def _handle_generate_prose_prompt(self, body: Dict[str, Any]) -> None:
        try:
            ledger = _extract_ledger_from_body(body)
            scene_id = body.get("scene_id")
            scene_id = str(scene_id).strip() if scene_id is not None and str(scene_id).strip() else None
            chapter_plan = body.get("chapter_plan") if isinstance(body.get("chapter_plan"), dict) else None
            style = str(body.get("style") or "novel").strip() or "novel"
            pov = str(body.get("pov") or "").strip()
            tone = str(body.get("tone") or "").strip()
            word_target = int(body.get("word_target") or 1500)
            previous_ending = str(body.get("previous_ending") or "")
            custom_beat_notes = str(body.get("custom_beat_notes") or "")
            include_offline_draft = bool(body.get("include_offline_draft", True))

            prompt_bundle = story_audit.build_prose_generation_prompt(
                ledger,
                scene_id=scene_id,
                chapter_plan=chapter_plan,
                style=style,
                pov=pov,
                tone=tone,
                word_target=word_target,
                previous_ending=previous_ending,
                custom_beat_notes=custom_beat_notes,
                include_offline_draft=include_offline_draft,
            )
            context_stats = prompt_bundle.get("context_stats")
            if not isinstance(context_stats, dict):
                focus_ids = [scene_id] if scene_id else None
                ctx = story_audit.build_compact_graph_context(ledger, focus_node_ids=focus_ids)
                context_stats = ctx.get("stats", {})
            self._send_json({
                "prompt_bundle": prompt_bundle,
                "context_stats": context_stats,
            })
        except Exception as exc:
            self._send_json({"error": f"Prose prompt generation failed: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def _handle_export_outline(self, body: Dict[str, Any]) -> None:
        try:
            ledger = _extract_ledger_from_body(body)
            md = story_audit.generate_outline_markdown(ledger)
            self._send_json({"markdown": md})
        except Exception as exc:
            self._send_json({"error": f"Outline export failed: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def _handle_export_report(self, body: Dict[str, Any]) -> None:
        try:
            ledger = _extract_ledger_from_body(body)
            top_k = int(body.get("top_k", 12))
            md = story_audit.generate_report_markdown(ledger, top_k=top_k)
            self._send_json({"markdown": md})
        except Exception as exc:
            self._send_json({"error": f"Report export failed: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def _handle_llm_proxy(self, body: Dict[str, Any]) -> None:
        """
        Stateless, CORS-free proxy to any user-supplied OpenAI-compatible /chat/completions endpoint.
        API key is accepted per-request in memory only and NEVER persisted on disk.
        """
        base_url = str(body.get("base_url") or "").strip().rstrip("/")
        api_key = str(body.get("api_key") or "").strip()
        payload = body.get("payload")

        if not base_url or not isinstance(payload, dict):
            self._send_json(
                {"error": "Missing required fields: base_url and payload"},
                HTTPStatus.BAD_REQUEST,
            )
            return

        parsed_url = urllib.parse.urlsplit(base_url)
        if parsed_url.scheme not in ("http", "https") or not parsed_url.netloc:
            self._send_json(
                {"error": "base_url must be a valid http:// or https:// URL"},
                HTTPStatus.BAD_REQUEST,
            )
            return

        endpoint = base_url if base_url.endswith("/chat/completions") else f"{base_url}/chat/completions"
        req_bytes = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": f"StoryLogicStudio/{SERVER_VERSION}",
        }
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"

        req = urllib.request.Request(endpoint, data=req_bytes, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                resp_bytes = resp.read()
                resp_status = resp.status
            try:
                resp_json = json.loads(resp_bytes.decode("utf-8"))
                self._send_json(resp_json, resp_status)
            except Exception:
                self._send_bytes(resp_bytes, "application/json; charset=utf-8", resp_status)
        except urllib.error.HTTPError as http_err:
            err_body = http_err.read().decode("utf-8", errors="replace")
            try:
                err_json = json.loads(err_body)
            except Exception:
                err_json = {"error": err_body or f"Upstream HTTP {http_err.code}"}
            self._send_json(err_json, http_err.code)
        except Exception as exc:
            self._send_json({"error": f"LLM proxy request failed: {exc}"}, HTTPStatus.BAD_GATEWAY)


def run_server(host: str = "127.0.0.1", port: int = 8765, open_browser: bool = False) -> None:
    server = ThreadingHTTPServer((host, port), StoryStudioHandler)
    url = f"http://{host}:{port}"
    print(f"Story Logic Studio WebUI v{SERVER_VERSION} running at {url}", flush=True)
    if open_browser:
        try:
            webbrowser.open(url)
        except Exception:
            pass
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Story Logic Studio WebUI server...", flush=True)
    finally:
        server.server_close()


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Story Logic Studio local WebUI server")
    parser.add_argument("--host", default="127.0.0.1", help="Bind host (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8765, help="Bind port (default: 8765)")
    parser.add_argument("--open", action="store_true", help="Open WebUI in default browser on startup")
    args = parser.parse_args(argv)
    run_server(host=args.host, port=args.port, open_browser=args.open)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
