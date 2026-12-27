"""
Regression tests for Code Review Fixes (#123):
  1. Bipolar argumentation `supports` semantics (Cayrol & Lagasquie-Schiex 2005):
     (a) Defeated supporter A of unattacked B leaves B = IN (not UNDECIDED).
     (b) Contradiction B <-> C with IN supporter A of B resolves B = IN, C = OUT via derived A -> C.
     (c) Transitive support A -> B -> D with D <-> C resolves D = IN, C = OUT.
     (d) Necessary premise `requires` still cascades OUT when premise is OUT, and stays IN when premise is IN.
  2. Group leave-out for FactorGraph redundant clues:
     (a) Two mutually corroborating clues jointly raising P(target) ~0.5 -> ~0.9 with each LOO ~= 0
         are NOT flagged REDUNDANT_CLUE and ARE reported in `jointly_necessary_groups`.
     (b) A genuinely d-separated junk clue alongside a real key clue IS still flagged REDUNDANT_CLUE
         and NOT falsely placed in `jointly_necessary_groups`.
  3. Honest Preferred enumeration truncation:
     (a) >24 undecided nodes sets `preferred_truncated=True`, populates `preferred_truncation_reason`,
         and surfaces a `PREFERRED_TRUNCATED` info issue in `all_issues`.
     (b) Step-budget exhaustion sets `preferred_truncated=True` + non-empty reason.
  4. All 4 built-in example ledgers still validate and produce their intended findings cleanly.
"""

from __future__ import annotations

import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from engine import story_audit


def test_bipolar_support_defeated_supporter_keeps_target_in() -> None:
    """Repro 1(a): B alone = IN; add defeated supporter A -> B MUST stay IN."""
    ledger = {
        "schema_version": "2.0",
        "meta": {"title": "Repro 1a", "format": "novel"},
        "characters": [],
        "scenes": [],
        "nodes": [
            {"id": "X", "kind": "Fact", "title": "Defeater of A", "text": "X defeats A", "status": "locked"},
            {"id": "A", "kind": "Hyp", "title": "Supporter A", "text": "A supports B", "status": "open"},
            {"id": "B", "kind": "Fact", "title": "Target B", "text": "B stands independently", "status": "locked"},
        ],
        "edges": [
            {"id": "E1", "source": "X", "target": "A", "kind": "attacks", "note": "X defeats A"},
            {"id": "E2", "source": "A", "target": "B", "kind": "supports", "note": "A supports B"},
        ],
    }
    res = story_audit.audit_ledger(ledger)
    grd = res["dung"]["grounded"]
    assert grd["X"] == "IN", grd
    assert grd["A"] == "OUT", grd
    assert grd["B"] == "IN", f"Expected B=IN even when supporter A is OUT, got {grd}"
    assert res["stats"]["hard_conflicts_count"] == 0
    print("[PASS] 1(a) Defeated supporter A does NOT turn unattacked B into UNDECIDED (B=IN).")


def test_bipolar_support_breaks_contradiction_tiebreak() -> None:
    """Repro 1(b): B <-> C contradicts, IN supporter A supports B -> resolves B=IN, C=OUT."""
    ledger = {
        "schema_version": "2.0",
        "meta": {"title": "Repro 1b", "format": "novel"},
        "characters": [],
        "scenes": [],
        "nodes": [
            {"id": "A", "kind": "Fact", "title": "Hard Evidence A", "text": "A supports B", "status": "locked"},
            {"id": "B", "kind": "Hyp", "title": "Hypothesis B", "text": "B", "status": "open"},
            {"id": "C", "kind": "Hyp", "title": "Hypothesis C", "text": "C", "status": "open"},
        ],
        "edges": [
            {"id": "E1", "source": "B", "target": "C", "kind": "contradicts", "note": "B <-> C"},
            {"id": "E2", "source": "A", "target": "B", "kind": "supports", "note": "A supports B"},
        ],
    }
    res = story_audit.audit_ledger(ledger)
    grd = res["dung"]["grounded"]
    assert grd["A"] == "IN", grd
    assert grd["B"] == "IN", f"Expected B=IN via derived supported attack A->C, got {grd}"
    assert grd["C"] == "OUT", f"Expected C=OUT via derived supported attack A->C, got {grd}"
    assert len(res["dung"]["preferred_extensions"]) == 1
    assert {"from": "A", "to": "C"} in res["dung"]["attack_edges"]
    print("[PASS] 1(b) IN supporter A of B breaks B<->C contradiction (B=IN, C=OUT via A->C).")


