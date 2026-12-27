# 理论与学术文献底座（Theoretical & Academic Foundations）

> 本文档为 **Story Logic Studio** 提供跨学科的理论支撑与可核查参考文献库，涵盖两大支柱：**认知计算与形式推理文献**（全部核验作者、年份、发表载体与 DOI）与**经典叙事学、剧作法及推理公平原则**（全部核验原始出版信息与 ISBN）。同时给出每一项理论到 `story_ledger.json` 数据结构与 `engine/story_audit.py` 审计规则的精确映射，避免理论与工程脱节。

---

## 1. 为什么故事逻辑审计需要“认知科学 × 叙事学”双底座？

传统大语言模型直接辅助写作或审稿，普遍存在三大结构性痛点：
1. **静默脑补（Silent Confabulation）**：原文没写因果桥梁，模型却在总结或续写时自动填平逻辑缺口，掩盖真实漏洞。
2. **全局失忆与吃书（Context Drift & Retcon）**：长篇网文（数十万至数百万字）或 60–100 集短剧中，早期埋设的设定规则、伏笔道具、人物知识边界在后期被破坏却浑然不觉。
3. **一次性发散反问（Cognitive Overload）**：审稿输出几十条平权建议，创作者无从下手，违背人类有限认知资源下的迭代规律。

Story Logic Studio 将**读者理解叙事时的心智过程**形式化为两阶段计算流水线：
- **阶段一（结构与逻辑自洽）**：区分客观事实与人物口供 → 用共享锚点桥接离散片段 → 投射进五槽位时空与认知场景 → 经由双门（正向派生 / 问题驱动假设）进入非单调纯攻击图，通过**第 1 筛（冲突淘汰）**与**第 2 筛（孤岛与伏笔连通性）**收束出逻辑自洽的不动点剧本。
- **阶段二（合理性代价与认知受限调度）**：对自洽剧本施加**第 3 筛（先验假设代价 / 因子图线索灵敏度）**以压制“机械降神”与伪关键线索，再以**元推理最大堆（VOC Focus Queue）**按严重度与信息价值排序，每轮仅推送 Top 1–3 个最关键的焦点修复项。

---

## 2. 已核实核心学术文献全表

### 2.1 数理结构、非单调论证与计算建模（7 篇）

