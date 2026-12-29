# Story Logic Studio — Zero-Dependency MCP Server

`mcp_server/server.py` 是 **Story Logic Studio** 的标准 **Model Context Protocol (MCP)** 服务端（JSON-RPC 2.0 over `stdio`）。  
**100% Python 3.10+ 标准库实现（零第三方依赖）**，同时兼容换行分隔 JSON-RPC（NDJSON，MCP `2024-11-05` / `2025-03-26` 标准）与 `Content-Length` 帧格式，原生强制 UTF-8 二进制读写（Windows 中文零乱码）。

接入后，**Antigravity、Claude Desktop、Claude Code、Cursor、Windsurf、Codex、OpenClaw** 等任意支持 MCP 的 Agent 平台，都可以直接调用 Story Logic Studio 的 **14 个逻辑审计与写作工具**、**静态/动态资源库**与 **6 套工作流提示词模板**。

---

## 1. 各大 Agent 平台一键接入配置

将下列配置中的 `<PATH_TO_REPO>` 替换为你的本地仓库绝对路径（例如 Windows 下 `C:/path/to/story-logic-studio` 或 macOS/Linux 下 `/Users/you/story-logic-studio`）。

### Antigravity（`~/.gemini/antigravity/mcp_config.json`）

```json
{
  "mcpServers": {
    "story-logic-studio": {
      "command": "uv",
      "args": ["run", "python", "<PATH_TO_REPO>/mcp_server/server.py"]
    }
  }
}
```

### Claude Desktop（`claude_desktop_config.json`）

```json
{
  "mcpServers": {
    "story-logic-studio": {
      "command": "uv",
      "args": ["run", "python", "<PATH_TO_REPO>/mcp_server/server.py"]
    }
  }
}
```

> 若系统已直接配置 Python 3.10+ 环境变量，也可把 `"command"` 设为 `"python3"`（或 `"python"`），`"args"` 设为 `["<PATH_TO_REPO>/mcp_server/server.py"]`。

### Claude Code（CLI 一行注册）

```bash
claude mcp add story-logic-studio -- uv run python "<PATH_TO_REPO>/mcp_server/server.py"
```

### Cursor（`.cursor/mcp.json` 或全局设置）

```json
{
  "mcpServers": {
    "story-logic-studio": {
      "command": "uv",
      "args": ["run", "python", "<PATH_TO_REPO>/mcp_server/server.py"]
    }
  }
}
```

### Windsurf / Codex / OpenClaw

- **Windsurf**（`~/.codeium/windsurf/mcp_config.json`）：与上方 `mcpServers` JSON 结构完全一致。
- **Codex**（`~/.codex/config.toml`）：

```toml
[mcp_servers.story-logic-studio]
command = "uv"
args = ["run", "python", "<PATH_TO_REPO>/mcp_server/server.py"]
```

---

## 2. 提供的 14 个 MCP Tools

所有接受账本的工具均支持传入 `ledger_path`（文件路径或内置示例 ID，如 `"example_mystery_novel"`）**或**直接传入内联 `ledger` JSON 对象。

