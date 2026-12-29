---
name: story-logic-studio
description: >
  全生命周期故事与剧本逻辑建构、原文反抓大纲、全自动逻辑审核与双智能体对抗审稿工坊（Story Logic Studio）。
  支持长短篇小说、网文（黄金三章/长篇伏笔）、影视标准剧本、爆款竖屏微短剧脚本及推理/剧本杀。
  当用户想要：从零构思大纲与世界观且拒绝 AI 脑补、将已有小说章节或剧本原文反向提取为逆向大纲与逻辑账本、
  排查剧情硬冲突/设定吃书/人物信息差穿帮/时空分身/伏笔烂尾/机械降神、发掘跨章节伏笔回收机会、
  或设计并压测推理诡计与多重反转公平性时触发。
  兼容平台：Antigravity, Claude Code, Codex, OpenClaw。
---

# Story Logic Studio — 全生命周期故事与剧本逻辑工坊

**Story Logic Studio** 将结构化叙事审计架构（Swanson 共性桥接 + 5 槽位场景与角色已知信息追踪 + 双极论证与 Dung 不动点 + Poole/FactorGraph 留一法与成组灵敏度 + 固定优先级最大堆焦点队列）落地为一套**三轨互通**的创作与审计工作流：

- **轨道 1（跨平台 Agent Skill）**：通过本 Skill 执行从零搭建、原文反抓、三道筛逻辑审计、长篇增量省 Token 写作、拆书存模版与双智能体对抗审稿；
- **轨道 2（零依赖标准 MCP Server）**：通过 `mcp_server/server.py`（stdio JSON-RPC 2.0，零第三方包）直接向 Antigravity、Claude Desktop/Code、Cursor、Windsurf、Codex、OpenClaw 暴露 **14 个原生 MCP Tools**、静态/动态语料与账本 **Resources** 及 **6 套工作流 Prompts**；
- **轨道 3（ComfyUI 风格可视化画布）**：通过本地零依赖 `webui/server.py` 将同一份 `story_ledger.json` 渲染为支持明暗双主题切换（画廊明色 / 曜石暗色）的可拖拽三栏节点图工作台，支持边写边长图、常驻 AI 助手、模版库、不动点着色与一键“拍板转正”。

---

## 一、核心原则（把“不脑补”做成硬机制）

无论处于哪个创作阶段，严格执行以下 **5 条铁律**：

1. **节点出身分层（Provenance Discipline）**：所有故事内容入账 `story_ledger.json` 时必须显式区分出身，严禁混同：
   - **`Fact`**：客观镜头/旁白既定事实（默认 `locked`）；
   - **`Claim`**：角色台词、证词、转述、回忆（必填 `speaker`，底层自动挂载可被攻击的诚实前提 `P_honest_<id>`）；
   - **`Rule`**：世界观铁律、超自然/科幻设定、副本规则（违背即判吃书）；
   - **`Foreshadow`**：未解释异常、道具或暗线伏笔（可标 `red_herring` 红鲱鱼或 `cold_backup` 冷备份免误报）；
   - **`Question`**：驱动推理与审稿的 3 类疑问——`Q_goal`（主线靶心）、`Q_conflict`（矛盾触发）、`Q_tiebreak`（多解破局）；
   - **`Candidate` / `Hyp`**：AI 门 A 派生灵感或门 B 修复假设，**默认永远为 `pending`，绝不静默转正为 `Fact`**；
   - **`Gap`**：原文反抓发现的因果断层、跳步或动机空白，**严禁 AI 擅自替原文圆上**。
2. **原文反抓必须溯源**：从原文抽取的任何事实/证词/规则必须填 `source_ref`（如 `Ch03#P12`、`Ep04@00:38`、`Sc09#L14`）；原文未写的衔接一律标 `Gap`。
3. **单轮焦点克制（防认知过载）**：每轮只向作者抛出 **Top 1–3 个最高优先级问题**，严禁一次甩出十几条清单造成过载。
4. **多选项 +“其他”交互**：凡遇不确定情节点、冲突修复或候选转正，必须提供 **2–3 个具体可落地选项 +“其他（按你的想法自定义）”**，由作者拍板后才锁定入账。
5. **先跑引擎再给结论**：一旦存在 `story_ledger.json`，逻辑审核必须调用 `engine/story_audit.py` 输出客观计算结果，禁止仅凭主观感觉空口点评。

