# Story Logic Studio：基于非单调论证、动态认知边界与概率溯因的全生命周期叙事逻辑建构与审计框架

**Story Logic Studio: A Formal Framework for Full-Lifecycle Narrative Logic Construction and Auditing via Non-Monotonic Argumentation, Dynamic Epistemic Tracking, and Probabilistic Abduction**

> **文档定位**：本文档系统阐述 **Story Logic Studio**（v2.0）的理论动机、两阶段五数据结构计算架构、**全流程各模块的数学形式化定义、核心定理与精确算法公式**、实证审计指标、工程边界及 31 篇经核实的跨学科参考文献清单。所有公式、权重常量与逻辑判据均与零依赖引擎 [`engine/story_audit.py`](../engine/story_audit.py) 一一对齐。快速上手与接入指南请参见 [简体中文 README](../README.md) 或 [English README](../README.en.md)。

---

## 摘要 / Abstract

**摘要**：面向长篇小说、影视剧本、爆款竖屏微短剧与硬核推理/剧本杀创作，传统大语言模型（LLM）对话辅助普遍面临四大结构性失效：**静默脑补（Silent Confabulation）**、**人物认知越界与设定吃书（Epistemic Leak & Retcon）**、**长上下文 Token 线性膨胀**以及**审稿建议平权刷屏导致的认知过载**。针对上述问题，本文提出并工程实现了 **Story Logic Studio** —— 一套以统一逻辑账本（`story_ledger.json` v2.0）为唯一事实源、以纯 Python 标准库零依赖引擎（`engine/story_audit.py`）为确定性内核的全生命周期叙事逻辑框架。框架将人类读者理解叙事的认知过程形式化为**两阶段计算流水线**：前半段通过**节点出身分层**、**Swanson ABC 倒排锚点桥接打分**、**Johnson-Laird 五槽位心理模型与动态认知逻辑（DEL）状态转移**以及**直觉 8 类语义边到 Dung (1995) 纯攻击图的自动归约函子 $\Phi$**，经由第 1 筛（Grounded 最小不动点与 Preferred 极大自洽扩展）与第 2 筛（多规则集合并集溯源可达性、四路孤岛分流与承重墙杠杆）收束出逻辑自洽剧本；后半段引入**第 3 筛（Poole 概率溯因代价 + 6 类精确因子图势函数与留一法 $\Delta\text{logOdds}$ 灵敏度定理）**及**资源理性元推理最大堆（VOC Max-Heap）**调度 14 类告警。在此基础上，框架进一步形式化了**以图代文 1-hop 紧凑投影算子（实测较 5 万字原稿节省 96.8%–98.7% Token）**与**保持逻辑同构的实体不变性蓝图同态**，并通过 **Agent Skill + 标准 MCP Server + ComfyUI 风格可视化画布**三轨互通落地。

