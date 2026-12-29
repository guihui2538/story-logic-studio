"""
Regression & Integration Test Suite for the Flowchart-to-Chapter-Outline &
Constrained Prose Compiler Patch.

Verifies:
  1. Zero third-party imports in engine/ and mcp_server/ (AST check)
  2. build_chapter_outline_plan on example_mystery_novel.json:
     - Chronological ordering, character resolution, must_include_facts
     - Strict DO NOT LEAK anti-spoiler locklist (e.g. char_lin locked out of F08 in sc_01 & sc_02!)
     - character_claims undermined-later flag (C01 in sc_03 is_undermined_later=True)
     - foreshadow_plant (FS01, FS02 in sc_01) & foreshadow_payoff (FS01 -> F04 in sc_02)
     - audit_warnings (EPISTEMIC_LEAK in sc_02)
     - scene_ids filtering still sees future scenes for DO NOT LEAK
  3. Graceful 0-scene ledger fallback (synthetic single chapter)
  4. build_prose_generation_prompt & draft_prose_offline across ALL 4 styles:
     - novel, mystery, screenplay (INT./EXT.), short_drama (【第X集】 + 3s hook)
     - previous_ending, custom_beat_notes, include_offline_draft=False
     - 1-hop compact context narrowing & constraints_checklist
  5. End-to-end Blueprint -> Instantiate -> Chapter Plan -> Prose Prompt round-trip
  6. CLI subcommands: `chapter-plan` and `prose-prompt` (--json and --out)
"""

from __future__ import annotations

import ast
import json
import subprocess
import sys
import tempfile
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from engine import (  # noqa: E402
    build_chapter_outline_plan,
    build_prose_generation_prompt,
    draft_prose_offline,
    instantiate_blueprint,
    load_ledger,
)

EXAMPLES_DIR = PROJECT_ROOT / "assets" / "examples"
BLUEPRINTS_DIR = PROJECT_ROOT / "assets" / "blueprints"
ENGINE_CLI = PROJECT_ROOT / "engine" / "story_audit.py"


def test_zero_third_party_imports() -> None:
    stdlib = set(sys.stdlib_module_names)
    local_pkgs = {"engine", "mcp_server", "webui"}
    files = [
        PROJECT_ROOT / "engine" / "__init__.py",
        PROJECT_ROOT / "engine" / "story_audit.py",
        PROJECT_ROOT / "mcp_server" / "__init__.py",
        PROJECT_ROOT / "mcp_server" / "server.py",
    ]
    for py_file in files:
        tree = ast.parse(py_file.read_text(encoding="utf-8"))
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    top = alias.name.split(".")[0]
                    assert top in stdlib or top in local_pkgs, f"Non-stdlib import '{top}' in {py_file}"
            elif isinstance(node, ast.ImportFrom):
                if node.level == 0 and node.module:
                    top = node.module.split(".")[0]
                    assert top in stdlib or top in local_pkgs, f"Non-stdlib import '{top}' in {py_file}"
    print("[PASS] 1. AST zero third-party dependency check passed for engine/ & mcp_server/.")


