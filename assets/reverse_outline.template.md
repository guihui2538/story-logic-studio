# 《{{title}}》逆向大纲与逻辑账本总览

> **作品体裁**：`{{format}}`（`novel` / `screenplay` / `short_drama` / `mystery_script`）｜**类型**：{{genre}}｜**结构框架**：{{act_structure}}  
> **账本版本**：{{version}}｜**一句话梗概（Logline）**：{{logline}}

---

## 1. 角色档案与初始知情矩阵（Characters & Initial Knowledge）

| 角色 ID | 姓名 | 定位（role） | 核心动机（core_motivation） | 隐藏秘密（secrets） | 开场初始知情（initial_knowledge） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `{{char.id}}` | {{char.name}} | {{char.role}} | {{char.core_motivation}} | {{char.secrets}} | `{{char.initial_knowledge}}` |

---

## 2. 世界观铁律与核心规则（Rules）

| 节点 ID | 规则标题 | 规则内容 | 原文出处（source_ref） | 状态 |
| :--- | :--- | :--- | :--- | :--- |
| `{{rule.id}}` | {{rule.title}} | {{rule.text}} | `{{rule.source_ref}}` | `{{rule.status}}` |

---

## 3. 按故事真实时间轴排列的 5 槽位场景总表（Scene Timeline）

> **说明**：下表按 `Scene.order`（故事内部真实因果时间轴）排序；若原文存在倒叙/插叙，请在“原文场次/章回”列核对叙事呈现顺序。

| 序 | 场景 ID | 原文场次/章回 | 场景标题 | 时间 (`when`) | 地点 (`where`) | 登场人物 (`who`) | 核心事件 (`what`) | 钩子 / 爽点 (`hook_or_payoff`) | 出处 |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| {{scene.order}} | `{{scene.id}}` | {{scene.act_or_chapter}} | {{scene.title}} | {{scene.when}} | {{scene.where}} | {{scene.who}} | {{scene.what}} | {{scene.hook_or_payoff}} | `{{scene.source_ref}}` |

---

## 4. 角色信息差演化表（Epistemic Timeline）

> **用途**：追踪每个场景中谁新获知了信息（`learns`）、谁的行动/台词要求必须先知道某信息（`requires`）、谁刻意隐瞒了什么（`conceals`），直观核查是否存在信息差穿帮（`EPISTEMIC_LEAK`）。

| 场景 ID | 时间 (`when`) | 新获知 (`learns`) | 行动前提需求 (`requires`) | 刻意隐瞒 (`conceals`) |
| :--- | :--- | :--- | :--- | :--- |
| `{{scene.id}}` | {{scene.when}} | {{character}} ← `{{info_id}}`（{{via}}） | {{character}} 需知 `{{info_id}}`（{{reason}}） | {{character}} 隐瞒 `{{info_id}}` |

---

## 5. 核心命题、证词与疑问台账（Facts / Claims / Questions / Gaps）

### 5.1 客观事实与角色证词（`Fact` vs. `Claim`）
| ID | 类型 | 标题 | 内容摘要 | 发言人 / 前提 (`speaker` / `P_honest`) | 所属场景 | 出处 | 状态 |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- | :---: |
| `{{node.id}}` | `{{node.kind}}` | {{node.title}} | {{node.text}} | {{node.speaker}} / `{{node.p_honest_id}}` | `{{node.scene_id}}` | `{{node.source_ref}}` | `{{node.status}}` |

### 5.2 主线靶心与冲突疑问（`Question`）及逻辑缺口（`Gap`）
| ID | 类型 / `q_type` | 问题 / 缺口描述 | 关联场景 | 状态 | 回答 / 修复节点 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `{{q.id}}` | `{{q.kind}}` / `{{q.q_type}}` | {{q.text}} | `{{q.scene_id}}` | `{{q.status}}` | `{{q.answered_by}}` |

---

## 6. 伏笔回收与红鲱鱼矩阵（Foreshadowing & Chekhov's Gun Matrix）

| 伏笔 ID | 内容摘要 | 埋设场景 | 原文出处 | 当前状态 | 回收指向（`foreshadows` 目标） | 审计归类 |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `{{fs.id}}` | {{fs.text}} | `{{fs.scene_id}}` | `{{fs.source_ref}}` | `{{fs.status}}` | `{{fs.payoff_targets}}` | 已回收 / 待回收 / 红鲱鱼 / 冷备份 |

---

## 7. 待作者拍板的候选灵感与假设（Pending `Candidate` & `Hyp`）

> 以下节点均由门 A / 门 B 派生，处于 `pending` 状态，**未经作者确认绝不视为正文事实**：

- [ ] `[{{cand.id}}]`（`{{cand.kind}}`）**{{cand.title}}**：{{cand.text}} —— *拟关联：`{{cand.linked_ids}}`*