| 文献 | 核心理论与机制 | 在 Story Logic Studio 中的精确工程落地 |
| :--- | :--- | :--- |
| **Dung, P. M. (1995).** On the acceptability of arguments and its fundamental role in nonmonotonic reasoning, logic programming and n-person games. *Artificial Intelligence*, 77(2), 321–357. `https://doi.org/10.1016/0004-3702(94)00041-X` | 提出抽象论证框架 $AF=(A,R)$ 与**可接受性不动点语义**（Grounded 最小不动点 = 铁板钉钉底座；Preferred 极大不动点 = 各自自洽的竞争解释）。证明防御攻击等价于支持。 | **第 1 筛核心引擎**：将账本的 `supports`/`attacks`/`contradicts`/`requires`/`undermines` 边自动归约为纯攻击图，求解 `Grounded` (`IN`/`OUT`/`UNDECIDED`) 与 `Preferred` 扩展集，自动揪出 `HARD_CONFLICT`、`CASCADE_FAILURE` 与多剧本平局 `MULTI_INTERPRETATION_TIEBREAK`。 |
| **Poole, D. (1993).** Probabilistic Horn abduction and Bayesian networks. *Artificial Intelligence*, 64(1), 81–129. `https://doi.org/10.1016/0004-3702(93)90061-F` | 提出**概率溯因框架**（PHA），在多个逻辑上均自洽的解释假设之间，通过假设代价（先验概率）区分合理解释与低先验牵强假说。 | **第 3 筛定性/定量机制**：解释为何“逻辑没矛盾”不等于“故事合理”；通过节点 `assumptions_cost`（`unseeded_assumptions`、`coincidence_level`、`ooc_risk`）标红 `DEUS_EX_MACHINA_RISK`（机械降神/巧合堆砌）。 |
| **Kschischang, F. R., Frey, B. J., & Loeliger, H.-A. (2001).** Factor graphs and the sum-product algorithm. *IEEE Transactions on Information Theory*, 47(2), 498–519. `https://doi.org/10.1109/18.910572` | 提出统一因子图（Factor Graph）表征与和积消息传递算法，用于局部概率模板（如 `Noisy-AND`、互斥约束、证词信道）的联合边缘推断。 | **第 3 筛线索灵敏度审计**：在推理/悬疑账本的 `factor_model` 中计算目标后验概率与留一法边际影响 `ΔlogOdds`，自动诊断被其他线索 d-分离、实为无效摆设的“伪关键线索”（触发 `REDUNDANT_CLUE` 0.58，`\|ΔlogOdds\| < 0.05`）。 |
| **Russell, S., & Wefald, E. (1991).** Principles of metareasoning. *Artificial Intelligence*, 49(1–3), 361–395. `https://doi.org/10.1016/0004-3702(91)90015-C` | 奠定**元推理与计算价值（Value of Computation, VOC）**原则：有限算力系统应权衡“继续推理的信息收益”与“时间/认知成本”，优先执行高收益计算并适时早停。 | **Max-Heap 焦点调度队列 (`focus_queue`)**：按缺陷严重度与杠杆值（0.98 `EPISTEMIC_LEAK` 到 0.45 `BRIDGE_OPPORTUNITY`）压入最大堆，每轮仅向创作者呈现 Top-K 高价值反问，避免审稿噪音淹没主线。 |
| **van Ditmarsch, H., van der Hoek, W., & Kooi, B. (2007).** *Dynamic Epistemic Logic*. Springer. `https://doi.org/10.1007/978-1-4020-5839-4` | 形式化多主体系统中的**动态知识演化**：公开宣告、私密观测与欺骗如何改变不同主体的一阶及高阶认知状态（$K_a \varphi$、$K_a \neg K_b \varphi$）。 | **5 槽位场景 `Epistemic` 信息差审计**：按时间线 `order` 追踪每个角色的 `initial_knowledge` + `learns` 累积集合；一旦场景 `requires` 要求角色知晓尚未合法获取的 `info_id`，立即触发最高危告警 `EPISTEMIC_LEAK`（0.98）。 |
| **Kaelbling, L. P., Littman, M. L., & Cassandra, A. R. (1998).** Planning and acting in partially observable stochastic domains. *Artificial Intelligence*, 101(1–2), 99–134. `https://doi.org/10.1016/S0004-3702(98)00023-X` | 形式化部分可观测马尔可夫决策过程（POMDP）：行动者必须基于**信念状态（Belief State）**而非上帝视角真实世界做决策。 | **角色动机与决策合理性约束**：剧中角色只能依据自身当前 `Epistemic` 信念集合行动，而非作者的上帝视角；若角色在不知情前提下做出“精准预判”，必然落入 `EPISTEMIC_LEAK` 或 `OOC_RISK`。 |
| **Lindley, D. V. (1956).** On a measure of the information provided by an experiment. *The Annals of Mathematical Statistics*, 27(4), 986–1005. `https://doi.org/10.1214/aoms/1177728069` | 定义实验或询问的**预期信息增益（Expected Information Gain）**，以先验与后验熵差量化一次观测区分竞争假说的能力。 | **破局追问 `Q_tiebreak` 设计准则**：当攻击图出现 ≥2 个 `Preferred` 竞争不动点时，系统优先引导作者设计能够最大程度拉开两套剧本后验差距的“决定性破局线索”。 |

---

### 2.2 文本理解、心智模型、隐性关联与提问心理学（7 篇）

