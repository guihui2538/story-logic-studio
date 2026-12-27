# Story Logic Studio：基于非单调论证、动态认知边界与概率溯因的全生命周期叙事逻辑建构与审计框架

**Story Logic Studio: A Formal Framework for Full-Lifecycle Narrative Logic Construction and Auditing via Non-Monotonic Argumentation, Dynamic Epistemic Tracking, and Probabilistic Abduction**

> **文档定位**：本文档系统阐述 **Story Logic Studio**（v2.0）的理论动机、两阶段五数据结构计算架构、形式化归约规则、增量图谱压缩、实体不变性模版抽象、实证审计指标、工程边界与经核实的跨学科参考文献清单。快速上手、安装与 MCP/WebUI 接入请参见 [简体中文 README](../README.md) 或 [English README](../README.en.md)。

---

## 摘要 / Abstract

**摘要**：面向长篇小说、影视剧本、爆款竖屏微短剧与硬核推理/剧本杀创作，传统大语言模型（LLM）对话辅助普遍面临四大结构性失效：**静默脑补（Silent Confabulation）**、**人物认知越界与设定吃书（Epistemic Leak & Retcon）**、**长上下文 Token 线性膨胀**以及**审稿建议平权刷屏导致的认知过载**。针对上述问题，本文提出并工程实现了 **Story Logic Studio** —— 一套以统一逻辑账本（`story_ledger.json` v2.0）为唯一事实源、以纯 Python 标准库零依赖引擎（`engine/story_audit.py`）为确定性内核的全生命周期叙事逻辑框架。框架将人类读者理解叙事的认知过程形式化为**两阶段计算流水线**：前半段通过**节点出身分层**、**Swanson ABC 共性锚点桥接**、**Johnson-Laird 五槽位场景与动态认知边界追踪**以及**直观语义边到 Dung (1995) 纯攻击图的自动等价归约**，经由第 1 筛（Grounded/Preferred 不动点冲突检验）与第 2 筛（并集溯源可达性与契诃夫之枪伏笔分流）收束出逻辑自洽分支；后半段引入**第 3 筛（Poole 概率溯因巧合代价 + 精确因子图留一法 $\Delta\text{logOdds}$ 灵敏度审计）**与**资源理性元推理最大堆（VOC Max-Heap）**调度 Top-K 焦点反问。在此基础上，框架进一步提出**以图代文紧凑上下文压缩（实测较 5 万字原稿节省 96.8%–98.7% Token）**与**实体不变性蓝图抽象（Entity-Invariant Blueprints）**，并通过 **Agent Skill + 标准 MCP Server + ComfyUI 风格可视化画布**三轨互通落地。

