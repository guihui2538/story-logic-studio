"""
Story Logic Studio — Core Audit Engine package.

Zero third-party dependencies (Python 3.10+ stdlib only).
"""

from .story_audit import (
    AttackGraph,
    FactorGraph,
    abstract_ledger_to_blueprint,
    audit_ledger,
    build_chapter_outline_plan,
    build_compact_graph_context,
    build_prose_generation_prompt,
    discover_bridges,
    draft_prose_offline,
    extract_article_to_blueprint_offline,
    extract_paragraph_offline,
    generate_outline_markdown,
    generate_report_markdown,
    instantiate_blueprint,
    load_ledger,
    merge_incremental_patch,
    validate_ledger,
)

__all__ = [
    "AttackGraph",
    "FactorGraph",
    "abstract_ledger_to_blueprint",
    "audit_ledger",
    "build_chapter_outline_plan",
    "build_compact_graph_context",
    "build_prose_generation_prompt",
    "discover_bridges",
    "draft_prose_offline",
    "extract_article_to_blueprint_offline",
    "extract_paragraph_offline",
    "generate_outline_markdown",
    "generate_report_markdown",
    "instantiate_blueprint",
    "load_ledger",
    "merge_incremental_patch",
    "validate_ledger",
]
