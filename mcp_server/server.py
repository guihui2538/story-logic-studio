"""
Story Logic Studio — Production Zero-Dependency MCP Server (JSON-RPC 2.0 over stdio).

Python 3.10+ stdlib only (ZERO third-party dependencies).
Launch:
    uv run python mcp_server/server.py
    python mcp_server/server.py

Protocol:
  - Accepts BOTH standard MCP newline-delimited JSON-RPC (NDJSON) AND
    Content-Length framed JSON-RPC messages on stdin (UTF-8 binary).
  - Emits clean UTF-8 newline-delimited JSON-RPC responses on stdout.
  - All diagnostics go strictly to stderr (never pollutes stdout).
  - Exposes 14 Tools, static + dynamic Resources, and 6 reusable Prompts.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from engine import story_audit  # noqa: E402

SERVER_NAME = "story-logic-studio"
SERVER_VERSION = "2.0.0"
DEFAULT_PROTOCOL_VERSION = "2024-11-05"
SUPPORTED_PROTOCOL_VERSIONS = {
    "2024-11-05",
    "2025-03-26",
    "2025-06-18",
}

REFERENCES_DIR = PROJECT_ROOT / "references"
CORPORA_DIR = REFERENCES_DIR / "corpora"
ASSETS_DIR = PROJECT_ROOT / "assets"
EXAMPLES_DIR = ASSETS_DIR / "examples"
BLUEPRINTS_DIR = ASSETS_DIR / "blueprints"

_SAFE_SLUG_RE = re.compile(r"^[a-zA-Z0-9_-]{1,64}$")

STATIC_RESOURCES: List[Dict[str, Any]] = [
    {
        "uri": "story://schema/ledger-v2",
        "name": "Story Logic Ledger v2.0 Schema",
        "description": "Unified story_ledger.json v2.0 schema, Dung pure-attack auto-reduction, Focus Queue priority table, Blueprint v1.0 & CLI reference.",
        "mimeType": "text/markdown",
        "path": REFERENCES_DIR / "ledger-schema.md",
        "alias": "ledger-schema",
        "group": "protocols",
    },
    {
        "uri": "story://corpora/webnovel_patterns",
        "name": "Web Novel Craft & Logic Patterns Corpus",
        "description": "Chinese web novel patterns (Qidian/Fanqie/Jinjiang): Golden 3 Chapters, payoff loops, 5 genre failure modes, Swanson callbacks, and Three-Sieve checklist.",
        "mimeType": "text/markdown",
        "path": CORPORA_DIR / "webnovel_patterns.md",
        "alias": "webnovel_patterns",
        "group": "corpora",
    },
    {
        "uri": "story://corpora/screenplay_and_shortdrama",
        "name": "Screenplay, Vertical Short-Drama & Jubensha Corpus",
        "description": "3-Act / Save-the-Cat 15-beat mapping, 60-100 ep vertical short-drama pacing & Ep 10-15 paywall hooks, Jubensha multi-POV epistemic matrices, and blunder cases.",
        "mimeType": "text/markdown",
        "path": CORPORA_DIR / "screenplay_and_shortdrama.md",
        "alias": "screenplay_and_shortdrama",
        "group": "corpora",
    },
    {
        "uri": "story://corpora/mystery_tricks_and_reversals",
        "name": "Mystery Tricks, Reversals & Fair-Play Corpus",
        "description": "6 impossibility categories, 21 verified classic works, physics/psychology trick mechanisms, reversal designs, innovation matrix, and Designer vs. Detective rubric.",
        "mimeType": "text/markdown",
        "path": CORPORA_DIR / "mystery_tricks_and_reversals.md",
        "alias": "mystery_tricks_and_reversals",
        "group": "corpora",
    },
    {
        "uri": "story://corpora/literature_foundations",
        "name": "Academic & Narratology Literature Foundations",
        "description": "23 verified academic papers with DOIs (Dung, Swanson, Johnson-Laird, Kintsch, Poole, Kschischang, Russell & Wefald, etc.) + 8 narratology/fair-play classics.",
        "mimeType": "text/markdown",
        "path": CORPORA_DIR / "literature_foundations.md",
        "alias": "literature_foundations",
        "group": "corpora",
    },
    {
        "uri": "story://protocols/audit-rules",
        "name": "Story Audit Rules & Repair Protocol",
        "description": "Operational rubric for Sieve 1/2/3, epistemic leaks, spatiotemporal checks, red-herring vs. unpaid foreshadowing, and multi-option repair dialogs.",
        "mimeType": "text/markdown",
        "path": REFERENCES_DIR / "audit-rules.md",
        "alias": "audit-rules",
        "group": "protocols",
    },
    {
        "uri": "story://protocols/extraction-guide",
        "name": "Text-to-Ledger Reverse Extraction Guide",
        "description": "Chunked Map-Reduce protocol for extracting 5-slot scenes, Fact/Claim provenance, and explicit Gap markers from novels, scripts, and short dramas.",
        "mimeType": "text/markdown",
        "path": REFERENCES_DIR / "extraction-guide.md",
        "alias": "extraction-guide",
        "group": "protocols",
    },
    {
        "uri": "story://protocols/adversarial-review",
        "name": "Dual-Agent Adversarial Review Protocol",
        "description": "Designer vs. Detective Mode A (flaw-hunting) and Mode B (blind deduction without hidden answer) + 5-dimension 50-point evaluation rubric.",
        "mimeType": "text/markdown",
        "path": REFERENCES_DIR / "adversarial-review.md",
        "alias": "adversarial-review",
        "group": "protocols",
    },
]


# ---------------------------------------------------------------------------
# Helpers: Safe Paths, Slugs, Ledger & Blueprint Loaders
# ---------------------------------------------------------------------------

def _log_err(msg: str) -> None:
    try:
        sys.stderr.write(f"[story-logic-studio-mcp] {msg}\n")
        sys.stderr.flush()
    except Exception:
        pass


def _validate_slug(slug: str, label: str = "id") -> str:
    s = str(slug or "").strip()
    if not _SAFE_SLUG_RE.fullmatch(s):
        raise ValueError(
            f"Invalid {label} '{s}': must match ^[a-zA-Z0-9_-]{{1,64}}$ (no path separators or '..')."
        )
    return s


def _resolve_readable_file(path_str: str) -> Path:
    raw = str(path_str or "").strip()
    if not raw:
        raise ValueError("Empty file path.")
    p = Path(raw)
    if p.is_file():
        return p.resolve()
    rel = PROJECT_ROOT / raw
    if rel.is_file():
        return rel.resolve()
    # Allow passing an example stem directly (e.g. "example_mystery_novel")
    if _SAFE_SLUG_RE.fullmatch(raw):
        cand = EXAMPLES_DIR / f"{raw}.json"
        if cand.is_file():
            return cand.resolve()
    raise FileNotFoundError(f"File not found: '{raw}'")


def _resolve_output_path(path_str: str) -> Path:
    raw = str(path_str or "").strip()
    if not raw:
        raise ValueError("Empty output path.")
    p = Path(raw)
    if not p.is_absolute():
        p = PROJECT_ROOT / p
    return p.resolve()


def _resolve_ledger_arg(args: Dict[str, Any]) -> Tuple[Dict[str, Any], Optional[Path]]:
    inline = args.get("ledger")
    path_arg = args.get("ledger_path")
    if isinstance(inline, dict):
        return inline, (_resolve_output_path(path_arg) if path_arg else None)
    if path_arg:
        resolved = _resolve_readable_file(str(path_arg))
        return story_audit.load_ledger(resolved), resolved
    raise ValueError("Provide either 'ledger' (inline story_ledger JSON object) or 'ledger_path' (file path or example id).")


def _first_md_heading(path: Path) -> str:
    try:
        with path.open("r", encoding="utf-8") as f:
            for line in f:
                s = line.strip()
                if s.startswith("#"):
                    return s.lstrip("#").strip()
    except Exception:
        pass
    return path.stem


def _scan_blueprints(fmt_filter: Optional[str] = None) -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = []
    if not BLUEPRINTS_DIR.is_dir():
        return items
    for fp in sorted(BLUEPRINTS_DIR.glob("*.json")):
        try:
            data = story_audit.load_ledger(fp)
        except Exception:
            continue
        bp_fmt = str(data.get("format") or "novel")
        if fmt_filter and bp_fmt != fmt_filter:
            continue
        bp_id = str(data.get("id") or fp.stem)
        items.append({
            "id": bp_id,
            "filename": fp.name,
            "uri": f"story://blueprints/{bp_id}",
            "name": str(data.get("name") or bp_id),
            "format": bp_fmt,
            "genre": str(data.get("genre") or ""),
            "source_work": str(data.get("source_work") or ""),
            "description": str(data.get("description") or ""),
            "tags": list(data.get("tags") or []),
            "is_builtin": bool(data.get("is_builtin", False)),
            "created_at": str(data.get("created_at") or ""),
            "slots": data.get("slots") or {"roles": [], "locations": [], "props": []},
            "structure_dna": data.get("structure_dna") or {},
        })
    items.sort(key=lambda x: (1 if x["is_builtin"] else 0, x["id"]))
    return items


def _scan_examples() -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = []
    if not EXAMPLES_DIR.is_dir():
        return items
    for fp in sorted(EXAMPLES_DIR.glob("*.json")):
        try:
            data = story_audit.load_ledger(fp)
        except Exception:
            continue
        meta = data.get("meta") if isinstance(data.get("meta"), dict) else {}
        ex_id = fp.stem
        items.append({
            "id": ex_id,
            "filename": fp.name,
            "path": f"assets/examples/{fp.name}",
            "uri": f"story://examples/{ex_id}",
            "title": str(meta.get("title") or ex_id),
            "format": str(meta.get("format") or "novel"),
            "genre": str(meta.get("genre") or ""),
            "description": str(meta.get("description") or meta.get("logline") or ""),
            "is_tutorial": ex_id == "example_quickstart_tutorial",
        })
    items.sort(key=lambda x: (0 if x["is_tutorial"] else 1, x["id"]))
    return items


def _load_blueprint_by_id(bp_id: str) -> Tuple[Dict[str, Any], Path]:
    slug = _validate_slug(bp_id, "blueprint_id")
    fp = (BLUEPRINTS_DIR / f"{slug}.json").resolve()
    if fp.parent != BLUEPRINTS_DIR.resolve() or not fp.is_file():
        raise FileNotFoundError(f"Blueprint not found: '{slug}'")
    return story_audit.load_ledger(fp), fp


# ---------------------------------------------------------------------------
# 14 MCP Tool Definitions & Handlers
# ---------------------------------------------------------------------------

def _tool_validate_ledger(args: Dict[str, Any]) -> str:
    ledger, _ = _resolve_ledger_arg(args)
    res = story_audit.validate_ledger(ledger)
    return json.dumps(res, ensure_ascii=False, indent=2)


def _tool_audit_ledger(args: Dict[str, Any]) -> str:
    ledger, _ = _resolve_ledger_arg(args)
    top_k = max(1, min(50, int(args.get("top_k", 5))))
    bridge_limit = max(0, min(50, int(args.get("bridge_limit", 10))))
    res = story_audit.audit_ledger(ledger, top_k=top_k, bridge_limit=bridge_limit)
    return json.dumps(res, ensure_ascii=False, indent=2)


def _tool_get_compact_context(args: Dict[str, Any]) -> str:
    ledger, _ = _resolve_ledger_arg(args)
    focus = args.get("focus_node_ids")
    if focus is not None and not isinstance(focus, list):
        raise ValueError("'focus_node_ids' must be a list of strings.")
    raw_chars = max(0, int(args.get("raw_text_chars", 0)))
    res = story_audit.build_compact_graph_context(
        ledger,
        focus_node_ids=[str(x) for x in focus] if focus else None,
        raw_text_chars=raw_chars,
    )
    return json.dumps(res, ensure_ascii=False, indent=2)


def _tool_sync_paragraph(args: Dict[str, Any]) -> str:
    ledger, resolved_in_path = _resolve_ledger_arg(args)
    paragraph_id = str(args.get("paragraph_id") or "P01").strip() or "P01"
    paragraph_index = int(args.get("paragraph_index", 0))
    auto_position = bool(args.get("auto_position", True))
    scene_id = args.get("scene_id")
    top_k = max(1, min(30, int(args.get("top_k", 5))))

    patch_arg = args.get("patch")
    paragraph_text = args.get("paragraph_text")
    extraction_mode = "agent_patch"
    if isinstance(patch_arg, dict):
        actual_patch = patch_arg
    elif isinstance(paragraph_text, str) and paragraph_text.strip():
        extraction_mode = "offline_heuristic"
        actual_patch = story_audit.extract_paragraph_offline(
            ledger,
            paragraph_text,
            paragraph_id=paragraph_id,
            scene_id=str(scene_id) if scene_id else None,
        )
    else:
        raise ValueError("Provide either 'paragraph_text' (non-empty string) or 'patch' (incremental JSON object).")

    merge_res = story_audit.merge_incremental_patch(
        ledger,
        actual_patch,
        paragraph_id=paragraph_id,
        paragraph_index=paragraph_index,
        auto_position=auto_position,
    )
    updated_ledger = merge_res["ledger"]

    saved_path_str: Optional[str] = None
    save_to = args.get("save_to_path")
    save_back = bool(args.get("save_back", False))
    target_save_path: Optional[Path] = None
    if save_to:
        target_save_path = _resolve_output_path(str(save_to))
    elif save_back and resolved_in_path is not None:
        target_save_path = resolved_in_path

    if target_save_path is not None:
        target_save_path.parent.mkdir(parents=True, exist_ok=True)
        target_save_path.write_text(
            json.dumps(updated_ledger, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        saved_path_str = str(target_save_path)

    audit = story_audit.audit_ledger(updated_ledger, top_k=top_k)
    ctx_stats = story_audit.build_compact_graph_context(updated_ledger)["stats"]

    payload = {
        "mode": extraction_mode,
        "paragraph_id": paragraph_id,
        "saved_path": saved_path_str,
        "merge_summary": {
            "added_character_ids": merge_res["added_character_ids"],
            "added_scene_ids": merge_res["added_scene_ids"],
            "added_node_ids": merge_res["added_node_ids"],
            "added_edge_ids": merge_res["added_edge_ids"],
            "id_remap": merge_res["id_remap"],
        },
        "audit_stats": audit["stats"],
        "focus_queue": audit["focus_queue"],
        "context_stats": ctx_stats,
        "ledger": updated_ledger,
    }
    return json.dumps(payload, ensure_ascii=False, indent=2)


def _tool_discover_bridges(args: Dict[str, Any]) -> str:
    ledger, _ = _resolve_ledger_arg(args)
    limit = max(1, min(50, int(args.get("limit", 10))))
    bridges = story_audit.discover_bridges(ledger, limit=limit)
    return json.dumps({"count": len(bridges), "bridges": bridges}, ensure_ascii=False, indent=2)


def _tool_generate_outline(args: Dict[str, Any]) -> str:
    ledger, _ = _resolve_ledger_arg(args)
    md = story_audit.generate_outline_markdown(ledger)
    out_path = args.get("out_path")
    if out_path:
        dest = _resolve_output_path(str(out_path))
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(md, encoding="utf-8")
        return f"<!-- Saved reverse outline to: {dest} -->\n\n{md}"
    return md


def _tool_generate_audit_report(args: Dict[str, Any]) -> str:
    ledger, _ = _resolve_ledger_arg(args)
    top_k = max(1, min(50, int(args.get("top_k", 10))))
    md = story_audit.generate_report_markdown(ledger, top_k=top_k)
    out_path = args.get("out_path")
    if out_path:
        dest = _resolve_output_path(str(out_path))
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(md, encoding="utf-8")
        return f"<!-- Saved audit report to: {dest} -->\n\n{md}"
    return md


def _tool_list_blueprints(args: Dict[str, Any]) -> str:
    fmt = args.get("format")
    if fmt and str(fmt) not in story_audit.VALID_FORMATS:
        raise ValueError(f"Invalid format '{fmt}'. Valid: {sorted(story_audit.VALID_FORMATS)}")
    bps = _scan_blueprints(fmt_filter=str(fmt) if fmt else None)
    return json.dumps({"count": len(bps), "blueprints": bps}, ensure_ascii=False, indent=2)


def _tool_extract_blueprint(args: Dict[str, Any]) -> str:
    name = str(args.get("name") or "").strip()
    fmt = str(args.get("format") or "novel").strip()
    genre = str(args.get("genre") or "").strip()
    source_work = str(args.get("source_work") or "").strip()
    description = str(args.get("description") or "").strip()
    tags_raw = args.get("tags")
    tags = [str(t).strip() for t in tags_raw if str(t).strip()] if isinstance(tags_raw, list) else None
    custom_bp_id = str(args.get("blueprint_id") or "").strip()
    save_flag = bool(args.get("save", False))

    article_text = args.get("article_text")
    if isinstance(article_text, str) and article_text.strip():
        bp = story_audit.extract_article_to_blueprint_offline(
            article_text=article_text,
            name=name,
            fmt=fmt,
            genre=genre,
            source_work=source_work,
            description=description,
            tags=tags,
        )
    else:
        ledger, _ = _resolve_ledger_arg(args)
        bp = story_audit.abstract_ledger_to_blueprint(
            ledger=ledger,
            name=name,
            description=description,
            source_work=source_work,
            tags=tags,
            blueprint_id=custom_bp_id,
            is_builtin=False,
        )

    if custom_bp_id:
        slug = _validate_slug(custom_bp_id, "blueprint_id")
        bp["id"] = slug
    else:
        slug = _validate_slug(str(bp.get("id") or "bp_custom"), "blueprint_id")
        bp["id"] = slug

    bp["is_builtin"] = False
    saved_path_str: Optional[str] = None
    if save_flag:
        BLUEPRINTS_DIR.mkdir(parents=True, exist_ok=True)
        dest = (BLUEPRINTS_DIR / f"{slug}.json").resolve()
        if dest.parent != BLUEPRINTS_DIR.resolve():
            raise ValueError("Invalid blueprint destination path.")
        if dest.is_file():
            existing = story_audit.load_ledger(dest)
            if existing.get("is_builtin"):
                raise ValueError(f"Cannot overwrite built-in blueprint '{slug}'. Choose another blueprint_id.")
        dest.write_text(json.dumps(bp, ensure_ascii=False, indent=2), encoding="utf-8")
        saved_path_str = str(dest)

    return json.dumps(
        {
            "saved": save_flag,
            "saved_id": slug if save_flag else None,
            "saved_path": saved_path_str,
            "blueprint": bp,
        },
        ensure_ascii=False,
        indent=2,
    )


def _tool_apply_blueprint(args: Dict[str, Any]) -> str:
    bp_inline = args.get("blueprint")
    bp_id = args.get("blueprint_id")
    bp_path = args.get("blueprint_path")

    if isinstance(bp_inline, dict):
        bp = bp_inline
    elif bp_id:
        bp, _ = _load_blueprint_by_id(str(bp_id))
    elif bp_path:
        resolved = _resolve_readable_file(str(bp_path))
        bp = story_audit.load_ledger(resolved)
    else:
        raise ValueError("Provide 'blueprint_id', 'blueprint_path', or inline 'blueprint' object.")

    bindings = args.get("bindings")
    if bindings is not None and not isinstance(bindings, dict):
        raise ValueError("'bindings' must be an object mapping slot keys (e.g. ROLE_1) to strings.")

    new_title = str(args.get("new_title") or "")
    new_logline = str(args.get("new_logline") or "")
    instantiated = story_audit.instantiate_blueprint(
        bp,
        bindings={str(k): str(v) for k, v in (bindings or {}).items()},
        new_title=new_title,
        new_logline=new_logline,
    )

    saved_path_str: Optional[str] = None
    out_path = args.get("out_path")
    if out_path:
        dest = _resolve_output_path(str(out_path))
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(json.dumps(instantiated, ensure_ascii=False, indent=2), encoding="utf-8")
        saved_path_str = str(dest)

    val = story_audit.validate_ledger(instantiated)
    run_audit = bool(args.get("run_audit", True))
    audit = story_audit.audit_ledger(instantiated, top_k=5) if run_audit else None

    return json.dumps(
        {
            "saved_path": saved_path_str,
            "validation": val,
            "audit_stats": audit["stats"] if audit else None,
            "focus_queue": audit["focus_queue"] if audit else [],
            "ledger": instantiated,
        },
        ensure_ascii=False,
        indent=2,
    )


def _tool_list_corpora(args: Dict[str, Any]) -> str:
    corpora: List[Dict[str, Any]] = []
    protocols: List[Dict[str, Any]] = []
    for res in STATIC_RESOURCES:
        fp: Path = res["path"]
        entry = {
            "id": res["alias"],
            "uri": res["uri"],
            "name": res["name"],
            "filename": fp.name,
            "heading": _first_md_heading(fp) if fp.is_file() else res["name"],
            "description": res["description"],
            "exists": fp.is_file(),
            "size_bytes": fp.stat().st_size if fp.is_file() else 0,
        }
        if res["group"] == "corpora":
            corpora.append(entry)
        else:
            protocols.append(entry)

    examples = _scan_examples()
    return json.dumps(
        {
            "corpora": corpora,
            "protocols": protocols,
            "examples": examples,
        },
        ensure_ascii=False,
        indent=2,
    )


def _read_named_resource_text(name_or_uri: str) -> Tuple[str, str, str]:
    """Resolve a static resource, blueprint, or example by alias, filename stem, or story:// URI."""
    key = str(name_or_uri or "").strip()
    if not key:
        raise ValueError("Missing required 'name' (corpus/protocol/example id or story:// URI).")

    # Check static schema / corpora / protocols
    for res in STATIC_RESOURCES:
        fp: Path = res["path"]
        if key in (res["uri"], res["alias"], fp.name, fp.stem):
            if not fp.is_file():
                raise FileNotFoundError(f"Resource file missing on disk: {fp.name}")
            return res["uri"], res["mimeType"], fp.read_text(encoding="utf-8")

    # Dynamic blueprints: story://blueprints/<id> or bp_*
    if key.startswith("story://blueprints/"):
        bp_id = key.split("story://blueprints/", 1)[1]
        _, fp = _load_blueprint_by_id(bp_id)
        return f"story://blueprints/{_validate_slug(bp_id)}", "application/json", fp.read_text(encoding="utf-8")

    # Dynamic examples: story://examples/<id> or example_*
    if key.startswith("story://examples/"):
        ex_id = _validate_slug(key.split("story://examples/", 1)[1], "example_id")
        fp = (EXAMPLES_DIR / f"{ex_id}.json").resolve()
        if fp.parent != EXAMPLES_DIR.resolve() or not fp.is_file():
            raise FileNotFoundError(f"Example not found: '{ex_id}'")
        return f"story://examples/{ex_id}", "application/json", fp.read_text(encoding="utf-8")

    if _SAFE_SLUG_RE.fullmatch(key):
        ex_fp = (EXAMPLES_DIR / f"{key}.json").resolve()
        if ex_fp.parent == EXAMPLES_DIR.resolve() and ex_fp.is_file():
            return f"story://examples/{key}", "application/json", ex_fp.read_text(encoding="utf-8")
        bp_fp = (BLUEPRINTS_DIR / f"{key}.json").resolve()
        if bp_fp.parent == BLUEPRINTS_DIR.resolve() and bp_fp.is_file():
            return f"story://blueprints/{key}", "application/json", bp_fp.read_text(encoding="utf-8")

    valid_names = [r["alias"] for r in STATIC_RESOURCES] + [e["id"] for e in _scan_examples()]
    raise ValueError(f"Unknown corpus/resource '{key}'. Available: {valid_names}")


