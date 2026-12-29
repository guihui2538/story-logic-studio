# Story Logic Studio 设计文档

> **文档说明**：本文档如实记录 **Story Logic Studio（v2.0）** 的工程动机、系统架构、核心数据结构与算法实现（与 [`engine/story_audit.py`](../engine/story_audit.py) 一一对应），并明确说明各项机制的适用边界与已知局限。快速安装、WebUI 与 MCP 接入请参见 [简体中文 README](../README.md) 或 [English README](../README.en.md)。

---

## 1. 设计动机与要解决的工程问题

在长篇小说、影视剧本、60–100 集竖屏微短剧及推理/剧本杀创作中，直接通过聊天框让大语言模型（LLM）辅助写作或审稿，通常会出现五类可复现的工程问题：

1. **静默脑补**：原文存在因果跳步时，LLM 倾向于在总结或续写时自动补齐缺失逻辑，掩盖真实漏洞；角色台词里的谎言也常被混同为旁白既定事实。
2. **认知越界与时空冲突**：多线叙事或倒叙中，角色在尚未合法获知某条信息前就提前在言行中动用该信息，或在同一时间刻度同时出现在两个不同地点。
3. **前后吃书与伏笔遗忘**：前期锁定的规则或特写道具在后文被违背或遗忘；而简单查重又容易把推理小说刻意布设的“红鲱鱼（Red Herring）”和长篇远期“冷备份”误判为错误。
4. **长上下文成本与注意力退化**：每写一段就重传数万字前文既耗费 Token 又容易漏掉早期细节。
5. **结构复用困难**：创作者看到优秀作品或爆款短剧时，很难将其抽象为去除了具体人名、地点与道具的纯结构骨架以便下次直接套用再创作。

Story Logic Studio 的设计思路是：**把结构化记录、逻辑一致性检查、跨场景伏笔检索与模版参数化交给零第三方依赖的确定性 Python 引擎**，把语言生成、发散联想与对话交互交给 LLM 或人类作者，二者共享同一份 `story_ledger.json`（v2.0）账本。

---

## 2. 系统总体架构

系统分为**确定性审计与结构变换内核**（`engine/story_audit.py`）和**三条互通接入轨道**（AI Agent Skill、标准 MCP Server、ComfyUI 风格明暗双主题 WebUI）。内部处理流水线如下：

```mermaid
flowchart TD
    subgraph INPUT["1. 结构化账本输入（§3.1）"]
        SRC["原文 / 灵感 / 分段草稿 / 参考文章"]
        PROV["8 类节点：Fact / Claim(附 P_honest) / Rule / Foreshadow / Question / Candidate / Hyp / Gap"]
        SRC --> PROV
    end

    subgraph S1["2. 图与时间线确定性审计（§3.2–§3.6）"]
        SW["倒排锚点索引：Swanson ABC 跨场景桥接（§3.2）"]
        JL["5 槽位场景时间线：按 order 集合并集追踪已知信息与时空分身（§3.3）"]
        GATE["门 A 正向规则派生与三类疑问 Q_goal / Q_conflict / Q_tiebreak（§3.4）"]
        BIP["双极论证归约（Cayrol 2005 支持传递反击 + Dung 1995 不动点）（§3.5）"]
        F1["第 1 筛：硬冲突 / 级联坍塌 / 显式断层 / 多不动点平局 / 截断提示（§3.5）"]
        F2["第 2 筛：多规则并集溯源可达性 · 伏笔/孤岛分流 · 承重墙杠杆（§3.6）"]

        PROV --> SW
        PROV --> JL
        PROV --> GATE
        GATE --> BIP
        PROV --> BIP
        BIP --> F1
        BIP --> F2
    end

    subgraph S2["3. 合理性检验、固定优先级排序与三轨闭环（§3.7–§3.9）"]
        F3["第 3 筛：巧合/OOC 标记 + Exact FactorGraph 留一法与成组灵敏度（§3.7）"]
        HEAP["固定优先级最大堆焦点队列（15 类告警按 0.98→0.45 排序，仅推 Top-K）（§3.8）"]
        CTX["以图代文 1-hop 紧凑上下文与实体脱敏蓝图模版（§3.9）"]

        T1["轨道 1 · AI Agent Skill（含 Mode 4 设计者 vs 侦探对抗）"]
        T2["轨道 2 · 零依赖 MCP Server（14 Tools / 16+ Resources / 6 Prompts）"]
        T3["轨道 3 · ComfyUI 明暗双主题画布（边写边画 · 常驻 AI · 模版库 · 章纲/正文生成）"]
        LEDGER["唯一事实源：story_ledger.json v2.0 + assets/blueprints/"]

        F1 --> F3
        F2 --> F3
        JL --> HEAP
        F3 --> HEAP
        SW -.->|"BRIDGE_OPPORTUNITY (0.45)"| HEAP
        HEAP --> T1
        HEAP --> T2
        HEAP --> T3
        LEDGER <--> CTX
        CTX -.-> T1
        CTX -.-> T2
        CTX -.-> T3
        T1 <--> LEDGER
        T2 <--> LEDGER
        T3 <--> LEDGER
    end
```