**Abstract**: Large Language Models (LLMs) used as conversational co-writers for long-form novels, screenplays, vertical short dramas, and mystery fiction routinely suffer from four structural failure modes: silent confabulation of unstated causality, character epistemic leaks and worldbuilding retcons, linear token explosion over long manuscripts, and cognitive overload from flat, unprioritized critiques. We present **Story Logic Studio (v2.0)**, a zero-dependency formal framework and deterministic audit engine (`engine/story_audit.py`) anchored on a single source of truth (`story_ledger.json`). Grounded in cognitive science, non-monotonic logic, and classical narratology, the framework models narrative reasoning as a **two-stage five-structure pipeline**: Stage I enforces strict 8-class node provenance, computes Swanson ABC cross-scene anchor bridge scores over inverted indices, tracks chronological character knowledge over Johnson-Laird 5-slot scenes via Dynamic Epistemic Logic, and auto-reduces intuitive semantic edges into a pure Dung (1995) argumentation framework to solve Grounded and Preferred fixed points across Sieve 1 (conflicts, cascades, tiebreaks) and Sieve 2 (set-union multi-rule provenance reachability, four-way island classification, and keystone leverage). Stage II applies Sieve 3 (Poole's probabilistic abduction penalty and an exact binary Factor Graph over 6 potential templates with leave-one-out $\Delta\text{logOdds}$ clue sensitivity) and a Value-of-Computation (VOC) Max-Heap focus queue prioritizing 14 defect classes (`0.98` to `0.45`). We further formalize a 1-hop compact graph-context projection operator (saving 96.8%–98.7% tokens against a 50k-character manuscript) and a topology-preserving entity-invariance blueprint homomorphism, delivered across an AI Agent Skill, a standard zero-dependency MCP Server, and a ComfyUI-style visual canvas WebUI.

---

## 1. 问题动机与长篇叙事痛点

随着连载网文（数十万至数百万字）、工业化竖屏微短剧（60–100 集高密度反转）与多视角推理剧本杀的体量增长，纯文本上下文窗口内的 LLM 辅助创作暴露出五个难以仅靠提示词工程根治的结构问题：

1. **静默脑补（Silent Confabulation）**：原文存在因果跳步或动机黑箱时，大模型倾向于在复述或续写时自动填圆逻辑，使真正漏洞被掩盖；同时角色台词中的谎言常被误当作客观旁白事实污染后续推理。
2. **认知边界穿帮（Epistemic Leak）与时空分身**：多线叙事、倒叙或群像戏中，角色尚未通过任何合法途径获知某条秘密便提前在台词或行动中动用该信息，或在同一时间刻度同时现身两个地点。
3. **设定吃书与伏笔烂尾（Retcon & Unpaid Chekhov's Gun）**：前期锁定的力量体系、副本铁律或郑重特写的道具在中后期被无意违背或遗忘；而粗暴查重又容易误伤推理小说有意布设的“红鲱鱼（Red Herring）”和长篇网文留待续卷盘活的“冷备份设定”。
4. **“逻辑自洽”不等于“故事合理”**：即便故事在形式逻辑上没有硬矛盾，仍可能依赖多重未提前铺垫的偶然巧合（机械降神 / Deus Ex Machina）、反派强行降智（OOC），或在推理结构中混入被其他证据条件独立（d-分离）屏蔽的“伪关键线索”。
5. **长篇上文 Token 膨胀与审稿过载**：每写一段就向模型重传数万字前文既昂贵又稀释注意力；审稿时一次性吐出数十条平权修改建议，亦违背创作者有限工作记忆下的迭代节律。

Story Logic Studio 的核心立场是：**将“不脑补”与“全局逻辑校验”下沉为确定性数学结构与图算法**，让大模型专注语言表达、发散联想与自然语言交互，而把矛盾检验、认知演进、伏笔可达性、灵敏度计算与优先级排序交由零依赖确定性引擎完成。

---

## 2. 整体两阶段计算架构

系统将叙事理解与逻辑审计划分为**阶段一（前半段：结构建构与逻辑自洽不动点）**与**阶段二（后半段：合理性裁决、元推理调度与三轨闭环）**，底层由五大标准库数据结构协同支撑。下图中每一个核心计算模块均在第 3 节给出严格数学定义与精确公式：

```mermaid
flowchart TD
    subgraph INPUT["输入层：双源出身隔离（§3.1）"]
        SRC["原文 / 灵感 / 分段草稿 / 参考文章"]
        PROV["8 类出身分级节点：Fact / Claim(附 P_honest) / Rule / Foreshadow / Question / Candidate / Hyp / Gap"]
        KLTM["行业叙事语料与先验记忆 K_LTM（网文 · 影视短剧 · 推理诡计 · 经典叙事学）"]
        SRC --> PROV
    end

    subgraph S1["阶段一：结构建构、5 槽位场景投射与逻辑自洽不动点（§3.2–§3.6）"]
        SW["1. HashMap 倒排锚点索引：Swanson ABC 跨场景桥接（§3.2）"]
        JL["2. Johnson-Laird 5 槽位场景：Who / When / Where / What / Epistemic（§3.3）"]
        EP["动态认知逻辑 DEL 与时空审计：EPISTEMIC_LEAK / SPATIOTEMPORAL_CONFLICT（§3.3）"]

        GATEA["门 A · 正向推论（Kintsch C）：宽松派生 pending 态 Candidate（§3.4）"]
        QBOX["疑问层 Q：Q_goal / Q_conflict / Q_tiebreak（§3.4）"]
        GATEB["门 B · 问题驱动假设：生成 pending 态修复与竞争假设 Hyp（§3.4）"]

        DUNG["3. 自动归约函子 Φ：8 类直觉边 → Dung 1995 纯攻击图（§3.5）"]
        F1["第 1 筛 · 错的（Grounded & Preferred 不动点）：冲突 / 级联 / 多解平局（§3.5）"]
        F2["第 2 筛 · 无意义的（并集溯源可达性与承重墙杠杆）：伏笔 / 孤岛分流（§3.6）"]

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

    subgraph S2["阶段二：合理性裁决、资源理性调度与三轨闭环（§3.7–§3.9）"]
        F3["4. 第 3 筛 · 牵强的（Poole 概率溯因 + Exact FactorGraph 留一法 ΔlogOdds）（§3.7）"]
        VOC["5. VOC 最大堆焦点队列（Max-Heap：14 类告警按 0.98→0.45 排序，仅推 Top 1–3）（§3.8）"]

        CTX["以图代文 1-hop 紧凑投影（Compact Context）与实体不变性蓝图同态（Blueprints）（§3.9）"]
        TRACK1["轨道 1 · AI Agent Skill（Build / Extract / Audit / Mode 4 侦探对抗 §3.8）"]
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

---

## 3. 形式化定义与核心数学原理（逐模块细化）

本节严格对应第 2 节流程图中的每一个计算结构，给出完整数学定义、精确公式、核心命题及复杂度分析。

### 3.1 形式化账本定义与节点出身分层（对应 `INPUT / PROV / K_LTM`）

**定义 1（叙事逻辑账本 $\mathcal{L}$）**：一份合法的 `story_ledger.json`（v2.0）形式化为一个七元组：

$$\mathcal{L} = (\mathcal{M},\; \mathcal{C},\; \mathcal{S},\; V,\; E,\; \mathcal{R},\; \mathcal{F})$$

其中：
- $\mathcal{M}$ 为作品元数据（体裁 `format`、题材、梗概、幕结构）；
- $\mathcal{C}$ 为角色有限集，每个角色 $a \in \mathcal{C}$ 携带核心动机与开场合法初始知识集 $K_a^{(0)} \subseteq V$；
- $\mathcal{S} = \{s_1, \dots, s_m\}$ 为按真实因果时间偏序 $\prec$ 排列的五槽位场景集合；
- $V$ 为逻辑命题节点有限集，满足 $V \cap \mathcal{S} = \emptyset$（场景与逻辑节点 ID 全局无碰撞）；
- $E \subseteq (V \cup \mathcal{S}) \times (V \cup \mathcal{A}_{\text{hon}}) \times \mathcal{K}_E$ 为带类型语义边集合，其中 $\mathcal{K}_E = \{\text{supports}, \text{attacks}, \text{contradicts}, \text{requires}, \text{undermines}, \text{learns}, \text{foreshadows}, \text{answers}\}$；
- $\mathcal{R}$ 为门 A 正向派生规则集；$\mathcal{F}$ 为可选第 3 筛概率因子图模型。

**节点出身映射与默认状态**：受 Kintsch (1988) 与 Genette (1972/1980) 叙事聚焦理论启发，每个节点 $v \in V$ 具有不可混淆的**出身类型** $\tau: V \to \mathcal{T}_8$ 与**生命周期状态** $\sigma: V \to \Sigma_6$：

$$\mathcal{T}_8 = \{\text{Fact},\; \text{Claim},\; \text{Rule},\; \text{Foreshadow},\; \text{Question},\; \text{Candidate},\; \text{Hyp},\; \text{Gap}\}$$

$$\Sigma_6 = \{\text{locked},\; \text{pending},\; \text{red\_herring},\; \text{cold\_backup},\; \text{resolved},\; \text{open}\}$$

缺省初始化状态函数 $\sigma_0(\tau(v))$ 定义为：

$$\sigma_0(\tau(v)) = \begin{cases} \text{pending} & \text{if } \tau(v) \in \{\text{Candidate}, \text{Hyp}\} \\ \text{open} & \text{if } \tau(v) \in \{\text{Question}, \text{Gap}\} \\ \text{locked} & \text{otherwise} \end{cases}$$

**反脑补状态迁移不变式（Anti-Hallucination Invariant）**：设 $\mathcal{T}_{\text{auto}}$ 为所有自动化流程（门 A 派生、离线抽取、LLM 补丁合并）构成的状态转移集合，$\mathcal{A}_{\text{promote}}(v)$ 为显式人类作者拍板操作（口头确认或画布点击“✓ 拍板转正”）。系统在工程层强制满足：

$$\forall v \in V,\; \tau(v) \in \{\text{Candidate}, \text{Hyp}\} \implies \Big( \sigma(v) = \text{locked} \iff \mathcal{A}_{\text{promote}}(v) \text{ has occurred} \Big)$$

亦即，任何自动步骤 $\mathcal{T}_{\text{auto}}$ 均**不可静默**将 `Candidate`/`Hyp` 升格为 `locked` 态 `Fact`；原文存在缺失因果时必须显式实例化 $\tau(v)=\text{Gap}, \sigma(v)=\text{open}$。

---

### 3.2 Swanson ABC 倒排锚点桥接与打分模型（对应 `SW`）

直接检测长篇中所有无连线节点间的潜在伏笔关联需要遍历 $\binom{|V|}{2} = O(|V|^2)$ 对节点。依据 Swanson (1986) 非交互式 `A–B–C` 知识发现原理，引擎按五大语义轴提取节点锚点并建立倒排索引（`discover_bridges`）：

**1. 锚点提取与倒排索引**：定义锚点轴集合 $\mathcal{D} = \{\text{what}, \text{theme}, \text{where}, \text{who}, \text{when}\}$ 及其对应权重映射：

$$w(\text{what}) = 0.35,\quad w(\text{theme}) = 0.28,\quad w(\text{where}) = 0.24,\quad w(\text{who}) = 0.18,\quad w(\text{when}) = 0.18$$

对每个非断层节点 $v \in V \setminus V_{\text{Gap}}$，其标准化锚点集合为 $\alpha(v) \subseteq \mathcal{D} \times \Sigma^*$。倒排哈希索引 $\mathcal{I}: \mathcal{B} \to 2^V$ 定义为：

$$\mathcal{I}(b) = \{ v \in V \setminus V_{\text{Gap}} \mid b \in \alpha(v) \}$$

**2. 跨场景未连通候选对**：设 $E_{\text{exist}}$ 为全部已有连边与规则前提-结论的无向对集合，$sc(v) \in \mathcal{S} \cup \{\bot\}$ 为节点所属场景。候选桥接对集合为：

$$\mathcal{P}_{\text{bridge}} = \left\{ (u, v) \in \bigcup_{b:\, |\mathcal{I}(b)| \ge 2} \binom{\mathcal{I}(b)}{2} \;\middle|\; \{u,v\} \notin E_{\text{exist}} \;\land\; \text{CrossScene}(u, v) \right\}$$

其中 $\text{CrossScene}(u,v)$ 要求 $sc(u) \neq sc(v)$（若两者皆未挂接场景，则要求出处 `source_ref` 不同），并按场景时间序重排使 $\text{order}(sc(u)) \le \text{order}(sc(v))$。检索复杂度由全局 $O(|V|^2)$ 降至：

$$O\!\left( \sum_{b \in \mathcal{B}} \binom{|\mathcal{I}(b)|}{2} \right)$$

**3. 精确桥接评分公式**：对任意 $(u, v) \in \mathcal{P}_{\text{bridge}}$，令 $B_{uv} = \alpha(u) \cap \alpha(v)$ 为共享锚点集，$d_{uv} = |\text{order}(sc(v)) - \text{order}(sc(u))|$ 为跨场次时间跨度，$U_{\text{unpaid}}$ 与 $C_{\text{cold}}$ 分别为第 2 筛检出的未回收伏笔与冷备份集合，则精确打分为：

$$S_{\text{bridge}}(u, v) = \min\!\left(0.99,\; \sum_{b \in B_{uv}} w(\text{axis}(b)) + \Delta_{\text{unpaid}} + \Delta_{\text{cold}} + \Delta_{\text{fs}} + \Delta_{\text{qh}} + \Delta_{\text{dist}} \right)$$

其中各项叙事杠杆加分严格对应 `engine/story_audit.py`：

$$\begin{aligned}
\Delta_{\text{unpaid}}(u,v) &= 0.28 \cdot \mathbb{I}\!\big[\{u,v\} \cap U_{\text{unpaid}} \neq \emptyset\big] \\
\Delta_{\text{cold}}(u,v) &= 0.22 \cdot \mathbb{I}\!\big[\{u,v\} \cap C_{\text{cold}} \neq \emptyset \lor \sigma(u)=\text{cold\_backup} \lor \sigma(v)=\text{cold\_backup}\big] \\
\Delta_{\text{fs}}(u,v) &= 0.15 \cdot \mathbb{I}\!\big[\tau(u)=\text{Foreshadow} \lor \tau(v)=\text{Foreshadow}\big] \\
\Delta_{\text{qh}}(u,v) &= 0.12 \cdot \mathbb{I}\!\big[\{\tau(u),\tau(v)\} \cap \{\text{Question}, \text{Hyp}\} \neq \emptyset\big] \\
\Delta_{\text{dist}}(u,v) &= \mathbb{I}\!\big[d_{uv} \ge 1\big] \cdot \min(0.15,\; 0.03 \cdot d_{uv})
\end{aligned}$$

该打分机制自动将“能够同时拯救未回收伏笔或激活远期冷备份的远距离跨场次强锚点对”推至榜首，并自动推荐最自然的连边类型（目标为 `Question` 推 `answers`；源为 `Foreshadow` 或跨度 $d_{uv} \ge 2$ 推 `foreshadows`；否则推 `supports`）。

---

### 3.3 五槽位心理模型与动态认知逻辑 DEL（对应 `JL` & `EP`）

受 Johnson-Laird (2010) 心理模型与 van Ditmarsch 等 (2007) 动态认知逻辑（Dynamic Epistemic Logic, DEL）启发，每个场景 $s_t \in \mathcal{S}$ 形式化为一个五槽位元组：

$$s_t = \big(W_t,\; \theta_t,\; \ell_t,\; \Omega_t,\; \mathcal{E}_t\big), \qquad \mathcal{E}_t = \big(L_t,\; R_t,\; H_t\big)$$

其中 $W_t \subseteq \mathcal{C}$ 为登场人物集合，$\theta_t$ 为时间刻度（`when`），$\ell_t$ 为空间地点（`where`），$\Omega_t$ 为事件列表（`what`），认知操作三元组 $\mathcal{E}_t$ 分别包含：
- $L_t \subseteq \mathcal{C} \times \mathcal{I}_{\text{info}}$：本场合法获知关系（`learns`，另含未显式声明时的场景级 `learns` 边回退）；
- $R_t \subseteq \mathcal{C} \times \mathcal{I}_{\text{info}}$：本场角色言行或推理的前提认知依赖（`requires`）；
- $H_t \subseteq \mathcal{C} \times \mathcal{I}_{\text{info}}$：本场刻意隐瞒的信息集合（`conceals`）。

**1. 因果序排序与 DEL 认知状态转移**：全体场景严格按 $(\text{order}(s_t), \text{id}(s_t))$ 升序排列（解耦叙事倒叙顺序与真实因果流）。在 DEL 语义中，以模态算子 $\Box_a i$ 表示“角色 $a$ 合法知晓信息 $i$”，状态更新算子在每场 $s_t$ 处单调累加：

$$K_a^{(0)} = \text{initial\_knowledge}(a), \qquad K_a^{(t)} = K_a^{(t-1)} \cup \big\{ i \;\big|\; (a, i) \in L_t \big\}$$

即在时刻 $t$ 的认知模型 $M_t$ 中满足 $M_t \models \Box_a i \iff i \in K_a^{(t)}$。

**2. 信息差穿帮判据（`EPISTEMIC_LEAK`，优先级 $0.98$）**：在每场 $s_t$ 应用完本场 $L_t$ 后校验全部前置需求 $(a, i) \in R_t$：

$$\text{Leak}(s_t, a, i) \iff (a, i) \in R_t \;\land\; i \notin K_a^{(t)}$$

借助预扫描首次获知时刻 $t^*(a, i) = \min \{ \tau \mid i \in K_a^{(\tau)} \}$（若不存在记为 $+\infty$），穿帮被进一步精细区分为两类：
- **未来剧透穿帮（Future Leak）**：$t < t^*(a, i) < +\infty$，说明角色提前说出了后续场次 $s_{t^*}$ 才获知的秘密；
- **无源越界穿帮（Sourceless Leak）**：$t^*(a, i) = +\infty$，说明角色全剧终前从未通过任何合法途径获知该信息。

**3. 物理时空分身判据（`SPATIOTEMPORAL_CONFLICT`，优先级 $0.94$）**：对任意角色 $a \in \mathcal{C}$ 与任意非空时间槽 $\theta \neq \varepsilon$，定义该时刻该角色出现的非空地点集合 $\Lambda(a, \theta) = \{ \ell_t \neq \varepsilon \mid a \in W_t \land \theta_t = \theta \}$，冲突当且仅当：

$$\text{STConflict}(a, \theta) \iff \big|\Lambda(a, \theta)\big| \ge 2$$

**4. 认知不对称度（信息差矩阵）**：任意两角色 $a, b$ 在第 $t$ 场的信息差由集合差 $\Delta K_{a \setminus b}^{(t)} = K_a^{(t)} \setminus K_b^{(t)}$ 与隐瞒集 $H_t$ 共同刻画，直接支撑逆向大纲信息差演化表与悬疑/剧本杀公平性核查。

---

### 3.4 双门生成机制与三源疑问层（对应 `GATEA / QBOX / GATEB`）

受 Kintsch (1988) CI 模型建构阶段与 Graesser & McMahen (1993)、Coenen 等 (2019) 提问心理学启发，新节点的产生被严格分流为**双门机制**：

**1. 门 A · 可废止正向派生（Gate A Forward Derivation）**：每条正向规则形式化为四元组 $r_k = \langle P_k,\; e_k,\; c_k,\; \rho_k \rangle$，分别表示前提节点集 $P_k \neq \emptyset$、可选例外节点 $e_k \in V \cup \{\bot\}$、结论节点 $c_k$ 与规则可靠度 $\rho_k \in (0, 1]$（默认 $0.85$）。引擎在 `_run_forward_rules` 中迭代执行最小不动点触发：

$$\text{Fire}(r_k) \iff P_k \subseteq V^{(m)} \;\land\; r_k \notin \mathcal{R}_{\text{fired}}^{(m)}$$

一旦触发且 $c_k \notin V^{(m)}$，自动派生新节点 $c_k$ 并默认赋予 $\tau(c_k) = \text{Candidate}, \sigma(c_k) = \text{pending}$，遵循“允许宽松灵光一闪，但不给免死金牌”的原则。

**2. 三源疑问层（Question Partition $\mathcal{Q}$）**：全图所有疑问节点不相交划分为三类：

$$\mathcal{Q} = \mathcal{Q}_{\text{goal}} \;\sqcup\; \mathcal{Q}_{\text{conflict}} \;\sqcup\; \mathcal{Q}_{\text{tiebreak}}$$

- $\mathcal{Q}_{\text{goal}}$：**主线目标靶心**（如“谁是凶手”“主角能否破局”），即使零矛盾也始终作为全图主干根集存在；若某 $q \in \mathcal{Q}_{\text{goal}}$ 满足 $\sigma(q) \neq \text{resolved}$ 且 $\neg \exists u \in V$ 使得 $(u, q, \text{answers}/\text{supports}) \in E \land \text{Lab}_{\text{grd}}(u) = \text{IN}$，触发 `UNRESOLVED_GOAL`（$0.75$）；
- $\mathcal{Q}_{\text{conflict}}$：**异常与矛盾触发**，由场景槽位撞车、节点互斥或认知越界自动凝练；
- $\mathcal{Q}_{\text{tiebreak}}$：**僵局破局追问**，当 Dung 攻击图投影至故事节点的极大自洽分支满足 $|\text{Ext}_{\text{pref}}^{\text{proj}}(AF)| \ge 2$ 且存在非豁免未决节点时触发。

**3. 门 B · 问题驱动假设（Gate B Hypothesis Generation）**：针对任意待解疑问 $q \in \mathcal{Q}$，门 B 生成一组竞争修复或解释假说 $q \mapsto \{h_1, \dots, h_m\}$（$\tau(h_i) = \text{Hyp}, \sigma(h_i) = \text{pending}$），两两以 `contradicts` 互攻并连向 `answers(h_i, q)` 或 `undermines(h_i, c)`，再统一送入攻击图裁决。

---

### 3.5 自动归约至 Dung (1995) 纯攻击图与不动点理论（对应 `DUNG` & 第 1 筛 `F1`）

**1. 自动归约函子 $\Phi$**：令故事论证核心节点集为 $V_{\text{arg}} = \{v \in V \mid \tau(v) \notin \{\text{Question}, \text{Gap}\}\}$。`_build_dung_graph` 定义了一个确定性归约映射 $\Phi: (V, E, \mathcal{R}_{\text{fired}}) \mapsto AF = (A, R)$，其中总论证集 $A = V_{\text{arg}} \cup A_{\text{aux}}$，单边攻击关系 $R \subseteq A \times A$ 由下表完整构造：

| 输入元素（账本层） | 引入辅助节点 $A_{\text{aux}}$ | 构造的纯攻击边集合 $\Delta R$ | 逻辑等价含义 |
| :--- | :--- | :--- | :--- |
| 任意 `Claim` 节点 $c$ | $p_c = \text{P\_honest\_}c,\; \bar{p}_c = \text{not\_P\_honest\_}c$ | $(p_c, \bar{p}_c),\; (\bar{p}_c, c)$ | 默认诚实门控：只要 $p_c$ 未被击倒则 $c$ 存活 |
| `attacks` $(u, v)$ | $\emptyset$ | $(u, v)$ | 直接反驳 |
| `contradicts` $(u, v)$ | $\emptyset$ | $(u, v),\; (v, u)$ | 对称互斥（无外力则分裂双分支） |
| `supports` $(u, v)$ | $\bar{v} = \text{not\_}v$ | $(u, \bar{v}),\; (v, \bar{v}),\; (\bar{v}, v)$ | 攻击对立面 $\bar{v}$ 即等价于防御 $v$ |
| `requires` $(u, v)$（$v \in V_{\text{arg}}$） | $\bar{v}_p = \text{not\_prem\_}v$ | $(v, \bar{v}_p),\; (\bar{v}_p, u)$ | 若前提 $v$ 变 `OUT`，$\bar{v}_p$ 胜出级联击倒 $u$ |
| `requires` $(u, g)$（未解 `Gap` $g$） | $m_g = \text{missing\_gap\_}g$ | $(m_g, u)$ | 无攻击者的缺失前提直接击倒下游 $u$ |
| `undermines` $(u, v)$（`Claim` $v$） | 复用 $p_v = \text{P\_honest\_}v$ | $(u, p_v)$ | 击穿诚实前提使口供失效，不否认“他说过” |
| `undermines` $(u, v)$（非 `Claim` $v$） | $q_v = \text{P\_valid\_}v,\; \bar{q}_v = \text{not\_P\_valid\_}v$ | $(q_v, \bar{q}_v),\; (\bar{q}_v, v),\; (u, q_v)$ | 击穿推论/规则的有效性前提 |
| 门 A 已触发规则 $r_k = \langle P_k, e_k, c, \rho_k \rangle$ | $\pi_k = \text{rule\_path\_}r_k,\; \bar{c} = \text{not\_}c,\; \{\bar{p}_p\}_{p \in P_k}$ | $\forall p \in P_k: (p, \bar{p}_p), (\bar{p}_p, \pi_k)$；可选 $(e_k, \pi_k)$；$(\pi_k, \bar{c}), (c, \bar{c}), (\bar{c}, c)$ | 析取多规则支持：任一规则链全活即可防御 $c$ |

**2. Dung 语义与 Knaster–Tarski 不动点**：在 $AF = (A, R)$ 中，记 $a^- = \{b \in A \mid (b, a) \in R\}$ 为 $a$ 的攻击者集。集合 $S \subseteq A$ 称为：
- **无冲突的（Conflict-free）**：$\nexists a, b \in S$ 使得 $(a, b) \in R$；
- **防御 $a$（Defends $a$）**：$\forall b \in a^-,\; \exists c \in S$ 使得 $(c, b) \in R$；
- **可接受的（Admissible）**：$S$ 无冲突且防御其内部每一个元素。

定义 Dung **特征函数（Characteristic Function）** $F_{AF}: 2^A \to 2^A$：

$$F_{AF}(S) = \{ a \in A \mid S \text{ defends } a \}$$

由于 $F_{AF}$ 在完备格 $(2^A, \subseteq)$ 上满足单调性（$S_1 \subseteq S_2 \implies F_{AF}(S_1) \subseteq F_{AF}(S_2)$），且 $A$ 为有限集故 $F_{AF}$ 斯科特连续，由 **Knaster–Tarski 不动点定理**，其唯一最小不动点即 **Grounded 扩展**：

$$GE(AF) = \operatorname{lfp}(F_{AF}) = \bigcup_{k=0}^{\infty} F_{AF}^k(\emptyset)$$

等价地，`AttackGraph.grounded_labeling()` 通过三值标签 $\text{Lab}_{\text{grd}}: A \to \{\text{IN}, \text{OUT}, \text{UNDECIDED}\}$ 在有限步内迭代收敛（初始全为 `UNDECIDED`）：

$$\text{Lab}(a) \leftarrow \begin{cases} \text{OUT} & \text{if } \exists b \in a^- : \text{Lab}(b) = \text{IN} \\ \text{IN} & \text{if } \forall b \in a^- : \text{Lab}(b) = \text{OUT} \end{cases}$$

**Preferred 扩展与 Grounded 预归约剪枝**：极大可接受集 $\text{Ext}_{\text{pref}}(AF) = \max_\subseteq \{ S \subseteq A \mid S \text{ is admissible} \}$ 刻画了故事的全部自洽竞争剧本。由 Dung 定理可知每个 Preferred 扩展必然包含 $GE(AF)$ 且与 $\text{OUT}_{\text{grd}}$ 不相交；引擎由此仅在未决子集 $U = \{a \in A \mid \text{Lab}_{\text{grd}}(a) = \text{UNDECIDED}\}$ 上执行冲突剪枝回溯（工程上限 $|U| \le 24$、`max_steps = 80000`，最坏 $O(2^{|U|})$），再将每个扩展投影回故事核心节点 $S_{\text{proj}} = S \cap V_{\text{arg}}$ 并取极大去重，消除辅助节点引起的冗余变体。

**命题 1（支持即防御等价性）**：设节点 $u$ 无有效攻击者（$\text{Lab}_{\text{grd}}(u) = \text{IN}$）且存在边 `supports(u, v)`，则在归约图 $AF = \Phi(\mathcal{L})$ 中，$\text{Lab}_{\text{grd}}(\text{not\_}v) = \text{OUT}$；从而若 $v$ 无其他未被击倒的攻击者，必有 $\text{Lab}_{\text{grd}}(v) = \text{IN}$。
*证明概要*：由表可知 $(u, \text{not\_}v) \in R$，故 $\text{Lab}_{\text{grd}}(u)=\text{IN} \implies \text{Lab}_{\text{grd}}(\text{not\_}v)=\text{OUT}$；这移除了对立节点 $\text{not\_}v$ 对 $v$ 的攻击，使 $v$ 在下轮特征迭代中满足所有攻击者皆 `OUT` 而转为 `IN`。$\square$

**命题 2（证词戳穿与事实平反 / Claim Reinstatement）**：设候选或事实节点 $v$ 与角色证词 `Claim` $c$ 互斥（`contradicts(v, c)`），当客观证据 $e$（$\text{Lab}_{\text{grd}}(e)=\text{IN}$）经 `undermines(e, c)` 攻击 $c$ 时，必有 $\text{Lab}_{\text{grd}}(c)=\text{OUT}$；若 $v$ 无其他未防御攻击，则 $v$ 从僵局 `UNDECIDED` 自动平反为 `IN`。
*证明概要*：由归约链 $e \to \text{P\_honest\_}c \to \text{not\_P\_honest\_}c \to c$，三步迭代依次推出 $\text{Lab}(\text{P\_honest\_}c)=\text{OUT} \implies \text{Lab}(\text{not\_P\_honest\_}c)=\text{IN} \implies \text{Lab}(c)=\text{OUT}$。随后在 $v \leftrightarrow c$ 环中，$v$ 的唯一攻击者 $c$ 已为 `OUT`，故 $v$ 在下一步收敛为 `IN`。$\square$

**第 1 筛精确缺陷判据**：
- `HARD_CONFLICT`（$0.95$）：$\exists (u, v, k) \in E$（$k \in \{\text{attacks}, \text{contradicts}\}$）且 $u, v$ 均为锁定刚性节点（$\tau \in \{\text{Fact}, \text{Rule}, \text{Foreshadow}\} \land \sigma=\text{locked}$）；或存在锁定刚性节点满足 $\text{Lab}_{\text{grd}}(v) = \text{OUT}$；
- `CASCADE_FAILURE`（$0.90$）：$\exists (u, v, \text{requires}) \in E$ 满足（$v$ 为未关闭 `Gap`）或（$\text{Lab}_{\text{grd}}(v) = \text{OUT} \land \text{Lab}_{\text{grd}}(u) = \text{OUT}$）；
- `LOGIC_GAP`（$0.85$）：$\{v \in V \mid \tau(v)=\text{Gap} \land \sigma(v) \neq \text{resolved}\}$；
- `MULTI_INTERPRETATION_TIEBREAK`（$0.78$）：$|\text{Ext}_{\text{pref}}^{\text{proj}}(AF)| \ge 2$ 且存在非 `red_herring`/非 `cold_backup` 的未决故事节点。

---

### 3.6 第 2 筛：多规则并集溯源、可达性分流与承重墙杠杆（对应 `F2`）

**1. 多规则并集溯源修复（Set-Union Provenance）**：早期推理原型中，若同一结论节点 $c$ 可由多条门 A 等价规则 $r_1, r_2$ 先后派生（例如两套独立线索均能指向同一暗门），后触发规则覆写 `derived_from[c] = P_2` 会抹掉 $P_1$ 的归属，导致 $P_1$ 中的真实有效线索在第 2 筛中被误判为孤岛。现行 v2.0 引擎强制采用**集合并集溯源**：

$$\text{Prov}(c) = \bigcup_{\substack{r_k \in \mathcal{R}_{\text{fired}} \\ c_k = c}} P_k$$

从而保证溯源集合关于已触发规则集单调非减，任意有效推理分支上的前提均保持可达。

**2. 增广连通图与孤岛四路分流**：记逻辑边类型为 $\mathcal{K}_{\text{logic}} = \mathcal{K}_E \setminus \{\text{learns}\}$。构造无向逻辑与溯源增广图 $G_{\text{conn}} = (V,\; E_{\text{logic}}^{\text{undir}} \cup E_{\text{prov}}^{\text{undir}})$，其中 $E_{\text{prov}}^{\text{undir}} = \{\{p, c\} \mid c \in V,\, p \in \text{Prov}(c)\}$。以疑问根节点集 $R_0 = \{v \in V \mid \tau(v)=\text{Question}\}$ 为起点（若账本尚无 `Question` 则回退至所有度 $\ge 1$ 的节点）求图可达闭包 $\text{Reach}(R_0)$。

令孤岛集合 $I = \{v \in V \setminus \text{Reach}(R_0) \mid \tau(v) \notin \{\text{Question}, \text{Gap}\}\}$。引擎将 $I$ 精确四路分流（而非一刀切删除）：

$$I = \underbrace{\{v \in I \mid \sigma(v)=\text{red\_herring}\}}_{\text{有意烟雾弹（免告警）}} \;\sqcup\; \underbrace{\{v \in I \mid \sigma(v)=\text{cold\_backup}\}}_{\text{远期冷备份（免告警）}} \;\sqcup\; \underbrace{\{v \in I \mid \tau(v)=\text{Foreshadow}, \sigma(v) \notin \{\text{red\_herring},\text{cold\_backup}\}\}}_{\text{UNPAID\_FORESHADOW}\;(0.68)} \;\sqcup\; \underbrace{I_{\text{orphan}}}_{\text{ISLAND}\;(0.55)}$$

此外，即使某伏笔节点 $v \in \text{Reach}(R_0)$（未处于孤岛），若 $\sigma(v) \notin \{\text{resolved}, \text{red\_herring}, \text{cold\_backup}\}$ 且其下游兑现指向集合 $\text{Payoff}(v) = \{w \mid (v, w, k) \in E, k \in \{\text{foreshadows}, \text{supports}, \text{attacks}, \text{undermines}, \text{answers}\} \lor (w, v, \text{requires}) \in E \lor v \in \text{Prov}(w)\}$ 为空，依然会被检出为 `UNPAID_FORESHADOW`（确保“契诃夫之枪”真正击发）。

**3. 承重墙杠杆评分（Keystone Leverage）**：为提醒作者“修改哪些节点会牵一发而动全身”，`_run_sieve2` 构造有向影响图 $G_{\text{inf}} = (V, E_{\text{inf}})$（其中 `requires(u, v)` 转为影响流 $v \to u$、`contradicts(u, v)` 双向建边、门 A 溯源转为 $p \to c$），对每个节点 $v \in V$ 计算下游有向可达集 $\text{Reach}^+(v)$（不含 $v$ 自身），定义承重墙杠杆评分：

$$\text{Leverage}(v) = d_{\text{in}}(v) + d_{\text{out}}(v) + 1.5 \cdot \big|\text{Reach}^+(v)\big|$$

---

### 3.7 第 3 筛：Poole 概率溯因代价与 Exact FactorGraph 留一法灵敏度（对应 `F3`）

在 Poole (1993) 概率溯因框架中，逻辑自洽剧本 $h$ 的合理性由其所依赖的未证实假设集合 $A_{\text{unseeded}}(h)$ 的负对数先验代价决定：

$$\mathcal{C}_{\text{abd}}(h) = \sum_{a \in A_{\text{unseeded}}(h)} \left(-\ln p_a\right)$$

**1. 定性合理性拦截**：面向非概率图故事，引擎将上述代价映射为节点元数据 `assumptions_cost`，当节点满足 `unseeded_assumptions >= 2` 或 `coincidence_level == "high"` 时触发 `DEUS_EX_MACHINA_RISK`（$0.80$）；当角色行为违背其 `core_motivation`（`ooc_risk == true`）时触发 `OOC_RISK`（$0.79$）。

**2. 精确因子图模型与 6 类势函数**：当推理/悬疑账本配置了 `factor_model` 时，引擎构建二元随机变量集合 $\mathbf{x} = (x_1, \dots, x_n) \in \{0, 1\}^n$ 上的因子图（Kschischang et al., 2001），联合分布形式为：

$$P(\mathbf{x}) = \frac{1}{Z} \prod_{a \in \mathcal{F}} f_a(\mathbf{x}_a), \qquad Z = \sum_{\mathbf{x} \in \{0,1\}^n} \prod_{a \in \mathcal{F}} f_a(\mathbf{x}_a)$$

`FactorGraph` 原生支持 **6 类模板化势函数**（所有概率参数夹紧于 $[10^{-6}, 1-10^{-6}]$ 以防数值退化）：

1. **先验势（`prior`）**：参数 $p \in (0,1)$，

   $$f_{\text{prior}}(x_v) = p^{x_v}(1-p)^{1-x_v}$$

2. **噪声与门（`noisy_and`）**：输入集 $I$、输出 $y$、强度 $s$（默认 $0.90$）、漏电率 $l$（默认 $0.05$），令 $p_1(\mathbf{x}_I) = s$ 若 $\prod_{i \in I} x_i = 1$ 否则 $l$，

   $$f_{\text{and}}(\mathbf{x}_I, x_y) = p_1(\mathbf{x}_I)^{x_y} \big(1 - p_1(\mathbf{x}_I)\big)^{1 - x_y}$$

3. **条件蕴涵势（`implication`）**：因 $c$、果 $e$、$p_1 = P(e=1 \mid c=1)$（默认 $0.90$）、$p_0 = P(e=1 \mid c=0)$（默认 $0.10$），

   $$f_{\text{imp}}(x_c, x_e) = \Big(p_1^{x_c} p_0^{1-x_c}\Big)^{x_e} \Big((1-p_1)^{x_c}(1-p_0)^{1-x_c}\Big)^{1-x_e}$$

4. **软互斥势（`mutual_exclusion`）**：惩罚因子 $\eta > 0$（默认 $0.02$），

   $$f_{\text{mutex}}(x_{v_1}, x_{v_2}) = \begin{cases} \eta & x_{v_1} = 1 \land x_{v_2} = 1 \\ 1 & \text{otherwise} \end{cases}$$

5. **证词诚实度信道（`testimony_channel`）**：事实变量 $x_t$、证人诚实变量 $x_h$、已观测证词取向 $o \in \{0,1\}$、诚实一致率 $p_m$（默认 $0.95$）、撒谎翻转率 $p_l$（默认 $0.85$），

   $$f_{\text{test}}(x_t, x_h; o) = \begin{cases} p_m & x_h = 1 \land x_t = o \\ 1 - p_m & x_h = 1 \land x_t \neq o \\ p_l & x_h = 0 \land x_t \neq o \\ 1 - p_l & x_h = 0 \land x_t = o \end{cases}$$

6. **唯一真值异或约束（`xor_choice`）**：互斥候选集 $S$（如唯一真凶），

   $$f_{\text{xor}}(\mathbf{x}_S) = \mathbb{I}\!\left[ \sum_{v \in S} x_v = 1 \right]$$

**3. 精确边缘推断与留一法 $\Delta\text{logOdds}$ 灵敏度**：给定已观测证据 $\mathbf{x}_E = \mathbf{e}$，自由变量集合为 $V_{\text{free}} = \{1, \dots, n\} \setminus E$（当 $|V_{\text{free}}| \le 18$ 时以 $O(2^{|V_{\text{free}}|})$ 精确枚举）：

$$P(x_t = 1 \mid \mathbf{x}_E = \mathbf{e}) = \frac{\sum_{\mathbf{x}_{V_{\text{free}}}:\, x_t = 1} \prod_{a \in \mathcal{F}} f_a(\mathbf{x}_a)}{\sum_{\mathbf{x}_{V_{\text{free}}}} \prod_{a \in \mathcal{F}} f_a(\mathbf{x}_a)}$$

记夹紧对数几率函数 $\operatorname{logit}_\epsilon(p) = \ln\!\frac{\operatorname{clip}(p, \epsilon, 1-\epsilon)}{1 - \operatorname{clip}(p, \epsilon, 1-\epsilon)}$（$\epsilon = 10^{-9}$）。对每条证据 $e_j \in E$，定义其对目标假设 $x_t$ 的**留一法边际影响（Leave-One-Out Influence）**：

$$\Delta\text{logOdds}(x_t;\, e_j) = \operatorname{logit}_\epsilon\!\big(P(x_t = 1 \mid \mathbf{x}_E = \mathbf{e})\big) - \operatorname{logit}_\epsilon\!\big(P(x_t = 1 \mid \mathbf{x}_{E \setminus \{e_j\}} = \mathbf{e}_{-j})\big)$$

引擎按 $|\Delta\text{logOdds}|$ 划分四级影响：`high`（$\ge 1.0$）、`medium`（$[0.2, 1.0)$）、`low`（$[0.05, 0.2)$）与 `redundant`（$< 0.05$）。若某条证据对所有目标 $t \in T$ 均满足 $\max_{t \in T} |\Delta\text{logOdds}(x_t; e_j)| < 0.05$，触发 `REDUNDANT_CLUE`（$0.58$）。

**命题 3（条件独立 / d-分离必然导致零留一法灵敏度）**：在因子图分布 $P$ 中，若目标变量 $x_t$ 与证据变量 $e_j$ 在给定其余证据 $\mathbf{x}_{E \setminus \{e_j\}}$ 下条件独立（即 $x_t \perp\!\!\!\perp e_j \mid \mathbf{x}_{E \setminus \{e_j\}}$），则必有 $\Delta\text{logOdds}(x_t; e_j) = 0$。
*证明*：由条件独立定义直接得 $P(x_t = 1 \mid \mathbf{x}_{E \setminus \{e_j\}}, e_j) = P(x_t = 1 \mid \mathbf{x}_{E \setminus \{e_j\}})$，代入 $\Delta\text{logOdds}$ 定义两项相减恒为 $0$。$\square$

这一性质正是引擎在《雪夜钟楼密室案》中精准识别烟雾弹 `obs_pine_branch`（$|\Delta\text{logOdds}| = 0.0000$），以及在早期《诡计×逻辑》教学关中诊断 `K06` 因缺少中间隐变量而被 `K01` d-分离的数学根源。

---

### 3.8 VOC 最大堆元推理调度与双智能体对抗压测（对应 `VOC` & Mode 4）

**1. 元推理计算价值（VOC）与最大堆调度**：在 Russell & Wefald (1991) 元推理理论与 Callaway 等 (2022) 资源理性规划中，有限算力智能体面对候选推理或修复动作 $q$ 的净价值定义为：

$$\operatorname{VOC}(q) = \mathbb{E}\!\Big[ U(\alpha_{\text{after } q}) - U(\alpha_{\text{now}}) \Big] - C_{\text{cog}}(q)$$

在 Story Logic Studio 审稿闭环中，一次向作者展示全部 $m$ 个问题会使认知代价 $C_{\text{cog}}$ 急剧上升。引擎采用面向叙事危害度校准的序数效用映射 $\pi: \mathcal{C}_{\text{issue}} \to [0.45, 0.98]$（共 14 类告警，从 `0.98 EPISTEMIC_LEAK` 递减至 `0.45 BRIDGE_OPPORTUNITY`，允许轻微局部微调并夹紧于 $\le 0.999$），通过最小堆存储元组 $(-\pi(q), \text{seq}, q)$ 模拟最大堆调度：

| 优先级 $\pi(q)$ | 严重级 | 问题代码 (`type`) | 优先级 $\pi(q)$ | 严重级 | 问题代码 (`type`) |
| :---: | :---: | :--- | :---: | :---: | :--- |
| **0.98** | `critical` | `EPISTEMIC_LEAK`（信息差穿帮） | **0.78** | `medium` | `MULTI_INTERPRETATION_TIEBREAK`（多解平局） |
| **0.95** | `critical` | `HARD_CONFLICT`（硬冲突 / 吃书） | **0.75** | `medium` | `UNRESOLVED_GOAL`（主线悬念未收束） |
| **0.94** | `critical` | `SPATIOTEMPORAL_CONFLICT`（时空分身） | **0.68** | `medium` | `UNPAID_FORESHADOW`（伏笔未回收） |
| **0.90** | `high` | `CASCADE_FAILURE`（前提级联坍塌） | **0.62** | `medium` | `PENDING_APPROVAL`（待拍板候选） |
| **0.85** | `high` | `LOGIC_GAP`（显式逻辑断层） | **0.58** | `low` | `REDUNDANT_CLUE`（伪关键线索） |
| **0.80** | `high` | `DEUS_EX_MACHINA_RISK`（机械降神） | **0.55** | `low` | `ISLAND`（第 2 筛逻辑孤岛） |
| **0.79** | `high` | `OOC_RISK`（人物动机违和） | **0.45** | `info` | `BRIDGE_OPPORTUNITY`（Swanson 桥接） |

提取堆顶 Top-$K$ 焦点的时间复杂度仅为 $O(m + K \log m)$（完整排序队列为 $O(m \log m)$），保证每轮交互严格只向创作者推送最具信息价值的 $K \in \{1,2,3\}$ 个问题。

**2. 双智能体对抗审稿公平性判据（Mode 4）**：令 $\mathcal{L}_{\text{public}} \subset \mathcal{L}$ 为剥离作者底牌真相与隐藏边后的读者可见公开视图，$AF_{\text{public}} = \Phi(\mathcal{L}_{\text{public}})$，$S_{\text{author}}$ 为作者预期的结局真相集合。在 `references/adversarial-review.md` 协议下，**Mode A（找茬）** 检验 $S_{\text{author}}$ 在 6 个攻击维度下是否维持无冲突与低巧合代价；**Mode B（不看底牌盲推）** 实质上在近似求解公开图的 Preferred 扩展集 $\text{Ext}_{\text{pref}}(AF_{\text{public}})$，并校验两条公平性判据：
- **公平可达性（Fair-Play Reachability）**：$\exists S \in \text{Ext}_{\text{pref}}(AF_{\text{public}})$ 与 $S_{\text{author}}$ 逻辑兼容；若不满足，说明底牌缺乏前置公开证据（陷入机械降神）；
- **排他唯一性（Anti-Ambiguity）**：不存在未受攻击的更朴素替代解释 $S_{\text{naive}} \in \text{Ext}_{\text{pref}}(AF_{\text{public}})$ 与 $S_{\text{author}}$ 势均力敌；若存在，则必须增补一条具有高 $|\Delta\text{logOdds}|$ 的硬 `Fact` 攻击 $S_{\text{naive}}$ 以消除平局。

最终输出 5 维度综合评分 $J_{\text{adv}} = \sum_{d=1}^{5} s_d \in [0, 50]$（创新性、逻辑性、公平性、可行性、反转度各 10 分），设定 $J_{\text{adv}} < 40$ 强制迭代、$J_{\text{adv}} \ge 45$ 准予交付。

---

### 3.9 以图代文上下文压缩与实体不变性蓝图同态（对应 `CTX` & Blueprints）

**1. 1-hop 聚焦图谱投影算子 $\Pi_1$ 与 Token 压缩率**：针对长篇连载中“每写一段重传 $N$ 字前文”的线性成本瓶颈，`build_compact_graph_context` 定义了聚焦投影算子 $\Pi_1(\mathcal{L}, F)$。给定焦点节点/场景集合 $F \subseteq V \cup \mathcal{S}$，设 $N_1(F)$ 为 $F$ 沿所有 `edges` 与门 A `rules` 的 1 跳邻域，投影保留的节点子集为：

$$V_{\text{ctx}} = F_V \;\cup\; N_1(F_V) \;\cup\; Q_{\text{open}} \;\cup\; U_{\text{unpaid}}$$

同时仅保留关联场景 $S_{\text{ctx}}$ 与诱导子图边 $E_{\text{ctx}} = E \cap (V_{\text{ctx}} \cup S_{\text{ctx}})^2$，序列化为结构化纯文本摘要 $s_{\text{ctx}}$（不含冗余正文描写）。混合中英文 Token 估算函数精确对应 `_estimate_tokens` 与 `_estimate_tokens_from_char_count`：

$$\hat{T}_{\text{graph}}(s) = \max\!\left(1,\; \left\lceil \frac{n_{\text{CJK}}(s)}{1.5} + \frac{n_{\text{other}}(s)}{4.0} \right\rceil\right), \qquad \hat{T}_{\text{raw}}(N) = \max\!\left(1,\; \left\lceil \frac{N}{1.55} \right\rceil\right)$$

其中 $n_{\text{CJK}}(s)$ 统计 Unicode 区块 `U+4E00–U+9FFF`、`U+3000–U+303F` 与 `U+FF00–U+FFEF` 字符数。由此得到上下文 Token 节省率：

$$\operatorname{SaveRate}(N) = 1 - \frac{\hat{T}_{\text{graph}}\!\big(\Pi_1(\mathcal{L}, F)\big)}{\hat{T}_{\text{raw}}(N)}$$

由于 1-hop 聚焦子图规模仅随局部度与活跃主线悬念数增长（近乎 $O(1)$ 至 $O(\log N)$），而原始正文线性增长 $O(N)$，故当长篇体量 $N \to \infty$ 时满足渐近极限 $\lim_{N \to \infty} \operatorname{SaveRate}(N) = 1$（实测 5 万字小说即可达 $96.8\%$–$98.7\%$）。配合无损增量合并器 `merge_incremental_patch`，新段节点顺延排布在既有画布最大横坐标右侧 `max_x + 310`（纵距 `170px`），既有节点坐标 100% 不动。

**2. 实体不变性蓝图同态（Entity-Invariant Homomorphism）**：受计算叙事中**实体不变性（Entity Invariance）**归纳偏置启发，`abstract_ledger_to_blueprint` 定义实体抽象映射 $\psi: \Sigma_{\text{entity}} \to \Sigma_{\text{slot}}$：
- 角色槽：按叙事角色优先级将至多 6 名角色规范化为 `char_role_1..6` 及占位符 `{{ROLE_1}}..{{ROLE_6}}`；
- 地点与道具槽：抽取至多 4 个核心地点 `{{LOC_1}}..{{LOC_4}}` 与至多 4 个关键道具（优先 `Foreshadow` 锚点）`{{PROP_1}}..{{PROP_4}}`；
- **单遍无碰撞替换守卫**：对长度 $\ge 2$ 的中文实体与带词界 `\b` 的 ASCII 实体按长度降序构造单遍正则表达式（避免 1 字中文名如“林”误伤“森林”，或短英文名 `Al` 误伤 `Alice`）。

反向实例化映射 $\psi_\beta^{-1}$（`instantiate_blueprint`）给定用户槽位绑定 $\beta: \Sigma_{\text{slot}} \to \Sigma_{\text{new}}$（空缺自动回退各槽位 `default_value`），通过单遍无反引 lambda 正则 `re.sub(pat, lambda m: beta[m.group(1)], text)` 一次性展开（免疫 `\1`、`$0` 正则反向引用注入与 `{{ROLE_1}}` 链式二次替换）。

**命题 4（蓝图抽象-实例化的结构与逻辑同构保持性）**：设 $\mathcal{L}' = \psi_\beta^{-1}(\psi(\mathcal{L}))$ 为任意账本 $\mathcal{L}$ 经蓝图抽象并套用单射实体绑定 $\beta$ 后得到的新账本（忽略 `factor_model` 剥离），则在角色 ID 映射与节点 ID 恒等映射下：
1. 场景因果时间序与 5 槽位认知演进矩阵完全同构，即 $\mathcal{L}'$ 与 $\mathcal{L}$ 产生一一对应的 `EPISTEMIC_LEAK` 与 `SPATIOTEMPORAL_CONFLICT`；
2. 归约后的 Dung 纯攻击图严格图同构：$AF(\mathcal{L}') \cong AF(\mathcal{L})$，从而具有完全相同的 Grounded 标签与 Preferred 扩展分支数。
*证明概要*：$\psi$ 与 $\psi_\beta^{-1}$ 仅对角色 ID 执行双射重命名 `old_cid -> char_role_i` 并对字符串载荷执行占位符替换，严格保持场景 `order`、节点类型 $\tau$、连边拓扑 $E$ 及 `learns/requires/conceals` 中的 `(character, info_id)` 索引对不变。由于 `_build_dung_graph`、`_run_scene_audits` 与 `_run_sieve2` 仅依赖上述离散拓扑结构，故所有结构审计结果严格保持不变。$\square$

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

1. **精确因子图与 Preferred 枚举的规模边界**：为保持零第三方依赖与确定性复现，`FactorGraph` 采用精确边缘枚举（上限 $|V_{\text{free}}| \le 18$），`AttackGraph.preferred_extensions` 采用 Grounded 预归约剪枝回溯（上限 $|U| \le 24$、`max_steps = 80000`）。该设计完美覆盖单案核心谜题、关键反转局与常规长篇冲突子图；若未来需要处理大规模稠密连续信念图，需接入 Loopy Belief Propagation、采样近似或 SAT 求解器。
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