| # | Tool 名称 | 核心能力 | 关键参数 |
| :-: | :--- | :--- | :--- |
| 1 | `story_validate_ledger` | 校验 `story_ledger.json` v2.0 结构与引用完整性 | `ledger_path` / `ledger` |
| 2 | `story_audit_ledger` | 完整 5 结构逻辑审计（Dung Grounded/Preferred + 信息差/时空 + 三道筛 + FactorGraph 留一法 + Swanson 桥接 + Max-Heap Top-K） | `ledger_path` / `ledger`, `top_k`, `bridge_limit` |
| 3 | `story_get_compact_context` | 生成以图代文超紧凑上下文（免读万字上文，实测省 85%–98% Token），支持 1-hop 聚焦收窄 | `ledger_path` / `ledger`, `focus_node_ids`, `raw_text_chars` |
| 4 | `story_sync_paragraph` | 边写边长图增量同步：离线快抽 `paragraph_text` 或合并 Agent 提供的 `patch`，保留既有画布布局、安全重映射冲突 ID 并立即跑体检 | `ledger_path` / `ledger`, `paragraph_text` / `patch`, `paragraph_id`, `save_to_path`, `save_back` |
| 5 | `story_discover_bridges` | Swanson ABC 跨场景共享锚点伏笔/回调桥接发现 | `ledger_path` / `ledger`, `limit` |
| 6 | `story_generate_outline` | 生成 Markdown 逆向大纲（角色认知边界 + 5 槽位场景时间线 + 信息差演进表 + 伏笔回收矩阵） | `ledger_path` / `ledger`, `out_path` |
| 7 | `story_generate_audit_report` | 生成完整 Markdown 逻辑审计报告 | `ledger_path` / `ledger`, `top_k`, `out_path` |
| 8 | `story_list_blueprints` | 列出 `assets/blueprints/` 中所有内置与自建可复用结构模版及槽位 DNA | `format`（可选） |
| 9 | `story_extract_blueprint` | 将账本或好文章 `article_text` 实体脱敏抽象为 `Blueprint v1.0`（`{{ROLE_1}}`/`{{LOC_1}}`/`{{PROP_1}}`），可选持久化保存 | `ledger_path` / `ledger` / `article_text`, `name`, `blueprint_id`, `save` |
| 10 | `story_apply_blueprint` | 按新角色/地点/道具 `bindings` 一键套入模版生成全新合规 `story_ledger.json` 并自动体检 | `blueprint_id` / `blueprint_path` / `blueprint`, `bindings`, `new_title`, `out_path` |
| 11 | `story_list_corpora` | 列出 4 套实战叙事语料库、4 份协议规范与 4 套内置范例 | 无 |
| 12 | `story_read_corpus` | 按名称或 `story://` URI 动态读取语料库、协议文档或示例账本 | `name`, `max_chars` |
| 13 | `story_generate_chapter_plan` | 将逻辑流程图直接编译为按场景排序的章纲节拍表（含必写事实、证词潜台词、严禁提前剧透锁单 `do_not_leak`、伏笔埋设/回收与前置预警） | `ledger_path` / `ledger`, `scene_ids`, `style`, `pov`, `tone`, `word_target`, `out_path` |
| 14 | `story_build_prose_prompt` | 基于流程图 + 1-hop 紧凑图谱上下文编译受约束正文 Prompt 套件（`system_prompt`/`user_prompt`/`combined_prompt`/`constraints_checklist`）及零 API Key 离线结构化草稿 | `ledger_path` / `ledger`, `scene_id`, `style`, `pov`, `tone`, `word_target`, `previous_ending`, `custom_beat_notes`, `include_offline_draft`, `out_path` |

---

## 3. 提供的 MCP Resources（静态 + 动态）

| URI | 对应内容 | MIME |
| :--- | :--- | :--- |
| `story://schema/ledger-v2` | `references/ledger-schema.md`（账本 v2.0 与引擎接口规范） | `text/markdown` |
| `story://corpora/webnovel_patterns` | 网文黄金三章、爽点循环、五大雷区与反套路语料库 | `text/markdown` |
| `story://corpora/screenplay_and_shortdrama` | 影视三幕、爆款竖屏短剧前 10 集付费卡点与剧本杀信息差语料库 | `text/markdown` |
| `story://corpora/mystery_tricks_and_reversals` | 6 大不可能犯罪分类、21 部经典、物理心理诡计与反转库 | `text/markdown` |
| `story://corpora/literature_foundations` | 23 篇已核验学术文献（含 DOI）+ 8 部叙事学/剧作经典 | `text/markdown` |
| `story://protocols/audit-rules` | 三道筛、信息差与多选项对话修复规范 | `text/markdown` |
| `story://protocols/extraction-guide` | 长篇/剧本分块反抓与 `Gap` 显式标记规范 | `text/markdown` |
| `story://protocols/adversarial-review` | 设计者 vs 侦探（Mode A 找茬 + Mode B 盲推）对抗压测协议 | `text/markdown` |
| `story://blueprints/<id>` | 动态枚举 `assets/blueprints/*.json` 全部内置与自建模版 | `application/json` |
| `story://examples/<id>` | 动态枚举 `assets/examples/*.json` 全部 4 套可运行示例账本 | `application/json` |

---

## 4. 提供的 6 套 MCP Prompts

| Prompt 名称 | 用途 | 可选参数 |
| :--- | :--- | :--- |
| `story-build` | Mode 1 · 从零搭建反脑补故事大纲 | `premise`, `format`, `genre` |
| `story-extract` | Mode 2 · 原文反抓大纲（严禁脑补，缺失标 `Gap`） | `format`, `source_ref` |
| `story-audit` | Mode 3 · 全流程逻辑体检与高优焦点分批修复 | `ledger_path`, `top_k` |
| `story-adversarial-review` | Mode 4 · 双智能体对抗审稿（Mode A 找茬 + Mode B 盲推） | `ledger_path`, `mode` |
| `story-blueprint-deconstruct` | 好文章拆解存模版 → 下次创作填空一键套入 | `source_work`, `format`, `new_premise` |
| `story-generate-prose` | 流程图自动编译章纲 → 严禁剧透约束写正文 → 回写图谱验错闭环 | `ledger_path`, `scene_id`, `style`, `word_target` |

---

## 5. 本地自测

运行完整端到端子进程测试套件（覆盖 `initialize`、`ping`、`tools/list`、全部 14 个 `tools/call`、`resources/list` + `read`、`prompts/list` + `get`、`Content-Length` 与 NDJSON 双帧格式以及异常输入防护）：

```bash
uv run python mcp_server/test_mcp.py
```