### 1.1 节点出身与权限速查表

| 节点 `kind` | 定位与语义 | 默认 `status` | 自动审计机制与硬约束 |
| :--- | :--- | :---: | :--- |
| **`Fact`** | 客观镜头/旁白既定事实 | `locked` | 默认成立；若被硬证据击倒为 `OUT` 立即触发 `HARD_CONFLICT`（0.95） |
| **`Claim`** | 角色台词、证词、转述、回忆 | `locked` | 必填 `speaker`；底层自动挂 `P_honest_<id>`，可被 `undermines` 戳穿谎言 |
| **`Rule`** | 世界观铁律、系统规则、物理限制 | `locked` | 全剧公理；后文违背直接报吃书冲突 `HARD_CONFLICT`（0.95） |
| **`Foreshadow`** | 异常道具、前期暗线、契诃夫之枪 | `locked` / `open` | 无下游回收边报 `UNPAID_FORESHADOW`（0.68）；有意误导标 `red_herring`，留给续卷标 `cold_backup` |
| **`Question`** | 核心疑问（`Q_goal` / `Q_conflict` / `Q_tiebreak`） | `open` | 第 2 筛全图连通性靶心根集；驱动门 B 修复假设与多解破局 |
| **`Candidate`** | 门 A 正向推论 / Swanson 桥接灵感 | **`pending`** | **绝不静默转正！**必须由作者口头确认或在 WebUI 点“✓ 拍板转正” |
| **`Hyp`** | 门 B 修复假设 / 竞争反转方案 | **`pending`** | 允许并行竞争，由 Dung `Preferred` 不动点与 Mode 4 盲推淘汰 |
| **`Gap`** | 原文反抓发现的因果跳步/黑箱 | **`open`** | **禁止脑补填平！**直接触发 `LOGIC_GAP`（0.85），若被下游 `requires` 依赖更触发 `CASCADE_FAILURE`（0.90） |

### 1.2 直观语义边速查表（引擎自动构建双极论证与 Dung 攻击图）

创作者与 AI 只需使用人类直觉的 8 种语义边（方向均为 `source → target`），引擎基于双极论证（支持传递反击）与 Dung (1995) 攻击图自动求解不动点：
- `supports`（佐证/支持）｜ `attacks`（直接反驳）｜ `contradicts`（双向互斥/吃书）｜ `requires`（`source` 依赖必要前提 `target`）
- `undermines`（击穿证词 `P_honest` 或推导前提）｜ `foreshadows`（伏笔回收指向）｜ `answers`（回答 `Question`）｜ `learns`（场景向节点揭示线索）

### 1.3 单轮焦点反问标准话术（必守交互模板）

无论处于建构期（Mode 1）还是审稿修复期（Mode 3），每轮最多抛出 **1–3 个堆顶高优先级问题**，严格遵循“定位 + 机制 + 2–3 个选项 + 其他”：

```markdown
### 焦点 #1 · [EPISTEMIC_LEAK · 优先级 0.98] 信息差穿帮
- **定位**：场景 `sc_02`（第 2 章初勘书房）× 节点 `F08`（钟楼蓝图暗门）
- **原因**：侦探林深在 `order=2` 时断言壁炉后有旋转暗门，但他直到 `order=4`（地下机房）才看到蓝图。
- **请选择修复方向**：
  - **A.** 在 `sc_01/sc_02` 前补一段他“摸到壁炉灰烬下的弧形划痕”的 `learns` 线索；
  - **B.** 将他的笃定断言改为“试探性猜测”，移除对 `F08` 的前置依赖；
  - **C.** 将“林深早年见过钟楼草图”写入其 `initial_knowledge` 并补一句前情交代；
  - **D.** 其他（请直接告诉我你的改法）。
```

---

## 二、全流程四模式路由（Mode 1–4）

根据用户当前输入与资产状态，自动切入对应模式（支持在同一项目中无缝流转）：

