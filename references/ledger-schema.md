# Story Logic Ledger v2.0 规范（`story_ledger.json`）

`story_ledger.json` 是 **Story Logic Studio** 双轨系统（**Track 1 · AI Agent Skill** 与 **Track 2 · ComfyUI 风格可视化剧情画布**）共享的唯一事实源（Single Source of Truth）。无论故事是长篇小说、影视剧本、爆款竖屏短剧还是推理/剧本杀脚本，都统一落盘为本格式，由零依赖引擎 `engine/story_audit.py` 完成确定性逻辑审计、逆向大纲生成与可视化渲染。

---

## 1. 顶层结构总览

```json
{
  "schema_version": "2.0",
  "meta": { ... },
  "characters": [ ... ],
  "scenes": [ ... ],
  "nodes": [ ... ],
  "edges": [ ... ],
  "rules": [ ... ],
  "factor_model": { ... }
}
```

| 顶层字段 | 必填 | 类型 | 说明 |
| :--- | :---: | :--- | :--- |
| `schema_version` | 推荐 | `string` | 固定 `"2.0"` |
| `meta` | 是 | `object` | 作品元信息（体裁、题材、一句话梗概、幕结构） |
| `characters` | 是 | `array` | 角色档案与**初始已知信息集合**（认知起点） |
| `scenes` | 是 | `array` | 按时间顺序排列的 **Johnson-Laird 5 槽位场景卡** |
| `nodes` | 是 | `array` | 故事逻辑节点（按出身分级：`Fact`/`Claim`/`Rule` 等 8 类） |
| `edges` | 是 | `array` | 面向人类/LLM 友好的语义边（底层自动归约为 Dung 纯攻击图） |
| `rules` | 可选 | `array` | 门 A 正向派生规则（支持多路径同结论溯源并集） |
| `factor_model` | 可选 | `object` | 第 3 筛概率因子图（支持留一法 `ΔlogOdds` 关键线索灵敏度分析） |

---

## 2. 核心区块字段定义

### 2.1 `meta`（作品元信息）

| 字段 | 必填 | 类型 | 允许值 / 说明 |
| :--- | :---: | :--- | :--- |
| `title` | 是 | `string` | 作品标题 |
| `format` | 是 | `string` | `"novel"` \| `"screenplay"` \| `"short_drama"` \| `"mystery_script"` |
| `genre` | 是 | `string` | 细分题材（如“本格推理/暴风雪山庄”、“竖屏短剧/替身复仇”、“规则怪谈/玄幻升级”） |
| `logline` | 推荐 | `string` | 一句话核心卖点与主冲突 |
| `act_structure` | 推荐 | `string` | 结构模板说明（如“三幕结构”、“黄金三章+第一卷”、“前10集付费卡点”） |
| `version` | 可选 | `string` | 账本版本号，默认 `"2.0"` |
| `description` | 可选 | `string` | 简短展示简介（供 WebUI 示例选择器展示） |

### 2.2 `characters`（角色与初始认知边界）

| 字段 | 必填 | 类型 | 说明 |
| :--- | :---: | :--- | :--- |
| `id` | 是 | `string` | 全局唯一角色 ID（建议 `char_` 前缀，如 `char_lin`） |
| `name` | 是 | `string` | 角色姓名 |
| `role` | 推荐 | `string` | 角色定位（如 `protagonist` / `antagonist` / `detective` / `suspect` / `witness` / `ally` / `supporting`） |
| `core_motivation` | 推荐 | `string` | 核心驱动力（用于评估 OOC 风险） |
| `secrets` | 可选 | `string[]` | 角色隐藏秘密列表 |
| `initial_knowledge` | 是 | `string[]` | 故事开场前该角色**已合法知晓**的 `node_id` / `info_id` 列表 |

### 2.3 `scenes`（5 槽位场景卡：Johnson-Laird Mental Models）

每个场景同时承担**时间线推进**、**空间定位**与**角色认知状态转移（Epistemic State Transition）**三大审计职责：

```json
{
  "id": "sc_01",
  "order": 1,
  "act_or_chapter": "第1章 / 第1集",
  "title": "钟楼密室发现尸体",
  "summary": "暴雨夜，林深推开反锁的钟楼书房，发现富商倒在壁炉前。",
  "source_ref": "ch01:p1-p4",
  "slots": {
    "who": ["char_lin", "char_su"],
    "when": "Day1 21:00",
    "where": "钟楼书房",
    "what": ["破门进入反锁书房", "发现尸体与破碎怀表"],
    "epistemic": {
      "learns": [
        {"character": "char_lin", "info_id": "F01", "via": "现场目击怀表停在20:30"}
      ],
      "requires": [
        {"character": "char_lin", "info_id": "F01", "reason": "据此推断死亡时间窗口"}
      ],
      "conceals": [
        {"character": "char_su", "info_id": "F04"}
      ]
    }
  },
  "hook_or_payoff": "结尾钩子：壁炉灰烬里露出一枚刻字袖扣。",
  "position": {"x": 80, "y": 80}
}
```

