# 逻辑审计细则与多选项修复对话指南（Mode 3 · Audit）

> 本文档定义 **Story Logic Studio** 三道淘汰筛、5 槽位时空/信息差审计、Swanson 共性桥接雷达与固定优先级最大堆焦点队列的操作判据，以及 AI Agent 向作者反馈问题时的**多选项不脑补修复协议**。

---

## 1. 节点出身与状态流转规则

所有创作与抽取结果均落入 `story_ledger.json`（完整字段定义见 `references/ledger-schema.md`），AI 必须严守节点“出身阶级”：

| 节点 `kind` | 语义含义 | 默认 `status` | 谁有权转为 `locked` |
| :--- | :--- | :--- | :--- |
| **`Fact`** | 客观镜头/旁白既定事实 | `locked` | 原文已确立或作者明确拍板 |
| **`Claim`** | 角色证词、台词断言、转述、回忆（底层自动附 `P_honest_<id>`） | `locked`（“他说了”为真，内层内容可被 `undermines` 击倒） | 证词外层归原文，真假由攻击图裁决 |
| **`Rule`** | 世界观铁律、超自然/科幻设定、推理/副本规则 | `locked` | 作者确立，违反即触发吃书冲突 |
| **`Foreshadow`** | 伏笔、异常道具、待回收暗线 | `open` / `locked` | 回收后可改为 `resolved`；有意误导标 `red_herring`；留待续卷标 `cold_backup` |
| **`Question`** | 驱动推进与审稿的核心疑问（`Q_goal` / `Q_conflict` / `Q_tiebreak`） | `open` | 逻辑闭环后改为 `resolved` |
| **`Candidate`** | 门 A（正向推论/灵感派生）或 AI 提出的建议节点 | **`pending`** | **仅限作者口头确认或在 WebUI 点击“拍板转正”** |
| **`Hyp`** | 门 B（针对 `Q` 的修复解释/竞争假说，如“管家在说谎”） | **`pending`** | 经作者确认或对抗压测胜出后转正 |
| **`Gap`** | 原文反抓发现的因果跳步、动机空白或时间断层 | **`open`** | 作者补齐前置场景/线索后改为 `resolved` |

---

## 2. 直观边 → 双极论证与 Dung 攻击图归约规则

作者与 AI 标注时使用符合人类直觉的 8 种有向边；`engine/story_audit.py` 基于双极论证（Cayrol & Lagasquie-Schiex, 2005）与 Dung (1995) 攻击框架求解 Grounded（铁板底座）与 Preferred（自洽极大分支，超 `|U|>24` 或 `80,000` 步时诚实发出 `PREFERRED_TRUNCATED` 0.48 提示）：

| 账本边 `kind` | 作者视角含义 | 引擎底层论证图归约 |
| :--- | :--- | :--- |
| `attacks` | `source` 直接反驳/否定 `target` | `source → target` |
| `contradicts` | 两者不可共存（双向互斥） | `source → target` 且 `target → source` |
| `supports` | `source` 佐证/支持 `target` | **双极传递性支持攻击**：不注入 `not_<target>`；若 `source`（经 `supports` 传递）支持 `target` 且 `target` 直接攻击 `C`，则派生 `source → C`（支持者被击倒不会拖累无攻击的 `target`，而 `IN` 支持者能干净打破 `target ↔ C` 平局） |
| `requires` | `source` 依赖必要前提 `target` | 引入 `not_prem_<target>`：`target → not_prem_<target>` 且 `not_prem_<target> → source`（若 `target` 是未解决的 `Gap`，直接 `missing_gap_<target> → source`） |
| `undermines` | `source` 动摇证词诚实度或推论前提 | 若 `target` 为 `Claim`，精准攻击其 `P_honest_<target>`（配合 `P_honest → not_P_honest → target`）；否则攻击 `P_valid_<target>` |
| `learns` | 场景（`Scene`）向节点（`Node`）揭示线索/信息 | 作画布连线与知识流补充记录，不构成逻辑攻击也不直接计入第 2 筛无向逻辑连通 |
| `foreshadows` | 前置伏笔指向后文回收节点 | 纳入 Sieve 2 伏笔回收判定（无出边/回收的目标记 `UNPAID_FORESHADOW`） |
| `answers` | 节点回应/解决某个 `Question` | 纳入 `Q_goal`/`Q_conflict` 解决判定与 Sieve 2 主线可达性 |

---

## 3. 全量审计判据与修复模式（三道筛 + 时空信息差 + 桥接）