---

## 3. 核心模块设计与精确算法（与代码一一对应）

### 3.1 账本数据结构与节点出身分级

一份 `story_ledger.json`（v2.0）由七部分组成：

$$\mathcal{L} = (\mathcal{M},\; \mathcal{C},\; \mathcal{S},\; V,\; E,\; \mathcal{R},\; \mathcal{F})$$

- $\mathcal{M}$：作品元信息（体裁 `format`、题材、梗概、幕结构）；
- $\mathcal{C}$：角色列表，每个角色 $a \in \mathcal{C}$ 记录动机与开场已知信息集合 $K_a^{(0)}$；
- $\mathcal{S}$：按数值型 `order` 排序的 5 槽位场景卡；
- $V$：逻辑节点集合（与 $\mathcal{S}$ 的 ID 互不相交），按来源分为 8 类 $\tau: V \to \mathcal{T}_8 = \{\text{Fact}, \text{Claim}, \text{Rule}, \text{Foreshadow}, \text{Question}, \text{Candidate}, \text{Hyp}, \text{Gap}\}$，状态 $\sigma: V \to \Sigma_6 = \{\text{locked}, \text{pending}, \text{red\_herring}, \text{cold\_backup}, \text{resolved}, \text{open}\}$；
- $E$：8 类语义边（`supports`, `attacks`, `contradicts`, `requires`, `undermines`, `learns`, `foreshadows`, `answers`）；
- $\mathcal{R}$：可选门 A 正向派生规则；$\mathcal{F}$：可选第 3 筛二元概率因子图。

借鉴 Kintsch (1988) 建构/整合分离与 Genette (1972/1980) 叙事聚焦区分，默认状态 $\sigma_0(\tau(v))$ 对 `Candidate`/`Hyp` 强制为 `pending`，对 `Question`/`Gap` 为 `open`，其余为 `locked`。系统在交互与合并层强制约束：**AI 或规则派生的 `Candidate`/`Hyp` 必须经作者显式确认（口头拍板或画布点击“✓ 拍板转正”）才能变为 `locked` 态 `Fact`**；原文缺失的因果衔接显式记为 `Gap` 而非静默补全。

---

### 3.2 Swanson ABC 倒排锚点桥接与打分（`discover_bridges`）

受 Swanson (1986) `A–B–C` 共享中间概念启发，引擎按五类锚点轴 $\mathcal{D} = \{\text{what}, \text{theme}, \text{where}, \text{who}, \text{when}\}$ 为非 `Gap` 节点构建倒排索引 $\mathcal{I}(b) = \{v \in V \setminus V_{\text{Gap}} \mid b \in \alpha(v)\}$，仅扫描共享至少一个锚点、跨不同场景（或不同 `source_ref`）且尚无连边或规则连接的节点对 $(u, v)$（按场景 `order` 排序使 $\text{order}(sc(u)) \le \text{order}(sc(v))$），将检索复杂度从全对遍历 $O(|V|^2)$ 降至 $O\!\left(\sum_b \binom{|\mathcal{I}(b)|}{2}\right)$。

锚点轴权重与精确打分公式完全对应 `discover_bridges`：

$$w(\text{what})=0.35,\quad w(\text{theme})=0.28,\quad w(\text{where})=0.24,\quad w(\text{who})=0.18,\quad w(\text{when})=0.18$$

$$S_{\text{bridge}}(u, v) = \min\!\left(0.99,\; \sum_{b \in \alpha(u) \cap \alpha(v)} w(\text{axis}(b)) + \Delta_{\text{unpaid}} + \Delta_{\text{cold}} + \Delta_{\text{fs}} + \Delta_{\text{qh}} + \Delta_{\text{dist}} \right)$$