- **`order`**（`int | float`）：故事内**实际发生的时间顺序**（非倒叙剪辑顺序）。引擎按 `order` 升序追踪角色认知演进。
- **`slots.when` & `slots.where`**：用于检测 **`SPATIOTEMPORAL_CONFLICT`**——同一角色（`who`）若在相同非空 `when` 出现在两个不同非空 `where`，立即报警。
- **`slots.epistemic`**：
  - `learns`: 本场中某角色新获得的知识条目（`character`、`info_id`、`via`）。
  - `requires`: 本场中某角色做出某言行/推理**必须已掌握**的前提知识（`character`、`info_id`、`reason`）。若此时该角色尚未通过 `initial_knowledge` 或本场及此前场景的 `learns` 获取 `info_id`，立即触发最高优先级 **`EPISTEMIC_LEAK`（0.98）**！
  - `conceals`: 本场中某角色刻意隐瞒的信息（用于逆向大纲信息差矩阵）。
- **`position`**（可选 `{x, y}`）：ComfyUI 风格画布坐标。

### 2.4 `nodes`（8 类出身分级逻辑节点）

| `kind` | 中文含义 | 默认信任出身 | 画布色建议 | 典型用途 |
| :--- | :--- | :--- | :--- | :--- |
| `Fact` | 客观事实/硬观测 | 默认成立（除非被硬证据反击） | Cobalt Blue `#3b82f6` | 旁白/镜头确认的物证、动作、既成事件 |
| `Claim` | 角色证词/台词主张 | **有条件成立**，自动挂隐含前提 `P_honest_<id>` | Violet `#a855f7` | 不在场证明、角色转述、谎言、口头承诺 |
| `Rule` | 世界观/系统/物理规则 | 设定公理，被违背即“吃书” | Amber `#f59e0b` | 规则怪谈守则、战力天花板、密室机械原理 |
| `Foreshadow` | 伏笔/契诃夫之枪 | 需回收；孤立未回收则报 `UNPAID_FORESHADOW` | Orange `#f97316` | 早期道具、反常细节、前期台词暗线 |
| `Question` | 核心/冲突/破局疑问 | 靶心根节点（第 2 筛连通性锚点） | Crimson `#ef4444` | `Q_goal`（主线悬念）、`Q_conflict`（矛盾）、`Q_tiebreak`（平局破局） |
| `Candidate` | 门 A 正向派生候选 | **待审（`pending`）**，不可静默转正 | Cyan Dashed | 灵光一闪推论、AI 建议桥接、待定剧情点 |
| `Hyp` | 门 B 问题驱动假设 | **待审（`pending`）**，用于解释冲突/作案手法 | Slate Dashed | 凶手假说、反转分支、修复矛盾的方案 |
| `Gap` | 文本逻辑断层/缺失项 | **显式缺口**，防 LLM 脑补 | Dark Red Dashed | 原文跳跃、未交代的动机/道具来源 |

节点完整字段：

| 字段 | 必填 | 类型 | 说明 |
| :--- | :---: | :--- | :--- |
| `id` | 是 | `string` | 节点唯一 ID（不能与 `scenes[].id` 冲突） |
| `kind` | 是 | `string` | 上表 8 类之一 |
| `title` | 是 | `string` | 简短标题（画布节点头/卡片展示） |
| `text` | 是 | `string` | 完整命题描述 |
| `source_ref` | 推荐 | `string` | 原文出处或设定来源（如 `ch02:p5` / `ep03:00:42` / `author_draft`） |
| `status` | 推荐 | `string` | `"locked"` \| `"pending"` \| `"red_herring"` \| `"cold_backup"` \| `"resolved"` \| `"open"`（默认：`Candidate`/`Hyp` 为 `pending`，`Question`/`Gap` 为 `open`，其余为 `locked`） |
| `scene_id` | 可选 | `string \| null` | 所属场景 ID（若非空必须在 `scenes` 中存在） |
| `speaker` | 可选 | `string \| null` | 仅 `Claim` 节点使用：发言角色 ID 或名称 |
| `p_honest_id` | 可选 | `string \| null` | 仅 `Claim` 节点使用：省略时引擎自动生成 `P_honest_<id>` |
| `q_type` | 可选 | `string \| null` | 仅 `Question` 节点使用：`"Q_goal"` \| `"Q_conflict"` \| `"Q_tiebreak"` |
| `anchors` | 可选 | `object` | Swanson ABC 桥接锚点：`{who: [], when: "", where: "", what: [], theme: []}` |
| `assumptions_cost` | 可选 | `object` | 第 3 筛合理性代价：`{unseeded_assumptions: int, coincidence_level: "low"\|"medium"\|"high", ooc_risk: bool, note: str}` |
| `position` | 可选 | `object` | 画布坐标：`{"x": number, "y": number}` |