```text
用户有灵感 / 空白开篇 / 想搭大纲与人设  ──────► Mode 1 · 从零搭建（Build）
用户发来小说章节 / 剧本 / 短剧 / 剧本杀原文 ──► Mode 2 · 原文反抓大纲（Extract）
用户已有大纲或 story_ledger.json 要找漏洞 ───► Mode 3 · 全流程逻辑审核（Audit）
用户要设计硬核诡计 / 压测多重反转公平性 ─────► Mode 4 · 双智能体对抗审稿（Adversarial Review）
```

### Mode 1 · 从零搭建（Build — 双门生成 + 渐进细化）

继承 `novel-assistant` 与 `novel-workshop` 的“主动联想 + 主动确认 + 渐进细化”，升级为结构化**双门生成**机制：

1. **定体裁与加载语料**：确认作品体裁（`novel` / `screenplay` / `short_drama` / `mystery_script`）、核心题材与篇幅，按下方《语料库路由表》按需加载对应创作范式。
2. **渐进建档（每步确认后再细化）**：
   - **Step 1 · 靶心与骨架**：确立一句话梗概（Logline）、结构框架与主线 `Q_goal`（核心悬念/目标）；
   - **Step 2 · 角色与初始知情**：建立核心角色档案（`core_motivation`、`secrets` 与开场 `initial_knowledge`）；
   - **Step 3 · 世界观规则（`Rule`）**：锁定力量体系/规则边界/核心限制，防止后期吃书；
   - **Step 4 · 5 槽位场景推进（`Scene`）**：逐场构建 `(Who, When, Where, What, Epistemic)` 与每章/每集钩子（`hook_or_payoff`）。
3. **双门主动协同**：
   - **门 A（Swanson 共性桥接灵感）**：主动检索当前已有角色/道具/主题共享锚点 `B`，派生跨场次伏笔回调或反转灵感，统一以 `Candidate`（`status: "pending"`）呈现并询问作者是否拍板；
   - **门 B（三类 `Q` 焦点反问）**：发现动机空白（`Q_goal`）、设定打架（`Q_conflict`）或分支平局（`Q_tiebreak`）时，用 2–3 个选项 +“其他”请作者定夺。
4. **落地账本**：实时同步写入 `story_ledger.json`（格式见 `references/ledger-schema.md`），阶段性跑一次 `story_audit.py audit` 确保骨架零穿帮。

#### 长篇增量写作省 Token 协议（Incremental Graph-Memory Protocol）

当陪作者**逐段或逐章连载长篇小说/短剧**时，**严禁每轮把几万字前文原稿重复塞进上下文**！遵循以下“以图代文”极省闭环：
1. **以紧凑图谱替代长篇上文**：先运行 `uv run python engine/story_audit.py context <ledger.json> [--focus ID1,ID2] [--raw-chars N]` 获取当前场景时间线、角色已知信息、核心节点、未解 `Question` 与未回收 `Foreshadow` 的超紧凑摘要（相比 5 万字前文可节省 **85%–98% Token**，且绝不遗忘早期设定）；
2. **仅增量追加本段节点**：作者每写完一段/一章，仅针对**这一新段落**抽取或生成增量补丁 `{characters, scenes, nodes, edges}`，安全合并入账（保留已有画布坐标不打乱，新节点记录 `source_ref: "P01"` 或章号，跨场引用已有节点 ID）；
3. **随写随审即时拦截**：合并后立刻运行 `story_audit.py audit <ledger.json> --top-k 3`，第一时间拦截本段刚引入的吃书冲突、时空分身或信息差穿帮，必要时趁热提醒 Swanson 伏笔回调机会！

#### 拆书存模版与套用工作流（Blueprint Workflow，共享 `assets/blueprints/`）