def test_chapter_plan_mystery_novel() -> None:
    ledger = load_ledger(EXAMPLES_DIR / "example_mystery_novel.json")
    plan = build_chapter_outline_plan(ledger, style="mystery", word_target=2000)

    assert plan["options"]["style"] == "mystery"
    assert plan["summary"]["chapters_count"] == 5
    assert plan["summary"]["total_guardrails"] >= 10
    assert plan["summary"]["total_warnings"] >= 1
    assert plan["summary"]["estimated_prompt_tokens"] > 100
    assert "# 流程图编译章纲：" in plan["full_outline_markdown"]

    ch_by_id = {c["scene_id"]: c for c in plan["chapters"]}
    assert [c["scene_id"] for c in plan["chapters"]] == ["sc_01", "sc_02", "sc_03", "sc_04", "sc_05"]

    # sc_01: char_lin does NOT yet know F08 (learned in sc_04, order=4) or F07 (sc_03) or F03 (sc_02)
    sc1 = ch_by_id["sc_01"]
    lin_dnl_sc1 = {d["info_id"]: d for d in sc1["do_not_leak"] if d["character"] == "char_lin"}
    assert "F08" in lin_dnl_sc1, f"Expected F08 in sc_01 DO NOT LEAK for char_lin, got {sorted(lin_dnl_sc1)}"
    assert lin_dnl_sc1["F08"]["learned_in_scene_id"] == "sc_04"
    assert lin_dnl_sc1["F08"]["learned_in_order"] == 4.0
    assert "F07" in lin_dnl_sc1
    # F01 is in initial_knowledge and F02 is learned in sc_01, so NEITHER should be in do_not_leak
    assert "F01" not in lin_dnl_sc1
    assert "F02" not in lin_dnl_sc1
    # Foreshadows planted in sc_01
    fs_plant_ids = {f["id"] for f in sc1["foreshadow_plant"]}
    assert {"FS01", "FS02"}.issubset(fs_plant_ids)
    # Fact in sc_01
    fact_ids_sc1 = {f["id"] for f in sc1["must_include_facts"]}
    assert {"F01", "F02"}.issubset(fact_ids_sc1)

    # sc_02: FS01 -> F04 foreshadow payoff + EPISTEMIC_LEAK warning on F08 + F08 still locked out for char_lin
    sc2 = ch_by_id["sc_02"]
    payoff_pairs = {(p["id"], p["target_node_id"]) for p in sc2["foreshadow_payoff"]}
    assert ("FS01", "F04") in payoff_pairs, f"Expected FS01->F04 payoff in sc_02, got {payoff_pairs}"
    warn_types_sc2 = {w["type"] for w in sc2["audit_warnings"]}
    assert "EPISTEMIC_LEAK" in warn_types_sc2
    lin_dnl_sc2 = {d["info_id"] for d in sc2["do_not_leak"] if d["character"] == "char_lin"}
    assert "F08" in lin_dnl_sc2

    # sc_03: C01 claim has is_undermined_later=True (attacked by H_lie -> P_honest_C01)
    sc3 = ch_by_id["sc_03"]
    claims_sc3 = {c["id"]: c for c in sc3["character_claims"]}
    assert "C01" in claims_sc3
    assert claims_sc3["C01"]["speaker"] == "char_shen"
    assert claims_sc3["C01"]["speaker_name"] == "沈砚"
    assert claims_sc3["C01"]["is_undermined_later"] is True
    assert "H_lie" in claims_sc3["C01"]["undermined_by"]

    # Filtering to ONLY sc_01 must STILL lock out sc_04's F08!
    plan_only_sc1 = build_chapter_outline_plan(ledger, scene_ids=["sc_01"], style="novel")
    assert plan_only_sc1["summary"]["chapters_count"] == 1
    filtered_dnl = {d["info_id"] for d in plan_only_sc1["chapters"][0]["do_not_leak"] if d["character"] == "char_lin"}
    assert "F08" in filtered_dnl
    print("[PASS] 2. build_chapter_outline_plan verified on example_mystery_novel (DO NOT LEAK, claims, payoff, warnings, filter).")


def test_zero_scene_ledger_fallback() -> None:
    empty_scenes_ledger = {
        "schema_version": "2.0",
        "meta": {"title": "零场景测试稿", "format": "novel", "genre": "悬疑", "logline": "没有场景只有节点的极简账本"},
        "characters": [{"id": "c1", "name": "陈默", "role": "protagonist", "core_motivation": "追查真相", "secrets": [], "initial_knowledge": []}],
        "scenes": [],
        "nodes": [
            {"id": "F1", "kind": "Fact", "title": "旧钟停在凌晨三点", "text": "客厅挂钟永远停在 03:00。", "status": "locked"},
            {"id": "Q1", "kind": "Question", "title": "谁拨停了挂钟？", "text": "核心悬念", "status": "open", "q_type": "Q_goal"},
        ],
        "edges": [{"id": "E1", "source": "F1", "target": "Q1", "kind": "supports", "note": ""}],
        "rules": [],
    }
    plan = build_chapter_outline_plan(empty_scenes_ledger, style="novel")
    assert plan["summary"]["chapters_count"] == 1
    ch0 = plan["chapters"][0]
    assert ch0["scene_id"] == "sc_auto_01"
    assert any(f["id"] == "F1" for f in ch0["must_include_facts"])
    assert any(q["id"] == "Q1" for q in ch0["open_questions"])

    bundle = build_prose_generation_prompt(empty_scenes_ledger, style="novel")
    assert bundle["offline_draft_markdown"]
    assert "旧钟停在凌晨三点" in bundle["offline_draft_markdown"]
    print("[PASS] 3. Zero-scene ledger synthetic chapter fallback verified.")