| 文献 | 核心理论与机制 | 在 Story Logic Studio 中的精确工程落地 |
| :--- | :--- | :--- |
| **Swanson, D. R. (1986).** Fish oil, Raynaud's syndrome, and undiscovered public knowledge. *Perspectives in Biology and Medicine*, 30(1), 7–18. `https://doi.org/10.1353/pbm.1986.0087` | 提出 **ABC 非交互文献知识发现模型**：若孤立片段 A 与 C 均关联到共享中间概念 B（但 A 与 C 从未直接连通），则 `A–B–C` 蕴含高价值潜在连接。 | **Swanson ABC 伏笔回收雷达**：扫描跨章节/跨场次节点 `anchors`（`who`/`when`/`where`/`what`/`theme`）的倒排索引，自动挖掘尚无直接连线却共享锚点的节点对，生成 `BRIDGE_OPPORTUNITY` 伏笔回收或草蛇灰线回调建议。 |
| **Johnson-Laird, P. N. (2010).** Mental models and human reasoning. *PNAS*, 107(43), 18243–18250. `https://doi.org/10.1073/pnas.1012933107` | 论证人类并非按抽象形式逻辑规则、而是通过在工作记忆中构建**具体心理模型（场景表征）**来读出隐含关系并察觉无法共存的冲突。 | **5 槽位场景结构（`Scene`）与时空撞车检测**：强制将碎片化的剧情事实投射到 `(Who, When, Where, What, Epistemic)` 共同舞台，使同一角色同时间出现在不同地点的 `SPATIOTEMPORAL_CONFLICT`（0.94）与隐性因果自然暴露。 |
| **Kintsch, W. (1988).** The role of knowledge in discourse comprehension: A construction-integration model. *Psychological Review*, 95(2). `https://doi.org/10.1037/0033-295X.95.2.163` | 提出经典**建构-整合（CI）模型**：C 阶段自底向上宽松激活所有联想与候选推论（含正确、错误与冗余项）；I 阶段通过约束网络迭代抑制冲突项、收敛出一致表征。 | **门 A（`Candidate`）+ 攻击图分离架构**：允许从零搭建或 AI 联想阶段宽松产出 `Candidate`（默认 `status: "pending"`，绝无免死金牌），再交由攻击图与作者拍板转正机制完成严格整合淘汰。 |
| **Graesser, A. C., Singer, M., & Trabasso, T. (1994).** Constructing inferences during narrative text comprehension. *Psychological Review*, 101(3). `https://doi.org/10.1037/0033-295X.101.3.371` | 提出叙事理解的**建构主义理论**：读者在阅读时会自动构建三类核心在线推论——解释“为何发生”（因果前因）、追踪“角色高层目标”（Superordinate Goal）与维系局部/全局连贯。 | **`Q_goal` 主线靶心与第 2 筛连通性根集**：即便剧情表面无逻辑矛盾，`Q_goal`（主角目标/案件核心谜底）也始终作为全图主干根集存在；任何既不服务于 `Q_goal` 也不参与 `Q_conflict` 的孤立情节会被第 2 筛标为 `ISLAND`。 |
| **Graesser, A. C., & McMahen, C. L. (1993).** Anomalous information triggers questions when adults solve quantitative problems and comprehend stories. *Journal of Educational Psychology*, 85(1), 136–151. `https://doi.org/10.1037/0022-0663.85.1.136` | 实证发现阅读中的矛盾、障碍与预期违背（Anomalous Information）是触发深度追问的直接扳机。 | **门 B 冲突疑问 `Q_conflict`**：当场景槽位撞车或节点互斥时，系统自动凝练 `Q_conflict` 并高优入堆，驱动作者通过 `Hyp` 修复解释或将其转化为悬疑钩子。 |
| **Loewenstein, G. (1994).** The psychology of curiosity: A review and reinterpretation. *Psychological Bulletin*, 116(1). `https://doi.org/10.1037/0033-2909.116.1.75` | 提出**信息缺口理论（Information-Gap Theory）**：好奇心源于“已知”与“想知道”之间可感知但尚未闭合的适度缺口；信息过少无感，信息过满则失去悬念。 | **网文断章与短剧卡点设计依据**：解释了为何黄金三章与短剧第 10 集付费卡点必须在抛出足够前置信息（建立期待）后，于关键 `Question`（`Q_goal`/`Q_conflict`）即将 `answers` 闭合的前一秒截断。 |
| **Fauconnier, G., & Turner, M. (1998).** Conceptual integration networks. *Cognitive Science*, 22(2). `https://doi.org/10.1207/s15516709cog2202_1` | 提出**概念整合网络（Conceptual Blending）**：新创意往往来自将两个独立输入心理空间投射到混合空间中涌现新结构。 | **随机创新元素矩阵的认知基础**：支撑 `mystery_tricks_and_reversals.md` 中的五类跨领域元素组合（如“限定空间 × 实时直播 × 时间盲区”）及网文反套路融合。 |