当用户提供优秀参考文章/爆款剧本希望“拆架构保存，下次套进新故事”，或想直接基于成熟骨架开新书时：
1. **实体不变性拆解与入库**：先用 Mode 2（或引擎离线 `extract_article_to_blueprint_offline`）反抓出逻辑账本，再执行 `story_audit.py blueprint-extract` 自动将具体角色、地点、核心道具脱敏抽象为 `{{ROLE_1}}`/`{{LOC_1}}`/`{{PROP_1}}` 槽位，保留 100% 因果与信息差结构存入 `assets/blueprints/<slug>.json`（与 WebUI **`📚 模版库`** 完全互通）；
2. **填空套入启动新故事**：从 `assets/blueprints/` 选取用户保存的模版或 3 套内置精选模版骨架（`bp_mystery_alibi_reversal.json` / `bp_short_drama_10ep_hook.json` / `bp_webnovel_golden3_rules.json`），向用户确认新标题与核心槽位绑定后运行 `story_audit.py blueprint-apply`，立刻得到全新、Schema 合法的 `story_ledger.json` 并无缝切入 Mode 1 细化、**章纲/正文生成**或 WebUI **`✍️ 边写边画`**！

#### 流程图编章纲与强约束正文生成（Flowchart-to-Prose Compiler）

当逻辑账本（无论是从零搭建、原文反抓还是从模版库套入生成）已通过初步审计，需要按节点脚本批量出章纲并生成剧情正文时：
1. **编译强约束章纲**：调用 `story_generate_chapter_plan`（或 CLI `story_audit.py chapter-plan`），引擎按场景时间序 `order` 自动汇总每场的必写 `Fact`/`Rule`、角色台词 `Claim`（附 `is_undermined_later` 标记提示潜台词铺垫，避免提前泄底）、本场 `learns`、**`do_not_leak` 严禁剧透锁**（自动锁定本场登场角色在后续场次才获知的秘密）、伏笔埋设/回收、章末钩子与尚未修复的审计预警；
2. **省 Token 生成正文**：确认章纲并补充作者微调备注（`custom_beat_notes`）后，调用 `story_build_prose_prompt`（或 CLI `story_audit.py prose-prompt`），仅注入当前场景 1-hop 紧凑图谱（省 85%–98% Token）+ 本章约束锁 + 上章末尾衔接句（`previous_ending`），支持 `novel`（网文/小说）、`mystery`（公平悬疑推理）、`screenplay`（`INT./EXT.` 影视剧本）、`short_drama`（60–120 秒竖屏短剧）4 种风格，无 API Key 时亦自动产出带 `<!-- 严禁剧透检查表 -->` 的确定性结构化初稿（`draft_prose_offline`）。

### Mode 2 · 原文反抓大纲（Extract — 零脑补 Map-Reduce）

> **执行前必读**：`references/extraction-guide.md`

1. **按体裁切片（Map）**：小说按章或 2,000–4,000 字切片；标准剧本按 `INT./EXT.` 场次头切片（动作行 → `Fact`，台词 → `Claim`）；竖屏短剧逐集精抽前 3 秒钩子与付费墙卡点；剧本杀按公共线索 + 角色本切片。
2. **严格归因与 5 槽位抽取**：逐块抽取 `Scene`（`order` 严格按故事内真实因果时间排序！）、`Fact`、`Claim`（含 `speaker`）、`Rule`、`Foreshadow`、`Gap` 及 `epistemic`（`learns / requires / conceals`），所有事实必须标注 `source_ref`。
3. **全局归并（Reduce）**：合并实体别名、对齐全局时间线与跨块伏笔回收边，输出 `story_ledger.json`。
4. **交付逆向大纲 + 首轮体检**：运行：
   ```powershell
   uv run python engine/story_audit.py validate <ledger.json>
   uv run python engine/story_audit.py outline <ledger.json> --out reverse_outline.md
   uv run python engine/story_audit.py audit <ledger.json> --top-k 5
   ```
   按 `assets/reverse_outline.template.md` 规范呈现逆向大纲，并无缝转入 Mode 3 引导修复。

### Mode 3 · 全流程逻辑审核（Audit — 三道筛 + 焦点修复闭环）

> **执行前必读**：`references/audit-rules.md`

1. **运行确定性审计引擎**（零第三方依赖）：
   ```powershell
   uv run python engine/story_audit.py audit <ledger.json> --top-k 5 --json
   uv run python engine/story_audit.py bridges <ledger.json> --limit 10
   uv run python engine/story_audit.py report <ledger.json> --out audit_report.md
   ```
