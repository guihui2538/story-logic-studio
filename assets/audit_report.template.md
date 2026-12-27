# 《{{title}}》全流程故事逻辑审计报告

> **体裁**：`{{meta.format}}`｜**题材**：{{meta.genre}}｜**账本 Schema**：v{{schema_version}}  
> **总览统计**：角色 `{{stats.characters_count}}` ｜场景 `{{stats.scenes_count}}` ｜节点 `{{stats.nodes_count}}` ｜连边 `{{stats.edges_count}}` ｜检出问题 `{{stats.total_issues_count}}`（致命 `{{stats.critical_issues_count}}`）

---

## 1. 体检总览仪表盘（Executive Summary）

| 审计维度 | 检出数量 | 健康评级 | 核心说明 |
| :--- | :---: | :---: | :--- |
| **信息差穿帮 (`EPISTEMIC_LEAK`)** | `{{stats.epistemic_leaks_count}}` | {{status}} | 角色在合法获知前依赖了某信息（优先级 0.98） |
| **硬冲突 / 设定吃书 (`HARD_CONFLICT`)** | `{{stats.hard_conflicts_count}}` | {{status}} | 锁定事实或规则冲突 / 在 Dung 图中被击倒为 `OUT`（0.95） |
| **时空分身冲突 (`SPATIOTEMPORAL_CONFLICT`)** | `{{stats.spatiotemporal_conflicts_count}}` | {{status}} | 同角色同 `when` 现身于不同 `where`（0.94） |
| **前提级联坍塌 (`CASCADE_FAILURE`)** | `{{stats.cascade_failures_count}}` | {{status}} | `requires` 必要前提失效或指向未解 `Gap`（0.90） |
| **文本逻辑缺口 (`LOGIC_GAP`)** | `{{stats.logic_gaps_count}}` | {{status}} | 原文反抓标记的显式因果跳步/黑箱（0.85） |
| **机械降神 / OOC 预警 (`DEUS_EX_MACHINA_RISK` / `OOC_RISK`)** | `{{stats.deus_ex_machina_count}}` / `{{stats.ooc_risks_count}}` | {{status}} | 高巧合未埋线假设（0.80）或角色违背核心动机（0.79） |
| **Preferred 解释分支数 (`MULTI_INTERPRETATION_TIEBREAK`)** | `{{stats.preferred_extensions_count}}` | {{status}} | `>= 2` 表示存在多个势均力敌的 Preferred 自洽分支（0.78） |
| **未回收伏笔 / 死水孤岛 (`UNPAID_FORESHADOW` / `ISLAND`)** | `{{stats.unpaid_foreshadows_count}}` / `{{stats.orphan_islands_count}}` | {{status}} | 已单独剔除红鲱鱼 `{{stats.red_herrings_count}}` 与冷备份 `{{stats.cold_backups_count}}` |
| **待拍板候选项 (`PENDING_APPROVAL`)** | `{{stats.pending_nodes_count}}` | {{status}} | 门 A/B 生成的 `Candidate` / `Hyp` 待作者确认（0.62） |
| **Swanson 共性桥接机会 (`BRIDGE_OPPORTUNITY`)** | `{{stats.bridges_count}}` | 💡 灵感 | 跨场景共享锚点但尚未连线的高潜伏笔对（0.45） |

---

## 2. Top-K 优先级焦点修复队列（Max-Heap Focus Queue）

> **处理建议**：每轮仅优先处理排名前 1–3 位的高危项，选定修复方案后重跑审计验证闭环。

### #{{rank}} · `[{{issue.category_label}}]` {{issue.title}}（`{{issue.type}}` · 优先级：`{{issue.priority}}` · 严重度：`{{issue.severity}}`）
- **定位**：节点 `{{issue.node_ids}}` ｜场景 `{{issue.scene_ids}}`
- **诊断详情**：{{issue.message}}
- **焦点反问**：{{issue.question}}
- **建议选项**：
  1. {{option_1}}
  2. {{option_2}}
  3. 其他（按作者意图自定义修复）

---

## 3. 第一道筛：Dung 纯攻击图不动点分析（Grounded & Preferred）