---

### 2.3 认知神经与计算社会认知（9 篇）

| 文献 | 核心发现与理论定位 | 对高阶叙事审计与人机协作的指导意义 |
| :--- | :--- | :--- |
| **Callaway, F., et al. (2022).** Rational use of cognitive resources in human planning. *Nature Human Behaviour*, 6, 1112–1125. `https://doi.org/10.1038/s41562-022-01332-8` | 实证人类在多步规划中遵循**资源理性（Resource Rationality）**，动态剪枝低收益分支以节省有限工作记忆与注意力。 | 确立 Story Logic Studio 交互铁律：**每轮只聚焦 1–3 个堆顶高价值问题**，配合多选方案与“其他”选项，保护创作者的心流与工作记忆。 |
| **Hampton, A. N., Bossaerts, P., & O'Doherty, J. P. (2008).** Neural correlates of mentalizing-related computations during strategic interactions in humans. *PNAS*, 105(18), 6741–6746. `https://doi.org/10.1073/pnas.0711099105` | 揭示策略博弈中人类不仅跟踪对手行为，还动态估计**自身行动如何反过来影响对手的预测**（影响学习模型）。 | **权谋/智斗防降智标准**：真正高水准的反派与主角会基于“对手对我的预判”布局；若反派对明显异常视而不见或单线送人头，审计标注 `OOC_RISK`。 |
| **Koster-Hale, J., & Saxe, R. (2013).** Theory of mind: A neural prediction problem. *Neuron*, 79(5), 836–848. `https://doi.org/10.1016/j.neuron.2013.08.020` | 将心智理论（ToM）刻画为神经预测编码问题：观察者根据角色特质、欲望与信念预测其行为，违背预测时产生强烈误差信号。 | 给出 **`OOC_RISK`（人设崩塌）操作化定义**：当某节点行动与 `characters[].core_motivation` 及当下 `Epistemic` 状态产生不可解释的预测误差时，必须补充中间动机转折节点。 |
| **Devaine, M., Hollard, G., & Daunizeau, J. (2014).** The Social Bayesian Brain: Does Mentalizing Make a Difference When We Learn? *PLOS Computational Biology*, 10(12), e1003992. `https://doi.org/10.1371/journal.pcbi.1003992` | 建立 **k-阶递归心智化（k-ToM）** 计算模型：0-ToM 仅看表层频率，1-ToM 建模对手信念，2+-ToM 建模“对手以为我以为的”。 | 支撑悬疑/短剧/权谋中的**多层套娃与信息差层级设计**：区分 1 层骗局（单向撒谎，攻击 `P_honest`）与 2 层骗局（故意露出破绽引诱对手落入预设 `Preferred` 假剧本）。 |
| **Yeshurun, Y., et al. (2017).** Same story, different story: The neural representation of interpretive frameworks. *Psychological Science*, 28(3), 307–319. `https://doi.org/10.1177/0956797616682029` | 脑成像实证同一叙事文本在不同先验语境下会诱发截然不同的高层神经解释框架表征。 | 为**叙述性诡计、多重反转与多 `Preferred` 不动点**提供神经认知佐证：高明反转不是篡改客观 `Fact`，而是在保留全部 `Fact` 不变的前提下切换整体的解释框架不动点。 |
| **Baldassano, C., et al. (2017).** Discovering event structure in continuous narrative perception and memory. *Neuron*, 95(3), 709–721.e5. `https://doi.org/10.1016/j.neuron.2017.06.041` | 证明大脑以分层时间尺度将连续叙事切分为离散的“事件边界（Event Boundaries）”，并以此组织情节记忆。 | 支撑 **Mode 2 原文反抓大纲的分块场景切分策略**：以时间、地点或核心冲突目标的跳变作为 `Scene` 节点切分边界，而非机械按字数截断。 |
| **Kounios, J., & Beeman, M. (2014).** The cognitive neuroscience of insight. *Annual Review of Psychology*, 65, 71–93. `https://doi.org/10.1146/annurev-psych-010213-115154` | 区分分析式逐步求解与**顿悟式重构（Insight）**：后者通过打破既有思维定式、激活远距离语义关联完成表征重组。 | 对应 `mystery_tricks_and_reversals.md` 的**思维定式破壁**与门 A 跨场次 `Swanson` 桥接顿悟（“灵光一闪”）。 |
| **Park, S. A., et al. (2020).** Map making: Constructing, combining, and inferring on abstract cognitive maps. *Neuron*, 107(6), 1226–1238.e8. `https://doi.org/10.1016/j.neuron.2020.06.030` | 证明人类能将分散的成对关系整合成二维**抽象认知地图**并在地图上进行跨越式推断。 | 为 **ComfyUI 风格双轨可视化画布**提供认知人体工学依据：将线性的长文本剧情外化为空间二维节点图，显著降低作者跨章节检索冲突与伏笔的认知负荷。 |
| **Coenen, A., Nelson, J. D., & Gureckis, T. M. (2019).** Asking the right questions about the psychology of human inquiry: Nine open challenges. *Psychonomic Bulletin & Review*, 26(5), 1548–1587. `https://doi.org/10.3758/s13423-018-1470-5` | 系统梳理人类主动提问与信息搜寻的心理学法则，区分目标探索、异常排查与假设甄别等提问形态。 | 对应账本 `Question` 节点的三大标准子类型：`Q_goal`（目标展开）、`Q_conflict`（冲突排查）与 `Q_tiebreak`（平局甄别）。 |