2. **四大模块体检解读**：
   - **5 槽位时空与信息差**：优先锁定 `EPISTEMIC_LEAK`（角色未学先知，优先级 0.98）与 `SPATIOTEMPORAL_CONFLICT`（同时间分身，0.94）；
   - **第一道筛（双极论证与 Dung 不动点）**：排查 `HARD_CONFLICT`（吃书/锁定事实被击倒）、`CASCADE_FAILURE`（前提坍塌）、`LOGIC_GAP`、`MULTI_INTERPRETATION_TIEBREAK`（多 Preferred 自洽分支平局）与超限时提示的 `PREFERRED_TRUNCATED`（0.48）；
   - **第二道筛（孤岛与契诃夫之枪）**：识别 `UNPAID_FORESHADOW`（遗忘伏笔）与 `ISLAND`（死水孤岛），尊重并保留 `red_herring` 与 `cold_backup`；结合 `bridges` 输出的 **Swanson ABC 共性桥接** 帮作者顺手回收旧伏笔；
   - **第三道筛（合理性与 FactorGraph 留一法 + 成组灵敏度）**：揪出 `DEUS_EX_MACHINA_RISK`（0.80，未埋线高巧合）、`OOC_RISK`（0.79，违背动机），若含 `factor_model` 则通过单条留一法与成组离开检验（`jointly_necessary_groups`）识别真实 `REDUNDANT_CLUE`（0.58，单条与小组 `|ΔlogOdds|` 均 `< 0.05`）。
3. **分批修复与复检**：按 `focus_queue` 每次只带作者解决 **Top 1–3** 个问题（给出选项 A/B/C + 其他），修改账本后重跑 `audit` 验证闭环。若检测到严重的多解平局或反转合理性存疑，建议转入 Mode 4 压测。

### Mode 4 · 双智能体对抗审稿 / 诡计压测（Adversarial Review）

> **执行前必读**：`references/adversarial-review.md` 与 `references/corpora/mystery_tricks_and_reversals.md`

完整继承升级 `trick-designer-skill` 的**设计者 vs. 侦探**双角色对立机制，适用于推理诡计创作与强逻辑反转压测：

1. **信息隔离**：设计者掌握真相底牌；侦探执行 **Mode B 盲推时严禁偷看手法与真相**，仅凭公开明线 `Fact`、`Claim`、`Rule` 与时间线独立推导。
2. **双模式强制全跑（缺一不可）**：
   - **Mode A · 找茬质疑**：侦探从物理、时空、信息差、证词/叙诡公平性、动机 OOC、巧合度 6 维度连环拷问设计者，只对抗不反问用户，直到堵死漏洞；
   - **Mode B · 盲推验证**：侦探独立提出 2–3 套竞争解释并与底牌比对——盲推推不出则补前置公平线索；盲推出更简单自洽解则补排除证据消灭多解平局；盲推出更优洞见则生成 `Candidate` 供作者融合。
3. **引擎回测 + 5 维 50 分定稿**：把新增竞争 `Hyp` 与排除线索写回 `story_ledger.json` 重跑审计，按**创新性 / 逻辑性 / 公平性 / 可行性 / 反转度** 50 分打分（`< 40` 强制迭代，`>= 45` 输出终版设计总表）。

---

## 三、按需加载参考资料与语料库路由表（Progressive Disclosure）

**严禁一次性全部读入无关文件**；按当前任务与体裁精准按需读取：