### 3.1 第一道筛（Sieve 1 · 逻辑自洽与硬冲突 — Dung 不动点）

| 问题代码 | 默认优先级 | 触发条件 | AI 多选项修复策略（示例） |
| :--- | :---: | :--- | :--- |
| **`HARD_CONFLICT`** | **0.95** | 已被 `locked` 的 `Fact` 或 `Rule` 在 Grounded 不动点中变为 `OUT`（典型如“设定吃书”或两处铁定事实互相打架） | A. 修改其中一条设定/原文事实并同步下游；B. 将其一降格为角色撒谎/误看的 `Claim`；C. 新增规则例外条件 `Rule`（需评估合理性）；D. 其他 |
| **`CASCADE_FAILURE`** | **0.90** | 某节点的 `requires` 必要前提在攻击图中变为 `OUT`，导致整条下游推理/剧情链坍塌 | A. 补加硬证据 `supports` 保住原前提；B. 更换替代前提重写推进路径；C. 顺势让剧情按失败分支发展（制造新危机）；D. 其他 |
| **`LOGIC_GAP`** | **0.85** | 存在未关闭的 `Gap` 节点（原文跳步或未交代的因果黑箱） | A. 在前一场补加过渡动作/线索镜头；B. 借角色台词补交代前情（标为 `Claim`）；C. 故意留白升级为悬疑 `Foreshadow` 待后文揭晓；D. 其他 |
| **`MULTI_INTERPRETATION_TIEBREAK`** | **0.78** | 存在未决攻击（`UNDECIDED`）或 ≥2 个势均力敌的 `Preferred` 不动点（读者可合理解读出多个不同真相/凶器） | A. 补一条定向排除证据 `attacks` 掉非预期分支；B. 触发 Mode 4 盲推验证确认哪个分支更精彩；C. 有意保留为开放式双解结局（标记确认）；D. 其他 |
| **`UNRESOLVED_GOAL`** | **0.75** | `Q_goal` 主线靶心问题尚未被任何存活的 `IN` 节点通过 `answers` 回答 | A. 明确最终答案节点并补齐证据链；B. 拆解为分卷子问题（`Q_goal` 分阶段闭环）；C. 其他 |
| **`PENDING_APPROVAL`** | **0.62** | 存在尚未被作者拍板的 `Candidate` 或 `Hyp`（`status: "pending"`） | A. 拍板转正为正式 `Fact`/`Rule`；B. 修改措辞后采纳；C. 丢弃或移入 `cold_backup`；D. 其他 |

### 3.2 5 槽位时空与角色已知信息集合审计（Epistemic & Spatiotemporal）

| 问题代码 | 默认优先级 | 触发条件 | AI 多选项修复策略 |
| :--- | :---: | :--- | :--- |
| **`EPISTEMIC_LEAK`** | **0.98**（最高危） | 按 `Scene.order` 顺时推进，某场景 `epistemic.requires` 要求角色知道 `info_id`，但该角色既不在 `initial_knowledge` 中，此前也未通过任何 `epistemic.learns` 获知 | A. 在此前场景补一段“偷听/翻阅/他人告知”的 `learns` 戏份；B. 把角色笃定陈述改成试探性猜测（移除 `requires`）；C. 将该信息纳入角色 `initial_knowledge` 并补一句背景交代；D. 调整两场戏的 `order` 顺序；E. 其他 |
| **`SPATIOTEMPORAL_CONFLICT`** | **0.94** | 同一角色出现在相同非空 `when` 时间槽的两个不同 `where` 地点场景中（分身术穿帮） | A. 错开两场戏的 `when` 时间刻度；B. 改由另一配角代为出席其中一场；C. 将其一改成视频/电话远程连线（调整 `where`）；D. 若为科幻/替身/双胞胎诡计，显式引入 `Rule`/替身角色拆开 `who`；E. 其他 |

### 3.3 第二道筛（Sieve 2 · 孤岛与伏笔回收 — 契诃夫之枪）

引擎从全部 `Q_goal` 与 `Q_conflict` 相关节点出发，沿无向图与多规则并集溯源集合执行可达性遍历，将未触达的死水节点归入 `shelved_islands`，并精细分流为三类（**严禁粗暴删除！**）：