def test_all_four_prose_styles_and_options() -> None:
    mystery = load_ledger(EXAMPLES_DIR / "example_mystery_novel.json")
    short_drama = load_ledger(EXAMPLES_DIR / "example_short_drama.json")

    # Style 1: novel
    b_novel = build_prose_generation_prompt(
        mystery,
        scene_id="sc_01",
        style="novel",
        pov="林深第三人称有限视角",
        tone="冷峻悬疑",
        word_target=1600,
        previous_ending="山道已被大雪彻底封死，钟楼在风雪中亮起最后一盏灯。",
        custom_beat_notes="突出茶杯底草药残香的嗅觉特写。",
        include_offline_draft=True,
    )
    assert b_novel["style"] == "novel"
    assert "山道已被大雪彻底封死" in b_novel["user_prompt"]
    assert "草药残香的嗅觉特写" in b_novel["user_prompt"]
    assert "DO NOT LEAK" in b_novel["combined_prompt"]
    assert "F08" in b_novel["user_prompt"]
    assert "严禁剧透检查表" in b_novel["offline_draft_markdown"]
    assert b_novel["context_stats"]["focus_mode"] is True
    assert b_novel["context_stats"]["combined_prompt_tokens"] > 100
    assert any(c["category"] == "do_not_leak" and c["info_id"] == "F08" for c in b_novel["constraints_checklist"])

    # Style 2: mystery
    b_mystery = build_prose_generation_prompt(
        mystery,
        scene_id="sc_03",
        style="mystery",
        include_offline_draft=True,
    )
    assert b_mystery["style"] == "mystery"
    assert "公平推理" in b_mystery["system_prompt"]
    assert "公平推理表演提示" in b_mystery["offline_draft_markdown"]

    # Style 3: screenplay
    b_screen = build_prose_generation_prompt(
        mystery,
        scene_id="sc_03",
        style="screenplay",
        include_offline_draft=True,
    )
    assert b_screen["style"] == "screenplay"
    assert "INT." in b_screen["offline_draft_markdown"] or "EXT." in b_screen["offline_draft_markdown"]
    assert "CUT TO." in b_screen["offline_draft_markdown"]

    # Style 4: short_drama
    b_short = build_prose_generation_prompt(
        short_drama,
        scene_id="sc_ep01",
        style="short_drama",
        word_target=900,
        include_offline_draft=True,
    )
    assert b_short["style"] == "short_drama"
    assert "【第1集】" in b_short["offline_draft_markdown"]
    assert "黄金 3 秒钩子" in b_short["offline_draft_markdown"]
    assert "集尾卡点" in b_short["offline_draft_markdown"]

    # include_offline_draft=False
    b_no_draft = build_prose_generation_prompt(
        mystery,
        scene_id="sc_01",
        style="novel",
        include_offline_draft=False,
    )
    assert b_no_draft["offline_draft_markdown"] == ""
    assert b_no_draft["combined_prompt"]

    # Previous-ending continuity must strip trailing HTML comment checklists (e.g. Ch1 -> Ch2 handoff)
    b_ch2 = build_prose_generation_prompt(
        mystery,
        scene_id="sc_02",
        style="novel",
        previous_ending=b_novel["offline_draft_markdown"],
        include_offline_draft=True,
    )
    assert "-->" not in b_ch2["user_prompt"]
    assert "严禁剧透检查表" not in b_ch2["user_prompt"]
    assert "（承接上文尾韵：" in b_ch2["offline_draft_markdown"]
    opening_line = [ln for ln in b_ch2["offline_draft_markdown"].splitlines() if ln.startswith("（承接上文尾韵：")][0]
    assert "-->" not in opening_line and "严禁提前知晓" not in opening_line
    assert "停电恢复后，三楼书房传来沉闷重响" in opening_line
    print("[PASS] 4. All 4 prose styles (novel / mystery / screenplay / short_drama), continuity comment stripping & options verified.")