其中：
- $\Delta_{\text{unpaid}} = 0.28$（若任一端在未回收伏笔集 $U_{\text{unpaid}}$ 中）；
- $\Delta_{\text{cold}} = 0.22$（若任一端为 `cold_backup`）；
- $\Delta_{\text{fs}} = 0.15$（若任一端为 `Foreshadow`）；
- $\Delta_{\text{qh}} = 0.12$（若任一端为 `Question` 或 `Hyp`）；
- $\Delta_{\text{dist}} = \mathbb{I}[d \ge 1] \cdot \min(0.15,\, 0.03 \cdot d)$，其中 $d = |\text{order}(sc(v)) - \text{order}(sc(u))|$。

---

### 3.3 5 槽位场景与按时间序的角色已知信息集合追踪（`_run_scene_audits`）

参考 Johnson-Laird (2010) 用具体场景表征暴露冲突的思路，每个场景记录 `(who, when, where, what, epistemic)` 五槽位，其中 `epistemic` 包含 `learns`（$L_t$）、`requires`（$R_t$）与 `conceals`（$H_t$）。

**实际实现说明（诚实边界）**：引擎对角色知识的追踪本质上是**按场景 `order` 升序的单调集合并集更新**，而非完整的动态认知逻辑（DEL）模型：

$$K_a^{(0)} = \text{initial\_knowledge}(a), \qquad K_a^{(t)} = K_a^{(t-1)} \cup \{ i \mid (a, i) \in L_t \}$$

- **信息差穿帮（`EPISTEMIC_LEAK`, 0.98）**：当 $(a, i) \in R_t$ 且 $i \notin K_a^{(t)}$ 时报警，并区分“更晚场次才获知”（$\exists t' > t : i \in K_a^{(t')}$）与“全剧终前从未合法获知”（$\forall t' : i \notin K_a^{(t')}$）。
- **时空分身（`SPATIOTEMPORAL_CONFLICT`, 0.94）**：当存在角色 $a$ 与非空时间槽 $\theta$ 满足 $|\{\ell_t \neq \varepsilon \mid a \in W_t \land \theta_t = \theta\}| \ge 2$ 时报警。
- **能力边界**：该集合模型**不能**直接表达错误信念（“A 误以为 X 为真”）、信息遗忘，或二阶及以上嵌套知识（“A 知道 B 不知道 X”）。涉及此类高阶博弈时，需将角色信念写成独立的 `Claim`/`Hyp` 节点并借助 `conceals` 字段与人工/对抗审稿辅助检查（完整 DEL 如 van Ditmarsch et al. 2007 留作未来扩展方向）。

---

### 3.4 门 A 正向派生规则与三类疑问（`_run_forward_rules`）

每条正向规则 $r_k = \langle P_k, e_k, c_k, \rho_k \rangle$ 在前提集 $P_k$ 全部出现在当前节点表中时迭代触发，若结论 $c_k$ 尚未存在则生成 `Candidate`（默认 `pending`）。账本中的 `Question` 节点分为三类：`Q_goal`（主线目标，无 `Grounded=IN` 有效答案连入时触发 `UNRESOLVED_GOAL` 0.75）、`Q_conflict`（冲突触发）与 `Q_tiebreak`（当投影后的 Preferred 扩展数 $\ge 2$ 时触发破局追问）。

---

### 3.5 双极论证支持传递与 Dung (1995) 不动点（`_build_dung_graph` & `AttackGraph`）

**为何采用双极论证（Bipolar Argumentation）而非 `not_<target>` 注入**：纯 Dung (1995) 框架只有单一攻击边。早期原型曾把 `A supports B` 编码为 `A -> not_B` 且 `B <-> not_B`，但这会导致两个语义错误：(a) 当 `B` 本身无任何攻击者而支持者 `A` 被击倒（`OUT`）时，人为注入的 `not_B` 会把 `B` 拖入 `UNDECIDED`；(b) 当 `B <-> C` 互斥且 `A=IN` 支持 `B` 时，`A -> not_B` 只能抵消 `not_B`，无法打破 `B <-> C` 的平局。

现行引擎依据 **Cayrol & Lagasquie-Schiex (2005)** 的双极论证框架，将 `supports`（及已触发的门 A 规则路径 `rule_path_k`）实现为**传递性支持攻击（Supported Attacks）**，不再注入 `not_<target>`：