### 2.5 `edges`（面向创作者的 8 类语义边与 Dung 纯攻击图归约）

创作者和 LLM 只需编写直觉化语义边，引擎内部自动将其归约为 **Dung (1995) 纯攻击图**（唯一底层边 `→`）：

| `kind` | 语义 (`source -> target`) | Dung 纯攻击图自动归约规则 | 是否参与第 2 筛连通 |
| :--- | :--- | :--- | :---: |
| `supports` | `source` 支持/佐证 `target` | 双极论证传递支持攻击（Cayrol & Lagasquie-Schiex 2005）：不注入 `not_<target>`；若 `source`（经支持传递闭包）支持 `B` 且 `B` 直接攻击 `C`，则派生支持攻击 `source → C` | 是 |
| `attacks` | `source` 直接反驳/击倒 `target` | 直接攻击：`source → target` | 是 |
| `contradicts` | `source` 与 `target` 互不相容 | 双向互攻：`source ↔ target`（若均无外力破局则产生多 Preferred 分支） | 是 |
| `requires` | `source` 依赖必要前提 `target` | 引入 `not_prem_<target>`：`target → not_prem_<target>` 且 `not_prem_<target> → source`（若 `target` 是未解决的 `Gap`，直接攻击 `source`） | 是 |
| `undermines` | `source` 削弱 `target` 的可信前提 | 若 `target` 为 `Claim`：`source → P_honest_<target>`（配合 `P_honest → not_P_honest → target`）；否则攻击 `P_valid_<target>` | 是 |
| `learns` | 场景揭示某线索/信息 | 仅作画布连线与知识流记录，不构成逻辑攻击 | 否（场景到节点） |
| `foreshadows` | `source` 为 `target` 埋下伏笔 | 构成伏笔回收链（解除 `UNPAID_FORESHADOW`），不构成逻辑攻击 | 是 |
| `answers` | `source` 回答/锁定目标疑问 `target` | 标记 `Q_goal` 的候选答案，并将 `source` 锚定到靶心根集 | 是 |

### 2.6 `rules`（可选 · 门 A 正向派生规则）

```json
{
  "id": "R01",
  "name": "红泥鞋底推导出入花圃",
  "required_premises": ["F01", "F02"],
  "conclusion_id": "Cand01",
  "conclusion_title": "管家去过花圃",
  "conclusion_text": "鞋底红泥与花圃红土一致，管家此前到过花圃。",
  "conclusion_kind": "Candidate",
  "rule_reliability": 0.85,
  "shared_anchor": "what:红土",
  "exception_id": null
}
```

- **多路径溯源并集修复**：当多条规则推导出同一 `conclusion_id` 时，引擎对所有已触发规则的 `required_premises` 取**集合并集（Set Union）**保存至 `provenance[conclusion_id]`，彻底修复旧原型中后触发规则覆盖前序前提导致第 2 筛误判孤岛的缺陷；在 Dung 图中每条规则以独立路径节点 `rule_path_<id>` 支持结论，任意一条规则前提全成立即可保住结论。

### 2.7 `factor_model`（可选 · 第 3 筛概率因子图与留一法灵敏度）

用于强推理/悬疑作品定量检验“关键线索是否真的起作用（无 d-分离假线索）”：

- `variables` (`string[]`): 二元隐变量与证据变量列表（自由变量数建议 `<= 18`）。
- `priors` (`{var: float}`): 先验概率 `P(var=1)`。
- `noisy_and`: `[{"name", "inputs": [...], "output", "strength": 0.9, "leak": 0.05}]`
- `implications`: `[{"name", "cause", "effect", "p_eff_if_cause": 0.9, "p_eff_if_not": 0.1}]`
- `mutual_exclusions`: `[{"name", "v1", "v2", "penalty": 0.02}]`
- `testimony_channels`: `[{"name", "true_var", "honest_var", "says_true_obs": 1|0, "p_match_if_honest": 0.95, "p_lie_flip": 0.85}]`
- `xor_choices`: `[{"name", "vars": [...]}]`（恰有一个为真，如唯一真凶）。
- `evidence` (`{var: 0|1}`): 已观测到的硬线索赋值。
- `evidence_labels` (`{var: "可读说明"}`): 可选，用于审计报告与画布图表展示。
- `targets` (`string[]`): 待评估后验与留一法 `ΔlogOdds` 的目标假设变量。