def _tool_read_corpus(args: Dict[str, Any]) -> str:
    name = str(args.get("name") or "").strip()
    uri, mime, text = _read_named_resource_text(name)
    max_chars = int(args.get("max_chars", 0))
    if max_chars > 0 and len(text) > max_chars:
        text = text[:max_chars] + f"\n\n... [truncated at {max_chars} chars of {len(text)} total; omit max_chars to read full content]"
    return f"<!-- Resource: {uri} ({mime}) -->\n\n{text}"


def _tool_generate_chapter_plan(args: Dict[str, Any]) -> str:
    ledger, _ = _resolve_ledger_arg(args)
    scene_ids = args.get("scene_ids")
    if scene_ids is not None and not isinstance(scene_ids, list):
        raise ValueError("'scene_ids' must be a list of scene ID strings.")
    style = str(args.get("style") or "novel").strip()
    pov = str(args.get("pov") or "").strip()
    tone = str(args.get("tone") or "").strip()
    word_target = int(args.get("word_target", 1500))

    plan = story_audit.build_chapter_outline_plan(
        ledger,
        scene_ids=[str(s) for s in scene_ids] if scene_ids else None,
        style=style,
        pov=pov,
        tone=tone,
        word_target=word_target,
    )

    saved_path_str: Optional[str] = None
    out_path = args.get("out_path")
    if out_path:
        dest = _resolve_output_path(str(out_path))
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(plan["full_outline_markdown"], encoding="utf-8")
        saved_path_str = str(dest)

    return json.dumps(
        {
            "saved_path": saved_path_str,
            "plan": plan,
        },
        ensure_ascii=False,
        indent=2,
    )


