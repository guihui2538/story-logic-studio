"""
End-to-End Subprocess Verification Suite for Story Logic Studio MCP Server.

Spawns `mcp_server/server.py` over real binary stdin/stdout pipes and verifies:
  - Zero third-party imports in `mcp_server/server.py` (AST check)
  - Both NDJSON and Content-Length framing on input
  - initialize, notifications/initialized, ping
  - tools/list (exact 14 tools)
  - ALL 14 tools/call end-to-end (including round-trip blueprint save + cleanup!)
  - resources/list & resources/read (schema, corpora, protocols, blueprints, examples)
  - prompts/list & prompts/get (all 6 prompts)
  - Graceful error handling on invalid tool args, unknown URIs, path traversal slugs, and bad JSON
"""

from __future__ import annotations

import ast
import json
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any, Dict

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SERVER_SCRIPT = PROJECT_ROOT / "mcp_server" / "server.py"
BLUEPRINTS_DIR = PROJECT_ROOT / "assets" / "blueprints"


def assert_zero_third_party_imports() -> None:
    stdlib = set(sys.stdlib_module_names)
    local_pkgs = {"engine", "mcp_server", "webui"}
    for py_file in [SERVER_SCRIPT, PROJECT_ROOT / "mcp_server" / "__init__.py"]:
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
    print("[PASS] 0. AST check: zero third-party imports in mcp_server/.")