---

## 3. 审计引擎输出契约与 CLI 接口

### 3.1 Python 库接口（`from engine import story_audit`）

| 函数签名 | 返回值 | 说明 |
| :--- | :--- | :--- |
| `load_ledger(path)` | `dict` | UTF-8 读取并解析 `story_ledger.json` |
| `validate_ledger(ledger)` | `dict` | Schema 校验：`{valid, errors, warnings, summary}` |
| `audit_ledger(ledger, top_k=5, bridge_limit=10)` | `dict` | 完整审计结果（含 `validation`, `stats`, `dung`, `epistemic`, `spatiotemporal`, `sieve2`, `sieve3`, `factor_audit`, `bridges`, `focus_queue`, `all_issues`） |
| `discover_bridges(ledger, limit=10)` | `list[dict]` | 仅执行 Swanson ABC 跨场景锚点桥接发现 |
| `build_compact_graph_context(ledger, focus_node_ids=None, raw_text_chars=0)` | `dict` | 生成以图代文的超紧凑上下文摘要（`prompt_context` + `stats` 省 Token 指标），支持按 `focus_node_ids` 收窄到 1 跳邻域 |
| `merge_incremental_patch(ledger, patch, paragraph_id="", paragraph_index=0, auto_position=True)` | `dict` | 安全合并增量补丁（保留既有布局、自动右列生长、重映射冲突新 ID 同时保留指向旧节点的连边） |
| `extract_paragraph_offline(ledger, paragraph_text, paragraph_id="P01", scene_id=None)` | `dict` | 零 API Key 本地启发式段落抽取器（识别场景头/台词 Claim/规则 Rule/提问 Question/道具 Foreshadow/事实 Fact 并自动挂接已有节点） |
| `abstract_ledger_to_blueprint(ledger, name="", description="", source_work="", tags=None)` | `dict` | 实体不变性脱敏抽骨架：将任意账本抽象为可复用 `Blueprint v1.0`（自动提取 `{{ROLE_*}}` / `{{LOC_*}}` / `{{PROP_*}}` 槽位并保留 100% 拓扑与画布布局） |
| `extract_article_to_blueprint_offline(article_text, name="", fmt="novel", genre="", source_work="", description="", tags=None)` | `dict` | 零 API Key 好文章一键拆解并抽象为可保存的 `Blueprint v1.0` 结构模版 |
| `instantiate_blueprint(blueprint, bindings=None, new_title="", new_logline="")` | `dict` | 将已保存的 `Blueprint v1.0` 按新槽位绑定实例化为干净合规的 `story_ledger.json` v2.0 |
| `generate_outline_markdown(ledger, audit_result=None)` | `str` | 生成逆向大纲 Markdown（场景时间线 + 角色信息差表 + 伏笔回收矩阵） |
| `generate_report_markdown(ledger, audit_result=None, top_k=10)` | `str` | 生成完整逻辑审计报告 Markdown |
| `build_chapter_outline_plan(ledger, scene_ids=None, style="novel", pov="", tone="", word_target=1500)` | `dict` | 将流程图账本编译为按场景排序的章纲节拍表（含必写事实、证词潜台词、`do_not_leak` 严禁剧透锁单、伏笔埋设/回收与前置预警） |
| `build_prose_generation_prompt(ledger, scene_id=None, chapter_plan=None, style="novel", pov="", tone="", word_target=1500, previous_ending="", custom_beat_notes="", include_offline_draft=True)` | `dict` | 编译受约束 AI 正文生成 Prompt 套件（`system_prompt`/`user_prompt`/`combined_prompt`/`constraints_checklist`/`context_stats`）及离线结构化草稿 |
| `draft_prose_offline(ledger, chapter_item, style="novel", ...)` | `str` | 零 API Key 确定性草稿生成器（支持 `novel` / `mystery` / `screenplay` / `short_drama` 四种体裁） |

### 3.2 CLI 子命令（零第三方依赖）