1. **基础攻击与门控构造**（在 $V_{\text{arg}} = \{v \in V \mid \tau(v) \notin \{\text{Question}, \text{Gap}\}\}$ 上）：
   - `Claim` $c$：构造默认诚实门控链 `P_honest_c -> not_P_honest_c -> c`；
   - `attacks(u, v)`：添加攻击 $(u, v)$；
   - `contradicts(u, v)`：添加双向互斥 $(u, v)$ 与 $(v, u)$；
   - `requires(u, v)`：若 $v$ 为未解 `Gap`，添加 `missing_gap_v -> u`；否则添加 `v -> not_prem_v -> u`（一旦必要前提 $v$ 变 `OUT`，级联击倒 $u$）；
   - `undermines(u, v)`：若 $v$ 为 `Claim`，添加 `u -> P_honest_v`（击穿诚实前提使 $c$ 变 `OUT`，并可平反与 $c$ 互斥的事实/候选）；否则添加 `P_valid_v -> not_P_valid_v -> v` 及 `u -> P_valid_v`；
   - 门 A 规则 $r_k = \langle P_k, e_k, c_k, \rho_k \rangle$：构造 `rule_path_k`，所有前提 $p \in P_k$ 以 `p -> not_prem_p -> rule_path_k` 门控，若有例外则 `e_k -> rule_path_k`，并记支持关系 `rule_path_k supports c_k`。
2. **双极传递性支持攻击（Supported Attack）**：记直接支持关系为 $\mathcal{S}_{\text{dir}}$（含所有 `supports` 边与门 A `rule_path_k -> c_k`），$\mathcal{S}^+$ 为其传递闭包。对任意直接攻击 $(b, c) \in R_{\text{base}}$（来自 `attacks`、`contradicts`、`undermines`）：

   $$(a, b) \in \mathcal{S}^+ \;\land\; (b, c) \in R_{\text{base}} \;\land\; a \neq c \implies (a, c) \in R$$

   该规则确保：(a) 若 `A` 被击倒（`OUT`），无其他攻击者的 `B` 依然保持 `IN`；(b) 若 `B <-> C` 互斥且 `A=IN` 直接或传递支持 `B`，则派生攻击 `A -> C` 击倒 `C`（`OUT`），从而破局使 `B=IN`；(c) `undermines` 攻击 `P_honest_c` 仍可在 3 步迭代内令 `Claim c = OUT` 并平反与之互斥的事实节点。

**Grounded 与 Preferred 不动点计算**：
- **Grounded 最小不动点**：依据 Dung (1995) 特征函数 $F_{AF}(S) = \{a \in A \mid S \text{ defends } a\}$，经三值标签迭代收敛出唯一 `IN / OUT / UNDECIDED` 划分：

  $$\text{Lab}(a) \leftarrow \begin{cases} \text{OUT} & \text{if } \exists b \in a^- : \text{Lab}(b) = \text{IN} \\ \text{IN} & \text{if } \forall b \in a^- : \text{Lab}(b) = \text{OUT} \end{cases}$$

- **Preferred 极大可接受扩展与诚实截断**：在 Grounded 预归约后的未决子集 $U = \{a \in A \mid \text{Lab}_{\text{grd}}(a) = \text{UNDECIDED}\}$ 上执行冲突剪枝回溯，再投影到故事节点去重。为防止指数爆炸，设置硬上限 **`|U| <= 24`** 与 **`max_steps = 80000`**；一旦触发截断，引擎**绝不静默返回**，而是显式设置 `preferred_truncated = True`、`preferred_truncation_reason`，并在焦点队列中输出 **`PREFERRED_TRUNCATED`（0.48, `info`）** 告警提示作者当前分支枚举不完整。
- **第 1 筛告警**：锁定刚性节点（`Fact`/`Rule`/`Foreshadow`）直接冲突或被击倒报 `HARD_CONFLICT`（0.95）；`requires` 前提失效或指向未解 `Gap` 报 `CASCADE_FAILURE`（0.90）；未闭 `Gap` 报 `LOGIC_GAP`（0.85）；故事投影 Preferred 扩展数 $\ge 2$ 报 `MULTI_INTERPRETATION_TIEBREAK`（0.78）。

---

### 3.6 第 2 筛：多规则并集溯源、孤岛分流与承重墙杠杆（`_run_sieve2`）

1. **多规则集合并集溯源**：当多条门 A 规则推导同一结论 $c$ 时，维护 $\text{Prov}(c) = \bigcup_{r_k: c_k=c} P_k$（而非后触发覆盖前序），避免有效前提被误判为孤岛。
2. **可达性与四路分流**：在逻辑边（不含 `learns`）与溯源边构成的无向图上，从所有 `Question` 节点（无 `Question` 时回退至所有有逻辑边的节点）出发求可达集 $\text{Reach}(R_0)$。未触达节点按状态分流为：`red_herring`（豁免）、`cold_backup`（豁免）、`UNPAID_FORESHADOW`（0.68，契诃夫之枪，亦检查已连通但无任何下游兑现边的伏笔）与 `ISLAND`（0.55）。
3. **承重墙杠杆评分**：在有向影响图上（`requires(u, v)` 转为 $v \to u$、`contradicts` 双向、溯源 $p \to c$）计算每个节点的下游可达集 $\text{Reach}^+(v)$：

   $$\text{Leverage}(v) = d_{\text{in}}(v) + d_{\text{out}}(v) + 1.5 \cdot \big|\text{Reach}^+(v)\big|$$