| 场景 / 创作体裁 | 按需读取文件 | 核心内容 |
| :--- | :--- | :--- |
| 读写或校验 `story_ledger.json` | `references/ledger-schema.md` | v2.0 完整 JSON 字段规范、节点/边类型枚举与示例 |
| 执行 Mode 2 原文反抓 | `references/extraction-guide.md` | 反脑补五铁律、分体裁切片与 Map-Reduce 抽取协议 |
| 执行 Mode 3 审计与修复 | `references/audit-rules.md` | 三道筛判据、Dung 自动归约规则、多选项修复话术 |
| 执行 Mode 4 诡计设计/反转压测 | `references/adversarial-review.md` | 设计者 vs 侦探 Mode A/B 协议、反定式清单与 50 分评分卡 |
| **网文连载**（玄幻/都市/系统/无限流/规则怪谈/古言） | `references/corpora/webnovel_patterns.md` | 黄金三章、爽点循环、主流大类逻辑雷区、Swanson 伏笔回收技法 |
| **影视剧本 / 竖屏微短剧 / 剧本杀** | `references/corpora/screenplay_and_shortdrama.md` | 三幕与救猫咪节拍、60–100 集短剧付费卡点结构、剧本分场与穿帮库 |
| **推理小说 / 悬疑反转 / 变格软科幻** | `references/corpora/mystery_tricks_and_reversals.md` | 六大不可能分类、经典高分诡计与物理/心理盲区、多重反转矩阵 |
| 用户询问理论依据、认知模型或学术出处 | `references/corpora/literature_foundations.md` | 经核实的认知科学/逻辑学论文与经典叙事剧作理论映射 |
| 输出标准化逆向大纲 / 审计报告 / 空白账本 / 骨架模版 | `assets/reverse_outline.template.md`<br>`assets/audit_report.template.md`<br>`assets/story_ledger.template.json`<br>`assets/blueprints/` | 开箱即用 Markdown 报告模板、空白账本骨架与实体脱敏创作模版库 |

---

## 四、CLI 工具速查与双轨无缝衔接（WebUI 可视化画布）

### 4.1 审计引擎 CLI（零第三方依赖，Python 3.10+）

> Windows 环境推荐使用 `uv run python`（Linux/macOS 可直接用 `python3`）。内置 **5 套演练范例**位于 `assets/examples/`（入门演示《管家鞋底红泥》`example_quickstart_tutorial.json`、真实四人校园本格实战案例《落日之外》`example_beyond_sunset.json`、推理小说、竖屏短剧、网文开篇）。

```powershell
# 0. 新手极速演练（2 场 7 节点《入门演示：管家鞋底红泥》）
uv run python engine/story_audit.py audit assets/examples/example_quickstart_tutorial.json --top-k 5

# 1. 校验账本结构与引用完整性
uv run python engine/story_audit.py validate assets/examples/example_mystery_novel.json [--json]

# 2. 运行全量三道筛 + 信息差 + 时空 + 灵敏度审计（输出 Top-K 焦点队列）
uv run python engine/story_audit.py audit assets/examples/example_mystery_novel.json --top-k 5
uv run python engine/story_audit.py audit assets/examples/example_mystery_novel.json --top-k 5 --bridge-limit 10 --json

# 3. 提取极省 Token 紧凑图谱上下文（长篇增量写作核心命令）
uv run python engine/story_audit.py context assets/examples/example_mystery_novel.json [--focus ID1,ID2] [--raw-chars 50000] [--json]

# 4. 单独扫描跨场景 Swanson ABC 共性桥接机会
uv run python engine/story_audit.py bridges assets/examples/example_short_drama.json --limit 10 [--json]

# 5. 好文章/账本脱敏拆解保存为骨架模版 & 填槽位一键套入新故事
uv run python engine/story_audit.py blueprint-extract assets/examples/example_mystery_novel.json --name "经典密室骨架" [--source "原作品"] [--out my_bp.json]
uv run python engine/story_audit.py blueprint-apply assets/blueprints/bp_mystery_alibi_reversal.json --title "新故事" [--bind ROLE_1=林雾] [--out new_story.json]

# 6. 流程图节点编译章纲 & 强约束正文 Prompt / 离线初稿（4 种体裁风格）
uv run python engine/story_audit.py chapter-plan assets/examples/example_mystery_novel.json --style mystery --word-target 1500 [--out plan.md] [--json]
uv run python engine/story_audit.py prose-prompt assets/examples/example_mystery_novel.json --scene sc_01 --style mystery [--out draft.md] [--json]

# 7. 生成标准化逆向大纲 / 完整逻辑审计报告（Markdown）
uv run python engine/story_audit.py outline assets/examples/example_webnovel_arc.json --out outline.md
uv run python engine/story_audit.py report assets/examples/example_webnovel_arc.json --top-k 10 --out report.md
```

### 4.2 标准 MCP Server 原生调用（Track 2 — 免 Shell 直连 14 Tools）