| 分类 | 对应代码/状态 | 处理准则 |
| :--- | :--- | :--- |
| **真·忘记回收的伏笔** | **`UNPAID_FORESHADOW`**（优先级 **0.68**） | 标为 `Foreshadow` 但无下游有效回收边且未标记为 `red_herring` / `cold_backup`。建议通过 Swanson 桥接找到高潮回收点，或删减瘦身。 |
| **死水孤岛节点** | **`ISLAND`**（优先级 **0.55**） | 既不连向任何主线 `Q_goal` 也不参与任何冲突 `Q_conflict`。询问作者：1）用桥接连回主线；2）改标 `red_herring`（有意烟雾弹）；3）改标 `cold_backup`（留给后续卷/季盘活）；4）精简删掉。 |
| **有意保留项** | `red_herring` / `cold_backup` | 引擎单独统计展示但不算作逻辑错误，防止误伤推理红鲱鱼和长篇网文“前期埋坑后期填”的创作自由。 |

> **关键节点杠杆率（Keystone Leverage）**：引擎同时计算每个节点的连接度与下游影响波及数，帮助作者一眼识别“牵一发而动全身的承重墙节点”（修改此类节点前必须警告级联影响）。

### 3.4 第三道筛（Sieve 3 · 合理性与因子图灵敏度 — Poole + FactorGraph）

| 问题代码 | 默认优先级 | 触发条件 | 处理准则 |
| :--- | :---: | :--- | :--- |
| **`DEUS_EX_MACHINA_RISK`** | **0.80** | `assumptions_cost.unseeded_assumptions >= 2` 或 `coincidence_level == "high"`（逻辑虽自洽但靠多重未埋线巧合硬圆） | 拆出其中的隐藏假设，提前 2 场以上埋入 `Foreshadow` 或改为由角色主动筹谋推动（用 `Rule` + 因果换掉巧合）。 |
| **`OOC_RISK`** | **0.79** | `assumptions_cost.ooc_risk == true`（角色为推进剧情违背自身 `core_motivation` 强行降智/性情大变） | 补写中间情绪刺激事件改变动机，或改由符合该动机的另一角色执行动作。 |
| **`REDUNDANT_CLUE`** | **0.58** | 若账本包含 `factor_model`，引擎计算单条留一法与小组离开检验（`|E|<=10` 查 2–3 元组，`|E|<=15` 查 2 元组）；**仅当单条与全部含该线索的小组 `\|ΔlogOdds\|` 均 `< 0.05`** 时判为冗余（联合互证线索标为 `joint` 并输出 `jointly_necessary_groups` 免误报） | 说明该证据在概率图上已被其他硬证据 **d-分离（条件独立/真正冗余）**，或缺少中间隐变量承载它的证明作用，应检查推理链是否真的用上了这条线索，或降级为 `red_herring`！ |

### 3.5 Swanson ABC 共性桥接机会（`BRIDGE_OPPORTUNITY`，优先级 0.45）

当两个分布在不同场次/章节、目前**没有任何连线**的节点共享至少一个锚点（同人物、同地点、同物件属性或同主题词 `B`）时，引擎将其列为跨场景桥接候选：
- **在写作/建构期（Mode 1）**：作为门 A 灵感催化剂（“第 1 章不起眼的物件 A 与第 7 章危机 C 共享属性 B，是否让它成为反转伏笔？”）；
- **在审稿/回收期（Mode 3）**：优先用来拯救 `UNPAID_FORESHADOW` 和激活 `cold_backup`！

---

## 4. 固定优先级最大堆调度与分批交互规则（防认知过载）

审计引擎可能一次性扫出十几个问题。AI **严禁一次甩出十几道题轰炸作者**，也**严禁自己一口气全改完**！按固定优先级最大堆队列（15 类告警，从 `0.98` 到 `0.45`，含 `0.48 PREFERRED_TRUNCATED` 枚举截断提示）分批收敛：

1. **只取堆顶 Top 1–3**：每轮仅挑 `focus_queue` 排名前 1–3 位（优先处理 `0.90+` 致命伤：信息差穿帮 > 硬冲突 > 时空分身 > 级联坍塌）。
2. **一题一卡、多选项 +“其他”**：每个问题严格按以下四行输出：
   - **【问题定位】**：问题类型 + 优先级 + 涉及场景/节点 ID（附原文 `source_ref`）；
   - **【穿帮机制】**：一句话讲清为什么在引擎里算错了/断了；
   - **【可选修复方案】**：给出 2–3 个风格各异、具体可落地的方案（A / B / C），并永远保留 **“D. 其他（按你的想法修改）”**；
   - **【影响预览】**：简述采纳某方案会连带影响哪些 Keystone 节点。
3. **局部复检闭环**：作者选定方案后，AI 更新账本并将新生成内容按规则入账，**重新运行 `story_audit.py audit`** 验证该问题已消退且未引入新冲突，再弹出下一批 Top 1–3！