---

### 3.7 第 3 筛：合理性标记与 Exact FactorGraph（留一法 + 成组检验，`_run_sieve3`）

1. **定性合理性拦截**：受 Poole (1993) 概率溯因假设代价启发，对节点 `assumptions_cost` 检出 `unseeded_assumptions >= 2` 或 `coincidence_level == "high"`（`DEUS_EX_MACHINA_RISK`, 0.80）及 `ooc_risk == true`（`OOC_RISK`, 0.79）。
2. **精确二元因子图（Kschischang et al., 2001）**：当账本配置 `factor_model` 且自由变量数 $|V_{\text{free}}| \le 18$ 时，按 $P(\mathbf{x}) = \frac{1}{Z}\prod_{a \in \mathcal{F}} f_a(\mathbf{x}_a)$ 精确枚举边缘后验（支持 6 类势函数，参数夹紧至 $[10^{-6}, 1-10^{-6}]$）：
   - `prior(v; p)`：$p^{x_v}(1-p)^{1-x_v}$；
   - `noisy_and(I, y; s, l)`：$p_1 = s$ 若 $\prod_{i \in I} x_i = 1$ 否则 $l$，$f = p_1^{x_y}(1-p_1)^{1-x_y}$；
   - `implication(c, e; p_1, p_0)`：$p = p_1$ 若 $x_c=1$ 否则 $p_0$，$f = p^{x_e}(1-p)^{1-x_e}$；
   - `mutual_exclusion(v_1, v_2; \eta)`：同为 1 时取 $\eta$（默认 $0.02$），否则取 $1$；
   - `testimony_channel(t, h; o, p_m, p_l)`：$x_h=1$ 时与观测 $o$ 一致取 $p_m$（默认 $0.95$）否则 $1-p_m$；$x_h=0$ 时相反取 $p_l$（默认 $0.85$）否则 $1-p_l$；
   - `xor_choice(S)`：$\mathbb{I}[\sum_{v \in S} x_v = 1]$。
3. **留一法（LOO）与成组离开检验（Group Leave-Out）**：定义夹紧对数几率差（$\epsilon = 10^{-9}$）：

   $$\Delta\text{logOdds}(x_t;\, G) = \operatorname{logit}_\epsilon\!\big(P(x_t=1 \mid \mathbf{x}_E = \mathbf{e})\big) - \operatorname{logit}_\epsilon\!\big(P(x_t=1 \mid \mathbf{x}_{E \setminus G} = \mathbf{e}_{-G})\big)$$

   - **单一留一法局限**：当两条互为备份的强线索联合把后验从 $0.50$ 推升至 $0.90$ 时，单独移走其中任意一条，另一条仍能撑住后验（单条 LOO $|\Delta\text{logOdds}| < 0.05$），若只看单条 LOO 会将两条都误报为冗余线索。
   - **成组离开检验**：引擎进一步枚举含该线索的小子集 $G$（当 $|E| \le 10$ 时查 $|G| \in \{2, 3\}$，当 $10 < |E| \le 15$ 时查 $|G| = 2$），检验在移除 $G \setminus \{e_j\}$ 后再移除 $e_j$ 的条件边际变化。若某线索单条 LOO $< 0.05$ 但所属小组产生 $|\Delta\text{logOdds}| \ge 0.05$，则标记为 `impact_level = "joint"` 并输出极小联合必要证据组 `jointly_necessary_groups`，**不误报冗余**；仅当单条与全部检查组均 $< 0.05$ 时才触发 `REDUNDANT_CLUE`（0.58）。
   - **局限说明**：当 $|E| > 15$ 时为控制组合开销不执行成组检验（回退至单条 LOO）；同样，高于 3 条证据的对称冗余备份组不会在 $|G| \le 3$ 内被捕获。

---

### 3.8 固定优先级最大堆焦点队列与 Mode 4 对抗审稿（`_build_focus_queue`）