def _tool_build_prose_prompt(args: Dict[str, Any]) -> str:
    ledger, _ = _resolve_ledger_arg(args)
    scene_id = args.get("scene_id")
    style = str(args.get("style") or "novel").strip()
    pov = str(args.get("pov") or "").strip()
    tone = str(args.get("tone") or "").strip()
    word_target = int(args.get("word_target", 1500))
    previous_ending = str(args.get("previous_ending") or "")
    custom_beat_notes = str(args.get("custom_beat_notes") or "")
    include_offline_draft = bool(args.get("include_offline_draft", True))

    bundle = story_audit.build_prose_generation_prompt(
        ledger,
        scene_id=str(scene_id).strip() if scene_id else None,
        style=style,
        pov=pov,
        tone=tone,
        word_target=word_target,
        previous_ending=previous_ending,
        custom_beat_notes=custom_beat_notes,
        include_offline_draft=include_offline_draft,
    )

    saved_path_str: Optional[str] = None
    out_path = args.get("out_path")
    if out_path:
        dest = _resolve_output_path(str(out_path))
        dest.parent.mkdir(parents=True, exist_ok=True)
        content = bundle["combined_prompt"]
        if bundle.get("offline_draft_markdown"):
            content += "\n\n=== OFFLINE DRAFT PREVIEW ===\n\n" + bundle["offline_draft_markdown"]
        dest.write_text(content, encoding="utf-8")
        saved_path_str = str(dest)

    return json.dumps(
        {
            "saved_path": saved_path_str,
            "prompt_bundle": bundle,
        },
        ensure_ascii=False,
        indent=2,
    )