- **Grounded 铁板底座（唯一最小不动点）**：
  - `IN`（稳固成立）：`{{grounded.in}}`
  - `OUT`（被有效反驳/证词失效）：`{{grounded.out}}`
  - `UNDECIDED`（未决僵局，需破局证据）：`{{grounded.undecided}}`
- **Preferred 自洽解释分支（共 `{{preferred_count}}` 个）**：
  - **分支 #1**：保留 `{{ext1.in}}` ｜ 淘汰 `{{ext1.out}}`
  - **分支 #2**：保留 `{{ext2.in}}` ｜ 淘汰 `{{ext2.out}}`

---

## 4. 5 槽位时空与信息差明细（Epistemic & Spatiotemporal）

### 4.1 信息差穿帮清单
| 场景 ID | 时间 (`when`) | 角色 | 越界动用信息 (`info_id`) | 行动理由 (`reason`) | 实际获知节点（如有） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `{{leak.scene_id}}` | {{leak.when}} | {{leak.character}} | `{{leak.info_id}}` | {{leak.reason}} | {{leak.learned_later_at}} |

### 4.2 时空冲突清单
| 角色 (`who`) | 冲突时间 (`when`) | 冲突场景与地点 |
| :--- | :--- | :--- |
| {{st.character}} | {{st.when}} | `{{st.scene_a}}`（{{st.where_a}}） vs. `{{st.scene_b}}`（{{st.where_b}}） |

---

## 5. 第二道筛：伏笔回收、孤岛分流与承重墙节点（Sieve 2）

- **待回收伏笔（`UNPAID_FORESHADOW`）**：`{{sieve2.unpaid_foreshadows}}`
- **孤岛节点（`ISLAND`）**：`{{sieve2.orphans}}`
- **有意红鲱鱼（`red_herring`，免告警）**：`{{sieve2.red_herrings}}`
- **长篇冷备份（`cold_backup`，可随时借 Swanson 桥接盘活）**：`{{sieve2.cold_backups}}`
- **Top-5 高杠杆承重墙节点（Keystone Leverage）**：
  | 节点 ID | 标题 | 连通度 / 下游波及数 | 修改风险提示 |
  | :--- | :--- | :---: | :--- |
  | `{{ks.id}}` | {{ks.title}} | {{ks.leverage}} | 修改需复检下游依赖链 |

---

## 6. 第三道筛：合理性预警与因子图灵敏度（Sieve 3 & FactorGraph）

### 6.1 机械降神与 OOC 风险
| 节点 ID | 风险类型 | 未埋线假设数 | 巧合级别 | OOC 标记 | 备注 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `{{s3.id}}` | `{{s3.code}}` | {{s3.unseeded_assumptions}} | `{{s3.coincidence_level}}` | `{{s3.ooc_risk}}` | {{s3.note}} |

### 6.2 因子图（FactorGraph）后验与留一法灵敏度（可选模块）
- **目标命题后验概率**：`P({{target}} = True | Evidence) = {{posterior}}`
- **单线索留一法边际影响（按 `|ΔlogOdds|` 降序）**：

| 线索变量 | 说明 | 保留时概率 (`p_with`) | 移除后概率 (`p_without`) | `ΔP` | `ΔlogOdds` | 判定 (`impact_level`) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `{{row.clue}}` | {{row.label}} | `{{row.p_with}}` | `{{row.p_without}}` | `{{row.delta_p}}` | **`{{row.delta_log_odds}}`** | `{{row.impact_level}}`（`< 0.05` 触发 `REDUNDANT_CLUE`） |

---

## 7. Swanson ABC 跨场景共性桥接雷达（Top 候选）

> 以下跨场景节点目前尚未连线，但共享高价值实体或主题锚点 `B`，极适合用来**回收旧伏笔、制造回调爽点或加强反转公平性**：

| 排名 | 源节点 A（场次） | 共享锚点 B | 目标节点 C（场次） | 桥接评分 | 创作启发建议 |
| :-: | :--- | :--- | :--- | :---: | :--- |
| 1 | `{{b.a}}`（{{b.scene_a}}） | `{{b.shared_anchors}}` | `{{b.c}}`（{{b.scene_c}}） | `{{b.score}}` | 考虑建立 `foreshadows` 或 `supports` 联结 |