**实际实现说明**：焦点队列并非在线计算预期效用与认知成本的元推理（VOC）求解器，而是**按问题类别查表的固定优先级最大堆排序**（基于 Python `heapq` 对 $(-\pi(q), \text{seq}, q)$ 排序，取 Top-$K$ 复杂度 $O(m + K \log m)$；受 Callaway et al. 2022 资源理性交互理念启发，每轮仅向作者呈现 Top 1–3 项避免刷屏）：

| 优先级 | 严重级 | 问题代码 (`type`) | 优先级 | 严重级 | 问题代码 (`type`) |
| :---: | :---: | :--- | :---: | :---: | :--- |
| **0.98** | `critical` | `EPISTEMIC_LEAK` | **0.75** | `medium` | `UNRESOLVED_GOAL` |
| **0.95** | `critical` | `HARD_CONFLICT` | **0.68** | `medium` | `UNPAID_FORESHADOW` |
| **0.94** | `critical` | `SPATIOTEMPORAL_CONFLICT` | **0.62** | `medium` | `PENDING_APPROVAL` |
| **0.90** | `high` | `CASCADE_FAILURE` | **0.58** | `low` | `REDUNDANT_CLUE` |
| **0.85** | `high` | `LOGIC_GAP` | **0.55** | `low` | `ISLAND` |
| **0.80** | `high` | `DEUS_EX_MACHINA_RISK` | **0.48** | `info` | `PREFERRED_TRUNCATED` |
| **0.79** | `high` | `OOC_RISK` | **0.45** | `info` | `BRIDGE_OPPORTUNITY` |
| **0.78** | `medium` | `MULTI_INTERPRETATION_TIEBREAK` | | | |

配套的 **Mode 4 双智能体对抗审稿**（`references/adversarial-review.md`）在提示词与流程层面强制“设计者 vs 侦探”信息隔离：Mode A（找茬）针对物理/时空/信息差/规则/动机/巧合 6 维度拷问；Mode B（盲推）要求侦探不看底牌仅凭公开明线推导 2–3 套竞争解释，再把竞争假说回写账本检验是否引发 `MULTI_INTERPRETATION_TIEBREAK`。

---

### 3.9 以图代文紧凑上下文与实体脱敏蓝图模版（`build_compact_graph_context` & Blueprints）

1. **1-hop 紧凑图谱上下文**：给定焦点集 $F$，引擎取 $F$ 及其沿 `edges`/`rules` 的 1 跳邻域，并始终并入未解决 `Question` 与未回收 `Foreshadow` 序列化为纯文本摘要（不含大段原文）。Token 估算函数直接对应 `_estimate_tokens` 与 `_estimate_tokens_from_char_count`：

   $$\hat{T}_{\text{graph}}(s) = \max\!\left(1,\; \left\lceil \frac{n_{\text{CJK}}(s)}{1.5} + \frac{n_{\text{other}}(s)}{4.0} \right\rceil\right), \qquad \hat{T}_{\text{raw}}(N) = \max\!\left(1,\; \left\lceil \frac{N}{1.55} \right\rceil\right)$$

   增量合并器 `merge_incremental_patch` 保持既有节点坐标不变，将新段节点顺延排在 `max_x + 310` 右侧列，同时对中文职业前缀角色做规范化去重。
2. **拆解优秀文章 → 提取模版 → 按模版再创作（Blueprint v1.0）**：`abstract_ledger_to_blueprint`（以及零 Key 离线文章拆解器 `extract_article_to_blueprint_offline`）将任意作品账本中的至多 6 个角色、4 个地点与 4 个道具（优先 `Foreshadow`）按长度降序、词界/双字守卫单遍替换为 `{{ROLE_1}}` / `{{LOC_1}}` / `{{PROP_1}}` 并存入 `assets/blueprints/`；`instantiate_blueprint` 再通过单遍无反引 lambda 正则把新实体绑定回填为全新 `story_ledger.json`，保持原有场景顺序、认知索引对与论证图拓扑完全不变。

---

### 3.10 流程图到章纲与强约束正文编译器（`build_chapter_outline_plan` & `build_prose_generation_prompt`）

为打通“推演完逻辑图 / 套完蓝图模版 → 产出章节大纲与剧情正文”的最后一公里，引擎提供两阶段确定性编译接口（对应 CLI `chapter-plan`/`prose-prompt` 与 MCP `story_generate_chapter_plan`/`story_build_prose_prompt`）：