TOOLS_REGISTRY: List[Tuple[Dict[str, Any], Callable[[Dict[str, Any]], str]]] = [
    (
        {
            "name": "story_validate_ledger",
            "description": "Validate a story_ledger.json v2.0 file or inline JSON object against the Story Logic Studio schema (node/edge enums, scene refs, character refs, rule premises, factor_model).",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "ledger_path": {"type": "string", "description": "Path to story_ledger.json (absolute, project-relative, or built-in example id like 'example_mystery_novel')."},
                    "ledger": {"type": "object", "description": "Inline story_ledger.json v2.0 object."},
                },
            },
        },
        _tool_validate_ledger,
    ),
    (
        {
            "name": "story_audit_ledger",
            "description": "Run the full zero-dependency 5-structure Story Logic audit: Dung Grounded & Preferred fixed points (auto-reduced from intuitive edges + Claim P_honest), 5-slot Epistemic Leak & Spatiotemporal checks, Sieve 2 unpaid foreshadows/islands/keystones (with set-union provenance), Sieve 3 Deus-Ex-Machina/OOC & exact FactorGraph leave-one-out Delta log-odds, Swanson ABC bridges, and Max-Heap Top-K Focus Queue.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "ledger_path": {"type": "string", "description": "Path to story_ledger.json or built-in example id."},
                    "ledger": {"type": "object", "description": "Inline story_ledger.json v2.0 object."},
                    "top_k": {"type": "integer", "default": 5, "minimum": 1, "maximum": 50, "description": "Number of highest-priority repair issues in focus_queue."},
                    "bridge_limit": {"type": "integer", "default": 10, "minimum": 0, "maximum": 50, "description": "Maximum Swanson ABC cross-scene bridge suggestions."},
                },
            },
        },
        _tool_audit_ledger,
    ),
    (
        {
            "name": "story_get_compact_context",
            "description": "Generate an ultra-compact node-only graph digest (no full prose!) saving 85%-98% context tokens when continuing long novels/scripts. Optionally narrows to 1-hop neighborhood around focus_node_ids while keeping active questions & unpaid foreshadows.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "ledger_path": {"type": "string", "description": "Path to story_ledger.json or built-in example id."},
                    "ledger": {"type": "object", "description": "Inline story_ledger.json v2.0 object."},
                    "focus_node_ids": {"type": "array", "items": {"type": "string"}, "description": "Optional node/scene IDs to narrow context to their 1-hop neighborhood."},
                    "raw_text_chars": {"type": "integer", "default": 0, "minimum": 0, "description": "Optional total manuscript character count to calculate concrete saved_tokens & saved_pct."},
                },
            },
        },
        _tool_get_compact_context,
    ),
    (
        {
            "name": "story_sync_paragraph",
            "description": "Incremental Write-to-Graph sync: extract a newly written paragraph deterministically offline (paragraph_text) OR merge an Agent-supplied incremental JSON patch (patch) into a ledger without scrambling existing canvas layout, remapping colliding new IDs while keeping existing-node edge references intact, optionally saving back to disk, and immediately running live audit.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "ledger_path": {"type": "string", "description": "Path to existing story_ledger.json."},
                    "ledger": {"type": "object", "description": "Inline story_ledger.json v2.0 object."},
                    "paragraph_text": {"type": "string", "description": "Newly written prose/script paragraph to extract deterministically offline."},
                    "patch": {"type": "object", "description": "Incremental JSON patch {characters?, scenes?, nodes?, edges?} produced by the Agent."},
                    "paragraph_id": {"type": "string", "default": "P01", "description": "Origin paragraph tag (e.g. 'P01', 'ch04_p02')."},
                    "paragraph_index": {"type": "integer", "default": 0},
                    "scene_id": {"type": "string", "description": "Optional active scene ID for offline extraction."},
                    "auto_position": {"type": "boolean", "default": True, "description": "Auto-place newly added cards cleanly to the right without moving existing nodes."},
                    "save_to_path": {"type": "string", "description": "Optional file path to persist the updated story_ledger.json."},
                    "save_back": {"type": "boolean", "default": False, "description": "If true and ledger_path was given, overwrite ledger_path with updated ledger."},
                    "top_k": {"type": "integer", "default": 5, "minimum": 1, "maximum": 30},
                },
            },
        },
        _tool_sync_paragraph,
    ),
    (
        {
            "name": "story_discover_bridges",
            "description": "Run Swanson ABC cross-scene shared-anchor bridge discovery to find unlinked pairs of nodes across distinct scenes with high foreshadowing or callback payoff potential.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "ledger_path": {"type": "string", "description": "Path to story_ledger.json or built-in example id."},
                    "ledger": {"type": "object", "description": "Inline story_ledger.json v2.0 object."},
                    "limit": {"type": "integer", "default": 10, "minimum": 1, "maximum": 50},
                },
            },
        },
        _tool_discover_bridges,
    ),
    (
        {
            "name": "story_generate_outline",
            "description": "Generate a clean Markdown Reverse Outline from a ledger (character cognitive boundaries, 5-slot scene timeline, epistemic evolution table, foreshadowing payoff matrix, undermined claims).",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "ledger_path": {"type": "string", "description": "Path to story_ledger.json or built-in example id."},
                    "ledger": {"type": "object", "description": "Inline story_ledger.json v2.0 object."},
                    "out_path": {"type": "string", "description": "Optional file path to save the generated Markdown outline."},
                },
            },
        },
        _tool_generate_outline,
    ),
    (
        {
            "name": "story_generate_audit_report",
            "description": "Generate a full structured Markdown Logic Audit Report (KPI summary, Top-K prioritized Focus Queue with repair options, Dung Preferred extensions, Keystone leverage, FactorGraph Delta log-odds table, Swanson bridges).",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "ledger_path": {"type": "string", "description": "Path to story_ledger.json or built-in example id."},
                    "ledger": {"type": "object", "description": "Inline story_ledger.json v2.0 object."},
                    "top_k": {"type": "integer", "default": 10, "minimum": 1, "maximum": 50},
                    "out_path": {"type": "string", "description": "Optional file path to save the generated Markdown audit report."},
                },
            },
        },
        _tool_generate_audit_report,
    ),
    (
        {
            "name": "story_list_blueprints",
            "description": "List all saved & built-in Entity-Invariant Story Blueprints in assets/blueprints/ with their role/location/prop slots and structural DNA counts.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "format": {"type": "string", "enum": ["novel", "screenplay", "short_drama", "mystery_script"], "description": "Optional format filter."},
                },
            },
        },
        _tool_list_blueprints,
    ),
    (
        {
            "name": "story_extract_blueprint",
            "description": "Deconstruct an existing ledger OR raw article_text into a reusable parameterized Blueprint v1.0 ({{ROLE_1}}, {{LOC_1}}, {{PROP_1}}), optionally saving it into assets/blueprints/<slug>.json for future reuse.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "ledger_path": {"type": "string", "description": "Source story_ledger.json path (if extracting from ledger)."},
                    "ledger": {"type": "object", "description": "Inline source ledger (if extracting from ledger)."},
                    "article_text": {"type": "string", "description": "Raw article/chapter/script text to deconstruct offline into a reusable blueprint."},
                    "name": {"type": "string", "description": "Human-readable blueprint title."},
                    "format": {"type": "string", "enum": ["novel", "screenplay", "short_drama", "mystery_script"], "default": "novel"},
                    "genre": {"type": "string", "description": "Genre label."},
                    "source_work": {"type": "string", "description": "Source work attribution."},
                    "description": {"type": "string", "description": "Short description of the structural skeleton."},
                    "tags": {"type": "array", "items": {"type": "string"}},
                    "blueprint_id": {"type": "string", "description": "Optional safe slug ID (^[a-zA-Z0-9_-]{1,64}$)."},
                    "save": {"type": "boolean", "default": False, "description": "If true, persist blueprint JSON to assets/blueprints/<id>.json."},
                },
            },
        },
        _tool_extract_blueprint,
    ),
    (
        {
            "name": "story_apply_blueprint",
            "description": "Instantiate a saved or built-in Blueprint v1.0 with custom ROLE/LOC/PROP slot bindings, new_title, and new_logline into a fresh schema-valid story_ledger.json v2.0 (optionally saving to out_path and running initial audit).",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "blueprint_id": {"type": "string", "description": "Blueprint slug ID from story_list_blueprints (e.g. 'bp_mystery_alibi_reversal')."},
                    "blueprint_path": {"type": "string", "description": "Path to a blueprint JSON file."},
                    "blueprint": {"type": "object", "description": "Inline Blueprint v1.0 JSON object."},
                    "bindings": {"type": "object", "additionalProperties": {"type": "string"}, "description": "Map of slot keys to custom values, e.g. {'ROLE_1': '林雾', 'LOC_1': '孤岛灯塔'}."},
                    "new_title": {"type": "string", "description": "Title of the new story."},
                    "new_logline": {"type": "string", "description": "Optional custom logline."},
                    "out_path": {"type": "string", "description": "Optional path to write the instantiated story_ledger.json."},
                    "run_audit": {"type": "boolean", "default": True},
                },
            },
        },
        _tool_apply_blueprint,
    ),
    (
        {
            "name": "story_list_corpora",
            "description": "List all 4 narrative craft & theory corpora in references/corpora/, 4 operational protocols in references/, and 4 built-in example ledgers in assets/examples/.",
            "inputSchema": {
                "type": "object",
                "properties": {},
            },
        },
        _tool_list_corpora,
    ),
    (
        {
            "name": "story_read_corpus",
            "description": "Read any Story Logic Studio corpus (webnovel_patterns, screenplay_and_shortdrama, mystery_tricks_and_reversals, literature_foundations), protocol (ledger-schema, audit-rules, extraction-guide, adversarial-review), or built-in example JSON on demand.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "name": {"type": "string", "description": "Corpus/protocol/example ID or story:// URI (e.g. 'webnovel_patterns', 'mystery_tricks_and_reversals', 'example_mystery_novel', 'story://schema/ledger-v2')."},
                    "max_chars": {"type": "integer", "default": 0, "minimum": 0, "description": "Optional character cap for previewing large docs (0 = full content)."},
                },
                "required": ["name"],
            },
        },
        _tool_read_corpus,
    ),
    (
        {
            "name": "story_generate_chapter_plan",
            "description": "Compile a story_ledger.json flowchart into an ordered, constraint-aware chapter outline plan (章纲节拍表) with per-scene must-include facts, undermined-claim subtext flags, strict DO NOT LEAK anti-spoiler locklists, foreshadow plant/payoff beats, and pre-flight audit warnings.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "ledger_path": {"type": "string", "description": "Path to story_ledger.json or built-in example id."},
                    "ledger": {"type": "object", "description": "Inline story_ledger.json v2.0 object."},
                    "scene_ids": {"type": "array", "items": {"type": "string"}, "description": "Optional subset of scene IDs to compile (chronologically ordered)."},
                    "style": {"type": "string", "enum": ["novel", "mystery", "screenplay", "short_drama"], "default": "novel"},
                    "pov": {"type": "string", "description": "Optional narrative POV directive."},
                    "tone": {"type": "string", "description": "Optional pacing/tone directive."},
                    "word_target": {"type": "integer", "default": 1500, "minimum": 200, "maximum": 20000},
                    "out_path": {"type": "string", "description": "Optional file path to save the compiled Markdown chapter plan."},
                },
            },
        },
        _tool_generate_chapter_plan,
    ),
    (
        {
            "name": "story_build_prose_prompt",
            "description": "Compile a compact, logic-constrained AI prose/script generation prompt bundle (system_prompt, user_prompt, combined_prompt, constraints_checklist, context_stats) plus an optional zero-API-key deterministic offline_draft_markdown tailored to novel, mystery, screenplay, or short_drama style.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "ledger_path": {"type": "string", "description": "Path to story_ledger.json or built-in example id."},
                    "ledger": {"type": "object", "description": "Inline story_ledger.json v2.0 object."},
                    "scene_id": {"type": "string", "description": "Target scene ID to compile (omit to compile all scenes)."},
                    "style": {"type": "string", "enum": ["novel", "mystery", "screenplay", "short_drama"], "default": "novel"},
                    "pov": {"type": "string", "description": "Optional narrative POV directive."},
                    "tone": {"type": "string", "description": "Optional pacing/tone directive."},
                    "word_target": {"type": "integer", "default": 1500, "minimum": 200, "maximum": 20000},
                    "previous_ending": {"type": "string", "description": "Optional last ~200 chars of the previous chapter for smooth narrative transition."},
                    "custom_beat_notes": {"type": "string", "description": "Optional custom author emotion/beat notes."},
                    "include_offline_draft": {"type": "boolean", "default": True, "description": "Include deterministic zero-API-key structured draft preview."},
                    "out_path": {"type": "string", "description": "Optional file path to save the prompt bundle and draft Markdown."},
                },
            },
        },
        _tool_build_prose_prompt,
    ),
]

