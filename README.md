# Story Logic Studio — 全生命周期故事与剧本逻辑工坊

[![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](engine/story_audit.py)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero%20(Stdlib%20Only)-059669)](#一整体架构全景architecture-overview)
[![MCP Ready](https://img.shields.io/badge/MCP-12%20Tools%20%7C%20stdio-0071E3)](mcp_server/README.md)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-Antigravity%20%7C%20Claude%20%7C%20Codex-6366F1)](SKILL.md)
[![ComfyUI-Style WebUI](https://img.shields.io/badge/WebUI-Light%20%26%20Dark%20Canvas-0F172A)](#四comfyui-风格可视化剧情画布track-3-webui)
[![License: MIT](https://img.shields.io/badge/License-MIT-D97706)](LICENSE)

> **把“AI 不脑补”做成硬工程机制，让小说、影视剧本、爆款竖屏短剧与推理诡计拥有确定性逻辑审计、标准 MCP 接入与可视化节点画布。**

**Story Logic Studio** 是一套融合**认知计算架构**、**经典叙事/剧作语料库**与**非单调逻辑审计引擎**的开源全生命周期创作与审稿系统。它打破了“纯聊天大模型容易静默脑补、长篇吃书、万字上文烧干 Token”的痛点，首创**三轨互通全生态**架构：

- **轨道 1 · 跨平台 AI Agent Skill（[`SKILL.md`](SKILL.md)）**：原生兼容 **Antigravity、Claude Code、Codex、OpenClaw**。覆盖 **从零搭建（Build）→ 原文反抓大纲（Extract）→ 全流程三道筛逻辑体检（Audit）→ 双智能体对抗审稿与诡计压测（Adversarial Review）** 四大模式。
- **轨道 2 · 标准零依赖 MCP Server（[`mcp_server/server.py`](mcp_server/README.md)）**：100% Python 标准库实现的标准 **Model Context Protocol (JSON-RPC 2.0 over `stdio`)** 服务端，一键接入 **Antigravity、Claude Desktop、Claude Code、Cursor、Windsurf、Codex、OpenClaw**，直接暴露 **12 个逻辑审计/长图写作/拆书模版 Tools**、**15+ 静态/动态 Resources** 与 **5 套工作流 Prompts**。
- **轨道 3 · ComfyUI 风格可视化剧情画布（`webui/`）**：零第三方依赖、零外部 CDN、**支持明暗双主题一键切换（画廊明色 / 曜石暗色）**的三栏本地节点图工作台。所见即所得地边写段落边长图、拖拽 5 槽位场景卡与 8 类出身分级逻辑节点，实时叠层展示 **Dung 多不动点分支、信息差穿帮雷达、Swanson 金色伏笔桥接与因子图线索灵敏度**。
- **唯一事实源与零依赖内核**：三条轨道共享同一份标准 **`story_ledger.json`（v2.0）** 账本、`assets/blueprints/` 可复用骨架模版库与 **100% Python 3.10+ 标准库审计引擎（`engine/story_audit.py`）**——无需安装任何 pip 依赖，无需 API Key 即可全功能离线运行。

---

## 🎬 产品发布会级介绍动画（Keynote 3.0 Showcase）

[![Story Logic Studio 发布会级中文介绍动画封面（明暗双主题极简版）](assets/showcase/keynote_poster.png)](assets/showcase/story_logic_studio_keynote.mp4)

> **[▶ 点击观看 86 秒 1080p 极简苹果风中文发布会动画（86s · 1920×1080 · 30fps · H.264 + 112 BPM 立体声配乐）](assets/showcase/story_logic_studio_keynote.mp4)**  
> 6 幕硬核动效全景演示：深夜写作痛点破局 → `P_honest` 证词击碎与 **Dung Preferred 不动点动态归约** → 3D 放大镜信息差雷达、**Swanson 金线桥接**与 **FactorGraph `ΔlogOdds` 条形图动画** → 边写边长图与 `33,000 → 587 Tokens` 滚动里程表（**最高节省 98.2% 上下文 Token**）→ 实体脱敏粒子拆模版、四大实战语料与侦探对抗 → **12 工具 MCP 生态连线与明暗双主题斜切转场**。动画工程源码位于 `promo/`（Remotion 4）。

---

## 30 秒上手导览（第一次用先看这里）

不用先啃完下面的学术理论也能马上开用！只需记住 **3 步核心用法**：

| 步骤 | 你做什么 | 系统帮你做什么 |
| :-: | :--- | :--- |
| **① 放进故事 / 边写边画 / 套模版** | 选**入门演示**、**3 卡片空白起步**、在左侧 **`✍️ 边写边画`** 逐段写故事，或在 **`📚 模版库`** 拆解好文章/一键套入成熟骨架 | 自动按段向右长出场景与节点，绝不替原文脑补跳步；**AI 只读紧凑节点而非几万字上文，实测省 85%–98% Token** |
| **② 画布编卡片、常驻侧边协作** | 中栏可视化画布（支持 **`☀️ 明色` / `🌙 暗色`** 一键切换）拖拽卡片与连线，右侧常驻 **`✦ AI 助手`** 边看图边给下一段灵感或挑刺（永不遮挡画布） | 用二维空间代替脑记，随时点顶部 **`📖 图例`** 一页看懂全部颜色与快捷键 |
| **③ 一键查漏洞 + 看人话修** | 点 **`▶ 运行逻辑审计`**，右侧按严重度列出大白话**「待修复问题清单」**；点任意一条自动**放大聚光**到相关卡片并淡化无关节点 | 卡片内直接给出免 API 的**「💡 参考修复方案」**，或让常驻 AI 助手一键生成补丁落图，修完重跑即刻闭环 |

**推荐初次体验路线（30 秒零门槛，零 API Key 可全体验）**：
```powershell
uv run python webui/server.py --port 8765 --open
```
首次打开自动弹出 **欢迎启动器**，背景默认载入仅含 **2 场戏 / 7 张卡片** 的清爽入门案 **`《入门演示：管家鞋底红泥》`**（`assets/examples/example_quickstart_tutorial.json`）：
- 想先看全貌：点 **「🎬 30 秒互动教学演示」** 跟随 **6 步聚光灯新手引导** 体验核心审计能力（顶部 **`🎓 引导`** 随时重开）；
- 想立刻体验创作黑科技：切到左侧 **`✍️ 边写边画`** 点击 **`▶ 试玩：逐段写故事看图生长（免 Key）`** 亲眼看文字逐段自动长成逻辑图，或点顶部 **`📚 模版库`** 拆解一篇好文章并一键套入你的新故事！

---

## 一、整体架构全景（Architecture Overview）

Story Logic Studio 将人类读者理解叙事、发现伏笔与抓出穿帮的认知过程，形式化为一条**“双源出身分级 → 两阶段五数据结构计算引擎 → 双向人机闭环”**的清晰流水线：

```mermaid
flowchart TD
    subgraph INPUT["输入层：双源出身隔离（严防脑补）"]
        SRC["原文 / 灵感 / 剧本（小说 · 影视 · 短剧 · 剧本杀）"]
        PROV["出身分级入账：Fact 客观事实 / Claim 证词附 P_honest / Rule 铁律 / Foreshadow 伏笔 / Gap 显式断层"]
        KLTM["行业语料与先验记忆 K_LTM（网文 · 剧本短剧 · 推理诡计 · 叙事学）"]
        SRC --> PROV
    end

    subgraph S1["阶段一：结构建构、场景投射与逻辑自洽不动点"]
        SW["1. Swanson ABC 共性桥接（HashMap 倒排索引扫描跨场景共享锚点 B）"]
        JL["2. Johnson-Laird 5 槽位场景（Who / When / Where / What / Epistemic）"]
        EP["时空与信息差审计：抓 EPISTEMIC_LEAK (0.98) 与 SPATIOTEMPORAL_CONFLICT (0.94)"]

        GATEA["门 A · 正向推论（Kintsch C 阶段）：宽松派生 pending 态 Candidate"]
        QBOX["疑问层 Q：Q_goal 主线靶心 / Q_conflict 场景冲突 / Q_tiebreak 平局破局"]
        GATEB["门 B · 问题驱动假设：生成 pending 态修复假设 Hyp"]

        DUNG["3. 自动归约至 Dung 纯攻击图（支持/反对/依赖/削弱 → 单边攻击）"]
        F1["第 1 筛 · 错的（Grounded & Preferred 不动点）：抓 HARD_CONFLICT / CASCADE_FAILURE / 多解平局"]
        F2["第 2 筛 · 无意义的（并集溯源可达性）：分流 UNPAID_FORESHADOW / ISLAND / 红鲱鱼 / 冷备份"]

        PROV --> SW
        KLTM --> SW
        SW --> JL
        JL --> EP
        JL -->|"无矛盾也可激发灵感"| GATEA
        JL -->|"槽位撞车或目标驱动"| QBOX
        QBOX --> GATEB
        PROV --> DUNG
        GATEA --> DUNG
        GATEB --> DUNG
        DUNG --> F1
        DUNG --> F2
        F1 -->|"多 Preferred 分支平局"| QBOX
    end

    subgraph S2["阶段二：合理性裁决、认知减负调度与三轨全生态闭环"]
        F3["4. 第 3 筛 · 牵强的（Poole 概率溯因 + Exact FactorGraph 留一法 ΔlogOdds）：抓机械降神 / OOC / 伪关键线索"]
        VOC["5. VOC 最大堆焦点队列（Max-Heap）：按 0.98→0.45 排序，每轮仅推 Top 1–3 焦点反问"]

        TRACK1["轨道 1 · AI Agent Skill（Mode 1–3 对话修复 + Mode 4 设计者 vs 侦探对抗压测）"]
        TRACK2["轨道 2 · 标准零依赖 MCP Server（12 Tools · 15+ Resources · 5 Prompts over stdio）"]
        TRACK3["轨道 3 · ComfyUI 明暗双主题画布（边写边长图 · 常驻 AI · 模版库 · 一键拍板转正）"]
        LEDGER["唯一事实源：story_ledger.json v2.0 + assets/blueprints/ 骨架模版库"]

        F1 --> F3
        F2 --> F3
        EP --> VOC
        F3 --> VOC
        SW -.->|"高价值跨场景伏笔建议"| VOC
        VOC --> TRACK1
        VOC --> TRACK2
        VOC --> TRACK3
        TRACK1 <--> LEDGER
        TRACK2 <--> LEDGER
        TRACK3 <--> LEDGER
        LEDGER -.->|"作者拍板修订后增量复审"| PROV
    end
```

### 核心设计哲学：五条硬工程防线

1. **出身即权限（Provenance Discipline）**：镜头与旁白记为 `Fact`；角色台词、回忆与转述一律记为 `Claim` 并自动挂载可被攻击的诚实前提 `P_honest_<id>`；AI 派生的灵感与修复方案一律标为 `Candidate` / `Hyp`（`status: "pending"`），**未经作者口头确认或在画布点击“拍板转正”，绝不静默升格为既定事实**。
2. **绝不替原文圆谎（Explicit `Gap`）**：反抓已有小说或剧本时，每条事实必须附带原文出处 `source_ref`；遇到因果跳步或未交代的道具来源，禁止模型脑补，强制生成显式 `Gap` 节点并将其推上焦点队列。
3. **直观标注 + 数学严谨分离**：作者与 AI 只需画直觉的 8 种语义边（`supports` / `attacks` / `contradicts` / `requires` / `undermines` / `learns` / `foreshadows` / `answers`），由 `engine/story_audit.py` 在底层自动构造 `not_<id>` 与 `P_honest_<claim>` 辅助节点，等价归约进 **Dung (1995) 纯攻击图**求解最小不动点（Grounded）与所有极大自洽解释分支（Preferred）。
4. **多路径并集溯源与红鲱鱼保护**：修复了多条规则推导同一结论时的前序覆盖缺陷（严格采用**集合并集**维护溯源），同时将“有意误导的烟雾弹（`red_herring`）”与“长篇远期伏笔（`cold_backup`）”从孤岛警报中独立分流，保护商业与长篇创作自由。
5. **资源理性焦点交互（VOC Max-Heap）**：所有 14 类审计告警按危害度从 `0.98`（信息差穿帮）到 `0.45`（跨场景桥接灵感）进入最大堆；每轮仅引导创作者处理 **Top 1–3** 项，并提供 **2–3 个具体选项 +“其他”**，彻底消除审稿信息过载。

---

## 二、学术文献与经典叙事学理论映射

系统每一个计算模块均有**经核实的学术论文（附 DOI）**与**经典叙事学/剧作法/推理公平原则**作为理论锚点（完整 23 篇学术文献 + 8 部经典著作清单与工程边界说明见 [`references/corpora/literature_foundations.md`](references/corpora/literature_foundations.md)）：

| 流水线模块 | 核心学术文献（已核实 DOI） | 经典叙事学 / 剧作法呼应 | 在 Story Logic Studio 中的精确落地 |
| :--- | :--- | :--- | :--- |
| **双源出身分级** | Kintsch (1988), *Psychol. Rev.*（建构-整合 CI 模型） | Gérard Genette (1972/1980)《叙事话语》聚焦理论 | `Fact`（外聚焦硬镜头）vs `Claim` + `P_honest`（角色主观口供）vs `pending` 态 `Candidate`/`Hyp` |
| **跨场景共性桥接** | Swanson (1986), *Perspect. Biol. Med.*（ABC 知识发现）；Kounios & Beeman (2014), *Annu. Rev. Psychol.* | Blake Snyder (2005)《救猫咪》A/B 故事线交汇 | `anchors` 倒排索引扫描跨场次无连边却共享锚点 B 的节点对，生成 `BRIDGE_OPPORTUNITY` |
| **5 槽位场景与信息差** | Johnson-Laird (2010), *PNAS*（心理模型）；van Ditmarsch et al. (2007), *Dynamic Epistemic Logic*；Baldassano et al. (2017), *Neuron* | Ronald Knox (1929) 诺克斯十诫第 1/8 诫（公平视野与秘密线索约束） | `Scene.slots.{who, when, where, what, epistemic}` 顺时演化，捕获 `EPISTEMIC_LEAK` (0.98) 与 `SPATIOTEMPORAL_CONFLICT` (0.94) |
| **三类疑问驱动 (`Q`)** | Graesser et al. (1994), *Psychol. Rev.*；Graesser & McMahen (1993), *J. Educ. Psychol.*；Loewenstein (1994), *Psychol. Bull.*；Coenen et al. (2019), *PBR* | Syd Field (1979) 三幕情节点；Robert McKee (1997)《故事》激励事件与鸿沟 | `Q_goal`（主线靶心）、`Q_conflict`（冲突异常）、`Q_tiebreak`（平局破局）驱动门 B 假设与断章悬念 |
| **第 1 筛：纯攻击图** | Dung (1995), *Artificial Intelligence*（抽象论证不动点）；Yeshurun et al. (2017), *Psychol. Sci.* | John Dickson Carr (1935)《三口棺材》密室范式与多重解释切换 | 自动归约 8 类边求解 Grounded/Preferred，抓出 `HARD_CONFLICT`、`CASCADE_FAILURE` 与多解平局 |
| **第 2 筛：孤岛与伏笔** | Graesser et al. (1994) 全局连贯约束 | **契诃夫之枪**（Anton Chekhov 1889 年致 Lazarev 书信） | 以 `Q` 为根做图可达性与并集溯源，抓 `UNPAID_FORESHADOW` (0.68) 与 `ISLAND` (0.55)，豁免 `red_herring`/`cold_backup` |
| **第 3 筛：合理性与灵敏度** | Poole (1993), *AI*（概率溯因）；Kschischang et al. (2001), *IEEE Trans. IT*（因子图）；Koster-Hale & Saxe (2013), *Neuron*；Devaine et al. (2014), *PLOS CB* | S. S. Van Dine (1928) 推理二十法则；McKee 反派等价原则 | 拦截 `DEUS_EX_MACHINA_RISK` (0.80) 与 `OOC_RISK` (0.79)；`factor_model` 留一法 `ΔlogOdds` 抓 `REDUNDANT_CLUE` (0.58) |
| **焦点队列与认知画布** | Russell & Wefald (1991), *AI*（元推理 VOC）；Callaway et al. (2022), *Nat. Hum. Behav.*；Park et al. (2020), *Neuron*（认知地图） | — | Max-Heap Top-K 焦点调度防过载 + ComfyUI 二维空间节点画布外化长篇结构记忆 |

---

## 三、全行业叙事语料库与双智能体对抗审稿

脱离真实创作生态的审计工具容易沦为纸上谈兵。Story Logic Studio 在 `references/corpora/` 中内置了 4 份高密度实战语料与理论库，Agent 按体裁**按需加载（Progressive Disclosure）**，兼顾上下文精简与行业深度：

| 语料 / 协议文件 | 适用场景 | 核心内容亮点 |
| :--- | :--- | :--- |
| **[`webnovel_patterns.md`](references/corpora/webnovel_patterns.md)** | 网文连载（起点/番茄/晋江） | 黄金三章 4 类开篇钩子、5 步爽点循环与 4 种断章卡点；玄幻战力通胀、系统流吃书、无限流/规则怪谈矛盾、古言权谋降智、悬疑烂尾 5 大高频雷区对照；Swanson 长篇伏笔回收与 `cold_backup` 盘活技法 |
| **[`screenplay_and_shortdrama.md`](references/corpora/screenplay_and_shortdrama.md)** | 电影/剧集 · 爆款竖屏短剧 · 剧本杀 | 三幕结构与《救猫咪》15 节拍账本映射、`INT./EXT.` 动作=`Fact` / 台词=`Claim` 天然映射；**60–100 集竖屏短剧工业结构**（3 秒黄金钩子、60–120 秒节拍、第 10–15 集付费墙卡点、战神/掉马/重生/先婚后爱 6 大爆款模板）；剧本杀多视角信息差矩阵与 6 类穿帮案例库 |
| **[`mystery_tricks_and_reversals.md`](references/corpora/mystery_tricks_and_reversals.md)** | 本格/变格推理 · 悬疑反转 · 软科幻 | 完整整合升级自 `trick-designer-skill`：6 大不可能分类 + 卡尔 7 大密室范式、21 部核验后的 8 分+经典参考作品、物理/心理诡计模板、5 类多重反转与反思维定式清单、5 维随机创新元素矩阵 |
| **[`adversarial-review.md`](references/adversarial-review.md)** | **Mode 4 · 双智能体对抗审稿** | 继承升级 `trick-designer-skill` 的**设计者（Designer）vs. 侦探（Detective）**严格信息隔离对抗闭环：**Mode A（找茬质疑）**从 6 维度连环拷问修复漏洞 + **Mode B（不看底牌的盲推验证）**独立推导 2–3 套竞争解法检验反转公平性与多解平局 + **5 维 50 分量化评分卡**（创新性/逻辑性/公平性/可行性/反转度） |

---

## 四、ComfyUI 风格可视化剧情画布（Track 3 WebUI）

只需一条命令即可在本地启动零依赖可视化剧情工作台，无需安装 Node.js 或任何前端构建链：

```powershell
uv run python webui/server.py --port 8765 [--host 127.0.0.1] [--open]
```

### 核心画布与三栏创作工作台（零功能删减）
- **左栏双模式：`📦 节点库` ↔ `✍️ 边写边画` 实时长图写作台（以图代文极省 Token）**：
  - 传统 AI 写长篇每次都要把前文几万字重新喂给大模型，又贵又容易遗忘吃书；在 **`✍️ 边写边画`** 中，AI **不再重读大段上文，只读取当前画布上的紧凑节点图谱（实测比 5 万字前文节省 85%–98% 上下文 Token！）+ 你刚写完的这一段**，增量向右长出新节点与连线（100% 保留已有布局不乱跳），并立刻触发实时审计提醒新引入的冲突或穿帮！
  - 同时支持 **🤖 智能 LLM 增量抽（已配 Key）**、**⚡ 本地即时快抽（零 Key 离线可用）** 与 **📋 复制省 Token 提示词**；提供 **`▶ 试玩：逐段写故事看图生长（免 Key）`** 一键体验、**`自动换段同步`**（空行自动触发）、`Ctrl+Enter` 快捷生成、可点击聚光定位的 **`已同步段落流` (`P01..Pn`)** 与 **`⬇ 导出全文`**。
- **右栏常驻三标签：`✦ AI 助手` | `⚙ 属性检查` | `🛡 逻辑体检`**：
  - **常驻侧边 `✦ AI 助手`（永不遮挡画布）**：顶部实时显示 **`⚡ 仅传 X/Y 节点`** 省 Token 预算胶囊，支持勾选 **`仅传选中/聚焦节点（极省模式）`** 与展开 **`👁 查看发给 AI 的紧凑图谱`**；内置 5 个场景化快捷筹码（`构思下一段（门 A）` / `修最高优穿帮` / `回收未收伏笔` / `侦探挑刺 (Mode 4)` / `整篇反抓`）；AI 回复若含剧情补丁，泡泡内直接附带 **`➕ 一键添加到画布（待审态）`** 按钮！无 API Key 时同样支持离线图谱问答、一键复制省 Token 提示词与粘贴外部 AI 返回 JSON 上画布；密钥仅存于本机浏览器 `localStorage` 并通过本地无 CORS 代理 `/api/llm/proxy` 转发，服务端绝不落盘。
- **顶部 `📚 模版库`：好文章架构拆解 → 保存模版 → 下次一键套入（Blueprint Library）**：
  - **Tab 2 · `🧬 好文章拆解并存模版`**：粘贴任何优秀小说章节/爆款短剧脚本（支持 AI 拆解、**`⚡ 离线即时拆解并存模版（免 Key）`** 或复制拆书提示词），或点击 **`📐 将当前画布脱敏存为模版`**，引擎基于**实体不变性（Entity Invariance）**自动把具体人名、地点与核心道具抽象为 `{{ROLE_1}}` / `{{LOC_1}}` / `{{PROP_1}}` 槽位，保留 100% 因果与信息差拓扑存入 `assets/blueprints/`；
  - **Tab 1 · `✨ 模版库与一键套入`**：内置 3 套精选爆款骨架 + 你的全部自定义保存模版；下次创作只需填入新故事标题、角色/地点/道具槽位，点 **`✨ 套入模版生成画布`**（或可选让 AI 按新题材改写剧情），瞬间生成完整逻辑骨架并衔接 **`✍️ 边写边画`** 开写！
- **零门槛引导 + 明暗双主题专业 ComfyUI 画布体验**：
  - **画廊明色 / 曜石暗色双主题一键切换（Light / Dark Studio Theme）**：点击顶部 **`☀️ 明色` / `🌙 暗色`** 瞬间在极简暖雪花石画廊明色（`#f5f6f8`）与曜石暗色（`#0f1117`）间无闪烁切换并自动持久化至 `localStorage`（`sls_theme`），同步重绘全部 9 类节点配色、8 类 SVG 语义连线/琥珀金桥接标签、Focus Spotlight 聚光暗淡层与 `<canvas>` 实时小地图，兼顾日间码字清爽护眼与夜间沉浸审稿；
  - 首次打开自动展示**欢迎启动器**（30 秒互动教学 / 边写边画 / 模版库 / 3 卡片空白起步 / 3 大体裁大案），内置 **6 步聚光灯互动教学**（顶部 **`🎓 引导`** 随时重开）、3 步工作流提示条、一页速查 **`📖 图例`** 弹窗与归类清爽的 **`📁 文件 / 导出 ▾`** 菜单；
  - 即使左右两栏（`✍️ 边写边画` + `✦ AI 助手`）同时展开，中栏无限画布依然宽敞无重叠（适配 `1280×800` 及 `1440×900` 桌面屏幕）；支持 **9 类彩色节点**（`Scene` 5 槽位场景卡 + `Fact`/`Claim`/`Rule`/`Foreshadow`/`Question`/`Candidate`/`Hyp`/`Gap` + 节点/检查器**一键“✓ 拍板转正”**）、**8 类彩色语义贝塞尔连线**（拖端口连线支持快捷选边类型）、双击/右键/`Shift+A` 模糊搜索、**⚡ 排布**、撤销/重做（`Ctrl+Z`/`Ctrl+Y`）与实时 **Minimap**；
  - **大白话逻辑体检雷达 + Focus Spotlight 聚光模式**：4 大可折叠手风琴（附 `?` 大白话悬停解释）——**待修复问题清单**（`plain_category` + `why_it_matters` + 离线 **`💡 参考修复方案`**，点击自动缩放并暗淡无关节点，支持 `[显示全部]` 一键恢复）、**多套自洽解释切换（Dung 不动点）**、**伏笔联动灵感推荐（Swanson 金线 + 一键采纳）**与**关键线索含金量检验（FactorGraph `ΔlogOdds` 条形图）**。

---

## 五、MCP Server 快速接入（Track 2 · 零依赖全平台直连）

[`mcp_server/server.py`](mcp_server/README.md) 实现了完整的标准 **Model Context Protocol（JSON-RPC 2.0 over `stdio`）**，**100% Python 标准库、零第三方依赖**，同时兼容 NDJSON 与 `Content-Length` 帧格式，原生 UTF-8 二进制读写（Windows 中文零乱码）。接入后，任意 Agent 平台可直接调用 **12 个 Tools**（逻辑审计、极省 Token 图谱上下文、边写边长图增量同步、Swanson 桥接、大纲/报告导出、模版拆解/套入、语料按需读取）、**15+ 静态/动态 Resources** 与 **5 套工作流 Prompts**（完整参数表见 [`mcp_server/README.md`](mcp_server/README.md)）。

### 各大平台一键配置（将 `<PATH_TO_REPO>` 替换为本地绝对路径）

- **Antigravity** (`~/.gemini/antigravity/mcp_config.json`) / **Claude Desktop** (`claude_desktop_config.json`) / **Cursor** (`.cursor/mcp.json`) / **Windsurf** (`~/.codeium/windsurf/mcp_config.json`)：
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
- **一键端到端自测**（验证 `initialize`、12 个 Tools、Resources 与 Prompts）：
  ```powershell
  uv run python mcp_server/test_mcp.py
  ```

---

## 六、快速开始（Quick Start）

### 方式 1：作为 AI Agent Skill 安装使用（Track 1）

本仓库根目录即是一个标准的跨平台 Agent Skill 包（含 `SKILL.md`、`references/`、`engine/`、`assets/`）。将整个 `story-logic-studio` 目录复制到你所用平台的 Skills 目录即可自动激活：

- **Antigravity**：`~/.gemini/antigravity/skills/story-logic-studio`（或工作区 `.agents/skills/story-logic-studio`）
- **Claude Code / Codex / OpenClaw**：各自对应的 `skills/story-logic-studio` 目录

**常用自然语言唤醒示例**：
- *Mode 1 从零搭建*：“帮我从零构思一部 80 集竖屏复仇短剧大纲，不要脑补，一步步问我确认并生成账本。”
- *Mode 2 原文反抓*：“把我发来的这三章小说反抓成逆向大纲和 `story_ledger.json`，把原文没写清的地方标成 Gap。”
- *Mode 3 逻辑审核*：“用引擎审计一下这份 `story_ledger.json`，按优先级带我逐个修掉信息差穿帮和未回收伏笔。”
- *Mode 4 对抗压测*：“用设计者 vs 侦探模式压测我这个暴风雪山庄密室诡计，跑完找茬和盲推并给 50 分评分。”

### 方式 2：一条命令启动可视化剧情画布（Track 3）

```powershell
# 进入项目根目录（需 Python 3.10+；Windows 推荐使用 uv run python，Linux/macOS 可用 python3）
uv run python webui/server.py --port 8765 --open
```

打开 `http://127.0.0.1:8765` 后，默认载入新手入门演示，并在顶部下拉栏或欢迎启动器一键切换 **4 套内置中文范例账本**：
0. **`example_quickstart_tutorial.json`**（《入门演示：管家鞋底红泥》· 30 秒互动教学推荐）：仅 2 场戏 / 7 个节点，一眼看清信息差穿帮、证词 `P_honest` 戳穿、`Candidate` 拍板转正、未回收银纽扣伏笔、Swanson 桥接与 4 变量因子图；
1. **`example_mystery_novel.json`**（《雪夜钟楼密室案》· 推理剧本）：含 `P_honest` 证词戳穿、1 处故意埋设的 `EPISTEMIC_LEAK`、双凶器 2 个 `Preferred` 不动点分支、红鲱鱼 vs 遗忘伏笔，以及完整的 `factor_model` 留一法 `ΔlogOdds` 分析；
2. **`example_short_drama.json`**（《真千金归来：百亿婚约反杀（前10集）》· 爆款竖屏短剧）：含男主同时间现身两地的 `SPATIOTEMPORAL_CONFLICT`、海外原稿 `LOGIC_GAP` + `CASCADE_FAILURE`、机械降神 U 盘预警、人物 OOC 预警与未回收玉佩伏笔；
3. **`example_webnovel_arc.json`**（《午夜渡鸦事务所：青灰站台卷》· 规则怪谈网文）：含第 28 章违背第 2 章金手指铁律的 `HARD_CONFLICT` 吃书事故、2 个 `cold_backup` 长篇冷备份、2 个待选 `Hyp` 卷末分支与遗忘铜哨伏笔。

同时在顶部 **`📚 模版库`**（`assets/blueprints/`）中预置了 **3 套开箱即用的实体脱敏创作骨架**（随时支持继续拆解好文章保存到同一目录）：
- `bp_mystery_alibi_reversal.json`：经典密室与不在场证明戳穿骨架（4 场 / 9 节点）
- `bp_short_drama_10ep_hook.json`：爆款竖屏短剧前 10 集掉马反杀与付费卡点骨架（4 场 / 8 节点）
- `bp_webnovel_golden3_rules.json`：网文黄金三章与规则怪谈铁律反转骨架（4 场 / 10 节点）

### 方式 3：直接运行零依赖 CLI 审计引擎

```powershell
# 校验账本 Schema 与引用完整性
uv run python engine/story_audit.py validate assets/examples/example_mystery_novel.json

# 运行全量 5 数据结构审计（支持 --top-k 与 --json）
uv run python engine/story_audit.py audit assets/examples/example_mystery_novel.json --top-k 5

# 提取极省 Token 的紧凑图谱上下文（支持 --focus 1-hop 聚焦与节省率估算）
uv run python engine/story_audit.py context assets/examples/example_mystery_novel.json --raw-chars 50000
uv run python engine/story_audit.py context assets/examples/example_mystery_novel.json --focus H_wpn_brass,H_wpn_ice --json

# 单独扫描 Swanson ABC 跨场景共性桥接
uv run python engine/story_audit.py bridges assets/examples/example_short_drama.json --limit 10

# 好文章/账本脱敏拆解为可复用骨架模版 & 填空槽位一键套入生成新故事
uv run python engine/story_audit.py blueprint-extract assets/examples/example_mystery_novel.json --name "经典密室反转骨架" --source "雪夜钟楼密室案" --out my_mystery_bp.json
uv run python engine/story_audit.py blueprint-apply assets/blueprints/bp_mystery_alibi_reversal.json --title "雾岛灯塔密室案" --bind ROLE_1=林雾 --bind LOC_1=旧灯塔 --out new_story.json

# 一键导出 Markdown 逆向大纲与完整逻辑审计报告
uv run python engine/story_audit.py outline assets/examples/example_webnovel_arc.json --out outline.md
uv run python engine/story_audit.py report assets/examples/example_webnovel_arc.json --top-k 10 --out report.md
```

---

## 七、真实 CLI 审计输出示例

运行 `uv run python engine/story_audit.py audit assets/examples/example_mystery_novel.json --top-k 5` 的实测输出：

```text
=== Story Logic Studio Audit: 雪夜钟楼密室案 (mystery_script) ===
Stats: nodes=19 edges=14 scenes=5 | epistemic_leaks=1 hard_conflicts=0 spatiotemporal=0 cascade=0 preferred_exts=2 unpaid_fs=1 islands=0 deus=0 bridges=10

--- Top-5 Priority Focus Queue (Max-Heap) ---
1. [0.98][EPISTEMIC_LEAK] 信息差穿帮：林深(char_lin) 提前知晓 F08「钟楼蓝图证实壁炉旋转暗门」
   诊断: 在场景 [sc_02: 反锁书房的密室死局]（order=2），角色 林深(char_lin) 的言行/推理要求其已知 F08「钟楼蓝图证实壁炉旋转暗门」（原因：【故意埋设的穿帮】初勘书房时林深竟直接断言壁炉后必有通往地下机房的旋转暗门），但该角色直到更晚的场景 [sc_04: 地下机房蓝图与暗门机油]（order=4.0）才获知此信息！
   反问: 在 sc_02 之前，林深(char_lin) 究竟是如何得知 F08「钟楼蓝图证实壁炉旋转暗门」 的？
2. [0.78][MULTI_INTERPRETATION_TIEBREAK] 多不动点僵局：存在 2 套自洽解释
   诊断: 存在 2 个势均力敌的 Preferred 自洽解释分支（未决节点: H_wpn_brass, H_wpn_ice）。 自洽解释分支 #1: 包含 H_wpn_brass；自洽解释分支 #2: 包含 H_wpn_ice
   反问: 当前已有证据无法在竞争假说间一锤定音，你是否需要新增破局铁证？
3. [0.68][UNPAID_FORESHADOW] 伏笔未回收：FS02 刻字“1998”古董黄铜怀表
   诊断: 伏笔节点 [FS02: 刻字“1998”古董黄铜怀表] 既未连入核心悬念/冲突主链，也无任何回收指向（契诃夫之枪遗忘风险）。
   反问: 早期埋下的伏笔 FS02 尚未击发，你准备怎么处理这把契诃夫之枪？
4. [0.62][PENDING_APPROVAL] 待拍板节点：Cand_entered 沈砚于 20:35 经暗门潜入书房
   诊断: 候选/假设节点 [Cand_entered: 沈砚于 20:35 经暗门潜入书房] 当前处于 pending 待审状态（Grounded=IN），需作者拍板转正或驳回。
   反问: 候选/假设节点 Cand_entered（Candidate）是否由你拍板转正写入正式设定？
5. [0.58][REDUNDANT_CLUE] 低敏冗余线索：obs_pine_branch（|ΔlogOdds|=0.0）
   诊断: 线索 [obs_pine_branch: RH01 窗外折断松枝（烟雾弹/条件独立）] 对所有目标的留一法最大 |ΔlogOdds| = 0.0000 < 0.05，存在条件独立（d-分离）或冗余“假关键线索”风险。
   反问: 线索 obs_pine_branch 在概率因子图中对目标结论几乎无边际影响，是否需要重构其因果路径？

--- FactorGraph Posteriors ---
  P(culprit_shen=1 | evidence) = 0.9789
  P(shen_honest=1 | evidence) = 0.0938
  P(used_secret_door=1 | evidence) = 0.9996
  Redundant clues (|ΔlogOdds|<0.05): ['obs_pine_branch']
```

---

## 八、项目目录结构（Project Directory Tree）

```text
story-logic-studio/
├── SKILL.md                                     # Track 1 · 跨平台 AI Agent Skill 入口（渐进披露路由）
├── README.md                                    # 项目总览、架构流程图、MCP 接入、理论映射与快速开始
├── LICENSE                                      # MIT 开源协议
├── .gitignore                                   # Git 忽略规则（排除 node_modules / 缓存，保留成品宣传片）
├── engine/
│   ├── __init__.py                              # 引擎包导出
│   └── story_audit.py                           # 零依赖 Python 3.10+ 五数据结构核心审计引擎、增量合并、模版与 CLI
├── mcp_server/
│   ├── __init__.py                              # Track 2 · MCP Server 包入口
│   ├── server.py                                # 零依赖标准 MCP JSON-RPC 2.0 stdio 服务端（12 Tools / 15+ Resources / 5 Prompts）
│   ├── README.md                                # Antigravity / Claude / Cursor / Windsurf / Codex 接入指南与契约文档
│   └── test_mcp.py                              # 全协议子进程端到端自动化测试套件
├── webui/
│   ├── server.py                                # Track 3 · 零依赖本地 WebUI 与审计/模版/LLM 代理服务端
│   ├── index.html                               # ComfyUI 风格明暗双主题剧情逻辑画布壳层
│   ├── styles.css                               # Gallery Light / Obsidian Dark 双主题与节点/检查器样式
│   ├── canvas.js                                # 无限画布、贝塞尔连线、模糊搜索、自动排布与小地图
│   ├── llm_client.js                            # 可选 OpenAI 兼容反抓/门A派生客户端（含离线提示词复制）
│   └── app.js                                   # 状态管理、撤销重做、审计雷达叠层、边写边画与模版库交互
├── references/
│   ├── ledger-schema.md                         # story_ledger.json v2.0 完整字段与接口规范
│   ├── audit-rules.md                           # 三道筛判据、Dung 归约表与多选项焦点修复指南
│   ├── extraction-guide.md                      # Mode 2 原文反抓 Map-Reduce 协议与反脑补五铁律
│   ├── adversarial-review.md                    # Mode 4 双智能体（设计者 vs 侦探）对抗审稿与 50 分评分卡
│   └── corpora/
│       ├── literature_foundations.md            # 23 篇核实学术文献（含 DOI）+ 8 部叙事剧作经典理论映射
│       ├── mystery_tricks_and_reversals.md      # 推理六大不可能分类、21 部经典作品、物理/心理诡计与反转库
│       ├── webnovel_patterns.md                 # 网文黄金三章、爽点循环、5 大题材雷区与伏笔回收技法
│       └── screenplay_and_shortdrama.md         # 影视三幕/15 节拍、60–100 集竖屏短剧结构与剧本杀信息差库
├── promo/                                       # Remotion 4 发布会级中文介绍动画工程与 112-BPM 立体声配乐脚本
└── assets/
    ├── story_ledger.template.json               # 空白 story_ledger.json v2.0 起始模板
    ├── reverse_outline.template.md              # 标准化逆向大纲 Markdown 模板
    ├── audit_report.template.md                 # 标准化逻辑审计报告 Markdown 模板
    ├── showcase/
    │   ├── story_logic_studio_keynote.mp4       # 1920×1080 86s 极简苹果风中文发布会动画（H.264 + AAC）
    │   └── keynote_poster.png                   # 1920×1080 明暗双主题极简发布会封面海报
    ├── blueprints/
    │   ├── bp_mystery_alibi_reversal.json       # 内置骨架 1：经典密室与不在场证明戳穿骨架
    │   ├── bp_short_drama_10ep_hook.json        # 内置骨架 2：爆款竖屏短剧前 10 集掉马反杀骨架
    │   └── bp_webnovel_golden3_rules.json       # 内置骨架 3：网文黄金三章与规则怪谈铁律反转骨架
    └── examples/
        ├── example_quickstart_tutorial.json     # 入门演示：管家鞋底红泥（2 场 7 节点教学范例）
        ├── example_mystery_novel.json           # 范例 1：雪夜钟楼密室案（推理剧本 + FactorGraph）
        ├── example_short_drama.json             # 范例 2：真千金归来：百亿婚约反杀（竖屏短剧前 10 集）
        └── example_webnovel_arc.json            # 范例 3：午夜渡鸦事务所：青灰站台卷（规则怪谈网文）
```