def test_bipolar_transitive_support_and_requires() -> None:
    """1(c) Transitive support A->B->D breaks D<->C; 1(d) `requires` cascades OUT properly."""
    ledger = {
        "schema_version": "2.0",
        "meta": {"title": "Repro 1c+1d", "format": "novel"},
        "characters": [],
        "scenes": [],
        "nodes": [
            {"id": "A", "kind": "Fact", "title": "Root Evidence A", "text": "A", "status": "locked"},
            {"id": "B", "kind": "Hyp", "title": "Mid B", "text": "B", "status": "open"},
            {"id": "D", "kind": "Hyp", "title": "Target D", "text": "D", "status": "open"},
            {"id": "C", "kind": "Hyp", "title": "Rival C", "text": "C", "status": "open"},
            {"id": "DepC", "kind": "Hyp", "title": "Depends on C", "text": "requires C", "status": "open"},
            {"id": "DepD", "kind": "Hyp", "title": "Depends on D", "text": "requires D", "status": "open"},
        ],
        "edges": [
            {"id": "E1", "source": "A", "target": "B", "kind": "supports"},
            {"id": "E2", "source": "B", "target": "D", "kind": "supports"},
            {"id": "E3", "source": "D", "target": "C", "kind": "contradicts"},
            {"id": "E4", "source": "DepC", "target": "C", "kind": "requires"},
            {"id": "E5", "source": "DepD", "target": "D", "kind": "requires"},
        ],
    }
    res = story_audit.audit_ledger(ledger)
    grd = res["dung"]["grounded"]
    assert grd["D"] == "IN" and grd["C"] == "OUT", grd
    assert grd["DepD"] == "IN", f"DepD requires IN premise D -> must be IN: {grd}"
    assert grd["DepC"] == "OUT", f"DepC requires OUT premise C -> must cascade OUT: {grd}"
    assert any(cf["node_id"] == "DepC" and cf["failed_premise"] == "C" for cf in res["dung"]["cascade_failures"])
    print("[PASS] 1(c)+1(d) Transitive bipolar support + `requires` cascade semantics verified.")