TOOL_HANDLERS: Dict[str, Callable[[Dict[str, Any]], str]] = {
    spec["name"]: handler for spec, handler in TOOLS_REGISTRY
}


# ---------------------------------------------------------------------------
# 6 Reusable MCP Prompts
# ---------------------------------------------------------------------------

PROMPTS_SPEC: List[Dict[str, Any]] = [
    {
        "name": "story-build",
        "description": "Mode 1 · 从零搭建故事大纲（反脑补双门生成 + 焦点反问 + 账本落盘）",
        "arguments": [
            {"name": "premise", "description": "核心点子或一句话梗概", "required": False},
            {"name": "format", "description": "体裁：novel / screenplay / short_drama / mystery_script", "required": False},
            {"name": "genre", "description": "题材方向（如规则怪谈、竖屏复仇短剧、本格密室）", "required": False},
        ],
    },
    {
        "name": "story-extract",
        "description": "Mode 2 · 原文反抓逆向大纲（严格区分 Fact/Claim，缺失因果标 Gap 绝不脑补）",
        "arguments": [
            {"name": "format", "description": "体裁：novel / screenplay / short_drama / mystery_script", "required": False},
            {"name": "source_ref", "description": "原文出处或章节标识", "required": False},
        ],
    },
    {
        "name": "story-audit",
        "description": "Mode 3 · 全流程逻辑体检与分批修复（信息差 + 三道筛 + Dung 不动点 + 因子图）",
        "arguments": [
            {"name": "ledger_path", "description": "待体检的 story_ledger.json 路径", "required": False},
            {"name": "top_k", "description": "每轮聚焦修复的最高优问题数（默认 3）", "required": False},
        ],
    },
    {
        "name": "story-adversarial-review",
        "description": "Mode 4 · 双智能体对抗审稿 / 诡计压测（设计者 vs 侦探 Mode A 找茬 + Mode B 盲推 + 50 分量表）",
        "arguments": [
            {"name": "ledger_path", "description": "待压测的 story_ledger.json 路径", "required": False},
            {"name": "mode", "description": "对抗模式：mode_a（找茬质疑）/ mode_b（盲推验证）/ full（全套）", "required": False},
        ],
    },
    {
        "name": "story-blueprint-deconstruct",
        "description": "拆书存模版与套用（好文章实体脱敏抽骨架 → 保存至模版库 → 填空套入新故事）",
        "arguments": [
            {"name": "source_work", "description": "被拆解的参考作品或文章名称", "required": False},
            {"name": "format", "description": "体裁：novel / screenplay / short_drama / mystery_script", "required": False},
            {"name": "new_premise", "description": "下次套入时想写的新题材/新主角设想（可选）", "required": False},
        ],
    },
    {
        "name": "story-generate-prose",
        "description": "流程图编译写正文（章纲节拍编译 + 严禁剧透锁单 + 约束 Prompt 写作 + 写完回写体检闭环）",
        "arguments": [
            {"name": "ledger_path", "description": "源 story_ledger.json 路径或内置示例 ID", "required": False},
            {"name": "scene_id", "description": "目标场景 ID（留空则编译全部场景）", "required": False},
            {"name": "style", "description": "风格：novel / mystery / screenplay / short_drama", "required": False},
            {"name": "word_target", "description": "目标字数（默认 1500）", "required": False},
        ],
    },
]