---

## 3. 经典叙事学、剧作法与推理公平原则（已核实出版出处）

除认知科学文献外，商业与严肃叙事创作历经百年沉淀的行业经典同样是本系统的规则基石：

| 经典著作 / 准则 | 作者与核实出版信息 | 核心方法论精髓 | 与 Story Logic Ledger 的结构映射 |
| :--- | :--- | :--- | :--- |
| ***Screenplay: The Foundations of Screenwriting***（《电影剧本写作基础》） | **Syd Field** (1979), Dell Publishing / Delta. ISBN-13: `978-0440582731` | 奠定现代好莱坞**三幕剧范式**（建置 Act I / 对抗 Act II / 结局 Act III），由情节点 I（约 25%）与情节点 II（约 75%）驱动主角跨越不可逆门槛。 | 映射至 `meta.act_structure`、`scenes[].act_or_chapter` 及主线 `Q_goal` 的阶段性升级与闭合。 |
| ***Story: Substance, Structure, Style, and the Principles of Screenwriting***（《故事》） | **Robert McKee** (1997), ReganBooks / HarperCollins. ISBN-13: `978-0060391683` | 提出**故事价值电荷反转**（每个场景必须发生正负价值变化）、**激励事件**、**鸿沟（Gap：角色预期与现实结果之裂口）**以及**反派等价原则**（反派及其对立力量必须与主角势均力敌）。 | 每个 `Scene` 的 `hook_or_payoff` 检验价值转折；激励事件生成全篇主干 `Q_goal`；反派等价原则直接约束 `OOC_RISK`（严禁反派强行降智）。 |
| ***Save the Cat! The Last Book on Screenwriting You'll Ever Need***（《救猫咪》） | **Blake Snyder** (2005), Michael Wiese Productions. ISBN-13: `978-1932907001` | 将三幕剧拆解为极易落地的 **15 个节拍（Beat Sheet）**，并强调 **B 故事（情感/主题线）** 在“灵魂黑夜”后与 A 故事（主线事件）汇合破局。 | 15 节拍作为影视/长篇骨架检查模板；A/B 线汇合映射为 Swanson 跨线桥接与 `anchors.theme` 连通性验证。 |
| **契诃夫之枪（Chekhov's Gun）** | **Anton Chekhov**，1889 年 11 月 1 日致 A. S. Lazarev（笔名 A. S. Gruzinsky）书信（“如果没人打算开枪，就不要把上了膛的步枪放在舞台上”）；亦见 Ilia Gurlyand (1904) 戏剧回忆录转述 | **叙事经济性铁律**：第一幕被镜头或文本郑重强调的道具、设定或细节，在后文必须“击发”（发挥因果作用），否则应予删除。 | 直接形式化为 **第 2 筛 `UNPAID_FORESHADOW`（0.68）**：所有 `kind: "Foreshadow"` 节点必须经 `foreshadows`/`supports`/`answers` 接入主线闭环，否则必须显式标记为 `red_herring`（刻意干扰）、`cold_backup`（长篇远期冷备份）或删除。 |
| ***Narrative Discourse: An Essay in Method***（《叙事话语》：聚焦理论） | **Gérard Genette**（法文原版 *Discours du Récit*, 1972；英译本 Cornell University Press, 1980） | 严格切割**“谁在说（叙述者）”**与**“谁在看（聚焦者 Focalizer）”**，将叙事聚焦分为：零聚焦（全知）、内聚焦（绑定特定角色视野，含固定/可变/多重）、外聚焦（纯客观镜头行为描写）。 | 直接支撑账本的**出身分级铁律**：外聚焦客观镜头描写记为 **`Fact`**；角色言语、回忆或主观转述记为 **`Claim`（附带 `P_honest`）**；内聚焦视野边界直接写入 `Scene.slots.epistemic`，彻底根治“视角窜台”与“全知剧透”。 |
| ***Twenty Rules for Writing Detective Stories***（推理小说二十法则） | **S. S. Van Dine**（本名 Willard Huntington Wright），*The American Magazine*, 1928 年 9 月 | 确立黄金时代推理的**公平竞争（Fair Play）契约**：第 1 条要求读者与侦探享有同等解谜机会；禁止未铺垫双胞胎、超自然解围与凭空偶然发现。 | 对应账本硬审计规范：所有支撑结局真相的关键 `Fact` 必须在高潮揭晓场景之前按 `order` 入账；未前置铺垫的突发救场将被第 3 筛 `unseeded_assumptions` 与 `coincidence_level: "high"` 拦截。 |
| ***Ten Commandments of Detective Fiction***（诺克斯十诫） | **Ronald Knox**，*The Best Detective Stories of 1928* 序言（1929），英国侦探俱乐部（Detection Club）章程蓝本 | 规范公平推理的边界：如第 1 诫规定凶手须早早出场且不得展示其内心独白（对内聚焦叙诡的约束，如对 1926 年《罗杰疑案》的回应）、第 6 诫禁止偶然巧合与无法解释的侦探直觉、第 8 诫禁止侦探掌握不展示给读者的秘密线索。 | 第 1 诫对应 Genette 内聚焦与 `Epistemic` 叙诡审计；第 6 诫对应第 3 筛 `DEUS_EX_MACHINA_RISK`；第 8 诫对应 `Fact` 入账透明度与 `EPISTEMIC_LEAK` 核查。 |
| ***The Hollow Man* / *The Three Coffins***（《三口棺材》第 17 章“密室讲义”） | **John Dickson Carr** (1935) | 借侦探基甸·费尔博士之口，将所有密室不可能犯罪系统归纳为**七大范式**（伪谋杀意外、毒气/心理发狂、机械机关、伪他杀自杀、时间差先杀后锁、证人误判/撒谎、隐蔽物理逃脱）。 | 直接融入 `mystery_tricks_and_reversals.md` 的空间不可能分类与 `AttackGraph` 破局模型。 |