**Abstract**: Large Language Models (LLMs) used as conversational co-writers for long-form novels, screenplays, vertical short dramas, and mystery fiction routinely suffer from four structural failure modes: silent confabulation of unstated causality, character epistemic leaks and worldbuilding retcons, linear token explosion over long manuscripts, and cognitive overload from flat, unprioritized critiques. We present **Story Logic Studio (v2.0)**, a zero-dependency formal framework and deterministic audit engine (`engine/story_audit.py`) anchored on a single source of truth (`story_ledger.json`). Grounded in cognitive science, non-monotonic logic, and classical narratology, the framework models narrative reasoning as a **two-stage five-structure pipeline**: Stage I enforces strict node provenance (`Fact`, `Claim` with `P_honest`, `Rule`, `Foreshadow`, `Question`, `Candidate`, `Hyp`, `Gap`), performs Swanson ABC cross-scene anchor bridging, tracks chronological character knowledge over Johnson-Laird 5-slot scenes via Dynamic Epistemic Logic, and auto-reduces author-friendly semantic edges into a pure Dung (1995) argumentation framework to solve Grounded and Preferred fixed points across Sieve 1 (conflicts, cascades, tiebreaks) and Sieve 2 (set-union provenance reachability separating unpaid foreshadowing from intentional red herrings and cold backups). Stage II applies Sieve 3 (Poole's probabilistic abduction cost and exact Factor Graph leave-one-out $\Delta\text{logOdds}$ clue sensitivity) and a Value-of-Computation (VOC) Max-Heap focus queue prioritizing 14 defect classes (`0.98` to `0.45`). To support sustainable long-form authoring, we further introduce compact graph-context serialization (saving 96.8%–98.7% context tokens against a 50k-character manuscript) and entity-invariant structural blueprint abstraction, delivered across three interoperable tracks: an AI Agent Skill, a standard zero-dependency MCP Server, and a ComfyUI-style visual node-graph WebUI.

---

## 1. 问题动机与长篇叙事痛点

随着连载网文（数十万至数百万字）、工业化竖屏微短剧（60–100 集高密度反转）与多视角推理剧本杀的体量增长，纯文本上下文窗口内的 LLM 辅助创作暴露出五个难以仅靠“写更好提示词”根治的结构问题：

1. **静默脑补（Silent Confabulation）**：原文存在因果跳步或动机黑箱时，大模型在续写或复述时倾向于自动“填圆”逻辑，使真正漏洞被隐蔽而非暴露；同时角色台词里的谎言常被误当作客观旁白事实污染后续推理。
2. **认知边界穿帮（Epistemic Leak）与时空分身**：多线叙事、倒叙或群像戏中，角色尚未通过任何合法途径获知某条秘密便提前在台词或行动中动用该信息，或在同一时间刻度同时现身两个地点。
3. **设定吃书与伏笔烂尾（Retcon & Unpaid Chekhov's Gun）**：前期锁定的力量体系、副本铁律或郑重特写的道具，在中后期被无意违背或彻底遗忘；而机械式的全文查重又极易误伤推理小说有意布设的“红鲱鱼（Red Herring）”和长篇网文留待续卷盘活的“冷备份设定”。
4. **“逻辑自洽”不等于“故事合理”**：即便故事在形式逻辑上没有硬矛盾，仍可能依赖多重未提前铺垫的偶然巧合（机械降神 / Deus Ex Machina）、反派强行降智（OOC），或在推理结构中混入被其他证据条件独立（d-分离）屏蔽的“伪关键线索”。
5. **长篇上文 Token 膨胀与审稿过载**：每写一段就向模型重传数万字前文既昂贵又引发注意力稀释；审稿时一次性吐出数十条平权修改建议，亦违背创作者有限工作记忆下的迭代节律。

Story Logic Studio 的核心立场是：**把“不脑补”和“全局逻辑校验”从口头提示词下沉为确定性数据结构与图算法**，让大模型专注语言表达、发散联想与自然语言交互，而把矛盾检验、认知演进、伏笔可达性、灵敏度计算与优先级排序交给零依赖确定性引擎完成。

---

## 2. 整体两阶段计算架构

系统将叙事理解与逻辑审计划分为**阶段一（前半段：结构建构与逻辑自洽不动点）**与**阶段二（后半段：合理性裁决、元推理调度与三轨闭环）**，底层由五大标准库数据结构协同支撑。

```mermaid
flowchart TD
    subgraph INPUT["输入层：双源出身隔离（严防静默脑补）"]
        SRC["原文 / 灵感 / 分段草稿 / 参考文章"]
        PROV["8 类出身分级节点：Fact / Claim(附 P_honest) / Rule / Foreshadow / Question / Candidate / Hyp / Gap"]
        KLTM["行业叙事语料与先验记忆 K_LTM（网文 · 影视短剧 · 推理诡计 · 经典叙事学）"]
        SRC --> PROV
    end

    subgraph S1["阶段一：结构建构、5 槽位场景投射与逻辑自洽不动点"]
        SW["1. HashMap 倒排锚点索引（Swanson ABC 跨场景共性桥接 B）"]
        JL["2. Johnson-Laird 5 槽位场景（Who / When / Where / What / Epistemic）"]
        EP["动态认知与时空审计：EPISTEMIC_LEAK (0.98) 与 SPATIOTEMPORAL_CONFLICT (0.94)"]

        GATEA["门 A · 正向推论（Kintsch C 阶段）：宽松派生 pending 态 Candidate"]
        QBOX["疑问层 Q：Q_goal 主线靶心 / Q_conflict 场景矛盾 / Q_tiebreak 多解破局"]
        GATEB["门 B · 问题驱动假设：生成 pending 态修复与竞争假设 Hyp"]

        DUNG["3. DiGraph 自动归约（8 类直觉边 → Dung 1995 单边纯攻击图）"]
        F1["第 1 筛 · 错的（Grounded & Preferred 不动点）：HARD_CONFLICT / CASCADE_FAILURE / 多解平局"]
        F2["第 2 筛 · 无意义的（并集溯源可达性）：UNPAID_FORESHADOW / ISLAND / 红鲱鱼与冷备份分流"]

        PROV --> SW
        KLTM --> SW
        SW --> JL
        JL --> EP
        JL -->|"凑齐槽位自发派生"| GATEA
        JL -->|"槽位撞车或目标展开"| QBOX
        QBOX --> GATEB
        PROV --> DUNG
        GATEA --> DUNG
        GATEB --> DUNG
        DUNG --> F1
        DUNG --> F2
        F1 -->|"≥2 个 Preferred 分支平局"| QBOX
    end

    subgraph S2["阶段二：合理性裁决、资源理性调度与三轨互通闭环"]
        F3["4. 第 3 筛 · 牵强的（Poole 概率溯因代价 + Exact FactorGraph 留一法 ΔlogOdds）"]
        VOC["5. VOC 最大堆焦点队列（Max-Heap：14 类告警按 0.98→0.45 排序，仅推 Top 1–3）"]

        CTX["以图代文紧凑上下文（Compact Context / 1-hop 聚焦）与实体不变性蓝图（Blueprints）"]
        TRACK1["轨道 1 · AI Agent Skill（Build / Extract / Audit / Mode 4 对抗压测）"]
        TRACK2["轨道 2 · 标准零依赖 MCP Server（12 Tools · 15+ Resources · 5 Prompts）"]
        TRACK3["轨道 3 · ComfyUI 明暗双主题画布（边写边长图 · 常驻 AI · 模版库）"]
        LEDGER["唯一事实源：story_ledger.json v2.0 + assets/blueprints/"]

        F1 --> F3
        F2 --> F3
        EP --> VOC
        F3 --> VOC
        SW -.->|"BRIDGE_OPPORTUNITY (0.45)"| VOC
        VOC --> TRACK1
        VOC --> TRACK2
        VOC --> TRACK3
        LEDGER <--> CTX
        CTX -.->|"省 85%–98% Token 增量写作"| TRACK1
        CTX -.->|"省 85%–98% Token 增量写作"| TRACK2
        CTX -.->|"省 85%–98% Token 增量写作"| TRACK3
        TRACK1 <--> LEDGER
        TRACK2 <--> LEDGER
        TRACK3 <--> LEDGER
        LEDGER -.->|"作者拍板转正后增量复审"| PROV
    end
```

### 五大零依赖核心数据结构（`engine/story_audit.py`）

| 序号 | 数据结构 / 算法模块 | 认知与数理源头 | 工程职责与时间复杂度 |
| :-: | :--- | :--- | :--- |
| **1** | **HashMap 倒排锚点索引** | Swanson (1986) ABC 发现模型 | 按 `who / when / where / what / theme` 索引跨场景节点，线性扫描发掘无连边高潜伏笔对，避免 $O(n^2)$ 盲目穷举 |
| **2** | **5 槽位场景状态机（SceneFrame）** | Johnson-Laird (2010) + van Ditmarsch et al. (2007) DEL | 按真实因果序 `order` 顺时演进角色知识集合，一次扫描捕获 `EPISTEMIC_LEAK` 与 `SPATIOTEMPORAL_CONFLICT` |
| **3** | **纯攻击有向图（AttackGraph）** | Dung (1995) + Kintsch (1988) I 阶段 | 自动归约 8 类直觉边，迭代求唯一 Grounded 最小不动点与全量 Preferred 极大可接受扩展集 |
| **4** | **最大堆调度器（Max-Heap Focus Queue）** | Russell & Wefald (1991) VOC + Callaway et al. (2022) | 基于 `heapq` 将 14 类审计告警按危害度与修复价值排序，每次仅推送 Top-K 并附大白话解释与离线选项 |
| **5** | **精确因子图（FactorGraph）** | Poole (1993) + Kschischang et al. (2001) | 支持 `Noisy-AND`、蕴涵势、互斥势、证词信道与 `XOR` 约束的精确边缘化及留一法 $\Delta\text{logOdds}$ 灵敏度诊断 |

---

## 3. 形式化定义与核心机制

### 3.1 节点出身分层与反脑补硬约束

受 Kintsch (1988) CI 模型建构/整合分离与 Genette (1972/1980) 叙事聚焦理论启发，账本中全部逻辑节点被强制划归 8 种出身类别，不同出身享有严格不同的默认信任权限：

| 节点类型 (`kind`) | 叙事与认识论定位 | 默认状态 (`status`) | 击倒 / 状态转换硬约束 |
| :--- | :--- | :---: | :--- |
| **`Fact`** | 外聚焦客观镜头、旁白确认的物证与既成动作 | `locked` | 默认成立；仅当硬证据直接反驳或必要前提坍塌时变 `OUT`，并立即报 `HARD_CONFLICT` |
| **`Claim`** | 角色台词、证词、回忆、书信转述（必填 `speaker`） | `locked` | 外层“他说过”为真；内层主张受自动构造的隐含前提 `P_honest_<id>` 门控，可被 `undermines` 精准击穿而不污染镜头事实 |
| **`Rule`** | 世界观公理、力量体系铁律、副本守则、物理限制 | `locked` | 全剧公理；后文剧情直接违背即触发“设定吃书”硬冲突 |
| **`Foreshadow`** | 前期道具特写、未解释异常、契诃夫之枪 | `locked` / `open` | 无下游回收边时触发 `UNPAID_FORESHADOW`；显式标为 `red_herring` 或 `cold_backup` 可合法豁免 |
| **`Question`** | 三类驱动疑问：`Q_goal`（主线靶心）、`Q_conflict`（矛盾）、`Q_tiebreak`（平局破局） | `open` | 构成第 2 筛全图可达性根集；无 `Grounded=IN` 有效答案连入时 `Q_goal` 报 `UNRESOLVED_GOAL` |
| **`Candidate`** | 门 A（正向推论 / Swanson 灵感 / AI 建议）派生节点 | **`pending`** | **无免死金牌**：严禁 AI 静默升格为 `Fact`，必须由作者口头拍板或在画布点击“✓ 拍板转正” |
| **`Hyp`** | 门 B（针对 `Q` 的修复解释或竞争作案手法假说） | **`pending`** | 允许并行竞争，交由 Dung `Preferred` 不动点与 Mode 4 盲推对抗筛选 |
| **`Gap`** | 原文反抓暴露的因果跳步、未交代道具来源或动机空白 | **`open`** | **反脑补强制出口**：原文未写即标 `Gap`（触发 `LOGIC_GAP`），若下游 `requires` 依赖未关闭 `Gap` 则级联触发 `CASCADE_FAILURE` |

### 3.2 直觉语义边到 Dung (1995) 纯攻击图的自动等价归约

在工程实践中，强迫人类作者或 LLM 直接手工绘制“单边攻击图”会导致高标注错误率。Story Logic Studio 在外层暴露 8 种人类直觉语义边，由 `_build_dung_graph` 在底层**全自动构造辅助节点**并等价归约进抽象论证框架 $AF = (A, R)$（其中 $(u, v) \in R$ 表示 $u \to v$ 攻击关系）：

| 账本边 `kind`（`source → target`） | 创作者语义 | 底层 Dung 纯攻击图 $AF=(A,R)$ 归约规则 | 参与第 2 筛连通 |
| :--- | :--- | :--- | :---: |
| `attacks` | `source` 直接反驳 `target` | `source → target` | 是 |
| `contradicts` | 两者逻辑互斥（如吃书或双凶器冲突） | `source ↔ target`（若无外部铁证破局，形成对称环并裂出多个 Preferred 分支） | 是 |
| `supports` | `source` 佐证/支持 `target` | 构造对立节点 `not_<target>`：`source → not_<target>` 且 `target ↔ not_<target>`（攻击对立面即防御 `target`） | 是 |
| `requires` | `source` 依赖必要前提 `target` | 若 `target` 为未关闭 `Gap`，则 `missing_gap_<target> → source`；否则构造 `not_prem_<target>`：`target → not_prem_<target>` 且 `not_prem_<target> → source` | 是 |
| `undermines` | `source` 动摇证词诚实度或推论前提 | 若 `target` 为 `Claim`（已自带 `P_honest → not_P_honest → target`），则 `source → P_honest_<target>`；否则攻击 `P_valid_<target>` | 是 |
| `foreshadows` | `source` 为 `target` 埋设前置伏笔 | 不产生逻辑攻击；计入伏笔回收链解除 `UNPAID_FORESHADOW` | 是 |
| `answers` | `source` 回应或锁定目标疑问 `target` | 不产生逻辑攻击；将 `source` 锚定到 `Q_goal` 解答集 | 是 |
| `learns` | `Scene` 向节点揭示线索/信息 | 辅助记录场景知识流与画布展示，不直接构成逻辑攻击 | 否 |

对于门 A 正向派生规则 $r_i \in \text{rules}$（前提集 $P_i$，结论 $c$，可选例外 $e_i$），引擎构造独立路径节点 `rule_path_<i>`：任意前提 $p \in P_i$ 经 `p → not_prem_p → rule_path_<i>` 门控，若存在例外则 `e_i → rule_path_<i>`，再由 `rule_path_<i> → not_c` 防御结论 $c$。从而实现**析取多路径支持**——多条等价推理路径中只要有一条全部前提存活，结论 $c$ 仍保持 `IN`。

归约完成后，引擎基于特征函数 $F(S) = \{a \in A \mid S \text{ defends } a\}$ 迭代求解唯一最小不动点 **Grounded Labeling**（`IN` / `OUT` / `UNDECIDED`，代表当前证据下铁板钉钉的共识底座）以及所有极大可接受集 **Preferred Extensions**（投影到故事节点并去重，代表故事中全部彼此竞争但各自内部自圆其说的解释剧本）。

### 3.3 五槽位场景与动态认知逻辑（DEL Epistemic Audit）

受 Johnson-Laird (2010) 心理模型与 van Ditmarsch 等 (2007) 动态认知逻辑（DEL）启发，每个 `Scene` 严格结构化为 `(who, when, where, what, epistemic)` 五槽位，其中 `order` 严格遵循**故事内部真实因果时间轴**（独立于倒叙/插叙的阅读章序 `act_or_chapter`）。

设角色 $a$ 的初始认知集合为 $K_a^{(0)} = \text{initial\_knowledge}(a)$。引擎沿场景序列 $s_1, s_2, \dots, s_m$（按 `order` 升序）依次推进认知状态转移：

$$K_a^{(t)} = K_a^{(t-1)} \cup \{ i \mid (a, i) \in \text{learns}(s_t) \}$$

1. **信息差穿帮检测（`EPISTEMIC_LEAK`，优先级 0.98）**：若场景 $s_t$ 存在前提依赖 $(a, i) \in \text{requires}(s_t)$ 且 $i \notin K_a^{(t)}$，引擎立即报警，并逆向定位该角色是否直到更晚场景 $s_{t'}$ ($t' > t$) 才获知 $i$，还是全剧终前从未通过合法途径获知。
2. **时空分身检测（`SPATIOTEMPORAL_CONFLICT`，优先级 0.94）**：若同一角色 $a$ 在相同非空时间槽 `when` 下现身于至少两个不同非空地点 `where`，立即判定物理时空冲突。
3. **信息隐瞒矩阵（`conceals`）**：记录每个场景中被角色刻意扣留的信息项，为逆向大纲信息差演化表及高阶悬疑/剧本杀博弈提供结构支撑。

### 3.4 三道淘汰筛与多规则并集溯源

| 淘汰筛 | 处理对象 | 形式化判据与核心修复 |
| :--- | :--- | :--- |
| **第 1 筛（错的）** | 硬冲突、吃书、级联坍塌、显式断层、多解平局 | 依据 Dung Grounded/Preferred 检出锁定节点互攻或被击倒（`HARD_CONFLICT` 0.95）、`requires` 前提失效或指向未解 `Gap`（`CASCADE_FAILURE` 0.90）、显式 `Gap`（`LOGIC_GAP` 0.85）以及 $\ge 2$ 个竞争 Preferred 分支（`MULTI_INTERPRETATION_TIEBREAK` 0.78） |
| **第 2 筛（无意义的）** | 遗忘伏笔与死水孤岛 | 从全部 `Question` 根节点出发执行无向逻辑边 + 门 A 溯源反向可达性遍历。**多路径并集溯源修复**：当多条规则推导同一结论 $c$ 时，严格维护 $\text{provenance}[c] = \bigcup_k P_k$（集合并集而非后覆盖前），彻底根除早期原型误判有效前提为孤岛的缺陷。未触达节点按状态精细分流为 `UNPAID_FORESHADOW`（0.68）、`ISLAND`（0.55），并合法豁免 `red_herring` 与 `cold_backup`；同时为所有节点计算承重墙杠杆评分 $\text{leverage}(v) = d_{\text{in}}(v) + d_{\text{out}}(v) + 1.5 \cdot |\text{Reach}^+(v)|$ |
| **第 3 筛（牵强的）** | 机械降神、人物 OOC、伪关键线索 | 定性层面基于 `assumptions_cost` 拦截 `unseeded_assumptions >= 2` 或 `coincidence_level == "high"`（`DEUS_EX_MACHINA_RISK` 0.80）及 `ooc_risk == true`（`OOC_RISK` 0.79）。定量层面在配置 `factor_model` 时执行精确因子图边缘推断，并对每条已观测证据 $e_j$ 计算留一法对数几率变化：<br>$$\Delta\text{logOdds}(h; e_j) = \ln\frac{P(h=1 \mid E)}{P(h=0 \mid E)} - \ln\frac{P(h=1 \mid E \setminus \{e_j\})}{P(h=0 \mid E \setminus \{e_j\})}$$<br>当某证据对全部目标均满足 $|\Delta\text{logOdds}| < 0.05$ 时触发 `REDUNDANT_CLUE`（0.58），精准揭示因条件独立（d-分离）或缺少中间隐变量导致的“伪关键线索” |

### 3.5 以图代文增量压缩与实体不变性蓝图抽象

为解决长篇写作中的上下文爆炸与结构复用问题，框架在账本层之上构建了两项结构变换机制：

1. **紧凑图谱上下文压缩（`build_compact_graph_context`）**：将完整长篇叙事记忆序列化为仅包含 `[META] / [CHARACTERS] / [SCENES] / [NODES] / [EDGES] / [OPEN_QUESTIONS] / [UNPAID_FORESHADOWS] / [ACTIVE_ALERTS]` 的紧凑文本摘要；当传入 `focus_node_ids` 时进一步收窄至目标节点及其 1-hop 邻域与活跃悬念。配合无损布局增量合并器（`merge_incremental_patch`：保留既有坐标、冲突 ID 自动重映射并保持对存量节点的跨段连边）及零 Key 离线段落抽取器（`extract_paragraph_offline`：含中文职业前缀角色规范化去重与剧本/短剧格式识别），实现“每写一段只传紧凑节点 + 本段正文 → 实时长图并即时体检”。
2. **实体不变性蓝图抽象（Entity-Invariant Blueprints）**：承接计算叙事研究中的**实体不变性（Entity Invariance）**归纳偏置。`abstract_ledger_to_blueprint` 自动将任意优秀作品拆解出的账本中的具体人物、地点、核心道具经单遍词界/单字安全替换抽象为 `{{ROLE_1}}`、`{{LOC_1}}`、`{{PROP_1}}` 参数化槽位，完整保留 5 槽位信息差拓扑、攻击/伏笔结构与画布相对坐标，持久化为 `Blueprint JSON v1.0`（`assets/blueprints/`）。下次创作只需通过 `instantiate_blueprint` 绑定新实体，即可单遍防反引注入地生成全新合法账本。

### 3.6 VOC 最大堆焦点调度与双智能体对抗审稿（Mode 4）

- **VOC 最大堆优先级队列**：依据计算价值（VOC）与资源理性原则，引擎将全部 14 类审计发现压入最大堆（`0.98 EPISTEMIC_LEAK` → `0.95 HARD_CONFLICT` → `0.94 SPATIOTEMPORAL_CONFLICT` → `0.90 CASCADE_FAILURE` → `0.85 LOGIC_GAP` → `0.80 DEUS_EX_MACHINA_RISK` → `0.79 OOC_RISK` → `0.78 MULTI_INTERPRETATION_TIEBREAK` → `0.75 UNRESOLVED_GOAL` → `0.68 UNPAID_FORESHADOW` → `0.62 PENDING_APPROVAL` → `0.58 REDUNDANT_CLUE` → `0.55 ISLAND` → `0.45 BRIDGE_OPPORTUNITY`）。每条告警同时携带 `plain_category`、`why_it_matters` 与多套离线可选修复方案 `suggested_options`，交互层每轮仅聚焦 Top 1–3 项。
- **双智能体对抗审稿协议（`references/adversarial-review.md`）**：整合升级自推理诡计设计范式，在严格信息隔离下强制执行**模式 A（侦探找茬质疑：6 维度连环攻击漏洞）**与**模式 B（侦探盲推验证：严禁偷看底牌，仅凭公开 `Fact`/`Claim`/`Rule` 独立推导 2–3 套竞争方案）**，将新方案回写账本检验 Dung 多解平局与 FactorGraph 灵敏度，并以 5 维度 50 分量化卡（创新性/逻辑性/公平性/可行性/反转度）闭环定稿。

---

## 4. 实证范例与定量表现

项目内置 4 套不同体裁的标准测试账本与 3 套实体脱敏内置蓝图，以下为确定性引擎 `engine/story_audit.py` 的真实运行实测结果：

| 内置测试账本（`assets/examples/`） | 体裁与规模 | 核心检出与验证亮点 | 紧凑上下文 Token 压缩（对比 5 万字原稿） |
| :--- | :--- | :--- | :---: |
| **`example_quickstart_tutorial.json`**<br>《入门演示：管家鞋底红泥》 | `novel`<br>2 场 / 7 节点 / 6 边 | 捕获 `EPISTEMIC_LEAK`（0.98）、`P_honest_C01=OUT` 戳穿谎言、`PENDING_APPROVAL`、`UNPAID_FORESHADOW`、7 条 Swanson 桥接；4 变量因子图 `P(visited_garden)=0.9732` | `~432 tokens`<br>**节省 98.7%** |
| **`example_mystery_novel.json`**<br>《雪夜钟楼密室案》 | `mystery_script`<br>5 场 / 19 节点 / 14 边 | 捕获 `sc_02` 信息差穿帮（`F08`）、2 个 `Preferred` 双凶器平局（冰锥 vs 烛台）、2 规则并集溯源 0 误报孤岛、红鲱鱼 `RH01` 豁免 vs 遗忘怀表 `FS02`；因子图 `P(culprit_shen)=0.9789` 并精准揪出 `obs_pine_branch` 伪关键线索（`\|ΔlogOdds\|=0.0000`） | 全图 `~1,040 tokens`（省 96.8%）<br>1-hop 聚焦 `~548–587 tokens`（**节省 98.2%**） |
| **`example_short_drama.json`**<br>《真千金归来：百亿婚约反杀》 | `short_drama`<br>6 场 / 13 节点 / 11 边 | 捕获男主同时间两地 `SPATIOTEMPORAL_CONFLICT`（0.94）、海外原稿 `LOGIC_GAP` 引发 `CASCADE_FAILURE`（0.90）、U 盘 `DEUS_EX_MACHINA_RISK`（0.80）、`OOC_RISK`（0.79）与未回收玉佩 `FS_jade`（首条 Swanson 桥接 `0.990`） | 全图紧凑摘要<br>**节省 >97%** |
| **`example_webnovel_arc.json`**<br>《午夜渡鸦事务所：青灰站台卷》 | `novel`<br>5 场 / 13 节点 / 10 边 | 捕获第 28 章违背第 2 章金手指铁律的 `HARD_CONFLICT` 吃书事故（0.95）、4 个 Preferred 组合分支、2 个 `cold_backup` 长篇冷备份合法豁免与遗忘铜哨伏笔 | 全图紧凑摘要<br>**节省 >97%** |

此外，在 30 个未决节点的循环强冲突压力测试中，攻击图截断保护在 **~2.1ms** 内稳定返回；3 套内置骨架（`bp_mystery_alibi_reversal.json`、`bp_short_drama_10ep_hook.json`、`bp_webnovel_golden3_rules.json`）经自定义实体套用后均达到 **0 残留占位符、0 Schema 错误、0 信息差穿帮、0 硬冲突**。

---

## 5. 工程边界与已知局限（如实披露）

1. **精确因子图的变量规模边界**：为保持零第三方依赖与确定性数值复现，`FactorGraph` 采用精确联合分布枚举（复杂度 $O(2^n)$），适用于**单案核心谜题、关键反转局或单幕锁凶子图（建议自由变量 $\le 18$）**。全书宏观结构审计则由多项式时间的 5 槽位场景扫描、Dung 攻击图与三道图筛承担；若未来需支持大规模连续信念网络，需引入 Loopy Belief Propagation 或变分/采样近似。
2. **高阶递归心智（2+-ToM）与伪造物证的显式建模**：单层 `Claim + P_honest` 原生覆盖一阶撒谎与证词不可信；当剧情涉及“A 故意制造伪证让 B 以为 C 知道 X”等二阶以上递归欺骗或被操纵的物理现场时，需按规范将物理呈现保留为 `Fact`，而把“由物证推向结论”的常识桥梁拆为独立 `Rule`/`Candidate` 并由栽赃假设 `undermines` 该桥梁，同时配合 `epistemic.conceals` 与 Mode 4 双智能体盲推完成检验。
3. **离线启发式抽取 vs. LLM 语义抽取**：`extract_paragraph_offline` 与 `extract_article_to_blueprint_offline` 确保了 100% 无 API Key 环境下的开箱即用与确定性演示，但基于规则与中文句式正则的离线抽取对高度隐喻化、无引号自由间接引语或复杂隐含情绪转折的召回率弱于大语言模型增量抽取。建议长篇精修阶段结合 Agent Skill、MCP Server 或 WebUI 内置的 OpenAI 兼容 LLM 增量模式（仅传紧凑图谱，兼顾高精度与极低 Token 成本）。
4. **工具边界定位**：若创作者仅需“AI 随手代写一段爽文”，纯聊天界面更轻量；本框架的不可替代价值在于**强逻辑长篇、多线悬疑、高频反转短剧与严肃剧本的结构可验证性、防吃书防脑补与可解释审计**。

---

## 6. 完整参考文献（经核实）

### 6.1 数理结构、非单调论证与计算建模（7 篇）

1. **Dung, P. M. (1995).** On the acceptability of arguments and its fundamental role in nonmonotonic reasoning, logic programming and n-person games. *Artificial Intelligence*, 77(2), 321–357. `https://doi.org/10.1016/0004-3702(94)00041-X`
2. **Poole, D. (1993).** Probabilistic Horn abduction and Bayesian networks. *Artificial Intelligence*, 64(1), 81–129. `https://doi.org/10.1016/0004-3702(93)90061-F`
3. **Kschischang, F. R., Frey, B. J., & Loeliger, H.-A. (2001).** Factor graphs and the sum-product algorithm. *IEEE Transactions on Information Theory*, 47(2), 498–519. `https://doi.org/10.1109/18.910572`
4. **Russell, S., & Wefald, E. (1991).** Principles of metareasoning. *Artificial Intelligence*, 49(1–3), 361–395. `https://doi.org/10.1016/0004-3702(91)90015-C`
5. **van Ditmarsch, H., van der Hoek, W., & Kooi, B. (2007).** *Dynamic Epistemic Logic*. Springer. `https://doi.org/10.1007/978-1-4020-5839-4`
6. **Kaelbling, L. P., Littman, M. L., & Cassandra, A. R. (1998).** Planning and acting in partially observable stochastic domains. *Artificial Intelligence*, 101(1–2), 99–134. `https://doi.org/10.1016/S0004-3702(98)00023-X`
7. **Lindley, D. V. (1956).** On a measure of the information provided by an experiment. *The Annals of Mathematical Statistics*, 27(4), 986–1005. `https://doi.org/10.1214/aoms/1177728069`

### 6.2 文本理解、心智模型、隐性关联与提问心理学（7 篇）

8. **Swanson, D. R. (1986).** Fish oil, Raynaud's syndrome, and undiscovered public knowledge. *Perspectives in Biology and Medicine*, 30(1), 7–18. `https://doi.org/10.1353/pbm.1986.0087`
9. **Johnson-Laird, P. N. (2010).** Mental models and human reasoning. *PNAS*, 107(43), 18243–18250. `https://doi.org/10.1073/pnas.1012933107`
10. **Kintsch, W. (1988).** The role of knowledge in discourse comprehension: A construction-integration model. *Psychological Review*, 95(2), 163–182. `https://doi.org/10.1037/0033-295X.95.2.163`
11. **Graesser, A. C., Singer, M., & Trabasso, T. (1994).** Constructing inferences during narrative text comprehension. *Psychological Review*, 101(3), 371–395. `https://doi.org/10.1037/0033-295X.101.3.371`
12. **Graesser, A. C., & McMahen, C. L. (1993).** Anomalous information triggers questions when adults solve quantitative problems and comprehend stories. *Journal of Educational Psychology*, 85(1), 136–151. `https://doi.org/10.1037/0022-0663.85.1.136`
13. **Loewenstein, G. (1994).** The psychology of curiosity: A review and reinterpretation. *Psychological Bulletin*, 116(1), 75–98. `https://doi.org/10.1037/0033-2909.116.1.75`
14. **Fauconnier, G., & Turner, M. (1998).** Conceptual integration networks. *Cognitive Science*, 22(2), 133–187. `https://doi.org/10.1207/s15516709cog2202_1`

### 6.3 认知神经与计算社会认知（9 篇）

15. **Callaway, F., et al. (2022).** Rational use of cognitive resources in human planning. *Nature Human Behaviour*, 6, 1112–1125. `https://doi.org/10.1038/s41562-022-01332-8`
16. **Hampton, A. N., Bossaerts, P., & O'Doherty, J. P. (2008).** Neural correlates of mentalizing-related computations during strategic interactions in humans. *PNAS*, 105(18), 6741–6746. `https://doi.org/10.1073/pnas.0711099105`
17. **Koster-Hale, J., & Saxe, R. (2013).** Theory of mind: A neural prediction problem. *Neuron*, 79(5), 836–848. `https://doi.org/10.1016/j.neuron.2013.08.020`
18. **Devaine, M., Hollard, G., & Daunizeau, J. (2014).** The Social Bayesian Brain: Does Mentalizing Make a Difference When We Learn? *PLOS Computational Biology*, 10(12), e1003992. `https://doi.org/10.1371/journal.pcbi.1003992`
19. **Yeshurun, Y., et al. (2017).** Same story, different story: The neural representation of interpretive frameworks. *Psychological Science*, 28(3), 307–319. `https://doi.org/10.1177/0956797616682029`
20. **Baldassano, C., et al. (2017).** Discovering event structure in continuous narrative perception and memory. *Neuron*, 95(3), 709–721.e5. `https://doi.org/10.1016/j.neuron.2017.06.041`
21. **Kounios, J., & Beeman, M. (2014).** The cognitive neuroscience of insight. *Annual Review of Psychology*, 65, 71–93. `https://doi.org/10.1146/annurev-psych-010213-115154`
22. **Park, S. A., et al. (2020).** Map making: Constructing, combining, and inferring on abstract cognitive maps. *Neuron*, 107(6), 1226–1238.e8. `https://doi.org/10.1016/j.neuron.2020.06.030`
23. **Coenen, A., Nelson, J. D., & Gureckis, T. M. (2019).** Asking the right questions about the psychology of human inquiry: Nine open challenges. *Psychonomic Bulletin & Review*, 26(5), 1548–1587. `https://doi.org/10.3758/s13423-018-1470-5`

### 6.4 经典叙事学、剧作法与推理公平原则（8 部）

| 经典著作 / 准则 | 作者与出版信息 | 核心思想与系统映射 |
| :--- | :--- | :--- |
| ***Screenplay: The Foundations of Screenwriting*** | **Syd Field** (1979), Dell/Delta, ISBN `978-0440582731` | 三幕剧与情节点范式 → `act_structure` 与主线 `Q_goal` 推进 |
| ***Story: Substance, Structure, Style, and the Principles of Screenwriting*** | **Robert McKee** (1997), ReganBooks/HarperCollins, ISBN `978-0060391683` | 价值电荷转折、鸿沟与反派等价原则 → `hook_or_payoff` 与 `OOC_RISK` |
| ***Save the Cat!*** | **Blake Snyder** (2005), Michael Wiese Productions, ISBN `978-1932907001` | 15 节拍与 A/B 故事线汇合 → 影视骨架模版与 Swanson 跨线桥接 |
| **契诃夫之枪（Chekhov's Gun）** | **Anton Chekhov** (1889 年致 A. S. Lazarev 书信；Gurlyand 1904) | 叙事经济性 → 第 2 筛 `UNPAID_FORESHADOW` 与红鲱鱼/冷备份分流 |
| ***Narrative Discourse: An Essay in Method*** | **Gérard Genette** (1972/1980, Cornell Univ. Press) | 零/内/外聚焦切割 → `Fact` vs `Claim` 出身分层与 `Epistemic` 视野边界 |
| ***Twenty Rules for Writing Detective Stories*** | **S. S. Van Dine** (1928, *The American Magazine*) | 公平竞争契约 → 关键 `Fact` 前置入账与第 3 筛巧合拦截 |
| ***Ten Commandments of Detective Fiction*** | **Ronald Knox** (1929, *Best Detective Stories of 1928*) | 禁止秘密线索与无端巧合 → `EPISTEMIC_LEAK` 与 `DEUS_EX_MACHINA_RISK` |
| ***The Hollow Man* / *The Three Coffins*** | **John Dickson Carr** (1935) | 第 17 章“密室讲义”七大范式 → `mystery_tricks_and_reversals.md` 与多不动点破局 |

> 更详细的逐篇机制拆解与体裁实战规则参见 [`references/corpora/literature_foundations.md`](../references/corpora/literature_foundations.md)。
