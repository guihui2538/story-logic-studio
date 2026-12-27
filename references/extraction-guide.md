# 原文反抓大纲与账本抽取协议（Mode 2 · Extract）

> 本协议用于将**已有长短篇小说章节、影视标准剧本、爆款竖屏微短剧脚本、剧本杀多视角本**精准反抓为结构化 `story_ledger.json` 账本与逆向大纲（`assets/reverse_outline.template.md`），为后续逻辑体检（Mode 3）与 ComfyUI 可视化画布编辑提供零脑补的数据底座。

---

## 1. 反脑补五条铁律（Anti-Hallucination Discipline）

原文反抓最常见的灾难是 LLM “顺手把作者没写出来的因果自己补圆了”，导致真正的逻辑漏洞被掩盖。抽取时必须严格执行以下五条硬规则：

1. **出处锚定（Mandatory `source_ref`）**：
   - 每一个从原文抽出的 `Scene`、`Fact`、`Claim`、`Rule`、`Foreshadow`，**必须附带精确 `source_ref`**（如 `Ch03#P12`、`Sc08#L15-L21`、`Ep05@00:42`、`甲本-第2幕#P4`）。
   - 找不到原文句子直接支撑的命题，**绝对禁止标为 `Fact`**！
2. **镜头与证词分离（`Fact` vs. `Claim`）**：
   - 全知叙述/客观镜头/剧本动作指示（Action Line）→ **`Fact`**（默认可信，除非后续出现镜头欺骗/伪证攻击）；
   - 角色台词（Dialogue）、信件/日记转述、角色回忆、第一人称主观内心断语 → **`Claim`**，必须填 `speaker`，并在审计时自动挂载隐含诚实前提 `P_honest_<id>`。
3. **缺口显性化（Mark `Gap`, Never Fill Silently）**：
   - 若原文直接跳步（例如前一场角色在审讯室，下一场毫无交代就拿着证物出现在码头；或角色突然说出某个秘密但前文从未展示获取途径），**禁止脑补“他大概中途偷偷拿了”**！
   - 必须显式建一个 `kind: "Gap"`（`status: "open"`）节点并连向相关 `Scene`/`Fact`，让审计引擎把它推上焦点队列交给作者裁决。
4. **未定推论降级（`Candidate` / `Hyp`）**：
   - 抽取器若识别出“原文未明说但高度暗示的隐含联系”（例如某两处细节疑似呼应），只能记为 `kind: "Candidate"` 且 `status: "pending"`，绝不能冒充作者原文事实。
5. **认知边界显式拆解（5-Slot `Epistemic`）**：
   - 每个 `Scene` 都必须核查三类认知事件：
     - `learns`：本场谁通过什么方式（亲眼目睹 / 听谁说 / 捡到证物）新知道了哪个 `info_id`；
     - `requires`：本场谁的台词、质问或行动**前提要求**他此刻必须已经知道某个 `info_id`；
     - `conceals`：本场谁刻意隐瞒或扣留了某个 `info_id`（用于追踪信息差悬念与骗局）。

---

## 2. 按体裁差异化切片与映射规则

| 载体类型 | `meta.format` | 推荐切片粒度（Map 单元） | 原文语法 → 账本映射特化规则 |
| :--- | :--- | :--- | :--- |
| **长篇小说 / 网文** | `novel` | 逐章（或每 2,000–4,000 字按场景转换切片） | 旁白描写 → `Fact`；引号内对话/回忆/传闻 → `Claim`；系统面板/功法境界/副本守则 → `Rule`；段尾悬念/异常物品描写 → `Foreshadow`；章末钩子写入 `Scene.hook_or_payoff` |
| **电影 / 剧集标准剧本** | `screenplay` | 天然按标准场景头 `INT./EXT. 地点 - 日/夜` 切分，每 5–8 场为一个 Map 批次 | **场景头**直接填 `Scene.slots.where` 与 `when`；**动作行（Action）**天然为 `Fact`；**角色台词（Dialogue）与画外音（V.O./O.S.）**天然为 `Claim`；注意“镜头切至某物件特写”往往是 `Foreshadow` |
| **竖屏微短剧（60–100 集）** | `short_drama` | 按集（每 5 集为一个 Map 批次；前 15 集付费墙区必须逐集精抽） | 每集作为一个或多个 `Scene`；**必须抽取前 3 秒黄金钩子与集尾卡点**写入 `hook_or_payoff`；重点盯防“打脸爽点前的身份掉马信息差（`Epistemic`）”与“人物空间瞬移（`SPATIOTEMPORAL_CONFLICT`）” |
| **剧本杀 / 互动叙事** | `mystery_script` | 按“公共线索卡 + 逐角色个人本 × 幕次”切片 | 公共线索卡/案发现场图 → `Fact`；个人本中的私人回忆与私聊内容 → `Claim` 或 `initial_knowledge`；必须把每人每幕新拿到的线索完整记入 `learns`，排查“锁凶逻辑断层”与“边缘人孤岛” |

> 抽取对应体裁前，建议按需查阅 `references/corpora/webnovel_patterns.md` 或 `references/corpora/screenplay_and_shortdrama.md` 获取高频套路与雷区对照表。

---

## 3. Map-Reduce 两阶段长文本抽取流水线

处理超过 5,000 字的小说多章或长剧本时，禁止试图一次性塞入单轮输出（极易遗漏细节和幻觉合并）。严格按 **Map → Reduce → Validate & Audit** 三步执行：

### 阶段 1 · Map（逐块增量抽取）