---

## 4. 理论到 Story Logic Studio 全链路工程映射表

| 流水线环节 | 学术/叙事学理论源头 | `story_ledger.json` 核心字段 | `engine/story_audit.py` 自动审计行为 | 创作者可感知的直接价值 |
| :--- | :--- | :--- | :--- | :--- |
| **1. 双源出身分级** | Kintsch (1988) + Genette (1980) | `nodes[].kind` (`Fact` / `Claim` / `Rule` / `Foreshadow` / `Candidate` / `Hyp` / `Gap`) + `speaker` + `p_honest_id` | 区分镜头硬事实与带 `P_honest` 的角色口供；`Candidate`/`Hyp` 强制保持 `pending` 直到作者拍板 | **把“不脑补”做成硬机制**：台词谎言不会污染客观事实，AI 猜测不会伪装成既定剧情 |
| **2. 共性桥接配对** | Swanson (1986) + Kounios & Beeman (2014) | `nodes[].anchors` (`who`/`when`/`where`/`what`/`theme`) | 倒排索引扫描跨场景无连边但共享锚点的节点对，输出 `BRIDGE_OPPORTUNITY` | 长篇连载或大纲中期自动提醒“第 2 章的道具和第 18 章的冲突共享锚点，可以回收成神伏笔！” |
| **3. 五槽位场景投射** | Johnson-Laird (2010) + van Ditmarsch et al. (2007) + Baldassano et al. (2017) | `scenes[].slots` (`who`, `when`, `where`, `what`, `epistemic.{learns, requires, conceals}`) + `characters[].initial_knowledge` | 按 `order` 追踪全员知识演化，自动捕获 `EPISTEMIC_LEAK` (0.98) 与 `SPATIOTEMPORAL_CONFLICT` (0.94) | 一秒抓出“角色还没收到信怎么就提前知道了”和“同一时间分身两地”的硬伤穿帮 |
| **4. 双门生成机制** | Kintsch (1988) C 阶段 + Graesser et al. (1994) + Graesser & McMahen (1993) + Coenen et al. (2019) | 门 A → `Candidate`；门 B → `Question` (`Q_goal`/`Q_conflict`/`Q_tiebreak`) + `Hyp` | 围绕主线靶心与冲突异常驱动结构化建构，禁止脱离账本凭空发散 | 既有发散灵感（门 A），又有精准收口追问（门 B），创作与审稿同构 |
| **5. 第 1 筛：纯攻击图不动点** | Dung (1995) + Yeshurun et al. (2017) | `edges[]` (`supports`/`attacks`/`contradicts`/`requires`/`undermines`) | 自动归约为纯攻击图，计算 `Grounded` 与 `Preferred` 不动点，标出 `HARD_CONFLICT`、`CASCADE_FAILURE`、`MULTI_INTERPRETATION_TIEBREAK` | 作者画直观的“支持/反对/依赖”连线即可；自动揪出吃书矛盾、链式崩塌与多解平局 |
| **6. 第 2 筛：孤岛与伏笔筛** | Chekhov (1889) + Graesser et al. (1994) | `status` (`red_herring` / `cold_backup`) + 集合并集溯源可达性 | 从 `Q_goal`/`Q_conflict` 出发做图连通性与杠杆度分析，分离 `UNPAID_FORESHADOW`、`ISLAND` 与刻意烟雾弹 | 杜绝“前面郑重埋坑后面彻底忘光”，同时保护作者有意保留的红鲱鱼和远期暗线 |
| **7. 第 3 筛：合理性与灵敏度** | Poole (1993) + Kschischang et al. (2001) + Koster-Hale & Saxe (2013) + Van Dine (1928) / Knox (1929) | `assumptions_cost` (`unseeded_assumptions`, `coincidence_level`, `ooc_risk`) + `factor_model` | 标记 `DEUS_EX_MACHINA_RISK` / `OOC_RISK`；若含 `factor_model` 则计算精确后验与留一法 `ΔlogOdds` | 拦截“巧合强推剧情”和“反派强行降智”，并量化检验推理案中每条线索是否真的不可或缺 |
| **8. 焦点队列与可视化画布** | Russell & Wefald (1991) + Callaway et al. (2022) + Park et al. (2020) | `focus_queue` + `position {x, y}` | Max-Heap 优先级调度输出 Top-K 修复清单，并与 ComfyUI 风格画布高亮联动 | 拒绝信息轰炸：先修致命穿帮，再填伏笔孤岛，最后打磨反转与桥接彩蛋 |