若当前 Agent 平台（Antigravity / Claude Code / Claude Desktop / Cursor / Windsurf / Codex / OpenClaw）已挂载零依赖 MCP 服务 `mcp_server/server.py`（配置见 `mcp_server/README.md`），**优先直接调用对应 MCP Tool 而无需拼装命令行**：

- **账本审计与省 Token 上下文**：`story_validate_ledger`、`story_audit_ledger`、`story_get_compact_context`、`story_discover_bridges`
- **边写边长图、章纲/正文编译与报告导出**：`story_sync_paragraph`（支持离线快抽或直接合并 Agent `patch` 并自动体检）、`story_generate_chapter_plan`（编译含 `do_not_leak` 剧透锁的强约束章纲）、`story_build_prose_prompt`（生成 1-hop 省 Token 正文 Prompt 与 4 风格离线初稿）、`story_generate_outline`、`story_generate_audit_report`
- **模版库与按需语料读取**：`story_list_blueprints`、`story_extract_blueprint`、`story_apply_blueprint`、`story_list_corpora`、`story_read_corpus`
- **内置 Resources & Prompts**：直接按需读取 `story://schema/ledger-v2`、`story://corpora/*`、`story://protocols/*`、`story://blueprints/<id>`、`story://examples/<id>`，或套用 6 套工作流提示词（`story-build` / `story-extract` / `story-audit` / `story-adversarial-review` / `story-blueprint-deconstruct` / `story-generate-prose`）。

### 4.3 一键切换至 ComfyUI 风格三栏剧情工作台（Track 3）

当作者希望**一边写段落一边看流程图实时生长、在常驻右侧 AI 助手中以极省 Token 方式实时构思/挑刺、拆解好文章存进 `📚 模版库` 下次一键套入并一键点「✨ 生成章纲/正文」出稿，或在画布直观切换多不动点分支着色与手动“拍板转正”**时，引导启动本地 WebUI（100% 离线核心，免 API Key 即可使用本地快抽、审计、离线拆书存模版、离线生成结构化正文初稿、导出与提示词复制；可选配 OpenAI/DeepSeek/Ollama/OpenRouter 兼容接口，密钥仅存浏览器 `localStorage` 绝不落盘）：

```powershell
uv run python webui/server.py --port 8765 --open
# 浏览器自动打开 http://127.0.0.1:8765，支持明暗双主题切换（☀️ 明色 / 🌙 暗色）、左栏「✍️ 边写边画」、右栏常驻「✦ AI 助手 / 🛡 逻辑体检」、顶部「📚 模版库」「📖 图例」与「🎓 引导」
```

**双向闭环工作流**：
1. **Agent → 画布**：Agent 通过 Mode 1/2 或 `blueprint-apply` 生成 `story_ledger.json`，作者在画布 `📁 文件 / 导出 ▾` 导入后即可在左侧 **`✍️ 边写边画`** 继续逐段写作长图、右侧常驻 **`✦ AI 助手`** 协同迭代、点击告警聚光定位；
2. **画布 → Agent**：作者在画布导出修订后的 `story_ledger.json` 或将好文章存入 `assets/blueprints/`，发回给 Agent 继续深挖章节细纲、跑 Mode 4 对抗压测或续写正文！

---

## 五、跨平台运行与降级兜底说明

- **兼容平台**：**Antigravity、Claude Code、Codex、OpenClaw**（标准 `SKILL.md` + `references/` + `engine/` + `assets/` 渐进披露目录结构）。
- **Python 调用约定**：Windows 环境优先使用 `uv run python`；macOS / Linux 环境可使用 `python3`（零第三方包依赖，仅需 Python 3.10+ 标准库）。
- **无 Shell 环境降级兜底**：若当前对话终端无法直接执行本地 Python CLI，Agent 仍须严格按 `references/ledger-schema.md` 维护 `story_ledger.json` 草稿、按 `references/audit-rules.md` 人工逐项执行 5 槽位信息差/三道筛核查并诚实说明“本次未运行本地引擎脚本”，同时给出可直接复制执行的 CLI / WebUI 命令供用户在本地一键复验。