1. **章纲与防剧透锁编译（`build_chapter_outline_plan`）**：沿场景因果时间序 `order` 遍历（0 场景账本自动回退为单个合成场景 `sc_auto_01`），对每一场 $s_t$ 确定性汇总：
   - 必写事实 `must_include_facts`（本场关联的锁定 `Fact` 与激活 `Rule`）、伏笔埋设 `foreshadow_plant`、由 `foreshadows` 边指向本场的伏笔回收 `foreshadow_payoff` 与章末钩子 `ending_hook`；
   - 角色台词 `character_claims`，并标注 `is_undermined_later`（若该 `Claim` 在完整论证图中已被 `undermines` 击穿，提示正文仅写表面台词与微妙潜台词而不在本场提前拆穿）；
   - **严禁剧透锁（`do_not_leak`）**：基于 §3.3 的角色认知时间线，对本场登场角色 $a \in W_t$ 自动计算其“未来才获知但本场尚不知晓”的信息集合：

     $$D(s_t, a) = \big\{ i \in K_a^{(\text{final})} \setminus K_a^{(t)} \;\big|\; t^*(a, i) > t \big\}$$

     将 $D(s_t, a)$ 注入章纲与写作约束，防止模型在生成前期正文时因“上帝视角”提前泄露后续反转或线索；同时附带本场未解决的审计预警 `audit_warnings`，提醒作者先修硬伤再出稿。
2. **强约束正文 Prompt 编译与离线初稿器（`build_prose_generation_prompt` & `draft_prose_offline`）**：面向 4 种体裁风格（`novel` / `mystery` / `screenplay` / `short_drama`），仅拼装当前场景的 1-hop 紧凑图谱（§3.9）+ 本章编译约束 + 上一章末尾衔接段落 `previous_ending` + 作者微调备注 `custom_beat_notes`，生成 `system_prompt`、`user_prompt` 与 `combined_prompt`；当 `include_offline_draft=True` 时，额外调用确定性模板草稿器 `draft_prose_offline` 直接输出对应体裁的结构化正文/剧本骨架及 `<!-- 严禁剧透检查表 -->`，保证零 API Key 环境下仍可完整跑通闭环。
3. **诚实边界说明**：`do_not_leak` 与 `must_include_facts` 是在**提示词与章纲编译层**施加的前置约束，而非对大模型已生成自然语言正文的后验语义验证；若需校验生成的最终正文是否真的零穿帮，仍需经 Mode 2 反抓或 `✍️ 边写边画` 增量回写账本后由确定性审计引擎复检。

---

## 4. 示例演示（非评估）

> **声明**：以下 4 套内置账本与 3 套蓝图均为项目**自编示例（self-authored fixtures）**，用于功能演示与回归测试，验证引擎能否按预期检出人为埋设的典型缺陷，**不构成对真实作品检出效果的实证评估**。

| 自编示例账本（`assets/examples/`） | 体裁与规模 | 埋设缺陷与检出演示 | 紧凑上下文估算（对比 5 万字假设基线） |
| :--- | :--- | :--- | :---: |
| **`example_quickstart_tutorial.json`**<br>《入门演示：管家鞋底红泥》 | `novel`<br>2 场 / 7 节点 / 6 边 | 检出 `EPISTEMIC_LEAK`、证词 `P_honest` 击穿、`PENDING_APPROVAL`、`UNPAID_FORESHADOW`、Swanson 桥接与 4 变量因子图 | `~432 tokens`（相对 5 万字基线约省 98.7%） |
| **`example_mystery_novel.json`**<br>《雪夜钟楼密室案》 | `mystery_script`<br>5 场 / 19 节点 / 14 边 | 检出 `sc_02` 信息差穿帮、双凶器 2 个 `Preferred` 分支、2 规则并集溯源、红鲱鱼豁免 vs 遗忘怀表、以及 `obs_pine_branch` 冗余线索（`\|ΔlogOdds\|=0`） | 全图 `~1,040 tokens`；1-hop 聚焦 `~548–587 tokens`（约省 98.2%） |
| **`example_short_drama.json`**<br>《真千金归来：百亿婚约反杀》 | `short_drama`<br>6 场 / 13 节点 / 11 边 | 检出时空分身 `SPATIOTEMPORAL_CONFLICT`、`LOGIC_GAP` + `CASCADE_FAILURE`、`DEUS_EX_MACHINA_RISK`、`OOC_RISK` 与未回收玉佩伏笔 | 紧凑节点摘要 |
| **`example_webnovel_arc.json`**<br>《午夜渡鸦事务所：青灰站台卷》 | `novel`<br>5 场 / 13 节点 / 10 边 | 检出第 28 章违背第 2 章规则的 `HARD_CONFLICT` 吃书、4 个 Preferred 组合分支、2 个 `cold_backup` 豁免与遗忘铜哨 | 紧凑节点摘要 |