def test_factor_group_leave_out_corroborating_clues() -> None:
    """
    Repro 2: Two mutually corroborating clues (e1, e2) raising P(culprit) from 0.50 -> ~0.90+
    where each single LOO delta_log_odds is < 0.05 (because the other clue alone still keeps P high),
    plus 1 truly d-separated junk clue (e_junk).
    - e1 and e2 MUST NOT be flagged REDUNDANT_CLUE; {e1, e2} MUST appear in `jointly_necessary_groups`.
    - e_junk MUST STILL be flagged REDUNDANT_CLUE and NOT appear in `jointly_necessary_groups`.
    """
    # Construct two nearly-deterministic corroborating indicators of culprit (each alone gives P~0.99,
    # both together give P~0.9999 -> Wait: log-odds of 0.99 vs 0.9999 still shifts by ~4.6!
    # To make EACH single LOO genuinely ~0 while jointly shifting 0.5 -> ~0.9, model a deterministic/near-deterministic
    # OR-copy backup channel via a shared latent backup or exact duplicate observation:
    # culprit -> backup_signal (0.90 vs 0.10); backup_signal -> e1 (0.999 vs 0.001) & backup_signal -> e2 (0.999 vs 0.001)!
    # Check:
    #   - Given {e1=1, e2=1}: P(backup_signal=1) = 0.999999 -> P(culprit=1) = 0.9000 (logOdds = +2.1972)
    #   - Given {e1=1} only:  P(backup_signal=1) = 0.9990   -> P(culprit=1) = 0.8992 (LOO |ΔlogOdds| = 0.0089 < 0.05!)
    #   - Given {e2=1} only:  P(backup_signal=1) = 0.9990   -> P(culprit=1) = 0.8992 (LOO |ΔlogOdds| = 0.0089 < 0.05!)
    #   - Given {} (both removed): P(culprit=1) = 0.5000    -> Group |ΔlogOdds| = 2.1972 >> 0.05!
    ledger = {
        "schema_version": "2.0",
        "meta": {"title": "Repro 2 Group Leave-Out", "format": "mystery_script"},
        "characters": [],
        "scenes": [],
        "nodes": [{"id": "Q1", "kind": "Question", "title": "Who?", "text": "Who?", "q_type": "Q_goal"}],
        "edges": [],
        "factor_model": {
            "variables": ["culprit", "backup_signal", "e1", "e2", "e_junk"],
            "priors": {"culprit": 0.5, "e_junk": 0.4},
            "implications": [
                {"name": "c_to_sig", "cause": "culprit", "effect": "backup_signal", "p_eff_if_cause": 0.90, "p_eff_if_not": 0.10},
                {"name": "sig_to_e1", "cause": "backup_signal", "effect": "e1", "p_eff_if_cause": 0.999, "p_eff_if_not": 0.001},
                {"name": "sig_to_e2", "cause": "backup_signal", "effect": "e2", "p_eff_if_cause": 0.999, "p_eff_if_not": 0.001},
            ],
            "evidence": {"e1": 1, "e2": 1, "e_junk": 1},
            "evidence_labels": {"e1": "Mirror Clue 1", "e2": "Mirror Clue 2", "e_junk": "Unrelated Junk"},
            "targets": ["culprit"],
        },
    }
    res = story_audit.audit_ledger(ledger, top_k=10)
    fa = res["factor_audit"]
    assert fa is not None and not fa["skipped"]
    assert abs(fa["posteriors"]["culprit"] - 0.9) < 0.01, fa["posteriors"]

    # Check single LOO for e1 and e2 is indeed < 0.05
    sens_map = {r["clue"]: r for r in fa["sensitivity"]["culprit"]}
    assert abs(sens_map["e1"]["delta_log_odds"]) < 0.05, sens_map["e1"]
    assert abs(sens_map["e2"]["delta_log_odds"]) < 0.05, sens_map["e2"]
    assert sens_map["e1"]["impact_level"] == "joint", sens_map["e1"]
    assert sens_map["e2"]["impact_level"] == "joint", sens_map["e2"]
    assert sens_map["e_junk"]["impact_level"] == "redundant", sens_map["e_junk"]

    # Only e_junk should be flagged REDUNDANT_CLUE!
    red_ids = [r["clue"] for r in fa["redundant_clues"]]
    assert red_ids == ["e_junk"], f"Expected only ['e_junk'] redundant, got {red_ids}"

    # {e1, e2} MUST be reported in jointly_necessary_groups (and NOT containing e_junk)!
    jgroups = fa["jointly_necessary_groups"]
    assert len(jgroups) == 1, jgroups
    assert jgroups[0]["clues"] == ["e1", "e2"], jgroups[0]
    assert abs(jgroups[0]["delta_log_odds"]) > 2.0, jgroups[0]
    print(
        f"[PASS] 2. Group leave-out verified: e1/e2 LOO={sens_map['e1']['delta_log_odds']}, "
        f"jointly_necessary_groups={jgroups[0]['clues']} (ΔlogOdds={jgroups[0]['delta_log_odds']}), "
        f"redundant_clues={red_ids}."
    )