def _render_prompt(name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    args = {k: str(v) for k, v in (arguments or {}).items() if v is not None}

    if name == "story-build":
        premise = args.get("premise") or "（待用户提供核心点子）"
        fmt = args.get("format") or "novel"
        genre = args.get("genre") or "待定题材"
        text = (
            f"你正在使用 **Story Logic Studio (Mode 1 · 从零搭建)** 协助作者构思一部 `{fmt}` 作品（题材：{genre}）。\n"
            f"初始点子：{premise}\n\n"
            "请严格执行以下工作流：\n"
            "1. 先调用 `story_read_corpus` 按体裁加载对应实战语料（网文→`webnovel_patterns`，短剧/影视→`screenplay_and_shortdrama`，推理/反转→`mystery_tricks_and_reversals`）以及 `ledger-schema`。\n"
            "2. **严禁擅自脑补并锁死设定**：你联想出的灵感一律建为 `Candidate` 或 `Hyp`（`status: \"pending\"`），只有作者明确拍板后才转为 `Fact`（`status: \"locked\"`）。\n"
            "3. 每轮最多向作者提出 **1–3 个高优先级焦点反问**（每题给出 2–3 个具体选项 + 「其他」）。\n"
            "4. 若作者正在长篇续写，优先调用 `story_get_compact_context` 读取紧凑图谱（免读万字前文），再用 `story_sync_paragraph` 增量追加并立即运行 `story_audit_ledger` 验错。"
        )
        return {
            "description": "Mode 1 · Guided anti-hallucination story outlining prompt",
            "messages": [{"role": "user", "content": {"type": "text", "text": text}}],
        }

    if name == "story-extract":
        fmt = args.get("format") or "novel"
        src_ref = args.get("source_ref") or "draft:ch01"
        text = (
            f"你正在使用 **Story Logic Studio (Mode 2 · 原文反抓大纲)** 抽取 `{fmt}` 原文（出处：`{src_ref}`）。\n\n"
            "硬纪律：\n"
            "1. 先调用 `story_read_corpus(name=\"extraction-guide\")` 与 `story_read_corpus(name=\"ledger-schema\")`。\n"
            "2. 镜头/旁白客观动作抽为 `Fact`；角色台词/不在场证明一律抽为 `Claim`（自动挂 `P_honest_<id>`）；设定铁律抽为 `Rule`；特写线索抽为 `Foreshadow`。\n"
            "3. **绝不替原文脑补缺失因果**：遇到原文跳跃、动机或道具来源缺失时，显式创建 `Gap` 节点并用 `requires` 边标出依赖。\n"
            "4. 完整填写每个 `Scene` 的 5 槽位（`who / when / where / what / epistemic.{learns, requires, conceals}`）。\n"
            "5. 将抽取结果通过 `story_sync_paragraph` 或保存为 `story_ledger.json` 后，调用 `story_audit_ledger` 和 `story_generate_outline` 输出逆向大纲与体检清单。"
        )
        return {
            "description": "Mode 2 · Anti-hallucination text-to-ledger reverse extraction prompt",
            "messages": [{"role": "user", "content": {"type": "text", "text": text}}],
        }

    if name == "story-audit":
        lpath = args.get("ledger_path") or "assets/examples/example_mystery_novel.json"
        top_k = args.get("top_k") or "3"
        text = (
            f"你正在使用 **Story Logic Studio (Mode 3 · 全流程逻辑体检)** 审计账本：`{lpath}`。\n\n"
            "请按步骤执行：\n"
            f"1. 调用 `story_audit_ledger(ledger_path=\"{lpath}\", top_k={top_k})` 获取确定性体检结果（不要凭肉眼猜测 Dung 不动点或信息差！）。\n"
            "2. 如需核对处理规范，调用 `story_read_corpus(name=\"audit-rules\")`。\n"
            "3. 按 Max-Heap 优先级从高到低汇报最紧急的 1–3 项问题（使用 `plain_category` 大白话标签 + `why_it_matters` 说明影响），对每项问题给出 2–3 个带代价权衡的修复选项 + 「其他」，待作者拍板后再通过 `story_sync_paragraph` 更新账本并复审。\n"
            "4. 如有高分 Swanson 桥接建议或 FactorGraph 冗余伪线索（`|ΔlogOdds| < 0.05`），一并附上可操作优化建议；完成后可调用 `story_generate_audit_report` 导出完整报告。"
        )
        return {
            "description": "Mode 3 · Deterministic 3-sieve + epistemic audit & repair workflow",
            "messages": [{"role": "user", "content": {"type": "text", "text": text}}],
        }

    if name == "story-adversarial-review":
        lpath = args.get("ledger_path") or "assets/examples/example_mystery_novel.json"
        mode = args.get("mode") or "full"
        text = (
            f"你正在使用 **Story Logic Studio (Mode 4 · 双智能体对抗审稿 / 诡计压测)** 审查账本：`{lpath}`（模式：`{mode}`）。\n\n"
            "请严格执行对抗协议：\n"
            "1. 调用 `story_read_corpus(name=\"adversarial-review\")` 和 `story_read_corpus(name=\"mystery_tricks_and_reversals\")` 加载对抗规则与 5 维 50 分评分表。\n"
            f"2. 调用 `story_audit_ledger(ledger_path=\"{lpath}\", top_k=10)` 获取所有逻辑冲突、信息差、Preferred 多解分支和 FactorGraph 线索含金量。\n"
            "3. **Mode A（找茬质疑）**：站在最挑剔读者/编辑立场，逐条攻击诡计物理可行性、角色 OOC 动机、强行巧合与红鲱鱼公平性。\n"
            "4. **Mode B（盲推验证）**：仅凭当前已给读者展示的 `Fact`/`Claim`/`Foreshadow`（屏蔽底牌与未公开 `Hyp`），检验读者是否能公平推导出唯一真相，还是会陷入多解平局或猜不到关键跳跃。\n"
            "5. 输出 5 维 50 分量化评分 + 最小修复补丁建议。"
        )
        return {
            "description": "Mode 4 · Designer vs. Detective Mode A + Mode B adversarial review prompt",
            "messages": [{"role": "user", "content": {"type": "text", "text": text}}],
        }

    if name == "story-blueprint-deconstruct":
        src = args.get("source_work") or "用户提供的高分文章/剧集片段"
        fmt = args.get("format") or "novel"
        new_prem = args.get("new_premise") or "（待用户决定新题材后套用）"
        text = (
            f"你正在使用 **Story Logic Studio · 好文章架构拆解与模版套入工作流** 拆解「{src}」（体裁：`{fmt}`）。\n\n"
            "执行步骤：\n"
            "1. 先调用 `story_list_blueprints` 查看现有模版库（含 3 套内置精选骨架）。\n"
            "2. 对用户粘贴的好文章/好剧本，先提取其场景节奏、伏笔布局、证词反转与规则冲突，再调用 `story_extract_blueprint`（传 `article_text` 或你整理好的高精 `ledger`，设置 `save: true`）进行**实体不变性脱敏**，自动抽象出 `{{ROLE_1}}` / `{{LOC_1}}` / `{{PROP_1}}` 槽位并存入 `assets/blueprints/`。\n"
            f"3. 向用户展示提取出的槽位清单与结构 DNA；当用户给出新设定（当前构想：{new_prem}）时，调用 `story_apply_blueprint` 填入新角色/新地点/新道具，一键生成可直接导入 WebUI 或继续「边写边长图」的全新 `story_ledger.json`！"
        )
        return {
            "description": "Entity-invariant article deconstruction, save, and blueprint instantiation prompt",
            "messages": [{"role": "user", "content": {"type": "text", "text": text}}],
        }

    if name == "story-generate-prose":
        lpath = args.get("ledger_path") or "example_mystery_novel"
        sc_id = args.get("scene_id") or "sc_01"
        style = args.get("style") or "novel"
        wtarget = args.get("word_target") or "1500"
        text = (
            f"你正在使用 **Story Logic Studio · 流程图自动写章纲与受约束正文编译工作流** 为账本 `{lpath}` 撰写剧情"
            f"（目标场景：`{sc_id}`，风格：`{style}`，目标字数：约 {wtarget} 字）。\n\n"
            "请严格执行以下闭环步骤：\n"
            f"1. 调用 `story_generate_chapter_plan(ledger_path=\"{lpath}\", scene_ids=[\"{sc_id}\"], style=\"{style}\", word_target={wtarget})` 编译结构化章纲、必写硬事实、角色潜台词与**严禁提前剧透锁单（DO NOT LEAK）**。\n"
            f"2. 调用 `story_build_prose_prompt(ledger_path=\"{lpath}\", scene_id=\"{sc_id}\", style=\"{style}\", word_target={wtarget})` 获取 1-hop 紧凑图谱上下文、完整约束指令与离线草稿参考。\n"
            "3. 严格依据 `must_include_facts`、`character_claims`（对 `is_undermined_later=True` 的证词自然演出、绝不提前露馅）、`foreshadow_plant`/`payoff` 与 `do_not_leak` 红线，写出可直接阅读的高质量成品正文/脚本。\n"
            "4. 成稿后，将新增正文回传给 `story_sync_paragraph` 并复跑 `story_audit_ledger`，验证零信息差穿帮与零设定冲突，完成【流程图 → 章纲 → 正文 → 回写体检】全闭环！"
        )
        return {
            "description": "Flowchart-to-chapter-outline & constrained prose compilation workflow prompt",
            "messages": [{"role": "user", "content": {"type": "text", "text": text}}],
        }

    raise KeyError(f"Unknown prompt: '{name}'")


# ---------------------------------------------------------------------------
# MCP JSON-RPC 2.0 Server Engine
# ---------------------------------------------------------------------------

class MCPServer:
    """Stateless JSON-RPC 2.0 MCP Server handler over stdio."""

    def handle_message(self, msg: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if not isinstance(msg, dict) or msg.get("jsonrpc") != "2.0":
            return self._error(msg.get("id") if isinstance(msg, dict) else None, -32600, "Invalid JSON-RPC 2.0 request")

        method = msg.get("method")
        req_id = msg.get("id")
        params = msg.get("params") if isinstance(msg.get("params"), dict) else {}

        # Notifications (no id) MUST NOT produce a response
        if req_id is None:
            return None

        if not isinstance(method, str) or not method:
            return self._error(req_id, -32600, "Missing or invalid 'method'")

        try:
            if method == "initialize":
                return self._ok(req_id, self._handle_initialize(params))
            if method == "ping":
                return self._ok(req_id, {})
            if method == "tools/list":
                return self._ok(req_id, {"tools": [spec for spec, _ in TOOLS_REGISTRY]})
            if method == "tools/call":
                return self._ok(req_id, self._handle_tools_call(params))
            if method == "resources/list":
                return self._ok(req_id, {"resources": self._list_all_resources()})
            if method == "resources/read":
                return self._ok(req_id, self._handle_resources_read(params))
            if method == "prompts/list":
                return self._ok(req_id, {"prompts": PROMPTS_SPEC})
            if method == "prompts/get":
                return self._ok(req_id, self._handle_prompts_get(params))
            return self._error(req_id, -32601, f"Method not found: '{method}'")
        except KeyError as exc:
            return self._error(req_id, -32602, str(exc))
        except ValueError as exc:
            return self._error(req_id, -32602, str(exc))
        except FileNotFoundError as exc:
            return self._error(req_id, -32602, str(exc))
        except Exception as exc:
            _log_err(f"Internal error in {method}: {exc!r}")
            return self._error(req_id, -32603, f"Internal server error: {exc}")

    def _ok(self, req_id: Any, result: Dict[str, Any]) -> Dict[str, Any]:
        return {"jsonrpc": "2.0", "id": req_id, "result": result}

    def _error(self, req_id: Any, code: int, message: str) -> Dict[str, Any]:
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "error": {"code": code, "message": message},
        }

    def _handle_initialize(self, params: Dict[str, Any]) -> Dict[str, Any]:
        client_ver = str(params.get("protocolVersion") or "")
        negotiated = client_ver if client_ver in SUPPORTED_PROTOCOL_VERSIONS else DEFAULT_PROTOCOL_VERSION
        return {
            "protocolVersion": negotiated,
            "capabilities": {
                "tools": {"listChanged": False},
                "resources": {"subscribe": False, "listChanged": False},
                "prompts": {"listChanged": False},
            },
            "serverInfo": {
                "name": SERVER_NAME,
                "version": SERVER_VERSION,
            },
            "instructions": (
                "Story Logic Studio MCP Server v2.0 — 零依赖故事与剧本逻辑审计、"
                "以图代文省 Token 增量写作、实体不变性模版库与实战叙事语料库。"
                "严禁擅自脑补缺失因果（请显式建 Gap）或静默转正 Candidate/Hyp。"
            ),
        }

    def _handle_tools_call(self, params: Dict[str, Any]) -> Dict[str, Any]:
        tool_name = params.get("name")
        if not isinstance(tool_name, str) or tool_name not in TOOL_HANDLERS:
            raise ValueError(f"Unknown tool: '{tool_name}'")
        tool_args = params.get("arguments")
        if tool_args is None:
            tool_args = {}
        if not isinstance(tool_args, dict):
            raise ValueError("'arguments' must be a JSON object.")

        try:
            text_out = TOOL_HANDLERS[tool_name](tool_args)
            return {
                "content": [{"type": "text", "text": text_out}],
                "isError": False,
            }
        except Exception as exc:
            return {
                "content": [
                    {
                        "type": "text",
                        "text": json.dumps(
                            {"error": str(exc), "tool": tool_name},
                            ensure_ascii=False,
                        ),
                    }
                ],
                "isError": True,
            }

    def _list_all_resources(self) -> List[Dict[str, Any]]:
        out: List[Dict[str, Any]] = []
        for res in STATIC_RESOURCES:
            if res["path"].is_file():
                out.append({
                    "uri": res["uri"],
                    "name": res["name"],
                    "description": res["description"],
                    "mimeType": res["mimeType"],
                })
        for bp in _scan_blueprints():
            out.append({
                "uri": bp["uri"],
                "name": f"Blueprint: {bp['name']}",
                "description": bp["description"],
                "mimeType": "application/json",
            })
        for ex in _scan_examples():
            out.append({
                "uri": ex["uri"],
                "name": f"Example Ledger: {ex['title']}",
                "description": ex["description"],
                "mimeType": "application/json",
            })
        return out

    def _handle_resources_read(self, params: Dict[str, Any]) -> Dict[str, Any]:
        uri = params.get("uri")
        if not isinstance(uri, str) or not uri.strip():
            raise ValueError("Missing required 'uri' parameter.")
        resolved_uri, mime, text = _read_named_resource_text(uri.strip())
        return {
            "contents": [
                {
                    "uri": resolved_uri,
                    "mimeType": mime,
                    "text": text,
                }
            ]
        }

    def _handle_prompts_get(self, params: Dict[str, Any]) -> Dict[str, Any]:
        pname = params.get("name")
        if not isinstance(pname, str) or not pname.strip():
            raise ValueError("Missing required 'name' parameter.")
        pargs = params.get("arguments")
        if pargs is not None and not isinstance(pargs, dict):
            raise ValueError("'arguments' must be an object.")
        return _render_prompt(pname.strip(), pargs or {})


def _read_next_message(stdin_buf: Any) -> Tuple[bool, Optional[bytes]]:
    """
    Read one JSON-RPC message from raw binary stdin.
    Supports BOTH NDJSON (one JSON object per line) AND Content-Length framing.
    Returns (eof, payload_bytes).
    """
    while True:
        line = stdin_buf.readline()
        if not line:
            return True, None
        stripped = line.strip()
        if not stripped:
            continue
        low = stripped.lower()
        if low.startswith(b"content-length:"):
            try:
                length = int(stripped.split(b":", 1)[1].strip())
            except ValueError:
                return False, stripped
            # Consume remaining header lines until blank separator line
            while True:
                hdr = stdin_buf.readline()
                if not hdr or hdr.strip() == b"":
                    break
            if length <= 0:
                return False, b""
            payload = stdin_buf.read(length)
            return False, payload
        return False, stripped


def _write_message(stdout_buf: Any, payload: Dict[str, Any]) -> None:
    raw = (json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
    stdout_buf.write(raw)
    stdout_buf.flush()


def main() -> int:
    server = MCPServer()
    stdin_buf = sys.stdin.buffer
    stdout_buf = sys.stdout.buffer

    while True:
        eof, raw_bytes = _read_next_message(stdin_buf)
        if eof:
            break
        if not raw_bytes:
            continue
        try:
            msg = json.loads(raw_bytes.decode("utf-8"))
        except Exception as exc:
            _write_message(stdout_buf, server._error(None, -32700, f"Parse error: {exc}"))
            continue

        # Handle JSON-RPC batch or single object cleanly
        if isinstance(msg, list):
            responses = []
            for item in msg:
                resp = server.handle_message(item)
                if resp is not None:
                    responses.append(resp)
            if responses:
                _write_message(stdout_buf, responses)  # type: ignore[arg-type]
        else:
            resp = server.handle_message(msg)
            if resp is not None:
                _write_message(stdout_buf, resp)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