---

## 5. 方法论演进、实证参照与已知能力边界（如实披露）

Story Logic Studio 的设计源自对侦探叙事推理的实证研究与工程原型迭代（包含对 PSP 推理游戏《诡计×逻辑》第一季 6 个案件 263 个脚本/数据文件的逆向结构分析，以及零依赖 Python 原型在经典推理案例上的端到端测试）。在面向真实创作者工程化落地时，系统刻意做出了四项关键架构取舍：

1. **标注友好性与数学严谨性的分离（自动归约层）**：
   直接要求作者或 LLM 只画 Dung 纯攻击边极易出错；因此账本与画布暴露符合人类直觉的 8 种语义边（`supports`/`attacks`/`contradicts`/`requires`/`undermines`/`learns`/`foreshadows`/`answers`），由 `engine/story_audit.py` 在底层自动构造 `not_<id>` 与 `P_honest_<claim>` 辅助节点完成等价归约。
2. **修补多路径溯源覆盖缺陷**：
   早期原型中，当同一结论可由多条等价推导路径达成时，后触发规则会覆盖 `derived_from` 列表，导致有效线索被第 2 筛误判为孤岛。现行 v2.0 引擎已严格改为**集合并集溯源**，确保多重佐证线索全部正确记功。
3. **因子图精确枚举的规模边界**：
   零依赖因子图引擎采用精确边缘枚举（复杂度 $O(2^n)$），专为**单案核心谜题、关键反转局或单幕锁凶子图（建议 ≤15–18 个二元变量）**设计，确保零外部依赖即可秒级运行；全书宏观审计则由多项式时间的三道图筛与 5 槽位场景扫描承担。
4. **高阶欺骗（2+-ToM 与伪造物证）的建模提示**：
   当剧情涉及**共谋作伪证**、**人为伪造客观物证**（即镜头看到的 `Fact` 虽物理存在，但其指向的常规推导被凶手刻意操纵）或**二阶递归误导**（“A 故意让 B 以为 C 不知道 X”）时，单层 `Claim + P_honest` 不足以完整表达。创作者与 Agent 应遵循以下标准建模模式：
   - 物理呈现仍记为 `Fact`（如“现场发现了属于乙的袖扣”），但将“袖扣属于乙 → 乙来过现场”拆分为独立推理 `Rule` 或 `Candidate`，再由“甲栽赃”假设 **`undermines`** 该推导桥梁而非否认物理 `Fact` 本身；
   - 对二阶以上心智博弈，在 `Scene.slots.epistemic.conceals` 中显式登记“谁隐瞒了哪条信息”，并将“A 以为 B 不知道 X”建模为独立 `Claim`/`Hyp` 节点，接受 `AttackGraph` 与双智能体盲推的双重检验。