def test_preferred_truncation_honesty() -> None:
    """Repro 3: >24 undecided nodes sets preferred_truncated=True + reason + PREFERRED_TRUNCATED info issue."""
    ledger = {
        "schema_version": "2.0",
        "meta": {"title": "Repro 3 Truncation", "format": "novel"},
        "characters": [],
        "scenes": [],
        "nodes": [
            {"id": f"U{i}", "kind": "Hyp", "title": f"Undecided {i}", "text": "t", "status": "open"}
            for i in range(26)
        ],
        "edges": [
            {"id": f"E{i}", "source": f"U{2*i}", "target": f"U{2*i+1}", "kind": "contradicts"}
            for i in range(13)
        ],
    }
    res = story_audit.audit_ledger(ledger, top_k=20)
    assert res["dung"]["preferred_truncated"] is True
    assert res["dung"]["preferred_truncation_reason"], "Expected non-empty truncation reason"
    assert res["stats"]["preferred_truncated"] is True
    assert res["stats"]["preferred_truncation_reason"] == res["dung"]["preferred_truncation_reason"]
    trunc_issues = [iss for iss in res["all_issues"] if iss["type"] == "PREFERRED_TRUNCATED"]
    assert len(trunc_issues) == 1, res["all_issues"]
    assert trunc_issues[0]["severity"] == "info"
    assert trunc_issues[0]["plain_category"] and trunc_issues[0]["why_it_matters"]

    # Also test step-budget exhaustion directly on AttackGraph
    ag = story_audit.AttackGraph()
    for i in range(10):
        ag.add_mutual_attack(f"A{i}", f"B{i}")
    exts, trunc = ag.preferred_extensions(max_enum_nodes=24, max_steps=50)
    assert trunc is True and ag.last_truncation_reason and "50" in ag.last_truncation_reason
    print(f"[PASS] 3. Preferred truncation honesty verified (>24 nodes & step budget): {res['dung']['preferred_truncation_reason']}")


def test_all_four_examples_remain_valid_and_meaningful() -> None:
    """Repro 4: Verify all 4 built-in examples produce their intended findings cleanly."""
    # Quickstart
    qt = story_audit.load_ledger(PROJECT_ROOT / "assets/examples/example_quickstart_tutorial.json")
    r_qt = story_audit.audit_ledger(qt, top_k=10)
    assert r_qt["validation"]["valid"]
    assert r_qt["dung"]["grounded"]["C01"] == "OUT"
    assert r_qt["dung"]["grounded"]["Cand01"] == "IN"
    assert len(r_qt["epistemic"]["leaks"]) == 1
    assert r_qt["factor_audit"]["posteriors"]["visited_garden"] > 0.9

    # Mystery novel
    mys = story_audit.load_ledger(PROJECT_ROOT / "assets/examples/example_mystery_novel.json")
    r_m = story_audit.audit_ledger(mys, top_k=10)
    assert r_m["validation"]["valid"]
    assert r_m["dung"]["grounded"]["C01"] == "OUT"
    assert r_m["dung"]["grounded"]["Cand_entered"] == "IN"
    assert len(r_m["dung"]["preferred_extensions"]) == 2, r_m["dung"]["preferred_extensions"]
    assert len(r_m["epistemic"]["leaks"]) == 1
    assert [r["clue"] for r in r_m["factor_audit"]["redundant_clues"]] == ["obs_pine_branch"]

    # Short drama
    sd = story_audit.load_ledger(PROJECT_ROOT / "assets/examples/example_short_drama.json")
    r_sd = story_audit.audit_ledger(sd, top_k=10)
    assert r_sd["validation"]["valid"]
    assert len(r_sd["spatiotemporal"]["conflicts"]) == 1
    assert len(r_sd["dung"]["cascade_failures"]) == 1
    assert len(r_sd["sieve3"]["deus_ex_machina_warnings"]) == 1

    # Webnovel arc
    wn = story_audit.load_ledger(PROJECT_ROOT / "assets/examples/example_webnovel_arc.json")
    r_wn = story_audit.audit_ledger(wn, top_k=10)
    assert r_wn["validation"]["valid"]
    assert len(r_wn["dung"]["hard_conflicts"]) == 1
    assert set(r_wn["sieve2"]["cold_backups"]) == {"CB_ancient_guild", "CB_coin_currency"}
    assert len(r_wn["dung"]["pending_nodes"]) == 2
    print("[PASS] 4. All 4 built-in examples verified with intended findings intact.")


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    test_bipolar_support_defeated_supporter_keeps_target_in()
    test_bipolar_support_breaks_contradiction_tiebreak()
    test_bipolar_transitive_support_and_requires()
    test_factor_group_leave_out_corroborating_clues()
    test_preferred_truncation_honesty()
    test_all_four_examples_remain_valid_and_meaningful()
    print("\nALL REVIEW FIX REGRESSION TESTS PASSED (100%).")
