# Story Logic Studio — 全生命周期故事与剧本逻辑工坊

**简体中文** | [English](README.en.md)

[![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](engine/story_audit.py)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero%20(Stdlib%20Only)-059669)](docs/DESIGN.md)
[![MCP Ready](https://img.shields.io/badge/MCP-14%20Tools%20%7C%20stdio-0071E3)](mcp_server/README.md)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-Antigravity%20%7C%20Claude%20%7C%20Codex-6366F1)](SKILL.md)
[![ComfyUI-Style WebUI](https://img.shields.io/badge/WebUI-Light%20%26%20Dark%20Canvas-0F172A)](#可视化剧情画布track-3-webui)
[![License: MIT](https://img.shields.io/badge/License-MIT-D97706)](LICENSE)

> **把“AI 不脑补”做成确定性工程机制：支持从一个想法推演逻辑图或拆解优秀文章提取可复用模版，按流程图节点自动编章纲（附 `🚫 严禁剧透锁`）一键生成剧情正文，边写边画以图代文省 85%–98% Token，并原生支持标准 MCP 与明暗双主题可视化画布。**

**Story Logic Studio** 是一套面向长篇小说、影视剧本、竖屏微短剧与推理/剧本杀的全生命周期创作与逻辑审计工具，采用**三轨互通**设计，共用同一份标准逻辑账本（`story_ledger.json` v2.0）、可复用蓝图模版库（`assets/blueprints/`）与 **100% Python 标准库零依赖引擎**（`engine/story_audit.py`）：

- **端到端创作闭环 · 想法 / 扒模版 → 逻辑图推演 → 自动编章纲 → 一键生成剧情正文**：有灵感时从零推演并体检逻辑图；没灵感时粘贴优秀小说/爆款短剧一键脱敏抽成 `{{ROLE_1}}` / `{{LOC_1}}` / `{{PROP_1}}` 骨架存入模版库，填入你的新角色一键套入；随后直接基于流程图节点编译强约束章纲（自动注入**`🚫 严禁剧透锁`**、必写事实、伏笔埋收与章末钩子），一键生成小说、推理、影视剧本或竖屏短剧正文！
- **轨道 1 · 跨平台 AI Agent Skill（[`SKILL.md`](SKILL.md)）**：兼容 Antigravity、Claude Code、Codex、OpenClaw，覆盖从零搭建、原文反抓、拆书套模版、章纲/正文编译、三道筛体检与设计者 vs 侦探对抗压测。
- **轨道 2 · 零依赖标准 MCP Server（[`mcp_server/server.py`](mcp_server/README.md)）**：原生 JSON-RPC 2.0 over `stdio`，向主流 Agent 平台直接暴露 **14 个逻辑与创作工具**、**17+ 语料与蓝图资源**和 **6 套工作流提示词**。
- **轨道 3 · ComfyUI 风格明暗双主题画布（`webui/`）**：无需 Node.js、无需 API Key 即可本地离线运行，支持**流程图一键生成章纲/正文**、**边写段落边长流程图（以图代文省 85%–98% Token）**、**常驻侧边 AI 助手**与**内置模版库一键拆解/套入**。

---

## 动画介绍

### 1. 实战演练：《落日之外》从点子笔记到逻辑体检与剧本正文（90s）

[![Story Logic Studio 《落日之外》全流程实战演示](assets/showcase/beyond_sunset_demo_poster.png)](assets/showcase/story_logic_studio_beyond_sunset_demo.mp4)

> **[▶ 点击观看《落日之外》实战演练视频（90s · 1920×1080 · 30fps · H.264 + 立体声配乐）](assets/showcase/story_logic_studio_beyond_sunset_demo.mp4)**  
> 以真实四人校园本格推理笔记《落日之外》（`assets/examples/example_beyond_sunset.json`）为基础，完整实演：点子拆分上画布（`Fact`/`Claim`/`Red Herring`/`Gap`）→ 一键揪出原稿 3 处隐患（窗帘关闭戳穿目击、失踪旗杆待补缺口、照片前一天与竞赛楼未开放硬冲突）→ 双极支持破局与 4 嫌疑人 FactorGraph 验真 → 编译 4 轮章纲（含 26 条 `🚫 严禁剧透锁`）并生成第 1 轮正文初稿 → 脱敏存为校园推理模版。

### 2. 专题演示：想法 / 扒模版 → 逻辑图推演 → 一键生成章纲与正文（80s）

[![Story Logic Studio 想法与扒模版到章纲正文专题演示](assets/showcase/flow_to_prose_poster.png)](assets/showcase/story_logic_studio_flow_to_prose.mp4)

> **[▶ 点击观看专题演示动画（80s · 1920×1080 · 30fps · H.264 + 立体声配乐）](assets/showcase/story_logic_studio_flow_to_prose.mp4)**  
> 完整展示两条创作起点（有灵感从零推演逻辑图 vs 没想法拆解优秀文章提取模版并套入新设定）→ 节点自动编译带 `🚫 严禁剧透锁` 的强约束章纲 → 按小说 / 影视剧本 / 竖屏短剧格式一键生成剧情正文。

### 3. 全功能总览介绍动画（86s）

[![Story Logic Studio 全功能总览介绍动画](assets/showcase/keynote_poster.png)](assets/showcase/story_logic_studio_keynote.mp4)

> **[▶ 点击观看全功能总览动画（86s · 1920×1080 · 30fps · H.264 + 立体声配乐）](assets/showcase/story_logic_studio_keynote.mp4)**  
> 依次演示：长篇写作痛点 → 节点出身分层与双极论证不动点切换 → 信息差雷达、Swanson 伏笔桥接与因子图留一法/成组检验 → 边写边长图（对比 5 万字前文最高节省 **98.2%** 上下文 Token）→ 拆书存模版再创作 → MCP 全平台接入及明暗双主题切换。动画源码位于 `promo/`。

---

## 30 秒上手导览

不用先读完设计文档也能立刻开用，只需记住 **3 步核心流程**：

| 步骤 | 你做什么 | 系统帮你做什么 |
| :-: | :--- | :--- |
| **① 拆好文套模版 / 边写边画** | 在顶部 **`📚 模版库`** 粘贴好文章一键拆成骨架并填入你的新角色再创作，或在左侧 **`✍️ 边写边画`** 逐段写故事 / 选入门演示 | 自动将好文抽象为可复用槽位模版，或按段向右长出场景与节点，绝不替原文脑补；**AI 只读紧凑节点而非数万字上文，实测省 85%–98% Token** |
| **② 画布编卡片、常驻侧边协作** | 中栏画布（支持 **`☀️ 明色` / `🌙 暗色`** 一键切换）拖拽卡片与连线，右侧常驻 **`✦ AI 助手`** 协同构思与挑刺 | 用二维空间代替脑记，随时点顶部 **`📖 图例`** 一页看懂全部颜色与快捷键 |
| **③ 一键体检 + 编章纲生成正文** | 点 **`▶ 运行逻辑审计`** 聚光修掉穿帮后，点 **`✨ 生成章纲/正文`** 选体裁与视角即可顺序出章纲与剧情正文 | 自动注入 `🚫 严禁剧透锁`、必写事实与伏笔回收，无 Key 也能一键出离线结构化初稿或复制强约束 Prompt |

```powershell
# 一条命令启动本地可视化工作台（Python 3.10+，零第三方依赖，默认加载 2 场 7 节点入门演示与 6 步新手引导）
uv run python webui/server.py --port 8765 --open
```

---

## 架构概览与设计文档

> **📄 完整数据结构定义、双极论证归约算法、因子图留一法与成组检验公式、已知边界与评估计划，请阅读：[`docs/DESIGN.md`](docs/DESIGN.md)**

```mermaid
flowchart LR
    subgraph CORE["零依赖核心内核（Python 3.10+ Stdlib）"]
        LEDGER["story_ledger.json v2.0 + assets/blueprints/ 模版库"]
        ENGINE["engine/story_audit.py（5 槽位信息差 · 双极论证与 Dung 不动点 · 三道筛 · 因子图 · 最大堆焦点队列 · 紧凑上下文）"]
        LEDGER <--> ENGINE
    end

    subgraph TRACKS["三轨互通接入层"]
        T1["轨道 1 · AI Agent Skill（SKILL.md + 4 套行业语料 + Mode 4 侦探对抗）"]
        T2["轨道 2 · 标准 MCP Server（mcp_server/server.py · 14 Tools · 17+ Resources · 6 Prompts）"]
        T3["轨道 3 · ComfyUI 明暗双主题画布（边写边画 · 常驻 AI · 拆书模版库 · 章纲/正文生成）"]
    end

    ENGINE <--> T1
    ENGINE <--> T2
    ENGINE <--> T3
```

**五条核心工程机制**：
1. **拆解优秀文章 → 保存模版 → 按模版再创作**：基于实体不变性将任意优秀章节/剧本脱敏抽离为 `{{ROLE_1}}` / `{{LOC_1}}` / `{{PROP_1}}` 槽位并持久化至 `assets/blueprints/`，保留完整因果与信息差拓扑，下次创作填入新设定即可一键套入骨架。
2. **出身即权限（防静默脑补）**：严格区分客观镜头 `Fact`、角色台词 `Claim`（自动挂可攻击诚实前提 `P_honest`）、铁律 `Rule`、伏笔 `Foreshadow` 与显式断层 `Gap`；AI 派生的 `Candidate`/`Hyp` 永为 `pending` 态，未经作者拍板绝不转正。
3. **按时间序的角色已知信息与时空检查**：沿场景真实时间序 `order` 累加追踪每个角色的已知信息集合，自动抓出未学先知的 `EPISTEMIC_LEAK`（0.98）与同时间分身 `SPATIOTEMPORAL_CONFLICT`（0.94）。
4. **双极论证（Cayrol 2005）+ Dung (1995) 不动点**：`supports` 通过传递性支持攻击破除矛盾平局且不误伤无攻击节点；自动求解 Grounded 底座与 Preferred 自洽分支（超上限 `|U|>24` 或 `80,000` 步时诚实发出 `PREFERRED_TRUNCATED` 提示）。
5. **三道筛 + 因子图成组检验 + 以图代文省 Token**：第 1 筛查冲突与级联、第 2 筛（并集溯源）区分遗忘伏笔与红鲱鱼/冷备份并推荐 Swanson 跨场次桥接、第 3 筛拦截机械降神/OOC 并通过**单条留一法 + 小组离开检验**识别真实冗余线索；增量写作仅向 AI 传紧凑节点骨架，较 5 万字前文省 **85%–98%** Token。

---

## 可视化剧情画布（Track 3 WebUI）

```powershell
uv run python webui/server.py --port 8765 [--host 127.0.0.1] [--open]
```

- **「✨ 流程图 → 章纲 → 剧情正文」双步强约束生成工作台**：从左侧写作台 **`✨ 生成章纲/正文`**、`📚 模版库` **`✨ 套入并生成章纲/正文`**、右侧 AI 快捷芯片或 `📁 文件 / 导出 ▾` 均可一键直达；左栏自动把节点脚本编排为带 `✓ 必写事实`、`💬 台词潜台词`、`🚫 严禁剧透锁`、`🎯 伏笔埋/收` 与 `🪝 章末钩子` 的可编辑章纲卡；右栏支持 `novel` / `mystery` / `screenplay` / `short_drama` 4 种风格一键生成单章或顺序生成全章（自动衔切上章末尾 200 字纯尾韵），无 Key 时提供 **`🧩 离线生成正文初稿`** 与 **`📋 复制强约束 Prompt`**，支持一键导入左侧写作台或导出 `.md`。
- **顶部 `📚 模版库`（拆解好文章存模版 & 一键套入再创作）**：粘贴优秀小说/短剧/剧本（支持 AI 拆解或**⚡ 离线免 Key 拆解**）或脱敏当前画布即可保存骨架至 `assets/blueprints/`；预置 3 套精选模版（推理密室 / 竖屏短剧前 10 集 / 网文黄金三章规则），下次填入新角色/地点/道具点 **`✨ 套入模版生成画布`** 或 **`✨ 套入并生成章纲/正文`** 即刻出稿。
- **左栏双模式（`📦 节点库` ↔ `✍️ 边写边画`）**：逐段写作自动向右长出新节点与连线（100% 保留已有布局），支持 **🤖 LLM 增量抽**、**⚡ 本地即时快抽（零 Key 离线可用）**、`▶ 试玩：逐段写故事看图生长`、`自动换段同步`、可点击聚光的 `已同步段落流` 与 `⬇ 导出全文`。
- **右栏常驻三标签（`✦ AI 助手` | `⚙ 属性检查` | `🛡 逻辑体检`）**：常驻侧边永不遮挡画布；AI 助手内置实时 `⚡ 仅传 X/Y 节点` 省 Token 胶囊、1-hop 极省聚焦开关、5 个快捷动作筹码与聊天泡泡内嵌 `➕ 一键添加到画布（待审态）`；无 Key 时提供离线图谱问答与复制提示词/贴 JSON；密钥仅存浏览器 `localStorage`，经本地 `/api/llm/proxy` 转发绝不落盘。
- **明暗双主题与零门槛引导**：顶部 **`☀️ 明色` / `🌙 暗色`** 无闪烁切换画廊明色与曜石暗色并同步重绘 SVG 连线与 `<canvas>` 小地图；内置欢迎启动器、**6 步聚光灯新手引导**（`🎓 引导`）、`📖 图例` 速查、Focus Spotlight 聚光暗淡与 `[显示全部]`，适配 `1280×800` 及 `1440×900` 屏幕。

---

## MCP Server 快速接入（Track 2 · 零依赖全平台直连）

[`mcp_server/server.py`](mcp_server/README.md) 实现了标准 **Model Context Protocol（JSON-RPC 2.0 over `stdio`）**，**100% Python 标准库、零第三方依赖**，兼容 NDJSON 与 `Content-Length` 双帧格式与 Windows UTF-8 中文。提供 **14 个 Tools**（含 `story_extract_blueprint` 拆书存模版、`story_apply_blueprint` 套模版再创作、`story_generate_chapter_plan` 流程图编章纲与 `story_build_prose_prompt` 强约束正文生成）、**17+ 静态/动态 Resources** 与 **6 套工作流 Prompts**（完整契约见 [`mcp_server/README.md`](mcp_server/README.md)）。

将 `<PATH_TO_REPO>` 替换为本地仓库绝对路径即可接入：

- **Antigravity** (`~/.gemini/antigravity/mcp_config.json`) / **Claude Desktop** / **Cursor** (`.cursor/mcp.json`) / **Windsurf**：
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
- **Claude Code（CLI 一行注册）**：
  ```bash
  claude mcp add story-logic-studio -- uv run python "<PATH_TO_REPO>/mcp_server/server.py"
  ```
- **Codex（`~/.codex/config.toml`）**：
  ```toml
  [mcp_servers.story-logic-studio]
  command = "uv"
  args = ["run", "python", "<PATH_TO_REPO>/mcp_server/server.py"]
  ```
- **一键运行全协议端到端自测**：
  ```powershell
  uv run python mcp_server/test_mcp.py
  ```

---

## 行业实战语料库与对抗审稿

Agent 通过渐进披露按体裁按需加载 `references/corpora/` 中的实战语料，并支持 Mode 4 双智能体对抗压测：

| 资料文件 | 适用场景 | 核心内容 |
| :--- | :--- | :--- |
| [`webnovel_patterns.md`](references/corpora/webnovel_patterns.md) | 网文连载（起点/番茄/晋江） | 黄金三章、5 步爽点循环、4 种断章卡点、5 大主流题材吃书雷区与 Swanson 长篇伏笔回收 |
| [`screenplay_and_shortdrama.md`](references/corpora/screenplay_and_shortdrama.md) | 影视剧本 · 竖屏微短剧 · 剧本杀 | 三幕与救猫咪 15 节拍、60–100 集竖屏短剧付费卡点结构、6 大爆款模板与 6 类穿帮案例库 |
| [`mystery_tricks_and_reversals.md`](references/corpora/mystery_tricks_and_reversals.md) | 推理小说 · 悬疑反转 · 软科幻 | 6 大不可能分类、21 部经典参考、物理/心理诡计模板、5 类多重反转与反思维定式清单 |
| [`adversarial-review.md`](references/adversarial-review.md) | **Mode 4 · 设计者 vs 侦探对抗** | 严格信息隔离的 Mode A（6 维找茬）+ Mode B（不看底牌盲推验证）+ 5 维 50 分量化评分卡 |
| [`literature_foundations.md`](references/corpora/literature_foundations.md) | 背景理论参考库 | 认知、论证、概率图与叙事学背景文献参考 |

---

## 快速开始（Agent Skill 与 CLI）

### 1. 作为 Agent Skill 安装（Track 1）
将本仓库整个目录复制到对应平台的 Skills 目录即可自动激活：
- **Antigravity**：`~/.gemini/antigravity/skills/story-logic-studio`（或工作区 `.agents/skills/story-logic-studio`）
- **Claude Code / Codex / OpenClaw**：各自对应的 `skills/story-logic-studio` 目录

### 2. 直接运行零依赖 CLI 引擎（内置 5 套示例 + 3 套蓝图）
```powershell
# 校验与全量逻辑审计（内置 5 套示例：example_quickstart_tutorial / beyond_sunset / mystery_novel / short_drama / webnovel_arc）
uv run python engine/story_audit.py validate assets/examples/example_beyond_sunset.json
uv run python engine/story_audit.py audit assets/examples/example_beyond_sunset.json --top-k 5

# 拆解优秀文章/账本为可复用模版 & 填空套入再创作
uv run python engine/story_audit.py blueprint-extract assets/examples/example_mystery_novel.json --name "经典密室骨架" --out my_bp.json
uv run python engine/story_audit.py blueprint-apply assets/blueprints/bp_mystery_alibi_reversal.json --title "雾岛灯塔案" --bind ROLE_1=林雾 --bind LOC_1=旧灯塔 --out new_story.json

# 按流程图节点自动编译带「严禁剧透锁」的章纲 & 生成 4 种风格的强约束正文 Prompt / 离线初稿
uv run python engine/story_audit.py chapter-plan assets/examples/example_mystery_novel.json --style mystery --word-target 1500 --out chapter_plan.md
uv run python engine/story_audit.py prose-prompt assets/examples/example_mystery_novel.json --scene sc_01 --style mystery --out ch01_draft.md

# 提取极省 Token 紧凑图谱上下文（支持 --focus 1-hop 聚焦与节省率估算）
uv run python engine/story_audit.py context assets/examples/example_mystery_novel.json --focus H_wpn_brass,H_wpn_ice --raw-chars 50000

# Swanson 跨场景桥接 / Markdown 逆向大纲与审计报告导出
uv run python engine/story_audit.py bridges assets/examples/example_short_drama.json --limit 10
uv run python engine/story_audit.py outline assets/examples/example_webnovel_arc.json --out outline.md
uv run python engine/story_audit.py report assets/examples/example_webnovel_arc.json --top-k 10 --out report.md
```

<details>
<summary>查看真实 CLI 审计输出示例（<code>example_mystery_novel.json</code>）</summary>

```text
=== Story Logic Studio Audit: 雪夜钟楼密室案 (mystery_script) ===
Stats: nodes=19 edges=14 scenes=5 | epistemic_leaks=1 hard_conflicts=0 spatiotemporal=0 cascade=0 preferred_exts=2 unpaid_fs=1 islands=0 deus=0 bridges=10

--- Top-5 Priority Focus Queue (Max-Heap) ---
1. [0.98][EPISTEMIC_LEAK] 信息差穿帮：林深(char_lin) 提前知晓 F08「钟楼蓝图证实壁炉旋转暗门」
2. [0.78][MULTI_INTERPRETATION_TIEBREAK] 多不动点僵局：存在 2 套自洽解释（H_wpn_brass vs H_wpn_ice）
3. [0.68][UNPAID_FORESHADOW] 伏笔未回收：FS02 刻字“1998”古董黄铜怀表
4. [0.62][PENDING_APPROVAL] 待拍板节点：Cand_entered 沈砚于 20:35 经暗门潜入书房
5. [0.58][REDUNDANT_CLUE] 低敏冗余线索：obs_pine_branch（|ΔlogOdds|=0.0）

--- FactorGraph Posteriors ---
  P(culprit_shen=1 | evidence) = 0.9789 | P(shen_honest=1 | evidence) = 0.0938 | P(used_secret_door=1 | evidence) = 0.9996
```
</details>

---

## 项目目录结构

```text
story-logic-studio/
├── README.md                                    # 简体中文总览与快速开始
├── README.en.md                                 # English Overview & Quick Start
├── SKILL.md                                     # Track 1 · 跨平台 AI Agent Skill 入口
├── LICENSE                                      # MIT 开源协议
├── .gitignore                                   # Git 忽略规则
├── docs/
│   └── DESIGN.md                                # 系统设计文档（核心算法、双极论证、边界与评估计划）
├── engine/
│   ├── __init__.py                              # 引擎包导出
│   └── story_audit.py                           # 零依赖 Python 3.10+ 核心审计引擎、增量合并、蓝图与 CLI
├── mcp_server/
│   ├── __init__.py                              # Track 2 · MCP Server 包入口
│   ├── server.py                                # 零依赖标准 MCP JSON-RPC 2.0 stdio 服务端（14 Tools / 17+ Resources / 6 Prompts）
│   ├── README.md                                # 各 Agent 平台 MCP 接入指南与完整接口表
│   └── test_mcp.py                              # 全协议子进程端到端测试套件
├── tests/
│   ├── test_review_fixes.py                     # 双极支持、成组冗余检验与枚举截断回归测试
│   └── test_prose_patch.py                      # 流程图编章纲、严禁剧透锁与 4 风格正文编译回归测试
├── webui/
│   ├── server.py                                # Track 3 · 零依赖本地 WebUI 与审计/蓝图/LLM 代理服务端
│   ├── index.html                               # ComfyUI 风格明暗双主题画布壳层
│   ├── styles.css                               # Gallery Light / Obsidian Dark 双主题样式
│   ├── canvas.js                                # 无限画布、贝塞尔连线、模糊搜索、自动排布与小地图
│   ├── llm_client.js                            # 可选 OpenAI 兼容反抓/派生客户端（含离线提示词复制）
│   └── app.js                                   # 状态管理、聚光审计雷达、边写边画与模版库交互
├── references/
│   ├── ledger-schema.md                         # story_ledger.json v2.0 与 Blueprint v1.0 字段规范
│   ├── audit-rules.md                           # 三道筛判据、双极论证归约与多选项焦点修复指南
│   ├── extraction-guide.md                      # Mode 2 原文反抓 Map-Reduce 协议与反脑补五铁律
│   ├── adversarial-review.md                    # Mode 4 双智能体（设计者 vs 侦探）对抗审稿与 50 分评分卡
│   └── corpora/
│       ├── literature_foundations.md            # 跨学科背景文献参考库
│       ├── mystery_tricks_and_reversals.md      # 推理六大不可能分类、21 部经典、物理/心理诡计与反转库
│       ├── webnovel_patterns.md                 # 网文黄金三章、爽点循环、5 大题材雷区与伏笔回收技法
│       └── screenplay_and_shortdrama.md         # 影视三幕/15 节拍、60–100 集竖屏短剧结构与剧本杀信息差库
├── promo/                                       # Remotion 4 演示动画工程源码与立体声配乐脚本
└── assets/
    ├── story_ledger.template.json               # 空白 story_ledger.json v2.0 模板
    ├── reverse_outline.template.md              # 标准化逆向大纲 Markdown 模板
    ├── audit_report.template.md                 # 标准化逻辑审计报告 Markdown 模板
    ├── showcase/
    │   ├── story_logic_studio_beyond_sunset_demo.mp4 # 1920×1080 90s 《落日之外》全流程实战演示视频（H.264 + AAC）
    │   ├── beyond_sunset_demo_poster.png             # 1920×1080 《落日之外》实战演示封面图
    │   ├── story_logic_studio_flow_to_prose.mp4      # 1920×1080 80s 想法/扒模版到章纲正文专题演示动画（H.264 + AAC）
    │   ├── flow_to_prose_poster.png                  # 1920×1080 专题演示动画封面图
    │   ├── story_logic_studio_keynote.mp4            # 1920×1080 86s 全功能总览演示动画（H.264 + AAC）
    │   └── keynote_poster.png                        # 1920×1080 总览动画封面图
    ├── blueprints/
    │   ├── bp_mystery_alibi_reversal.json            # 内置骨架 1：经典密室与不在场证明戳穿骨架
    │   ├── bp_short_drama_10ep_hook.json             # 内置骨架 2：爆款竖屏短剧前 10 集掉马反杀骨架
    │   └── bp_webnovel_golden3_rules.json            # 内置骨架 3：网文黄金三章与规则怪谈铁律反转骨架
    └── examples/
        ├── example_quickstart_tutorial.json          # 入门演示：管家鞋底红泥（2 场 7 节点教学范例）
        ├── example_beyond_sunset.json                # 实战案例：落日之外（四人校园本格推理 · 空间诡计）
        ├── example_mystery_novel.json                # 范例 1：雪夜钟楼密室案（推理剧本 + FactorGraph）
        ├── example_short_drama.json                  # 范例 2：真千金归来：百亿婚约反杀（竖屏短剧前 10 集）
        └── example_webnovel_arc.json                 # 范例 3：午夜渡鸦事务所：青灰站台卷（规则怪谈网文）
```