对每一块文本（Chunk `k`），执行以下抽取动作并输出增量草稿：
1. **角色与设定增量表**：记录本块首次登场的角色（含显露的动机/秘密）与新出现的世界观 `Rule`。
2. **场景卡列表（`Scene`）**：按故事内部时间顺序（`order`）列出每个场景的 5 槽位（`who / when / where / what / epistemic`）。
   - *倒叙/插叙处理*：`act_or_chapter` 记录文本出现位置（如“第 1 章-倒叙”），而 `order` **严格按故事内部发生的真实时间先后排序**（例如倒叙的 3 年前记 `order: 1`，当前案发现场记 `order: 10`），确保信息差与时空检查按真实因果流推进！
3. **原子命题节点列表**：拆分 `Fact`、`Claim`、`Rule`、`Foreshadow`、`Question`、`Gap`，每条附带 `anchors`（`who/when/where/what/theme`）与 `source_ref`。
4. **块内关系边**：标注 `supports` / `attacks` / `contradicts` / `requires` / `undermines` / `learns` / `foreshadows` / `answers`。

### 阶段 2 · Reduce（全局归并与跨块联结）

所有文本块抽取完毕后，执行全局归并生成完整 `story_ledger.json`：
1. **实体消歧与 ID 归一化**：合并同一角色的不同称呼（如“林总 / 林深 / 神秘男声”在身份揭晓前可记别名，归并到同一 `character.id`，并在 `epistemic` 中记录“谁在何时才知道二者是同一人”）。
2. **统一全局时间轴 `order`**：重排跨章插叙、双线并行场景的 `order` 编号，对齐同一时刻（相同 `when`）的并行场景以便检测时空分身。
3. **跨块因果与伏笔缝合**：将前块 `Foreshadow` 连向后块回收场景或 `Fact`（`foreshadows` 边）；将前块 `Question` 连向后块解答（`answers` 边）；**如果前块埋了伏笔而后文全文未再出现，保持无回收边，交给 Sieve 2 审计报警！**
4. **赋予初始画布坐标（可选）**：按场景 `order` 沿 X 轴递增排布 `position: {x, y}`（例如场景间距 `420px`，关联节点沿 Y 轴分层挂在场景下方），导入 WebUI 即可整洁呈现。

### 阶段 3 · 自动校验与首轮体检

保存 `story_ledger.json` 后，立即运行引擎校验与输出：
```powershell
uv run python engine/story_audit.py validate <ledger.json>
uv run python engine/story_audit.py outline <ledger.json> --out reverse_outline.md
uv run python engine/story_audit.py audit <ledger.json> --top-k 5
```
将逆向大纲与 Top-5 首轮逻辑体检结果一起呈交给作者，**不要在未跑审计前直接给主观笼统评价**。

---

## 4. `Epistemic` 信息差抽取微示例（防漏检关键）

以一段常见的短剧/悬疑原文为例：

> **原文（`Ep03#L12-L18`）**：
> 沈念推开书房门，看到桌上的离婚协议签名页已被撕毁（画面特写：碎纸篓里有一截带口红印的半张发票）。
> 此时林泽从楼下走进来，冷笑：“你既然已经看到我和苏瑶在丽思卡尔顿的开房发票，就别装傻了。”

**错误抽取（脑补合并）**：
- 把林泽的话直接标成 `Fact`，默认沈念已经捡起发票看了。

**正确抽取（零脑补，精准暴露潜在信息差）**：
1. `Fact F01`（`source_ref: "Ep03#L12"`）：书房桌上的离婚协议签名页被撕毁。
2. `Foreshadow FS01`（`source_ref: "Ep03#L13"`）：碎纸篓里有一截带口红印的半张发票（镜头特写给观众，原文**未写沈念低头翻看或辨认出酒店名**）。
3. `Claim C01`（`speaker: "林泽"`, `source_ref: "Ep03#L15"`）：林泽声称“沈念已经看到了他和苏瑶在丽思卡尔顿的开房发票”。
4. `Scene S03.epistemic`：
   - `learns`：`[{character: "沈念", info_id: "F01", via: "目睹桌面"}]`（**不给沈念发 `FS01` 酒店详情，除非原文写她翻了碎纸篓！**）
   - `requires`：`[{character: "林泽", info_id: "FS01", reason: "台词直接点出丽思卡尔顿开房发票存在"}]`（若前文未交代林泽为何以为沈念看过，可进一步标 `Gap` 或 `Question(Q_conflict)` 提示作者：是林泽自爆马脚，还是剧本写漏了沈念翻垃圾桶的动作？）

---

## 5. 常见抽取误区速查表

| 常见误区 | 后果 | 正确做法 |
| :--- | :--- | :--- |
| 把角色台词里的控诉/回忆直接记成 `Fact` | 反转或撒谎场景被误判为作者吃书 | 角色开口一律进 `Claim` + `speaker` + `P_honest` |
| 按阅读章序而非真实时间序填 `Scene.order` | 倒叙/回忆杀全线误报 `EPISTEMIC_LEAK` | `order` 按故事内真实时间排，`act_or_chapter` 记叙事章序 |
| 省略 `anchors` 字段 | Swanson ABC 桥接雷达失效，发现不了隐藏伏笔呼应 | 每个关键节点至少填 `who`、`where`、`what` 实体词与 `theme` 抽象词 |
| 发现原文没解释的动机直接帮忙圆上 | 掩盖真正漏洞，作者以为逻辑没问题 | 建 `Gap` 节点标出缺失链条，同时给 2–3 个修复选项留给作者选 |
| 把所有琐碎描写都建成节点 | 账本噪音爆炸，孤岛告警刷屏 | 仅抽取**改变状态、传递信息、建立规则、产生冲突、或具伏笔潜力**的事件节点 |