```bash
uv run python engine/story_audit.py validate          <ledger.json> [--json]
uv run python engine/story_audit.py audit             <ledger.json> [--top-k 5] [--json]
uv run python engine/story_audit.py bridges           <ledger.json> [--limit 10] [--json]
uv run python engine/story_audit.py context           <ledger.json> [--focus ID1,ID2] [--raw-chars 50000] [--json]
uv run python engine/story_audit.py outline           <ledger.json> [--out reverse_outline.md]
uv run python engine/story_audit.py report            <ledger.json> [--top-k 10] [--out audit_report.md]
uv run python engine/story_audit.py blueprint-extract <ledger.json> --name "模版名" [--source "参考作品"] [--out assets/blueprints/bp_custom.json]
uv run python engine/story_audit.py blueprint-apply   <blueprint.json> --title "新故事名" [--bind ROLE_1=林雾 --bind LOC_1=旧灯塔] [--out new_story.json]
uv run python engine/story_audit.py chapter-plan      <ledger.json> [--scene-ids sc_01,sc_02] [--style novel|mystery|screenplay|short_drama] [--word-target 1500] [--out plan.md] [--json]
uv run python engine/story_audit.py prose-prompt      <ledger.json> [--scene sc_01] [--style novel|mystery|screenplay|short_drama] [--word-target 1500] [--previous-ending "..."] [--notes "..."] [--out draft.md] [--json]
```

### 3.3 最大堆焦点队列优先级规范（`focus_queue`）

每条焦点问题项同时提供技术标识（`type` / `category_label`）与大白话说明（`plain_category` / `why_it_matters`），方便创作者零门槛理解并直接按 `suggested_options` 离线修复：

| 问题类型 (`type`) | 大白话标题 (`plain_category`) | 优先级 | 严重级 | 触发条件 |
| :--- | :--- | :---: | :---: | :--- |
| `EPISTEMIC_LEAK` | 角色提前剧透（信息差穿帮） | `0.98` | `critical` | 角色在尚未合法获知 `info_id` 的场景中依赖了该信息 |
| `HARD_CONFLICT` | 设定前后打架（硬冲突） | `0.95` | `critical` | `locked` 的 `Fact`/`Rule`/`Foreshadow` 被击倒（`OUT`）或两项锁定事实/规则直接冲突（含吃书） |
| `SPATIOTEMPORAL_CONFLICT` | 人物时空分身穿帮 | `0.94` | `critical` | 同一角色在同一 `when` 出现在两个不同 `where` |
| `CASCADE_FAILURE` | 前置条件崩塌 | `0.90` | `high` | 某节点 `requires` 的必要前提变为 `OUT`（或指向未解决 `Gap`），引发连锁坍塌 |
| `LOGIC_GAP` | 剧情因果断层 | `0.85` | `high` | 文本抽取或创作中存在未关闭的显式 `Gap` 断层节点 |
| `DEUS_EX_MACHINA_RISK` | 强行巧合 / 缺少铺垫 | `0.80` | `high` | `unseeded_assumptions >= 2` 或 `coincidence_level == "high"` |
| `OOC_RISK` | 人物言行违背人设（OOC） | `0.79` | `high` | 节点显式标记 `assumptions_cost.ooc_risk == true` |
| `MULTI_INTERPRETATION_TIEBREAK` | 多套解释平局待拍板 | `0.78` | `medium` | Dung 攻击图存在 `>= 2` 个竞争 Preferred 极大不动点（未决平局） |
| `UNRESOLVED_GOAL` | 主线悬念未收束 | `0.75` | `medium` | 核心 `Q_goal` 处于未解决状态且暂无有效（`IN`）答案连入 |
| `UNPAID_FORESHADOW` | 伏笔埋了没回收 | `0.68` | `medium` | `Foreshadow` 节点孤立或无任何下游回收/答疑连边（契诃夫之枪未击发） |
| `PENDING_APPROVAL` | AI 脑洞待你拍板 | `0.62` | `medium` | `Candidate`/`Hyp` 仍处于 `pending` 状态，等待作者拍板转正或驳回 |
| `REDUNDANT_CLUE` | 伪关键线索（删了不影响结论） | `0.58` | `low` | FactorGraph 留一法灵敏度 `|ΔlogOdds| < 0.05`（冗余/条件独立假关键线索） |
| `ISLAND` | 孤立设定 / 未连主线 | `0.55` | `low` | 非 `red_herring`、非 `cold_backup` 的逻辑孤岛节点（第 2 筛） |
| `PREFERRED_TRUNCATED` | 多解分支枚举触达上限（结果不完整） | `0.48` | `info` | 未决节点 `> 24` 或回溯步数达到 `80,000` 上限，返回截断结果 / Grounded 底座 |
| `BRIDGE_OPPORTUNITY` | 跨场次伏笔联动建议 | `0.45` | `info` | Swanson ABC 发现的高价值跨场景共享锚点潜在伏笔/回调桥接 |