---

## 5. 评估计划与已知局限

### 5.1 后续真实评估计划（尚未完成）
要客观验证本系统在真实创作场景中的实际收益，后续需完成以下基准评估：
- **数据集**：采集独立第三方已标注的小说章节、影视/短剧剧本与剧本杀原稿（包含真实人工植入或已记录的穿帮、吃书、未收伏笔），避免使用自编样例自测；
- **对照基线（Baseline）**：同等大模型直接阅读原文的端到端审稿（Direct LLM Review）vs. 本系统的“结构抽取 + 确定性引擎审计”；
- **核心指标**：各缺陷类别的**精确率（Precision）**、**召回率（Recall）**、**误报率（尤其对红鲱鱼与合理留白的误伤）**以及长篇连续写作下的真实累计 Token 消耗。

### 5.2 当前已知工程局限
1. **枚举规模硬上限**：`FactorGraph` 精确枚举上限为自由变量 $|V_{\text{free}}| \le 18$，成组冗余检验上限为 $|E| \le 15$（组大小 $\le 3$）；`AttackGraph.preferred_extensions` 上限为未决节点 $|U| \le 24$ 或 `80,000` 步（超限时直接截断并报 `PREFERRED_TRUNCATED`，例如 30 个未决节点的循环测试会立即触发截断而非完成全量求解）。
2. **知识表示上限**：5 槽位场景仅做单调集合并集追踪，不支持错误信念、角色遗忘或高阶递归心智（“A 以为 B 不知道 X”）。
3. **离线启发式抽取精度有限**：`extract_paragraph_offline` 与 `extract_article_to_blueprint_offline` 依赖中文句式与关键词正则，仅保证零 API Key 离线可用；对高度隐喻、无引号自由间接引语或复杂长段，建议配合 Agent Skill / MCP 或 LLM 增量模式使用。

---

## 6. 参考文献（仅列正文中实际引用条目）

### 学术文献
1. **Cayrol, C., & Lagasquie-Schiex, M.-C. (2005).** On the Acceptability of Arguments in Bipolar Argumentation Frameworks. In *ECSQARU 2005*, LNCS 3571, pp. 378–389. Springer. `https://doi.org/10.1007/11518655_33`
2. **Dung, P. M. (1995).** On the acceptability of arguments and its fundamental role in nonmonotonic reasoning, logic programming and n-person games. *Artificial Intelligence*, 77(2), 321–357. `https://doi.org/10.1016/0004-3702(94)00041-X`
3. **Poole, D. (1993).** Probabilistic Horn abduction and Bayesian networks. *Artificial Intelligence*, 64(1), 81–129. `https://doi.org/10.1016/0004-3702(93)90061-F`
4. **Kschischang, F. R., Frey, B. J., & Loeliger, H.-A. (2001).** Factor graphs and the sum-product algorithm. *IEEE Transactions on Information Theory*, 47(2), 498–519. `https://doi.org/10.1109/18.910572`
5. **Swanson, D. R. (1986).** Fish oil, Raynaud's syndrome, and undiscovered public knowledge. *Perspectives in Biology and Medicine*, 30(1), 7–18. `https://doi.org/10.1353/pbm.1986.0087`
6. **Johnson-Laird, P. N. (2010).** Mental models and human reasoning. *PNAS*, 107(43), 18243–18250. `https://doi.org/10.1073/pnas.1012933107`
7. **Kintsch, W. (1988).** The role of knowledge in discourse comprehension: A construction-integration model. *Psychological Review*, 95(2), 163–182. `https://doi.org/10.1037/0033-295X.95.2.163`
8. **Callaway, F., et al. (2022).** Rational use of cognitive resources in human planning. *Nature Human Behaviour*, 6, 1112–1125. `https://doi.org/10.1038/s41562-022-01332-8`
9. **van Ditmarsch, H., van der Hoek, W., & Kooi, B. (2007).** *Dynamic Epistemic Logic*. Springer. `https://doi.org/10.1007/978-1-4020-5839-4`（仅作为未来扩展高阶嵌套信念的参考方向）

### 叙事与剧作参考
- **Genette, G. (1972/1980).** *Narrative Discourse: An Essay in Method*. Cornell University Press.（对应客观镜头 `Fact` 与角色主观 `Claim` 的聚焦区分）
- **Anton Chekhov (1889).** 致 A. S. Lazarev 书信（契诃夫之枪原则，对应第 2 筛 `UNPAID_FORESHADOW` 检查）