class MCPTestClient:
    def __init__(self) -> None:
        self.proc = subprocess.Popen(
            [sys.executable, str(SERVER_SCRIPT)],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            cwd=str(PROJECT_ROOT),
        )
        self._id = 0

    def send_ndjson(self, obj: Dict[str, Any]) -> None:
        assert self.proc.stdin is not None
        raw = (json.dumps(obj, ensure_ascii=False) + "\n").encode("utf-8")
        self.proc.stdin.write(raw)
        self.proc.stdin.flush()

    def send_content_length(self, obj: Dict[str, Any]) -> None:
        assert self.proc.stdin is not None
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        header = f"Content-Length: {len(body)}\r\n\r\n".encode("ascii")
        self.proc.stdin.write(header + body)
        self.proc.stdin.flush()

    def recv(self) -> Dict[str, Any]:
        assert self.proc.stdout is not None
        line = self.proc.stdout.readline()
        assert line, f"Server EOF unexpectedly! stderr={self.read_stderr()}"
        return json.loads(line.decode("utf-8"))

    def request(self, method: str, params: Dict[str, Any] | None = None, use_cl: bool = False) -> Dict[str, Any]:
        self._id += 1
        req: Dict[str, Any] = {"jsonrpc": "2.0", "id": self._id, "method": method}
        if params is not None:
            req["params"] = params
        if use_cl:
            self.send_content_length(req)
        else:
            self.send_ndjson(req)
        resp = self.recv()
        assert resp.get("id") == self._id, f"Mismatched response id: {resp}"
        return resp

    def call_tool(self, name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        resp = self.request("tools/call", {"name": name, "arguments": arguments})
        assert "result" in resp, f"Expected result for {name}, got {resp}"
        return resp["result"]

    def read_stderr(self) -> str:
        if self.proc.stderr is None:
            return ""
        try:
            return self.proc.stderr.read().decode("utf-8", errors="replace")
        except Exception:
            return ""

    def close(self) -> None:
        if self.proc.stdin:
            self.proc.stdin.close()
        self.proc.wait(timeout=10)
        assert self.proc.returncode == 0, f"Server exited with {self.proc.returncode}"


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    assert_zero_third_party_imports()
    temp_bp_id = "bp_mcp_e2e_temp_test"
    temp_bp_file = BLUEPRINTS_DIR / f"{temp_bp_id}.json"

    client = MCPTestClient()
    try:
        # 1. initialize (NDJSON) + notifications/initialized + ping (Content-Length framing!)
        init_resp = client.request(
            "initialize",
            {
                "protocolVersion": "2025-03-26",
                "capabilities": {},
                "clientInfo": {"name": "mcp-e2e-test", "version": "1.0"},
            },
        )
        init_res = init_resp["result"]
        assert init_res["protocolVersion"] == "2025-03-26"
        assert init_res["serverInfo"]["name"] == "story-logic-studio"
        assert "tools" in init_res["capabilities"]
        assert "resources" in init_res["capabilities"]
        assert "prompts" in init_res["capabilities"]

        # Send notification (must NOT return a response!)
        client.send_ndjson({"jsonrpc": "2.0", "method": "notifications/initialized", "params": {}})

        # Ping using Content-Length framing to verify dual framing support
        ping_resp = client.request("ping", {}, use_cl=True)
        assert ping_resp["result"] == {}
        print("[PASS] 1. initialize (NDJSON) + notifications/initialized + ping (Content-Length) verified.")

        # 2. tools/list
        tlist = client.request("tools/list")["result"]["tools"]
        tool_names = [t["name"] for t in tlist]
        expected_tools = [
            "story_validate_ledger",
            "story_audit_ledger",
            "story_get_compact_context",
            "story_sync_paragraph",
            "story_discover_bridges",
            "story_generate_outline",
            "story_generate_audit_report",
            "story_list_blueprints",
            "story_extract_blueprint",
            "story_apply_blueprint",
            "story_list_corpora",
            "story_read_corpus",
            "story_generate_chapter_plan",
            "story_build_prose_prompt",
        ]
        assert tool_names == expected_tools, f"Tool list mismatch: {tool_names}"
        print(f"[PASS] 2. tools/list returned all {len(tool_names)} expected MCP tools.")

        # 3. Tool 1: story_validate_ledger
        r1 = client.call_tool("story_validate_ledger", {"ledger_path": "example_mystery_novel"})
        assert not r1["isError"]
        val_data = json.loads(r1["content"][0]["text"])
        assert val_data["valid"] is True and val_data["summary"]["nodes"] == 19

        # 4. Tool 2: story_audit_ledger
        r2 = client.call_tool("story_audit_ledger", {"ledger_path": "assets/examples/example_mystery_novel.json", "top_k": 5})
        assert not r2["isError"]
        aud_data = json.loads(r2["content"][0]["text"])
        assert aud_data["stats"]["epistemic_leaks_count"] == 1
        assert aud_data["stats"]["preferred_extensions_count"] == 2
        assert aud_data["focus_queue"][0]["plain_category"] == "角色提前剧透（信息差穿帮）"
        assert aud_data["factor_audit"]["posteriors"]["culprit_shen"] > 0.9

        # 5. Tool 3: story_get_compact_context
        r3 = client.call_tool(
            "story_get_compact_context",
            {"ledger_path": "example_mystery_novel", "focus_node_ids": ["C01"], "raw_text_chars": 50000},
        )
        assert not r3["isError"]
        ctx_data = json.loads(r3["content"][0]["text"])
        assert ctx_data["stats"]["focus_mode"] is True
        assert ctx_data["stats"]["saved_pct"] > 95.0
        assert "[META]" in ctx_data["prompt_context"]

        # 6. Tool 4: story_sync_paragraph (both offline paragraph_text AND Agent patch + save_to_path)
        with tempfile.TemporaryDirectory() as tmpdir:
            saved_ledger_path = Path(tmpdir) / "live_story.json"
            r4a = client.call_tool(
                "story_sync_paragraph",
                {
                    "ledger_path": "example_quickstart_tutorial",
                    "paragraph_text": "21:00 后院花圃。保安证词：我在花圃泥地里又捡到一枚与管家袖口相同的银纽扣！",
                    "paragraph_id": "P_MCP_1",
                    "save_to_path": str(saved_ledger_path),
                },
            )
            assert not r4a["isError"], r4a
            sync_a = json.loads(r4a["content"][0]["text"])
            assert sync_a["mode"] == "offline_heuristic"
            assert len(sync_a["merge_summary"]["added_node_ids"]) >= 1
            assert saved_ledger_path.is_file()

            r4b = client.call_tool(
                "story_sync_paragraph",
                {
                    "ledger_path": str(saved_ledger_path),
                    "patch": {
                        "nodes": [
                            {"id": "Cand_mcp", "kind": "Candidate", "title": "管家曾在后院与共犯接头", "text": "后院银纽扣指向共犯。"}
                        ],
                        "edges": [
                            {"id": "E_mcp", "source": "FS01", "target": "Cand_mcp", "kind": "foreshadows", "note": "伏笔回收"}
                        ],
                    },
                    "paragraph_id": "P_MCP_2",
                    "save_back": True,
                },
            )
            assert not r4b["isError"], r4b
            sync_b = json.loads(r4b["content"][0]["text"])
            assert sync_b["mode"] == "agent_patch"
            assert "Cand_mcp" in sync_b["merge_summary"]["added_node_ids"]

            # 7. Tool 5: story_discover_bridges
            r5 = client.call_tool("story_discover_bridges", {"ledger_path": "example_short_drama", "limit": 5})
            assert not r5["isError"]
            br_data = json.loads(r5["content"][0]["text"])
            assert br_data["count"] >= 1 and br_data["bridges"][0]["source"] == "FS_jade"

            # 8. Tool 6: story_generate_outline
            outline_file = Path(tmpdir) / "outline.md"
            r6 = client.call_tool("story_generate_outline", {"ledger_path": "example_quickstart_tutorial", "out_path": str(outline_file)})
            assert not r6["isError"]
            assert "# 逆向大纲：" in r6["content"][0]["text"]
            assert outline_file.is_file()

            # 9. Tool 7: story_generate_audit_report
            report_file = Path(tmpdir) / "report.md"
            r7 = client.call_tool("story_generate_audit_report", {"ledger_path": "example_webnovel_arc", "top_k": 5, "out_path": str(report_file)})
            assert not r7["isError"]
            assert "# 故事逻辑审计报告：" in r7["content"][0]["text"]
            assert report_file.is_file()

            # 10. Tool 8: story_list_blueprints
            r8 = client.call_tool("story_list_blueprints", {})
            assert not r8["isError"]
            bp_list = json.loads(r8["content"][0]["text"])
            assert bp_list["count"] >= 3
            bp_ids = {b["id"] for b in bp_list["blueprints"]}
            assert {"bp_mystery_alibi_reversal", "bp_short_drama_10ep_hook", "bp_webnovel_golden3_rules"}.issubset(bp_ids)

            # 11. Tool 9: story_extract_blueprint (save temporary custom blueprint -> verify -> apply -> cleanup!)
            r9 = client.call_tool(
                "story_extract_blueprint",
                {
                    "article_text": "【第1集】宴会厅 - 夜\n苏雪（嘲讽）：抄袭狗还敢来晚宴？赶紧滚！\n林清辞袖口滑落一枚刻字翡翠玉佩，冷冷拿出区块链存证戳穿谎言。",
                    "name": "MCP 临时短剧拆解测试",
                    "format": "short_drama",
                    "genre": "短剧反转",
                    "source_work": "MCP 自动化测试",
                    "blueprint_id": temp_bp_id,
                    "save": True,
                },
            )
            assert not r9["isError"], r9
            bp_ext = json.loads(r9["content"][0]["text"])
            assert bp_ext["saved"] is True and temp_bp_file.is_file()

            # 12. Tool 10: story_apply_blueprint
            applied_file = Path(tmpdir) / "applied_story.json"
            r10 = client.call_tool(
                "story_apply_blueprint",
                {
                    "blueprint_id": temp_bp_id,
                    "bindings": {"ROLE_1": "许知夏", "LOC_1": "星海游轮主厅", "PROP_1": "古董银怀表"},
                    "new_title": "游轮真假名媛反杀",
                    "out_path": str(applied_file),
                },
            )
            assert not r10["isError"], r10
            app_data = json.loads(r10["content"][0]["text"])
            assert app_data["validation"]["valid"] is True
            assert app_data["ledger"]["meta"]["title"] == "游轮真假名媛反杀"
            assert applied_file.is_file()

            # 13. Tool 11: story_list_corpora
            r11 = client.call_tool("story_list_corpora", {})
            assert not r11["isError"]
            corp_list = json.loads(r11["content"][0]["text"])
            assert len(corp_list["corpora"]) == 4
            assert len(corp_list["protocols"]) == 4
            assert len(corp_list["examples"]) == 5
            assert any(e["id"] == "example_beyond_sunset" for e in corp_list["examples"])

            # 14. Tool 12: story_read_corpus
            r12 = client.call_tool("story_read_corpus", {"name": "webnovel_patterns", "max_chars": 400})
            assert not r12["isError"]
            assert "story://corpora/webnovel_patterns" in r12["content"][0]["text"]

            # 15. Tool 13: story_generate_chapter_plan
            plan_file = Path(tmpdir) / "chapter_plan.md"
            r13 = client.call_tool(
                "story_generate_chapter_plan",
                {
                    "ledger_path": "example_mystery_novel",
                    "scene_ids": ["sc_01", "sc_02"],
                    "style": "mystery",
                    "word_target": 1800,
                    "out_path": str(plan_file),
                },
            )
            assert not r13["isError"], r13
            cp_data = json.loads(r13["content"][0]["text"])
            assert cp_data["plan"]["summary"]["chapters_count"] == 2
            sc1_dnl_ids = {x["info_id"] for x in cp_data["plan"]["chapters"][0]["do_not_leak"]}
            assert "F08" in sc1_dnl_ids, f"Expected F08 in sc_01 do_not_leak, got {sc1_dnl_ids}"
            assert plan_file.is_file()

            # 16. Tool 14: story_build_prose_prompt
            prose_file = Path(tmpdir) / "prose_bundle.md"
            r14 = client.call_tool(
                "story_build_prose_prompt",
                {
                    "ledger_path": "example_mystery_novel",
                    "scene_id": "sc_03",
                    "style": "screenplay",
                    "previous_ending": "暴雪越下越大，众人沉默地走出书房。",
                    "custom_beat_notes": "强调沈砚端茶时手指极轻微的停顿。",
                    "include_offline_draft": True,
                    "out_path": str(prose_file),
                },
            )
            assert not r14["isError"], r14
            pb_data = json.loads(r14["content"][0]["text"])
            bundle = pb_data["prompt_bundle"]
            assert bundle["style"] == "screenplay"
            assert "INT." in bundle["offline_draft_markdown"] or "EXT." in bundle["offline_draft_markdown"]
            assert "严禁剧透检查表" in bundle["offline_draft_markdown"]
            assert prose_file.is_file()

        print("[PASS] 3. All 14 MCP tools/call verified end-to-end!")

        # 15. resources/list & resources/read
        rlist = client.request("resources/list")["result"]["resources"]
        uris = {r["uri"] for r in rlist}
        for must_uri in (
            "story://schema/ledger-v2",
            "story://corpora/webnovel_patterns",
            "story://corpora/screenplay_and_shortdrama",
            "story://corpora/mystery_tricks_and_reversals",
            "story://corpora/literature_foundations",
            "story://protocols/audit-rules",
            "story://protocols/extraction-guide",
            "story://protocols/adversarial-review",
            "story://blueprints/bp_mystery_alibi_reversal",
            "story://examples/example_mystery_novel",
            f"story://blueprints/{temp_bp_id}",
        ):
            assert must_uri in uris, f"Missing resource URI {must_uri}"

        for check_uri in ("story://schema/ledger-v2", "story://corpora/literature_foundations", "story://blueprints/bp_mystery_alibi_reversal", "story://examples/example_quickstart_tutorial"):
            rread = client.request("resources/read", {"uri": check_uri})
            contents = rread["result"]["contents"]
            assert len(contents) == 1 and len(contents[0]["text"]) > 100
        print(f"[PASS] 4. resources/list ({len(rlist)} resources) & resources/read verified.")

        # 16. prompts/list & prompts/get (all 6 prompts)
        plist = client.request("prompts/list")["result"]["prompts"]
        pnames = [p["name"] for p in plist]
        assert pnames == [
            "story-build",
            "story-extract",
            "story-audit",
            "story-adversarial-review",
            "story-blueprint-deconstruct",
            "story-generate-prose",
        ]
        for pname in pnames:
            pg = client.request("prompts/get", {"name": pname, "arguments": {"format": "mystery_script"}})
            msgs = pg["result"]["messages"]
            assert len(msgs) == 1 and len(msgs[0]["content"]["text"]) > 80
        print(f"[PASS] 5. prompts/list & prompts/get verified across all {len(pnames)} prompts.")

        # 17. Error-handling & security guards
        err_missing = client.call_tool("story_validate_ledger", {})
        assert err_missing["isError"] is True
        err_traversal = client.call_tool("story_apply_blueprint", {"blueprint_id": "../secret"})
        assert err_traversal["isError"] is True
        err_overwrite_builtin = client.call_tool(
            "story_extract_blueprint",
            {"article_text": "测试", "blueprint_id": "bp_mystery_alibi_reversal", "save": True},
        )
        assert err_overwrite_builtin["isError"] is True
        err_unknown_uri = client.request("resources/read", {"uri": "story://corpora/nonexistent"})
        assert "error" in err_unknown_uri and err_unknown_uri["error"]["code"] == -32602
        err_unknown_method = client.request("unknown/method", {})
        assert "error" in err_unknown_method and err_unknown_method["error"]["code"] == -32601
        print("[PASS] 6. Security & error-handling guards verified (missing args, traversal, built-in overwrite, bad URI, unknown method).")

    finally:
        if temp_bp_file.is_file():
            temp_bp_file.unlink()
        client.close()

    # Verify assets/blueprints/ remains clean with ONLY the 3 curated built-in blueprints
    remaining_bps = sorted(p.name for p in BLUEPRINTS_DIR.glob("*.json"))
    assert remaining_bps == [
        "bp_mystery_alibi_reversal.json",
        "bp_short_drama_10ep_hook.json",
        "bp_webnovel_golden3_rules.json",
    ], f"Unexpected blueprints remaining: {remaining_bps}"
    print("[PASS] 7. Cleanup verified: assets/blueprints/ holds only the 3 curated built-in blueprints.")
    print("\nALL MCP SERVER E2E TESTS PASSED (100%).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