def test_blueprint_roundtrip_to_prose() -> None:
    bp = load_ledger(BLUEPRINTS_DIR / "bp_short_drama_10ep_hook.json")
    instantiated = instantiate_blueprint(
        bp,
        bindings={"ROLE_1": "姜离", "ROLE_2": "姜瑶", "LOC_1": "天穹晚宴厅", "PROP_1": "凤凰金簪"},
        new_title="真千金携金簪归来",
    )
    plan = build_chapter_outline_plan(instantiated, style="short_drama")
    assert plan["summary"]["chapters_count"] >= 1
    first_sid = plan["chapters"][0]["scene_id"]
    bundle = build_prose_generation_prompt(
        instantiated,
        scene_id=first_sid,
        chapter_plan=plan,
        style="short_drama",
        include_offline_draft=True,
    )
    assert "真千金携金簪归来" in bundle["user_prompt"]
    assert "姜离" in bundle["offline_draft_markdown"]
    assert "【第1集】" in bundle["offline_draft_markdown"]
    print("[PASS] 5. Blueprint -> Instantiate -> Chapter Plan -> Prose Prompt round-trip verified.")


def test_cli_subcommands() -> None:
    mystery_path = str(EXAMPLES_DIR / "example_mystery_novel.json")
    with tempfile.TemporaryDirectory() as tmpdir:
        plan_out = Path(tmpdir) / "plan.md"
        draft_out = Path(tmpdir) / "draft.md"

        # chapter-plan --json
        p1 = subprocess.run(
            [sys.executable, str(ENGINE_CLI), "chapter-plan", mystery_path, "--scene-ids", "sc_01,sc_02", "--style", "mystery", "--json"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=True,
        )
        cp_json = json.loads(p1.stdout)
        assert cp_json["summary"]["chapters_count"] == 2

        # chapter-plan --out
        subprocess.run(
            [sys.executable, str(ENGINE_CLI), "chapter-plan", mystery_path, "--style", "novel", "--out", str(plan_out)],
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=True,
        )
        assert plan_out.is_file() and "# 流程图编译章纲：" in plan_out.read_text(encoding="utf-8")

        # prose-prompt --json
        p2 = subprocess.run(
            [
                sys.executable,
                str(ENGINE_CLI),
                "prose-prompt",
                mystery_path,
                "--scene",
                "sc_03",
                "--style",
                "screenplay",
                "--notes",
                "增加红酒杯特写",
                "--json",
            ],
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=True,
        )
        pp_json = json.loads(p2.stdout)
        assert pp_json["style"] == "screenplay"
        assert "增加红酒杯特写" in pp_json["user_prompt"]

        # prose-prompt --out
        subprocess.run(
            [sys.executable, str(ENGINE_CLI), "prose-prompt", mystery_path, "--scene", "sc_01", "--style", "short_drama", "--out", str(draft_out)],
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=True,
        )
        draft_text = draft_out.read_text(encoding="utf-8")
        assert "=== SYSTEM PROMPT ===" in draft_text
        assert "=== OFFLINE DRAFT PREVIEW ===" in draft_text
        assert "【第1集】" in draft_text
    print("[PASS] 6. CLI `chapter-plan` & `prose-prompt` (--json and --out) verified.")


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    test_zero_third_party_imports()
    test_chapter_plan_mystery_novel()
    test_zero_scene_ledger_fallback()
    test_all_four_prose_styles_and_options()
    test_blueprint_roundtrip_to_prose()
    test_cli_subcommands()
    print("\nALL FLOWCHART-TO-PROSE PATCH TESTS PASSED (100%).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
