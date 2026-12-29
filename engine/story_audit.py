"""
Story Logic Studio — Unified Zero-Dependency Story & Script Audit Engine.

Core 5 computational structures (Python 3.10+ stdlib only):
  1. HashMap (anchor_index)   : Swanson ABC cross-scene anchor bridge discovery
  2. SceneFrame (scenes)      : Johnson-Laird 5-slot epistemic & spatiotemporal auditor
  3. DiGraph (AttackGraph)    : Auto-reduced Dung (1995) pure-attack graph + Grounded/Preferred fixed points
  4. Max-Heap (focus_queue)   : VOC-style priority scheduler producing actionable repair prompts
  5. FactorGraph              : Exact marginal abduction + leave-one-out Delta log-odds clue sensitivity

CLI subcommands:
  validate          <ledger.json> [--json]
  audit             <ledger.json> [--top-k 5] [--json]
  bridges           <ledger.json> [--limit 10] [--json]
  context           <ledger.json> [--focus ID1,ID2] [--raw-chars N] [--json]
  outline           <ledger.json> [--out file.md]
  report            <ledger.json> [--top-k 10] [--out file.md]
  blueprint-extract <ledger.json> --name "..." [--source "..."] [--out bp.json]
  blueprint-apply   <blueprint.json> --title "..." [--bind K=V ...] [--out ledger.json]
"""

from __future__ import annotations

import argparse
import copy
from datetime import datetime, timezone
import hashlib
import heapq
import itertools
import json
import math
import re
import sys
from pathlib import Path
from typing import Any, Callable, Dict, Iterable, List, Optional, Set, Tuple

# ---------------------------------------------------------------------------
# Schema Constants & Priorities
# ---------------------------------------------------------------------------

SCHEMA_VERSION = "2.0"

VALID_FORMATS = {"novel", "screenplay", "short_drama", "mystery_script"}
VALID_NODE_KINDS = {
    "Fact",
    "Claim",
    "Rule",
    "Foreshadow",
    "Question",
    "Candidate",
    "Hyp",
    "Gap",
}
VALID_NODE_STATUSES = {
    "locked",
    "pending",
    "red_herring",
    "cold_backup",
    "resolved",
    "open",
}
VALID_Q_TYPES = {"Q_goal", "Q_conflict", "Q_tiebreak"}
VALID_EDGE_KINDS = {
    "supports",
    "attacks",
    "contradicts",
    "requires",
    "undermines",
    "learns",
    "foreshadows",
    "answers",
}
VALID_COINCIDENCE_LEVELS = {"low", "medium", "high"}

LOGICAL_EDGE_KINDS = {
    "supports",
    "attacks",
    "contradicts",
    "requires",
    "undermines",
    "foreshadows",
    "answers",
}

ISSUE_PRIORITIES: Dict[str, Tuple[float, str, str, str, str]] = {
    "EPISTEMIC_LEAK": (
        0.98,
        "critical",
        "信息差穿帮",
        "角色提前剧透（信息差穿帮）",
        "角色说出了自己当时还不可能知道的信息，读者会立刻出戏觉得作者写穿帮了。",
    ),
    "HARD_CONFLICT": (
        0.95,
        "critical",
        "硬逻辑冲突 / 吃书",
        "设定前后打架（硬冲突）",
        "两条你已拍板锁定的事实或规则互相矛盾，如果不修就会构成明显「吃书」。",
    ),
    "SPATIOTEMPORAL_CONFLICT": (
        0.94,
        "critical",
        "时空分身冲突",
        "人物时空分身穿帮",
        "同一角色在同一时刻出现在两个不同地点，物理时间线无法自圆其说。",
    ),
    "CASCADE_FAILURE": (
        0.90,
        "high",
        "前提坍塌连锁失效",
        "前置条件崩塌",
        "这一剧情成立所依赖的关键前提已经被推翻或缺失，后续推导链会跟着一起垮掉。",
    ),
    "LOGIC_GAP": (
        0.85,
        "high",
        "文本逻辑断层",
        "剧情因果断层",
        "原文在这里直接跳过了关键过程或动机交代，容易让读者觉得情节生硬跳跃。",
    ),
    "DEUS_EX_MACHINA_RISK": (
        0.80,
        "high",
        "机械降神 / 强行巧合风险",
        "强行巧合 / 缺少铺垫",
        "关键转折依赖过多未提前埋线的巧合，读起来像作者强行开挂救急（机械降神）。",
    ),
    "OOC_RISK": (
        0.79,
        "high",
        "人物 OOC 动机违和",
        "人物言行违背人设（OOC）",
        "角色在这里的选择与其核心动机背道而驰，没有足够外力逼迫会让观众觉得降智或崩人设。",
    ),
    "MULTI_INTERPRETATION_TIEBREAK": (
        0.78,
        "medium",
        "多不动点僵局待破局",
        "多套解释平局待拍板",
        "按当前线索可以同时推出多种自洽解释，如果你想要唯一铁案，还需要再补一条一锤定音的证据。",
    ),
    "UNRESOLVED_GOAL": (
        0.75,
        "medium",
        "核心悬念未收束",
        "主线悬念未收束",
        "开篇抛出的核心大问题目前还没有稳固的答案闭环，大结局或阶段高潮容易烂尾。",
    ),
    "UNPAID_FORESHADOW": (
        0.68,
        "medium",
        "伏笔未回收（契诃夫之枪）",
        "伏笔埋了没回收",
        "前面特意给过特写的线索后面完全没用上，读者会觉得忘记填坑（契诃夫之枪没开火）。",
    ),
    "PENDING_APPROVAL": (
        0.62,
        "medium",
        "待拍板候选节点",
        "AI 脑洞待你拍板",
        "这是推演出的候选剧情点，系统不会替你擅自定稿，需要你确认转正或淘汰。",
    ),
    "REDUNDANT_CLUE": (
        0.58,
        "low",
        "冗余 / 假关键线索",
        "伪关键线索（删了不影响结论）",
        "这条线索在推理计算中对最终结论几乎没有拉动作用，可能是废笔或未接通因果链的伪线索。",
    ),
    "ISLAND": (
        0.55,
        "low",
        "逻辑孤岛（第2筛）",
        "孤立设定 / 未连主线",
        "这张卡片目前游离在主线悬念和冲突之外，要么接回主线，要么标成烟雾弹或留作后卷冷备份。",
    ),
    "PREFERRED_TRUNCATED": (
        0.48,
        "info",
        "Preferred 枚举已截断",
        "多解分支枚举触达上限（结果不完整）",
        "未决冲突节点超过 24 个或回溯步数触达 80,000 上限，系统已截断搜索并回退为 Grounded 底座，可能遗漏部分自洽解释分支。",
    ),
    "BRIDGE_OPPORTUNITY": (
        0.45,
        "info",
        "Swanson 跨场景伏笔桥接机会",
        "跨场次伏笔联动建议",
        "两场戏恰好出现了相同的人物或道具元素，连起来就能顺手做出让人拍案叫绝的伏笔回收。",
    ),
}


# ---------------------------------------------------------------------------
# 1. Pure-Attack Directed Graph (Dung 1995)
# ---------------------------------------------------------------------------

class AttackGraph:
    """
    Pure-attack directed graph: u -> v means "u attacks v".
    Computes exact Grounded (least fixed point) and Preferred (maximal admissible) extensions.
    """

    def __init__(self) -> None:
        self.nodes: Set[str] = set()
        self.out_edges: Dict[str, Set[str]] = {}
        self.in_edges: Dict[str, Set[str]] = {}
        self.last_truncation_reason: Optional[str] = None

    def add_node(self, nid: str) -> None:
        self.nodes.add(nid)
        self.out_edges.setdefault(nid, set())
        self.in_edges.setdefault(nid, set())

    def add_attack(self, u: str, v: str) -> None:
        self.add_node(u)
        self.add_node(v)
        self.out_edges[u].add(v)
        self.in_edges[v].add(u)

    def add_mutual_attack(self, u: str, v: str) -> None:
        self.add_attack(u, v)
        self.add_attack(v, u)

    def attackers_of(self, v: str) -> Set[str]:
        return self.in_edges.get(v, set())

    def targets_of(self, u: str) -> Set[str]:
        return self.out_edges.get(u, set())

    def grounded_labeling(self) -> Dict[str, str]:
        """Iterative least fixed point returning IN / OUT / UNDECIDED."""
        label = {n: "UNDECIDED" for n in self.nodes}
        changed = True
        while changed:
            changed = False
            for n in self.nodes:
                if label[n] != "UNDECIDED":
                    continue
                atks = self.in_edges[n]
                if any(label[a] == "IN" for a in atks):
                    label[n] = "OUT"
                    changed = True
                elif all(label[a] == "OUT" for a in atks):
                    label[n] = "IN"
                    changed = True
        return label

    def _is_conflict_free(self, s: Set[str]) -> bool:
        for u in s:
            if self.out_edges[u] & s:
                return False
        return True

    def _defends(self, s: Set[str], a: str) -> bool:
        for b in self.in_edges[a]:
            if not (self.in_edges[b] & s):
                return False
        return True

    def _is_admissible(self, s: Set[str]) -> bool:
        if not self._is_conflict_free(s):
            return False
        return all(self._defends(s, a) for a in s)

    def preferred_extensions(
        self,
        max_enum_nodes: int = 24,
        max_steps: int = 80000,
    ) -> Tuple[List[Set[str]], bool]:
        """
        Exact preferred extensions via grounded pre-reduction + conflict-pruned backtracking.
        Returns (extensions, truncated_flag).
        """
        self.last_truncation_reason = None
        grd = self.grounded_labeling()
        must_in = {n for n, lbl in grd.items() if lbl == "IN"}
        must_out = {n for n, lbl in grd.items() if lbl == "OUT"}
        undec = sorted(n for n, lbl in grd.items() if lbl == "UNDECIDED")

        if not undec:
            return [must_in], False

        if len(undec) > max_enum_nodes:
            self.last_truncation_reason = (
                f"未决节点数为 {len(undec)}，超过精确枚举上限 {max_enum_nodes}，"
                "已回退为仅返回 Grounded 底座（Preferred 多解分支不完整）。"
            )
            return [must_in], True

        admissible_sets: List[Set[str]] = []
        steps = 0
        truncated = False

        def backtrack(idx: int, chosen: Set[str], banned: Set[str]) -> None:
            nonlocal steps, truncated
            if truncated:
                return
            steps += 1
            if steps > max_steps:
                truncated = True
                return
            if idx == len(undec):
                full = must_in | chosen
                if self._is_admissible(full):
                    admissible_sets.append(full)
                return
            v = undec[idx]
            # Include branch first so larger sets are explored early
            if (
                v not in banned
                and not (self.out_edges[v] & chosen)
                and not (self.in_edges[v] & chosen)
            ):
                new_banned = banned | self.out_edges[v] | self.in_edges[v]
                backtrack(idx + 1, chosen | {v}, new_banned)
            # Exclude branch
            backtrack(idx + 1, chosen, banned)

        backtrack(0, set(), must_out)

        if truncated:
            self.last_truncation_reason = (
                f"Preferred 回溯搜索达到步数上限 {max_steps}，枚举已截断"
                f"（未决节点数 {len(undec)}，返回结果可能遗漏部分极大自洽分支）。"
            )

        if not admissible_sets:
            return [must_in], truncated

        preferred: List[Set[str]] = []
        for s in sorted(admissible_sets, key=lambda x: (-len(x), sorted(x))):
            if not any(s < other for other in preferred):
                if not any(s == other for other in preferred):
                    preferred.append(s)
        return preferred, truncated

    def to_edges(self) -> List[Dict[str, str]]:
        edges: List[Dict[str, str]] = []
        for u in sorted(self.out_edges):
            for v in sorted(self.out_edges[u]):
                edges.append({"from": u, "to": v})
        return edges


# ---------------------------------------------------------------------------
# 2. Exact Factor Graph (Binary Variables)
# ---------------------------------------------------------------------------

class FactorGraph:
    """
    Represents P(x) proportional to prod_a f_a(x_a) over binary variables {0, 1}.
    Provides exact marginal inference and leave-one-out Delta log-odds clue sensitivity.
    """

    def __init__(self) -> None:
        self.variables: List[str] = []
        self.var_set: Set[str] = set()
        self.factors: List[Tuple[str, List[str], Callable[[Dict[str, int]], float]]] = []

    def add_var(self, name: str) -> None:
        if name not in self.var_set:
            self.var_set.add(name)
            self.variables.append(name)

    def add_factor(
        self,
        name: str,
        scope: List[str],
        fn: Callable[[Dict[str, int]], float],
    ) -> None:
        for v in scope:
            self.add_var(v)
        self.factors.append((name, scope, fn))

    def add_prior(self, var: str, p_true: float) -> None:
        p = max(1e-6, min(1.0 - 1e-6, float(p_true)))
        self.add_factor(
            f"prior({var})",
            [var],
            lambda a, v=var, p=p: p if a[v] == 1 else (1.0 - p),
        )

    def add_noisy_and(
        self,
        name: str,
        inputs: List[str],
        output: str,
        strength: float = 0.9,
        leak: float = 0.05,
    ) -> None:
        scope = list(inputs) + [output]
        s = max(1e-6, min(1.0 - 1e-6, float(strength)))
        l = max(1e-6, min(1.0 - 1e-6, float(leak)))

        def fn(a: Dict[str, int], ins=tuple(inputs), out=output, s=s, l=l) -> float:
            all_on = all(a[i] == 1 for i in ins)
            p1 = s if all_on else l
            return p1 if a[out] == 1 else (1.0 - p1)

        self.add_factor(name, scope, fn)

    def add_implication(
        self,
        name: str,
        cause: str,
        effect: str,
        p_eff_if_cause: float = 0.9,
        p_eff_if_not: float = 0.1,
    ) -> None:
        p1 = max(1e-6, min(1.0 - 1e-6, float(p_eff_if_cause)))
        p0 = max(1e-6, min(1.0 - 1e-6, float(p_eff_if_not)))

        def fn(a: Dict[str, int], c=cause, e=effect, p1=p1, p0=p0) -> float:
            prob = p1 if a[c] == 1 else p0
            return prob if a[e] == 1 else (1.0 - prob)

        self.add_factor(name, [cause, effect], fn)

    def add_mutual_exclusion(
        self, name: str, v1: str, v2: str, penalty: float = 0.02
    ) -> None:
        pen = max(1e-6, float(penalty))
        self.add_factor(
            name,
            [v1, v2],
            lambda a, v1=v1, v2=v2, pen=pen: pen
            if (a[v1] == 1 and a[v2] == 1)
            else 1.0,
        )

    def add_testimony_channel(
        self,
        name: str,
        true_var: str,
        honest_var: str,
        says_true_obs: int,
        p_match_if_honest: float = 0.95,
        p_lie_flip: float = 0.85,
    ) -> None:
        obs = 1 if int(says_true_obs) != 0 else 0
        pm = max(1e-6, min(1.0 - 1e-6, float(p_match_if_honest)))
        pl = max(1e-6, min(1.0 - 1e-6, float(p_lie_flip)))

        def fn(
            a: Dict[str, int],
            tv=true_var,
            hv=honest_var,
            obs=obs,
            pm=pm,
            pl=pl,
        ) -> float:
            t = a[tv]
            h = a[hv]
            if h == 1:
                return pm if obs == t else (1.0 - pm)
            return pl if obs != t else (1.0 - pl)

        self.add_factor(name, [true_var, honest_var], fn)

    def add_xor_choice(self, name: str, vars_list: List[str]) -> None:
        vtuple = tuple(vars_list)
        self.add_factor(
            name,
            list(vtuple),
            lambda a, vs=vtuple: 1.0 if sum(a[v] for v in vs) == 1 else 0.0,
        )

    def infer_marginal(self, target: str, evidence: Dict[str, int]) -> float:
        if target not in self.var_set:
            return 0.5
        if target in evidence:
            return 1.0 if int(evidence[target]) != 0 else 0.0
        free_vars = [v for v in self.variables if v not in evidence]
        num = 0.0
        den = 0.0
        for vals in itertools.product((0, 1), repeat=len(free_vars)):
            assign = {k: (1 if int(val) != 0 else 0) for k, val in evidence.items()}
            for v, val in zip(free_vars, vals):
                assign[v] = val
            w = 1.0
            for _, _, fn in self.factors:
                w *= fn(assign)
                if w == 0.0:
                    break
            if w > 0.0:
                den += w
                if assign[target] == 1:
                    num += w
        if den == 0.0:
            return 0.5
        return num / den

    def leave_one_out_influence(
        self, target: str, evidence: Dict[str, int]
    ) -> Dict[str, Dict[str, float]]:
        base_p = self.infer_marginal(target, evidence)
        base_lo = math.log(
            max(1e-9, min(1.0 - 1e-9, base_p)) / max(1e-9, min(1.0 - 1e-9, 1.0 - base_p))
        )
        result: Dict[str, Dict[str, float]] = {}
        for k in evidence:
            reduced = {ek: ev for ek, ev in evidence.items() if ek != k}
            p_wo = self.infer_marginal(target, reduced)
            lo_wo = math.log(
                max(1e-9, min(1.0 - 1e-9, p_wo)) / max(1e-9, min(1.0 - 1e-9, 1.0 - p_wo))
            )
            dp = round(base_p - p_wo, 4) + 0.0
            dlo = round(base_lo - lo_wo, 4) + 0.0
            result[k] = {
                "p_with": round(base_p, 4) + 0.0,
                "p_without": round(p_wo, 4) + 0.0,
                "delta_p": dp,
                "delta_log_odds": dlo,
            }
        return result


# ---------------------------------------------------------------------------
# 3. Loading & Schema Validation
# ---------------------------------------------------------------------------

def load_ledger(path: str | Path) -> Dict[str, Any]:
    p = Path(path)
    with p.open("r", encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, dict):
        raise ValueError(f"Ledger root must be a JSON object, got {type(data).__name__}")
    return data


def _default_node_status(kind: str) -> str:
    if kind in ("Candidate", "Hyp"):
        return "pending"
    if kind in ("Question", "Gap"):
        return "open"
    return "locked"


def _safe_float(val: Any, default: float = 0.0) -> float:
    if isinstance(val, bool):
        return default
    if isinstance(val, (int, float)):
        return float(val) if math.isfinite(val) else default
    if isinstance(val, str):
        try:
            f = float(val.strip())
            return f if math.isfinite(f) else default
        except ValueError:
            return default
    return default


def _safe_int(val: Any, default: int = 0) -> int:
    if isinstance(val, bool):
        return int(val)
    if isinstance(val, int):
        return val
    if isinstance(val, float):
        return int(val) if math.isfinite(val) else default
    if isinstance(val, str):
        try:
            return int(float(val.strip()))
        except ValueError:
            return default
    return default


def _safe_list(val: Any) -> List[Any]:
    return list(val) if isinstance(val, list) else []


def _safe_str_list(val: Any) -> List[str]:
    if isinstance(val, list):
        return [str(x).strip() for x in val if x is not None and str(x).strip()]
    if isinstance(val, str) and val.strip():
        return [val.strip()]
    return []


def validate_ledger(ledger: Dict[str, Any]) -> Dict[str, Any]:
    """Validate story_ledger.json v2.0 schema and referential integrity."""
    errors: List[Dict[str, str]] = []
    warnings: List[Dict[str, str]] = []

    if not isinstance(ledger, dict):
        return {
            "valid": False,
            "errors": [{"code": "INVALID_ROOT", "path": "$", "message": "账本根节点必须是 JSON 对象。"}],
            "warnings": [],
            "summary": {},
        }

    meta = ledger.get("meta")
    if not isinstance(meta, dict):
        errors.append({"code": "MISSING_META", "path": "meta", "message": "缺少必填字段 meta 对象。"})
        meta = {}
    else:
        if not meta.get("title"):
            warnings.append({"code": "EMPTY_TITLE", "path": "meta.title", "message": "meta.title 为空。"})
        fmt = meta.get("format")
        if fmt and fmt not in VALID_FORMATS:
            errors.append({
                "code": "INVALID_FORMAT",
                "path": "meta.format",
                "message": f"不支持的体裁 format='{fmt}'，允许值: {sorted(VALID_FORMATS)}。",
            })
        elif not fmt:
            warnings.append({"code": "MISSING_FORMAT", "path": "meta.format", "message": "未指定 meta.format，建议填写 novel/screenplay/short_drama/mystery_script。"})

    characters = ledger.get("characters", [])
    scenes = ledger.get("scenes", [])
    nodes = ledger.get("nodes", [])
    edges = ledger.get("edges", [])
    rules = ledger.get("rules", [])
    factor_model = ledger.get("factor_model")

    for field_name, val in (
        ("characters", characters),
        ("scenes", scenes),
        ("nodes", nodes),
        ("edges", edges),
        ("rules", rules),
    ):
        if not isinstance(val, list):
            errors.append({
                "code": "INVALID_TYPE",
                "path": field_name,
                "message": f"字段 {field_name} 必须是数组。",
            })

    characters = characters if isinstance(characters, list) else []
    scenes = scenes if isinstance(scenes, list) else []
    nodes = nodes if isinstance(nodes, list) else []
    edges = edges if isinstance(edges, list) else []
    rules = rules if isinstance(rules, list) else []

    char_ids: Set[str] = set()
    char_names: Set[str] = set()
    for idx, ch in enumerate(characters):
        if not isinstance(ch, dict):
            errors.append({"code": "INVALID_CHARACTER", "path": f"characters[{idx}]", "message": "角色条目必须是对象。"})
            continue
        cid = ch.get("id")
        if not cid or not isinstance(cid, str):
            errors.append({"code": "MISSING_ID", "path": f"characters[{idx}].id", "message": "角色缺少有效字符串 id。"})
        elif cid in char_ids:
            errors.append({"code": "DUPLICATE_ID", "path": f"characters[{idx}].id", "message": f"角色 id '{cid}' 重复。"})
        else:
            char_ids.add(cid)
        if ch.get("name"):
            char_names.add(str(ch["name"]))
        else:
            warnings.append({"code": "MISSING_NAME", "path": f"characters[{idx}].name", "message": f"角色 '{cid}' 缺少 name。"})

    scene_ids: Set[str] = set()
    for idx, sc in enumerate(scenes):
        if not isinstance(sc, dict):
            errors.append({"code": "INVALID_SCENE", "path": f"scenes[{idx}]", "message": "场景条目必须是对象。"})
            continue
        sid = sc.get("id")
        if not sid or not isinstance(sid, str):
            errors.append({"code": "MISSING_ID", "path": f"scenes[{idx}].id", "message": "场景缺少有效字符串 id。"})
        elif sid in scene_ids:
            errors.append({"code": "DUPLICATE_ID", "path": f"scenes[{idx}].id", "message": f"场景 id '{sid}' 重复。"})
        else:
            scene_ids.add(sid)
        order = sc.get("order")
        if order is None or not isinstance(order, (int, float)):
            errors.append({"code": "INVALID_ORDER", "path": f"scenes[{idx}].order", "message": f"场景 '{sid}' 缺少数值型 order。"})
        slots = sc.get("slots", {})
        if isinstance(slots, dict):
            epi = slots.get("epistemic", {})
            if isinstance(epi, dict):
                for sub_key in ("learns", "requires", "conceals"):
                    entries = epi.get(sub_key, [])
                    if not isinstance(entries, list):
                        errors.append({
                            "code": "INVALID_EPISTEMIC",
                            "path": f"scenes[{idx}].slots.epistemic.{sub_key}",
                            "message": f"{sub_key} 必须是数组。",
                        })
                        continue
                    for e_idx, entry in enumerate(entries):
                        if not isinstance(entry, dict) or not entry.get("character") or not entry.get("info_id"):
                            errors.append({
                                "code": "INVALID_EPISTEMIC_ENTRY",
                                "path": f"scenes[{idx}].slots.epistemic.{sub_key}[{e_idx}]",
                                "message": f"{sub_key} 条目必须包含 character 与 info_id。",
                            })
                        elif char_ids and entry["character"] not in char_ids and entry["character"] not in char_names:
                            warnings.append({
                                "code": "UNKNOWN_CHARACTER_REF",
                                "path": f"scenes[{idx}].slots.epistemic.{sub_key}[{e_idx}].character",
                                "message": f"场景 '{sid}' 引用了未在 characters 中声明的角色 '{entry['character']}'。",
                            })

    node_ids: Set[str] = set()
    p_honest_ids: Set[str] = set()
    for idx, nd in enumerate(nodes):
        if not isinstance(nd, dict):
            errors.append({"code": "INVALID_NODE", "path": f"nodes[{idx}]", "message": "节点条目必须是对象。"})
            continue
        nid = nd.get("id")
        if not nid or not isinstance(nid, str):
            errors.append({"code": "MISSING_ID", "path": f"nodes[{idx}].id", "message": "节点缺少有效字符串 id。"})
        elif nid in node_ids:
            errors.append({"code": "DUPLICATE_ID", "path": f"nodes[{idx}].id", "message": f"节点 id '{nid}' 重复。"})
        elif nid in scene_ids:
            errors.append({"code": "ID_COLLISION", "path": f"nodes[{idx}].id", "message": f"节点 id '{nid}' 与场景 id 冲突。"})
        else:
            node_ids.add(nid)

        kind = nd.get("kind")
        if kind not in VALID_NODE_KINDS:
            errors.append({
                "code": "INVALID_NODE_KIND",
                "path": f"nodes[{idx}].kind",
                "message": f"节点 '{nid}' 的 kind='{kind}' 非法，允许值: {sorted(VALID_NODE_KINDS)}。",
            })
        elif kind == "Claim" and nid:
            p_id = nd.get("p_honest_id") or f"P_honest_{nid}"
            p_honest_ids.add(p_id)
            if not nd.get("speaker"):
                warnings.append({
                    "code": "CLAIM_MISSING_SPEAKER",
                    "path": f"nodes[{idx}].speaker",
                    "message": f"证词节点 '{nid}' 建议填写 speaker（发言角色）。",
                })
        elif kind == "Question":
            qt = nd.get("q_type")
            if qt and qt not in VALID_Q_TYPES:
                errors.append({
                    "code": "INVALID_Q_TYPE",
                    "path": f"nodes[{idx}].q_type",
                    "message": f"疑问节点 '{nid}' 的 q_type='{qt}' 非法，允许值: {sorted(VALID_Q_TYPES)}。",
                })

        status = nd.get("status")
        if status and status not in VALID_NODE_STATUSES:
            errors.append({
                "code": "INVALID_NODE_STATUS",
                "path": f"nodes[{idx}].status",
                "message": f"节点 '{nid}' 的 status='{status}' 非法，允许值: {sorted(VALID_NODE_STATUSES)}。",
            })

        sc_ref = nd.get("scene_id")
        if sc_ref and sc_ref not in scene_ids:
            errors.append({
                "code": "DANGLING_SCENE_REF",
                "path": f"nodes[{idx}].scene_id",
                "message": f"节点 '{nid}' 引用的 scene_id='{sc_ref}' 在 scenes 中不存在。",
            })

        cost = nd.get("assumptions_cost")
        if isinstance(cost, dict):
            cl = cost.get("coincidence_level")
            if cl and cl not in VALID_COINCIDENCE_LEVELS:
                errors.append({
                    "code": "INVALID_COINCIDENCE_LEVEL",
                    "path": f"nodes[{idx}].assumptions_cost.coincidence_level",
                    "message": f"节点 '{nid}' 的 coincidence_level='{cl}' 非法，允许值: low/medium/high。",
                })

    rule_conclusions: Set[str] = set()
    rule_ids: Set[str] = set()
    for idx, rl in enumerate(rules):
        if not isinstance(rl, dict):
            errors.append({"code": "INVALID_RULE", "path": f"rules[{idx}]", "message": "规则条目必须是对象。"})
            continue
        rid = rl.get("id")
        if not rid:
            errors.append({"code": "MISSING_ID", "path": f"rules[{idx}].id", "message": "规则缺少 id。"})
        elif rid in rule_ids:
            errors.append({"code": "DUPLICATE_ID", "path": f"rules[{idx}].id", "message": f"规则 id '{rid}' 重复。"})
        else:
            rule_ids.add(rid)
        cid = rl.get("conclusion_id")
        if not cid:
            errors.append({"code": "MISSING_CONCLUSION", "path": f"rules[{idx}].conclusion_id", "message": f"规则 '{rid}' 缺少 conclusion_id。"})
        else:
            rule_conclusions.add(cid)

    all_valid_endpoints = node_ids | scene_ids | p_honest_ids | rule_conclusions

    for idx, rl in enumerate(rules):
        if not isinstance(rl, dict):
            continue
        rid = rl.get("id", f"#{idx}")
        prems = rl.get("required_premises", [])
        if not isinstance(prems, list) or not prems:
            errors.append({"code": "EMPTY_PREMISES", "path": f"rules[{idx}].required_premises", "message": f"规则 '{rid}' 缺少 required_premises。"})
        else:
            for p_id in prems:
                if p_id not in (node_ids | rule_conclusions):
                    errors.append({
                        "code": "DANGLING_RULE_PREMISE",
                        "path": f"rules[{idx}].required_premises",
                        "message": f"规则 '{rid}' 的前提节点 '{p_id}' 不存在。",
                    })

    edge_ids: Set[str] = set()
    for idx, ed in enumerate(edges):
        if not isinstance(ed, dict):
            errors.append({"code": "INVALID_EDGE", "path": f"edges[{idx}]", "message": "连线条目必须是对象。"})
            continue
        eid = ed.get("id")
        if not eid or not isinstance(eid, str):
            errors.append({"code": "MISSING_ID", "path": f"edges[{idx}].id", "message": "连线缺少有效字符串 id。"})
        elif eid in edge_ids:
            errors.append({"code": "DUPLICATE_ID", "path": f"edges[{idx}].id", "message": f"连线 id '{eid}' 重复。"})
        else:
            edge_ids.add(eid)

        ekind = ed.get("kind")
        if ekind not in VALID_EDGE_KINDS:
            errors.append({
                "code": "INVALID_EDGE_KIND",
                "path": f"edges[{idx}].kind",
                "message": f"连线 '{eid}' 的 kind='{ekind}' 非法，允许值: {sorted(VALID_EDGE_KINDS)}。",
            })

        src = ed.get("source")
        tgt = ed.get("target")
        if not src or src not in all_valid_endpoints:
            errors.append({
                "code": "DANGLING_EDGE_REF",
                "path": f"edges[{idx}].source",
                "message": f"连线 '{eid}' 的 source='{src}' 未指向任何已知节点或场景。",
            })
        if not tgt or tgt not in all_valid_endpoints:
            errors.append({
                "code": "DANGLING_EDGE_REF",
                "path": f"edges[{idx}].target",
                "message": f"连线 '{eid}' 的 target='{tgt}' 未指向任何已知节点或场景。",
            })

    if factor_model is not None:
        if not isinstance(factor_model, dict):
            errors.append({"code": "INVALID_FACTOR_MODEL", "path": "factor_model", "message": "factor_model 必须是对象或 null。"})
        else:
            fm_vars = set(factor_model.get("variables", []))
            ev = factor_model.get("evidence", {})
            tgts = factor_model.get("targets", [])
            if isinstance(ev, dict):
                free_count = len([v for v in fm_vars if v not in ev])
                if free_count > 18:
                    warnings.append({
                        "code": "FACTOR_MODEL_TOO_LARGE",
                        "path": "factor_model.variables",
                        "message": f"因子图自由变量数为 {free_count}（超过精确枚举阈值 18），审计时将跳过精确推断。",
                    })
            if not tgts:
                warnings.append({
                    "code": "FACTOR_MODEL_NO_TARGETS",
                    "path": "factor_model.targets",
                    "message": "factor_model 未设置 targets，将无法输出后验与留一法灵敏度。",
                })

    return {
        "valid": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "summary": {
            "characters": len(characters),
            "scenes": len(scenes),
            "nodes": len(nodes),
            "edges": len(edges),
            "rules": len(rules),
            "has_factor_model": isinstance(factor_model, dict) and bool(factor_model),
        },
    }


# ---------------------------------------------------------------------------
# 4. Internal Helpers: Normalization, Gate A Rules, Dung Reduction
# ---------------------------------------------------------------------------

def _normalize_nodes(ledger: Dict[str, Any]) -> Dict[str, Dict[str, Any]]:
    node_map: Dict[str, Dict[str, Any]] = {}
    for raw in ledger.get("nodes", []):
        if not isinstance(raw, dict) or not raw.get("id"):
            continue
        nid = str(raw["id"])
        kind = str(raw.get("kind", "Fact"))
        status = str(raw.get("status") or _default_node_status(kind))
        p_honest_id = raw.get("p_honest_id")
        if kind == "Claim" and not p_honest_id:
            p_honest_id = f"P_honest_{nid}"
        node_map[nid] = {
            "id": nid,
            "kind": kind,
            "title": str(raw.get("title") or nid),
            "text": str(raw.get("text") or ""),
            "source_ref": str(raw.get("source_ref") or ""),
            "status": status,
            "scene_id": raw.get("scene_id"),
            "speaker": raw.get("speaker"),
            "p_honest_id": p_honest_id,
            "q_type": raw.get("q_type"),
            "anchors": raw.get("anchors") if isinstance(raw.get("anchors"), dict) else {},
            "assumptions_cost": (
                raw.get("assumptions_cost")
                if isinstance(raw.get("assumptions_cost"), dict)
                else {}
            ),
            "position": raw.get("position"),
            "derived": False,
        }
    return node_map


def _run_forward_rules(
    ledger: Dict[str, Any], node_map: Dict[str, Dict[str, Any]]
) -> Tuple[List[Dict[str, Any]], Dict[str, Set[str]], List[str]]:
    """
    Gate A forward derivation with FIXED set-union provenance tracking.
    When multiple rules derive the same conclusion_id, all premises are unioned
    into provenance[conclusion_id] instead of being overwritten.
    """
    rules = [r for r in ledger.get("rules", []) if isinstance(r, dict)]
    fired_records: List[Dict[str, Any]] = []
    fired_ids: Set[str] = set()
    provenance: Dict[str, Set[str]] = {}
    newly_derived_ids: List[str] = []

    changed = True
    while changed:
        changed = False
        for rule in rules:
            rid = str(rule.get("id") or "")
            if not rid or rid in fired_ids:
                continue
            prems = [str(p) for p in rule.get("required_premises", [])]
            cid = str(rule.get("conclusion_id") or "")
            if not prems or not cid:
                continue
            if all(p in node_map for p in prems):
                fired_ids.add(rid)
                changed = True
                # FIX: Set-union provenance so multi-rule derivations NEVER overwrite prior premises!
                provenance.setdefault(cid, set()).update(prems)
                if cid not in node_map:
                    ckind = str(rule.get("conclusion_kind") or "Candidate")
                    node_map[cid] = {
                        "id": cid,
                        "kind": ckind,
                        "title": str(rule.get("conclusion_title") or cid),
                        "text": str(rule.get("conclusion_text") or rule.get("name") or cid),
                        "source_ref": f"rule:{rid}",
                        "status": _default_node_status(ckind),
                        "scene_id": None,
                        "speaker": None,
                        "p_honest_id": f"P_honest_{cid}" if ckind == "Claim" else None,
                        "q_type": None,
                        "anchors": {},
                        "assumptions_cost": {},
                        "position": None,
                        "derived": True,
                    }
                    newly_derived_ids.append(cid)
                fired_records.append({
                    "rule_id": rid,
                    "name": str(rule.get("name") or rid),
                    "required_premises": prems,
                    "conclusion_id": cid,
                    "rule_reliability": float(rule.get("rule_reliability", 0.85)),
                    "shared_anchor": str(rule.get("shared_anchor") or ""),
                    "exception_id": rule.get("exception_id"),
                })

    return fired_records, provenance, newly_derived_ids


def _build_dung_graph(
    node_map: Dict[str, Dict[str, Any]],
    edges: List[Dict[str, Any]],
    fired_rules: List[Dict[str, Any]],
) -> Tuple[AttackGraph, Set[str], Dict[str, str]]:
    """
    Auto-reduce intuitive story edges into a Dung AttackGraph using bipolar
    argumentation supported-attack semantics (Cayrol & Lagasquie-Schiex 2005):
      - `attacks` / `contradicts` / `undermines` / `requires` translate directly.
      - `supports` does NOT inject `not_<target>`; instead, if A supports B
        (transitively) and B directly attacks C, a derived supported attack
        A -> C is added. Thus an unsupported or defeated supporter never turns
        an unattacked B into UNDECIDED, while an IN supporter of B breaks a
        B <-> C contradiction in favor of B (B=IN, C=OUT).
    Returns (attack_graph, story_arg_nodes, claim_to_phonest).
    """
    ag = AttackGraph()
    story_arg_nodes: Set[str] = set()
    claim_to_phonest: Dict[str, str] = {}
    support_adj: Dict[str, Set[str]] = {}
    direct_attacks: List[Tuple[str, str]] = []

    # Add proposition-bearing story nodes (exclude Question and Gap as standalone arguments;
    # Gap participates via missing-premise attacks when another node requires it).
    for nid, nd in node_map.items():
        if nd["kind"] in ("Question", "Gap"):
            continue
        ag.add_node(nid)
        story_arg_nodes.add(nid)
        if nd["kind"] == "Claim":
            p_id = str(nd["p_honest_id"] or f"P_honest_{nid}")
            not_p = f"not_{p_id}"
            claim_to_phonest[nid] = p_id
            # Default-honest gating: P_honest -> not_P_honest -> Claim
            ag.add_attack(p_id, not_p)
            ag.add_attack(not_p, nid)

    # Phase 1: Translate direct attacks, contradictions, necessary premises, undermines, and collect supports
    for ed in edges:
        if not isinstance(ed, dict):
            continue
        src = str(ed.get("source") or "")
        tgt = str(ed.get("target") or "")
        ekind = str(ed.get("kind") or "")
        if not src or not tgt:
            continue

        # Handle direct attack targeting an explicit P_honest_* node
        if ekind == "attacks":
            if src in story_arg_nodes and (tgt in story_arg_nodes or tgt in ag.nodes):
                ag.add_attack(src, tgt)
                direct_attacks.append((src, tgt))

        elif ekind == "contradicts":
            if src in story_arg_nodes and tgt in story_arg_nodes:
                ag.add_mutual_attack(src, tgt)
                direct_attacks.append((src, tgt))
                direct_attacks.append((tgt, src))

        elif ekind == "supports":
            if src in story_arg_nodes and tgt in story_arg_nodes and src != tgt:
                support_adj.setdefault(src, set()).add(tgt)

        elif ekind == "requires":
            # src requires tgt (tgt is a necessary premise for src)
            if src in story_arg_nodes and tgt in node_map:
                tgt_node = node_map[tgt]
                if tgt_node["kind"] == "Gap":
                    if tgt_node["status"] != "resolved":
                        missing_gap = f"missing_gap_{tgt}"
                        ag.add_attack(missing_gap, src)
                elif tgt in story_arg_nodes:
                    not_prem = f"not_prem_{tgt}"
                    ag.add_attack(tgt, not_prem)
                    ag.add_attack(not_prem, src)

        elif ekind == "undermines":
            if src in story_arg_nodes and tgt in story_arg_nodes:
                if tgt in claim_to_phonest:
                    ag.add_attack(src, claim_to_phonest[tgt])
                    direct_attacks.append((src, claim_to_phonest[tgt]))
                else:
                    p_val = f"P_valid_{tgt}"
                    not_p_val = f"not_{p_val}"
                    ag.add_attack(p_val, not_p_val)
                    ag.add_attack(not_p_val, tgt)
                    ag.add_attack(src, p_val)
                    direct_attacks.append((src, p_val))

    # Translate Gate A fired rules (rule_path_k supports conclusion via bipolar support)
    for rec in fired_rules:
        rid = rec["rule_id"]
        cid = rec["conclusion_id"]
        if cid not in story_arg_nodes:
            continue
        rp = f"rule_path_{rid}"
        ag.add_node(rp)
        for prem in rec["required_premises"]:
            if prem in story_arg_nodes:
                not_prem = f"not_prem_{prem}"
                ag.add_attack(prem, not_prem)
                ag.add_attack(not_prem, rp)
            elif prem in node_map and node_map[prem]["kind"] == "Gap" and node_map[prem]["status"] != "resolved":
                ag.add_attack(f"missing_gap_{prem}", rp)
        exc = rec.get("exception_id")
        if exc and exc in story_arg_nodes:
            ag.add_attack(exc, rp)
        support_adj.setdefault(rp, set()).add(cid)

    # Phase 2: Bipolar supported attacks (Cayrol & Lagasquie-Schiex 2005)
    # If A supports+ B and B directly attacks C (with C != A), derive supported attack A -> C.
    if support_adj and direct_attacks:
        direct_out: Dict[str, Set[str]] = {}
        for u, v in direct_attacks:
            direct_out.setdefault(u, set()).add(v)

        for supporter in list(support_adj.keys()):
            # Compute transitive support closure reachable from `supporter`
            supported_set: Set[str] = set()
            stack = list(support_adj.get(supporter, ()))
            while stack:
                cur = stack.pop()
                if cur == supporter or cur in supported_set:
                    continue
                supported_set.add(cur)
                for nxt in support_adj.get(cur, ()):
                    if nxt not in supported_set and nxt != supporter:
                        stack.append(nxt)
            for supported_node in supported_set:
                for atk_target in direct_out.get(supported_node, ()):
                    if atk_target != supporter:
                        ag.add_attack(supporter, atk_target)

    return ag, story_arg_nodes, claim_to_phonest


def _run_dung_audit(
    node_map: Dict[str, Dict[str, Any]],
    edges: List[Dict[str, Any]],
    fired_rules: List[Dict[str, Any]],
) -> Dict[str, Any]:
    ag, story_arg_nodes, claim_to_phonest = _build_dung_graph(node_map, edges, fired_rules)
    full_grounded = ag.grounded_labeling()
    raw_preferred, pref_truncated = ag.preferred_extensions()

    story_grounded = {nid: full_grounded[nid] for nid in sorted(story_arg_nodes)}
    aux_grounded = {
        nid: lbl for nid, lbl in sorted(full_grounded.items()) if nid not in story_arg_nodes
    }

    claim_honesty: Dict[str, Dict[str, Any]] = {}
    undermined_claims: List[Dict[str, Any]] = []
    for cid, p_id in sorted(claim_to_phonest.items()):
        p_status = full_grounded.get(p_id, "IN")
        c_status = story_grounded.get(cid, "IN")
        attackers = sorted(a for a in ag.attackers_of(p_id) if a in story_arg_nodes)
        claim_honesty[cid] = {
            "p_honest_id": p_id,
            "p_honest_status": p_status,
            "claim_status": c_status,
            "speaker": node_map[cid].get("speaker"),
            "undermined_by": attackers,
        }
        if p_status == "OUT":
            undermined_claims.append({
                "claim_id": cid,
                "title": node_map[cid]["title"],
                "speaker": node_map[cid].get("speaker"),
                "p_honest_id": p_id,
                "undermined_by": attackers,
            })

    # Project preferred extensions onto story nodes and deduplicate
    proj_sets: List[Set[str]] = []
    for ext in raw_preferred:
        s_in = ext & story_arg_nodes
        if not any(s_in == prev for prev in proj_sets):
            proj_sets.append(s_in)
    # Keep inclusion-maximal on story nodes if multiple auxiliary variations collapsed
    maximal_proj: List[Set[str]] = []
    for s in sorted(proj_sets, key=lambda x: (-len(x), sorted(x))):
        if not any(s < other for other in maximal_proj):
            maximal_proj.append(s)

    common_in = set.intersection(*maximal_proj) if maximal_proj else set()
    preferred_views: List[Dict[str, Any]] = []
    for idx, s_in in enumerate(maximal_proj, start=1):
        # In a preferred extension, a node is OUT if attacked by some node in the extension
        raw_ext = next((r for r in raw_preferred if (r & story_arg_nodes) == s_in), s_in)
        s_out = {
            n for n in story_arg_nodes if n not in s_in and bool(ag.attackers_of(n) & raw_ext)
        }
        s_undec = story_arg_nodes - s_in - s_out
        distinguishing = sorted(s_in - common_in)
        preferred_views.append({
            "id": f"ext_{idx}",
            "label": f"自洽解释分支 #{idx}",
            "in_nodes": sorted(s_in),
            "out_nodes": sorted(s_out),
            "undecided_nodes": sorted(s_undec),
            "distinguishing_in": distinguishing,
        })

    # Identify Sieve 1 issues
    hard_conflicts: List[Dict[str, Any]] = []
    cascade_failures: List[Dict[str, Any]] = []
    tiebreaks: List[Dict[str, Any]] = []
    pending_nodes: List[Dict[str, Any]] = []
    logic_gaps: List[Dict[str, Any]] = []

    # 1) Direct conflicts between locked Fact/Rule/Foreshadow nodes or locked non-Claim forced OUT
    seen_conflict_pairs: Set[Tuple[str, str]] = set()
    for ed in edges:
        if not isinstance(ed, dict):
            continue
        ekind = ed.get("kind")
        if ekind not in ("attacks", "contradicts"):
            continue
        u, v = str(ed.get("source") or ""), str(ed.get("target") or "")
        if u not in node_map or v not in node_map:
            continue
        nu, nv = node_map[u], node_map[v]
        # Two locked Fact/Rule/Foreshadow directly contradicting or attacking each other (e.g. lore contradiction)
        u_rigid = nu["kind"] in ("Fact", "Rule", "Foreshadow") and nu["status"] == "locked"
        v_rigid = nv["kind"] in ("Fact", "Rule", "Foreshadow") and nv["status"] == "locked"
        if u_rigid and v_rigid:
            pair = tuple(sorted((u, v)))
            if pair not in seen_conflict_pairs:
                seen_conflict_pairs.add(pair)
                hard_conflicts.append({
                    "kind": "locked_mutual_or_direct_conflict",
                    "node_ids": [u, v],
                    "edge_id": ed.get("id"),
                    "edge_kind": ekind,
                    "detail": f"锁定节点 [{u}: {nu['title']}] 与 [{v}: {nv['title']}] 存在直接冲突（{ekind}）：{ed.get('note') or '设定/事实互相打架'}。",
                })

    # 2) Cascade failures: node requires a premise that is OUT or an unresolved Gap
    cascade_targets: Set[str] = set()
    for ed in edges:
        if not isinstance(ed, dict) or ed.get("kind") != "requires":
            continue
        dep, prem = str(ed.get("source") or ""), str(ed.get("target") or "")
        if dep not in node_map or prem not in node_map:
            continue
        prem_node = node_map[prem]
        if prem_node["kind"] == "Gap" and prem_node["status"] != "resolved":
            cascade_targets.add(dep)
            cascade_failures.append({
                "node_id": dep,
                "failed_premise": prem,
                "reason": "unresolved_gap",
                "detail": f"节点 [{dep}: {node_map[dep]['title']}] 依赖未补全的逻辑断层 [{prem}: {prem_node['title']}]，导致推导链中断。",
            })
        elif story_grounded.get(prem) == "OUT" and story_grounded.get(dep) == "OUT":
            cascade_targets.add(dep)
            cascade_failures.append({
                "node_id": dep,
                "failed_premise": prem,
                "reason": "premise_out",
                "detail": f"节点 [{dep}: {node_map[dep]['title']}] 依赖的必要前提 [{prem}: {prem_node['title']}] 已被击倒（OUT），引发连锁失效。",
            })

    # 3) Any locked Fact/Rule/Foreshadow that ended up OUT in grounded (not already covered by pair conflict or cascade)
    conflict_node_set = {nid for hc in hard_conflicts for nid in hc["node_ids"]}
    for nid, lbl in story_grounded.items():
        nd = node_map[nid]
        if (
            lbl == "OUT"
            and nd["kind"] in ("Fact", "Rule", "Foreshadow")
            and nd["status"] == "locked"
            and nid not in conflict_node_set
            and nid not in cascade_targets
        ):
            atks = sorted(a for a in ag.attackers_of(nid) if a in story_arg_nodes and story_grounded.get(a) == "IN")
            hard_conflicts.append({
                "kind": "locked_node_defeated",
                "node_ids": [nid] + atks,
                "edge_id": None,
                "edge_kind": "attacks",
                "detail": f"已锁定节点 [{nid}: {nd['title']}] 在 Grounded 不动点中被击倒（OUT），攻击来源: {atks or ['前提失效']}。",
            })

    # 4) Multi-interpretation tiebreaks (len(preferred) >= 2)
    if len(preferred_views) >= 2:
        undec_story = sorted(
            nid
            for nid, lbl in story_grounded.items()
            if lbl == "UNDECIDED"
            and node_map[nid]["status"] not in ("red_herring", "cold_backup")
        )
        # Skip pure locked-pair conflicts already reported as HARD_CONFLICT if all undecided are locked rigid nodes
        tiebreak_nodes = [
            nid
            for nid in undec_story
            if not (
                nid in conflict_node_set
                and node_map[nid]["kind"] in ("Fact", "Rule")
                and node_map[nid]["status"] == "locked"
            )
        ]
        if tiebreak_nodes:
            branches_desc = [
                f"{pv['label']}: 包含 {', '.join(pv['distinguishing_in'])}"
                for pv in preferred_views
                if pv["distinguishing_in"]
            ]
            tiebreaks.append({
                "extension_count": len(preferred_views),
                "undecided_nodes": tiebreak_nodes,
                "branches": preferred_views,
                "detail": f"存在 {len(preferred_views)} 个势均力敌的 Preferred 自洽解释分支（未决节点: {', '.join(tiebreak_nodes)}）。"
                + (" " + "；".join(branches_desc) if branches_desc else ""),
            })

    # 5) Pending Candidate / Hyp nodes awaiting author sign-off
    for nid, nd in sorted(node_map.items()):
        if nd["kind"] in ("Candidate", "Hyp") and nd["status"] == "pending":
            pending_nodes.append({
                "node_id": nid,
                "kind": nd["kind"],
                "title": nd["title"],
                "derived": nd.get("derived", False),
                "grounded_status": story_grounded.get(nid, "UNDECIDED"),
                "detail": f"候选/假设节点 [{nid}: {nd['title']}] 当前处于 pending 待审状态（Grounded={story_grounded.get(nid, 'N/A')}），需作者拍板转正或驳回。",
            })

    # 6) Explicit Gap nodes
    for nid, nd in sorted(node_map.items()):
        if nd["kind"] == "Gap" and nd["status"] != "resolved":
            logic_gaps.append({
                "node_id": nid,
                "title": nd["title"],
                "scene_id": nd.get("scene_id"),
                "detail": f"显式逻辑断层 [{nid}: {nd['title']}]：{nd['text']}",
            })

    return {
        "grounded": story_grounded,
        "auxiliary_grounded": aux_grounded,
        "preferred_extensions": preferred_views,
        "preferred_truncated": pref_truncated,
        "preferred_truncation_reason": ag.last_truncation_reason,
        "claim_honesty": claim_honesty,
        "undermined_claims": undermined_claims,
        "attack_edges_count": sum(len(v) for v in ag.out_edges.values()),
        "attack_edges": ag.to_edges(),
        "hard_conflicts": hard_conflicts,
        "cascade_failures": cascade_failures,
        "tiebreaks": tiebreaks,
        "pending_nodes": pending_nodes,
        "logic_gaps": logic_gaps,
    }


# ---------------------------------------------------------------------------
# 5. 5-Slot Epistemic & Spatiotemporal Audit
# ---------------------------------------------------------------------------

def _run_scene_audits(
    ledger: Dict[str, Any],
    node_map: Dict[str, Dict[str, Any]],
) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """
    Walk scenes chronologically by `order`:
      - Epistemic boundary audit (flags EPISTEMIC_LEAK)
      - Spatiotemporal presence audit (flags SPATIOTEMPORAL_CONFLICT)
    """
    characters = [c for c in ledger.get("characters", []) if isinstance(c, dict)]
    char_by_id: Dict[str, Dict[str, Any]] = {}
    name_to_id: Dict[str, str] = {}
    for ch in characters:
        cid = str(ch.get("id") or "")
        if not cid:
            continue
        char_by_id[cid] = ch
        if ch.get("name"):
            name_to_id[str(ch["name"]).strip()] = cid

    def resolve_char(ref: str) -> str:
        r = str(ref).strip()
        if r in char_by_id:
            return r
        if r in name_to_id:
            return name_to_id[r]
        return r

    def char_display(cid: str) -> str:
        ch = char_by_id.get(cid)
        if ch and ch.get("name"):
            return f"{ch['name']}({cid})"
        return cid

    def info_display(iid: str) -> str:
        nd = node_map.get(iid)
        if nd:
            return f"{iid}「{nd['title']}」"
        return iid

    # Initialize knowledge from characters[].initial_knowledge
    known: Dict[str, Dict[str, Dict[str, Any]]] = {}
    for cid, ch in char_by_id.items():
        known[cid] = {}
        for info_id in ch.get("initial_knowledge", []) or []:
            iid = str(info_id)
            known[cid][iid] = {"order": float("-inf"), "scene_id": None, "via": "初始已知设定"}

    scenes = sorted(
        [s for s in _safe_list(ledger.get("scenes")) if isinstance(s, dict) and s.get("id")],
        key=lambda s: (_safe_float(s.get("order"), 0.0), str(s.get("id"))),
    )

    # Index scene-level `learns` edges as fallback only if info_id not explicitly listed in scene's epistemic.learns
    scene_learns_edges: Dict[str, List[str]] = {}
    for ed in ledger.get("edges", []):
        if isinstance(ed, dict) and ed.get("kind") == "learns":
            src, tgt = str(ed.get("source") or ""), str(ed.get("target") or "")
            if src and tgt:
                scene_learns_edges.setdefault(src, []).append(tgt)

    # Pre-scan all future learns so leak reports can tell the author WHEN the character actually learns it
    first_learned_at: Dict[Tuple[str, str], Tuple[float, str, str]] = {}
    for cid, cmap in known.items():
        for iid in cmap:
            first_learned_at[(cid, iid)] = (float("-inf"), "INITIAL", "初始已知")
    for sc in scenes:
        sid = str(sc["id"])
        order = _safe_float(sc.get("order"), 0.0)
        slots = sc.get("slots") if isinstance(sc.get("slots"), dict) else {}
        epi = slots.get("epistemic") if isinstance(slots.get("epistemic"), dict) else {}
        explicit_info_ids: Set[str] = set()
        for item in epi.get("learns", []) or []:
            if not isinstance(item, dict):
                continue
            cid = resolve_char(str(item.get("character") or ""))
            iid = str(item.get("info_id") or "")
            if cid and iid:
                explicit_info_ids.add(iid)
                if (cid, iid) not in first_learned_at:
                    first_learned_at[(cid, iid)] = (order, sid, str(sc.get("title") or sid))
        who_list = [resolve_char(w) for w in (slots.get("who") or [])]
        for iid in scene_learns_edges.get(sid, []):
            if iid not in explicit_info_ids:
                for cid in who_list:
                    if (cid, iid) not in first_learned_at:
                        first_learned_at[(cid, iid)] = (order, sid, str(sc.get("title") or sid))

    epistemic_leaks: List[Dict[str, Any]] = []
    timeline: List[Dict[str, Any]] = []
    presence: Dict[Tuple[str, str], List[Dict[str, Any]]] = {}

    for sc in scenes:
        sid = str(sc["id"])
        order = _safe_float(sc.get("order"), 0.0)
        stitle = str(sc.get("title") or sid)
        slots = sc.get("slots") if isinstance(sc.get("slots"), dict) else {}
        who_raw = slots.get("who") or []
        who_resolved = [resolve_char(w) for w in who_raw]
        when_str = str(slots.get("when") or "").strip()
        where_str = str(slots.get("where") or "").strip()
        epi = slots.get("epistemic") if isinstance(slots.get("epistemic"), dict) else {}

        # Track spatiotemporal presence
        if when_str and where_str:
            for cid in who_resolved:
                presence.setdefault((cid, when_str), []).append({
                    "scene_id": sid,
                    "scene_title": stitle,
                    "order": order,
                    "where": where_str,
                })

        # Step 1: apply this scene's legitimate `learns`
        scene_learned_records: List[Dict[str, Any]] = []
        explicit_info_ids_now: Set[str] = set()
        for item in epi.get("learns", []) or []:
            if not isinstance(item, dict):
                continue
            cid = resolve_char(str(item.get("character") or ""))
            iid = str(item.get("info_id") or "")
            via = str(item.get("via") or "场景内得知")
            if not cid or not iid:
                continue
            explicit_info_ids_now.add(iid)
            known.setdefault(cid, {})
            if iid not in known[cid]:
                known[cid][iid] = {"order": float(order), "scene_id": sid, "via": via}
            scene_learned_records.append({
                "character": cid,
                "character_display": char_display(cid),
                "info_id": iid,
                "info_display": info_display(iid),
                "via": via,
            })

        for iid in scene_learns_edges.get(sid, []):
            if iid not in explicit_info_ids_now:
                for cid in who_resolved:
                    known.setdefault(cid, {})
                    if iid not in known[cid]:
                        known[cid][iid] = {"order": float(order), "scene_id": sid, "via": "场景线索揭示"}
                        scene_learned_records.append({
                            "character": cid,
                            "character_display": char_display(cid),
                            "info_id": iid,
                            "info_display": info_display(iid),
                            "via": "场景线索揭示",
                        })

        # Step 2: check `requires` against cumulative character knowledge
        scene_req_records: List[Dict[str, Any]] = []
        scene_leaks_here: List[Dict[str, Any]] = []
        for req in epi.get("requires", []) or []:
            if not isinstance(req, dict):
                continue
            cid = resolve_char(str(req.get("character") or ""))
            iid = str(req.get("info_id") or "")
            reason = str(req.get("reason") or "")
            if not cid or not iid:
                continue
            has_info = iid in known.get(cid, {})
            rec = {
                "character": cid,
                "character_display": char_display(cid),
                "info_id": iid,
                "info_display": info_display(iid),
                "reason": reason,
                "satisfied": has_info,
            }
            scene_req_records.append(rec)
            if not has_info:
                later = first_learned_at.get((cid, iid))
                if later and later[0] > float(order):
                    later_desc = f"该角色直到更晚的场景 [{later[1]}: {later[2]}]（order={later[0]}）才获知此信息！"
                    later_scene_id = later[1]
                else:
                    later_desc = "该角色在全剧终前从未通过任何合法途径（初始设定或前置 learns）获知此信息！"
                    later_scene_id = None
                leak = {
                    "scene_id": sid,
                    "scene_title": stitle,
                    "order": order,
                    "character": cid,
                    "character_display": char_display(cid),
                    "info_id": iid,
                    "info_display": info_display(iid),
                    "reason": reason,
                    "later_learned_scene_id": later_scene_id,
                    "detail": (
                        f"在场景 [{sid}: {stitle}]（order={order}），角色 {char_display(cid)} 的言行/推理"
                        f"要求其已知 {info_display(iid)}（原因：{reason or '剧情依赖'}），但{later_desc}"
                    ),
                }
                epistemic_leaks.append(leak)
                scene_leaks_here.append(leak)

        # Step 3: record `conceals`
        scene_conceals: List[Dict[str, Any]] = []
        for c_item in epi.get("conceals", []) or []:
            if not isinstance(c_item, dict):
                continue
            cid = resolve_char(str(c_item.get("character") or ""))
            iid = str(c_item.get("info_id") or "")
            if cid and iid:
                scene_conceals.append({
                    "character": cid,
                    "character_display": char_display(cid),
                    "info_id": iid,
                    "info_display": info_display(iid),
                })

        timeline.append({
            "scene_id": sid,
            "order": order,
            "act_or_chapter": str(sc.get("act_or_chapter") or ""),
            "title": stitle,
            "when": when_str,
            "where": where_str,
            "who": who_resolved,
            "who_display": [char_display(c) for c in who_resolved],
            "learns": scene_learned_records,
            "requires": scene_req_records,
            "conceals": scene_conceals,
            "leaks_count": len(scene_leaks_here),
            "cumulative_snapshot": {
                cid: sorted(cmap.keys()) for cid, cmap in sorted(known.items())
            },
        })

    # Detect spatiotemporal conflicts
    st_conflicts: List[Dict[str, Any]] = []
    for (cid, when_str), entries in sorted(presence.items()):
        distinct_places = sorted({e["where"] for e in entries})
        if len(distinct_places) >= 2:
            sc_ids = [e["scene_id"] for e in entries]
            places_detail = " / ".join(
                f"{e['scene_id']}({e['where']})" for e in entries
            )
            st_conflicts.append({
                "character": cid,
                "character_display": char_display(cid),
                "when": when_str,
                "locations": distinct_places,
                "scene_ids": sc_ids,
                "entries": entries,
                "detail": (
                    f"角色 {char_display(cid)} 在同一时间槽「{when_str}」同时出现在多个地点："
                    f"{places_detail}，构成物理时空分身穿帮！"
                ),
            })

    epistemic_result = {
        "leaks": epistemic_leaks,
        "timeline": timeline,
        "final_knowledge": {
            cid: sorted(cmap.keys()) for cid, cmap in sorted(known.items())
        },
    }
    spatiotemporal_result = {
        "conflicts": st_conflicts,
    }
    return epistemic_result, spatiotemporal_result


# ---------------------------------------------------------------------------
# 6. Sieve 2: Island, Chekhov's Gun Foreshadowing & Keystone Leverage
# ---------------------------------------------------------------------------

def _run_sieve2(
    node_map: Dict[str, Dict[str, Any]],
    edges: List[Dict[str, Any]],
    provenance: Dict[str, Set[str]],
    grounded: Dict[str, str],
) -> Dict[str, Any]:
    story_ids = set(node_map.keys())
    undir_adj: Dict[str, Set[str]] = {nid: set() for nid in story_ids}
    # Directed influence graph for keystone downstream reach
    dir_out: Dict[str, Set[str]] = {nid: set() for nid in story_ids}
    in_deg: Dict[str, int] = {nid: 0 for nid in story_ids}
    out_deg: Dict[str, int] = {nid: 0 for nid in story_ids}
    foreshadow_payoff_links: Dict[str, List[str]] = {nid: [] for nid in story_ids}
    question_answers: Dict[str, List[str]] = {}

    for ed in edges:
        if not isinstance(ed, dict):
            continue
        ekind = str(ed.get("kind") or "")
        if ekind not in LOGICAL_EDGE_KINDS:
            continue
        u = str(ed.get("source") or "")
        v = str(ed.get("target") or "")
        if u not in story_ids or v not in story_ids:
            continue

        undir_adj[u].add(v)
        undir_adj[v].add(u)

        if ekind == "requires":
            # u requires v => v feeds u
            dir_out[v].add(u)
            out_deg[v] += 1
            in_deg[u] += 1
            foreshadow_payoff_links[v].append(u)
        elif ekind == "contradicts":
            dir_out[u].add(v)
            dir_out[v].add(u)
            out_deg[u] += 1
            out_deg[v] += 1
            in_deg[u] += 1
            in_deg[v] += 1
        else:
            dir_out[u].add(v)
            out_deg[u] += 1
            in_deg[v] += 1
            if ekind in ("foreshadows", "supports", "attacks", "undermines", "answers"):
                foreshadow_payoff_links[u].append(v)

        if ekind in ("answers", "supports") and node_map[v]["kind"] == "Question":
            question_answers.setdefault(v, []).append(u)

    # Incorporate set-union Gate A provenance (premise -> conclusion)
    for cid, prems in provenance.items():
        if cid not in story_ids:
            continue
        for p in prems:
            if p not in story_ids:
                continue
            undir_adj[p].add(cid)
            undir_adj[cid].add(p)
            dir_out[p].add(cid)
            foreshadow_payoff_links[p].append(cid)

    # Determine active roots from Question nodes (Q_goal, Q_conflict, Q_tiebreak)
    q_roots = {
        nid
        for nid, nd in node_map.items()
        if nd["kind"] == "Question"
    }
    if not q_roots:
        # Fallback when ledger has no Question nodes: all nodes with at least one logical edge
        q_roots = {nid for nid in story_ids if undir_adj[nid]}

    # Reachability via undirected logical edges + backward provenance propagation (set-union fixed!)
    reachable: Set[str] = set()
    stack = list(q_roots)
    while stack:
        cur = stack.pop()
        if cur in reachable:
            continue
        reachable.add(cur)
        for nb in undir_adj.get(cur, ()):
            if nb not in reachable:
                stack.append(nb)
        for prem in provenance.get(cur, ()):
            if prem in story_ids and prem not in reachable:
                stack.append(prem)

    shelved_islands: List[str] = []
    intentional_red_herrings: List[str] = []
    cold_backups: List[str] = []
    unpaid_foreshadows: List[Dict[str, Any]] = []
    orphan_islands: List[Dict[str, Any]] = []
    seen_unpaid_fs: Set[str] = set()

    for nid in sorted(story_ids):
        nd = node_map[nid]
        if nd["kind"] in ("Question", "Gap"):
            continue
        if nid not in reachable:
            shelved_islands.append(nid)
            if nd["status"] == "red_herring":
                intentional_red_herrings.append(nid)
            elif nd["status"] == "cold_backup":
                cold_backups.append(nid)
            elif nd["kind"] == "Foreshadow":
                seen_unpaid_fs.add(nid)
                unpaid_foreshadows.append({
                    "node_id": nid,
                    "title": nd["title"],
                    "scene_id": nd.get("scene_id"),
                    "reason": "island_and_unpaid",
                    "detail": f"伏笔节点 [{nid}: {nd['title']}] 既未连入核心悬念/冲突主链，也无任何回收指向（契诃夫之枪遗忘风险）。",
                })
            else:
                orphan_islands.append({
                    "node_id": nid,
                    "kind": nd["kind"],
                    "title": nd["title"],
                    "scene_id": nd.get("scene_id"),
                    "detail": f"节点 [{nid}: {nd['title']}] 未连接到任何核心问题（Q_goal / Q_conflict），属于第 2 筛孤岛节点。",
                })

    # Also check Foreshadow nodes that exist in the graph but have zero outgoing payoff/impact links
    for nid in sorted(story_ids):
        nd = node_map[nid]
        if (
            nd["kind"] == "Foreshadow"
            and nd["status"] not in ("resolved", "red_herring", "cold_backup")
            and nid not in seen_unpaid_fs
            and not foreshadow_payoff_links.get(nid)
        ):
            seen_unpaid_fs.add(nid)
            unpaid_foreshadows.append({
                "node_id": nid,
                "title": nd["title"],
                "scene_id": nd.get("scene_id"),
                "reason": "no_payoff_link",
                "detail": f"伏笔节点 [{nid}: {nd['title']}] 尚未连接任何回收/兑现节点（无 foreshadows/supports/answers 下游连边）。",
            })

    # Unresolved Q_goal check
    unresolved_goals: List[Dict[str, Any]] = []
    for nid in sorted(q_roots):
        nd = node_map[nid]
        if nd.get("q_type") == "Q_goal" and nd["status"] != "resolved":
            ans_nodes = question_answers.get(nid, [])
            valid_in_answers = [a for a in ans_nodes if grounded.get(a) == "IN"]
            if not valid_in_answers:
                unresolved_goals.append({
                    "node_id": nid,
                    "title": nd["title"],
                    "scene_id": nd.get("scene_id"),
                    "candidate_answers": ans_nodes,
                    "detail": (
                        f"主线目标疑问 [{nid}: {nd['title']}] 尚未收束（status={nd['status']}，"
                        f"尚无 Grounded=IN 的有效答案连入）。"
                    ),
                })

    # Keystone Leverage for every story node
    keystone_leverage: Dict[str, Dict[str, Any]] = {}
    for nid in sorted(story_ids):
        # Compute downstream reach via directed influence graph
        visited: Set[str] = set()
        dfs = list(dir_out.get(nid, ()))
        while dfs:
            cur = dfs.pop()
            if cur == nid or cur in visited:
                continue
            visited.add(cur)
            for nxt in dir_out.get(cur, ()):
                if nxt not in visited and nxt != nid:
                    dfs.append(nxt)
        ind = in_deg[nid]
        outd = out_deg[nid]
        dreach = len(visited)
        score = round(ind + outd + 1.5 * dreach, 2)
        keystone_leverage[nid] = {
            "node_id": nid,
            "title": node_map[nid]["title"],
            "kind": node_map[nid]["kind"],
            "in_degree": ind,
            "out_degree": outd,
            "downstream_reach": dreach,
            "leverage_score": score,
        }

    top_keystones = sorted(
        keystone_leverage.values(),
        key=lambda x: (-x["leverage_score"], x["node_id"]),
    )[:8]

    return {
        "active_roots": sorted(q_roots),
        "reachable_nodes": sorted(reachable),
        "provenance": {k: sorted(v) for k, v in sorted(provenance.items())},
        "shelved_islands": shelved_islands,
        "intentional_red_herrings": intentional_red_herrings,
        "cold_backups": cold_backups,
        "unpaid_foreshadows": unpaid_foreshadows,
        "orphan_islands": orphan_islands,
        "unresolved_goals": unresolved_goals,
        "keystone_leverage": keystone_leverage,
        "top_keystones": top_keystones,
    }


# ---------------------------------------------------------------------------
# 7. Sieve 3: Plausibility / Deus-Ex-Machina + FactorGraph Sensitivity
# ---------------------------------------------------------------------------

def _run_sieve3(
    ledger: Dict[str, Any], node_map: Dict[str, Dict[str, Any]]
) -> Tuple[Dict[str, Any], Optional[Dict[str, Any]]]:
    deus_warnings: List[Dict[str, Any]] = []
    ooc_warnings: List[Dict[str, Any]] = []

    for nid, nd in sorted(node_map.items()):
        cost = nd.get("assumptions_cost") or {}
        if not isinstance(cost, dict):
            continue
        unseeded = _safe_int(cost.get("unseeded_assumptions"), 0)
        coinc = str(cost.get("coincidence_level") or "low").lower()
        ooc = bool(cost.get("ooc_risk", False))
        note = str(cost.get("note") or "")

        if unseeded >= 2 or coinc == "high":
            reasons = []
            if unseeded >= 2:
                reasons.append(f"含 {unseeded} 个无前置铺垫假设")
            if coinc == "high":
                reasons.append("巧合度=high")
            deus_warnings.append({
                "node_id": nid,
                "title": nd["title"],
                "scene_id": nd.get("scene_id"),
                "unseeded_assumptions": unseeded,
                "coincidence_level": coinc,
                "note": note,
                "detail": (
                    f"节点 [{nid}: {nd['title']}] 存在机械降神 / 牵强巧合风险（{'，'.join(reasons)}）"
                    + (f"：{note}" if note else "。")
                ),
            })

        if ooc:
            ooc_warnings.append({
                "node_id": nid,
                "title": nd["title"],
                "scene_id": nd.get("scene_id"),
                "note": note,
                "detail": (
                    f"节点 [{nid}: {nd['title']}] 标记为人物 OOC 风险"
                    + (f"：{note}" if note else "，行为与角色核心动机存在偏离。")
                ),
            })

    sieve3_result = {
        "deus_ex_machina_warnings": deus_warnings,
        "ooc_warnings": ooc_warnings,
    }

    fm = ledger.get("factor_model")
    if not isinstance(fm, dict) or not fm:
        return sieve3_result, None

    fg = FactorGraph()
    for v in fm.get("variables", []) or []:
        fg.add_var(str(v))
    for v, p in (fm.get("priors") or {}).items():
        fg.add_prior(str(v), float(p))
    for item in fm.get("noisy_and", []) or []:
        fg.add_noisy_and(
            name=str(item.get("name") or "noisy_and"),
            inputs=[str(i) for i in item.get("inputs", [])],
            output=str(item["output"]),
            strength=float(item.get("strength", 0.9)),
            leak=float(item.get("leak", 0.05)),
        )
    for item in fm.get("implications", []) or []:
        fg.add_implication(
            name=str(item.get("name") or "implication"),
            cause=str(item["cause"]),
            effect=str(item["effect"]),
            p_eff_if_cause=float(item.get("p_eff_if_cause", 0.9)),
            p_eff_if_not=float(item.get("p_eff_if_not", 0.1)),
        )
    for item in fm.get("mutual_exclusions", []) or []:
        fg.add_mutual_exclusion(
            name=str(item.get("name") or "mutex"),
            v1=str(item["v1"]),
            v2=str(item["v2"]),
            penalty=float(item.get("penalty", 0.02)),
        )
    for item in fm.get("testimony_channels", []) or []:
        fg.add_testimony_channel(
            name=str(item.get("name") or "testimony"),
            true_var=str(item["true_var"]),
            honest_var=str(item["honest_var"]),
            says_true_obs=int(item.get("says_true_obs", 1)),
            p_match_if_honest=float(item.get("p_match_if_honest", 0.95)),
            p_lie_flip=float(item.get("p_lie_flip", 0.85)),
        )
    for item in fm.get("xor_choices", []) or []:
        fg.add_xor_choice(
            name=str(item.get("name") or "xor"),
            vars_list=[str(x) for x in item.get("vars", [])],
        )

    evidence = {str(k): (1 if int(v) != 0 else 0) for k, v in (fm.get("evidence") or {}).items()}
    labels = {str(k): str(v) for k, v in (fm.get("evidence_labels") or {}).items()}
    targets = [str(t) for t in (fm.get("targets") or [])]

    free_vars = [v for v in fg.variables if v not in evidence]
    if len(free_vars) > 18:
        return sieve3_result, {
            "skipped": True,
            "reason": f"自由变量数为 {len(free_vars)}，超过精确枚举上限 18。",
            "posteriors": {},
            "sensitivity": {},
            "redundant_clues": [],
        }

    posteriors: Dict[str, float] = {}
    sensitivity: Dict[str, List[Dict[str, Any]]] = {}
    max_abs_delta_by_clue: Dict[str, float] = {k: 0.0 for k in evidence}
    max_group_contrib_by_clue: Dict[str, float] = {k: 0.0 for k in evidence}
    jointly_necessary_groups: List[Dict[str, Any]] = []

    ev_keys = sorted(evidence.keys())
    max_group_size = 3 if len(ev_keys) <= 10 else (2 if len(ev_keys) <= 15 else 1)

    def _safe_lo(p: float) -> float:
        pc = max(1e-9, min(1.0 - 1e-9, p))
        return math.log(pc / (1.0 - pc))

    for tgt in targets:
        base_p = fg.infer_marginal(tgt, evidence)
        base_lo = _safe_lo(base_p)
        posteriors[tgt] = round(base_p, 4) + 0.0
        loo = fg.leave_one_out_influence(tgt, evidence)

        # Cache subset marginals (removing subset S of size 0..max_group_size) for fast exact group leave-out
        subset_cache: Dict[Tuple[str, ...], Tuple[float, float]] = {(): (base_p, base_lo)}
        for k_sz in range(1, max_group_size + 1):
            for grp in itertools.combinations(ev_keys, k_sz):
                if k_sz == 1:
                    k_only = grp[0]
                    p_wo = loo[k_only]["p_without"]
                    subset_cache[grp] = (p_wo, _safe_lo(p_wo))
                else:
                    reduced = {ek: ev for ek, ev in evidence.items() if ek not in grp}
                    p_wo = fg.infer_marginal(tgt, reduced)
                    subset_cache[grp] = (p_wo, _safe_lo(p_wo))

        # Per-clue conditional marginal contribution across all groups G containing clue_k (size 1..max_group_size):
        # delta(clue_k | E \ S) = |logOdds(E \ S) - logOdds(E \ (S U {clue_k}))|
        clue_group_max_for_tgt: Dict[str, float] = {k: abs(loo[k]["delta_log_odds"]) for k in ev_keys}
        for k_sz in range(2, max_group_size + 1):
            for grp in itertools.combinations(ev_keys, k_sz):
                _, lo_wo_grp = subset_cache[grp]
                for c_k in grp:
                    rest = tuple(x for x in grp if x != c_k)
                    _, lo_wo_rest = subset_cache[rest]
                    cond_shift = abs(lo_wo_rest - lo_wo_grp)
                    if cond_shift > clue_group_max_for_tgt[c_k]:
                        clue_group_max_for_tgt[c_k] = cond_shift

        # Identify minimal jointly-necessary groups (size 2..max_group_size):
        # each member has LOO < 0.05, no proper subset shifts >= 0.05, and removing the full group shifts >= 0.05.
        found_min_groups: List[Set[str]] = []
        for k_sz in range(2, max_group_size + 1):
            for grp in itertools.combinations(ev_keys, k_sz):
                grp_set = set(grp)
                if any(prev <= grp_set for prev in found_min_groups):
                    continue
                if not all(abs(loo[c_k]["delta_log_odds"]) < 0.05 for c_k in grp):
                    continue
                p_wo_grp, lo_wo_grp = subset_cache[grp]
                grp_dlo = round(base_lo - lo_wo_grp, 4) + 0.0
                if abs(grp_dlo) < 0.05:
                    continue
                # Ensure no proper non-empty subset already causes >= 0.05 shift
                proper_already_shifts = False
                for sub_sz in range(1, k_sz):
                    for sub in itertools.combinations(grp, sub_sz):
                        if abs(base_lo - subset_cache[sub][1]) >= 0.05:
                            proper_already_shifts = True
                            break
                    if proper_already_shifts:
                        break
                if proper_already_shifts:
                    continue
                found_min_groups.append(grp_set)
                jointly_necessary_groups.append({
                    "target": tgt,
                    "clues": list(grp),
                    "labels": [labels.get(c_k, c_k) for c_k in grp],
                    "p_with": round(base_p, 4) + 0.0,
                    "p_without_group": round(p_wo_grp, 4) + 0.0,
                    "delta_p": round(base_p - p_wo_grp, 4) + 0.0,
                    "delta_log_odds": grp_dlo,
                })

        ranked_items: List[Dict[str, Any]] = []
        for clue_k, metrics in loo.items():
            abs_dlo = abs(metrics["delta_log_odds"])
            grp_max = round(clue_group_max_for_tgt[clue_k], 4) + 0.0
            if abs_dlo > max_abs_delta_by_clue.get(clue_k, 0.0):
                max_abs_delta_by_clue[clue_k] = abs_dlo
            if grp_max > max_group_contrib_by_clue.get(clue_k, 0.0):
                max_group_contrib_by_clue[clue_k] = grp_max
            if abs_dlo >= 1.0:
                impact = "high"
            elif abs_dlo >= 0.2:
                impact = "medium"
            elif abs_dlo >= 0.05:
                impact = "low"
            elif grp_max >= 0.05:
                impact = "joint"
            else:
                impact = "redundant"
            ranked_items.append({
                "clue": clue_k,
                "label": labels.get(clue_k, clue_k),
                "evidence_value": evidence[clue_k],
                "impact_level": impact,
                "max_group_delta_log_odds": grp_max,
                **metrics,
            })
        ranked_items.sort(key=lambda x: (-max(abs(x["delta_log_odds"]), x["max_group_delta_log_odds"]), x["clue"]))
        sensitivity[tgt] = ranked_items

    redundant_clues: List[Dict[str, Any]] = []
    if targets:
        for clue_k in ev_keys:
            max_dlo = max_abs_delta_by_clue.get(clue_k, 0.0)
            max_grp = max_group_contrib_by_clue.get(clue_k, 0.0)
            # Only flag redundant if NEITHER single LOO NOR any group (size <= max_group_size) containing it shifts >= 0.05
            if max_dlo < 0.05 and max_grp < 0.05:
                redundant_clues.append({
                    "clue": clue_k,
                    "label": labels.get(clue_k, clue_k),
                    "max_abs_delta_log_odds": round(max_dlo, 4) + 0.0,
                    "max_group_delta_log_odds": round(max_grp, 4) + 0.0,
                    "detail": (
                        f"线索 [{clue_k}: {labels.get(clue_k, clue_k)}] 在单条留一法与组留出（≤{max_group_size}）中"
                        f"最大 |ΔlogOdds| = {max(max_dlo, max_grp):.4f} < 0.05，存在条件独立（d-分离）或冗余“假关键线索”风险。"
                    ),
                })

    factor_audit = {
        "skipped": False,
        "variables_count": len(fg.variables),
        "free_variables_count": len(free_vars),
        "evidence": evidence,
        "evidence_labels": labels,
        "targets": targets,
        "posteriors": posteriors,
        "sensitivity": sensitivity,
        "primary_target": targets[0] if targets else None,
        "redundant_clues": redundant_clues,
        "jointly_necessary_groups": jointly_necessary_groups,
        "group_leave_out_max_size": max_group_size,
    }
    return sieve3_result, factor_audit


# ---------------------------------------------------------------------------
# 8. Swanson ABC Cross-Scene Bridge Discovery
# ---------------------------------------------------------------------------

def discover_bridges(
    ledger: Dict[str, Any],
    limit: int = 10,
    unpaid_ids: Optional[Set[str]] = None,
    cold_ids: Optional[Set[str]] = None,
) -> List[Dict[str, Any]]:
    """
    Scan shared anchors across distinct scenes for pairs of nodes with NO existing edge.
    Ranks high-value cross-scene foreshadowing/callback bridge opportunities.
    """
    node_map = _normalize_nodes(ledger)
    scene_order = {
        str(s["id"]): _safe_float(s.get("order"), 0.0)
        for s in _safe_list(ledger.get("scenes"))
        if isinstance(s, dict) and s.get("id")
    }

    existing_pairs: Set[Tuple[str, str]] = set()
    for ed in ledger.get("edges", []):
        if not isinstance(ed, dict):
            continue
        u, v = str(ed.get("source") or ""), str(ed.get("target") or "")
        if u and v:
            existing_pairs.add((min(u, v), max(u, v)))
    for rl in ledger.get("rules", []) or []:
        if not isinstance(rl, dict):
            continue
        cid = str(rl.get("conclusion_id") or "")
        for p in rl.get("required_premises", []) or []:
            ps = str(p)
            if ps and cid:
                existing_pairs.add((min(ps, cid), max(ps, cid)))

    # Build anchor inverted index (HashMap)
    anchor_index: Dict[str, Set[str]] = {}
    anchor_weights = {
        "what": 0.35,
        "theme": 0.28,
        "where": 0.24,
        "who": 0.18,
        "when": 0.18,
    }

    for nid, nd in node_map.items():
        if nd["kind"] == "Gap":
            continue
        anchors = nd.get("anchors") or {}
        if not isinstance(anchors, dict):
            continue
        for field_name in ("who", "when", "where", "what", "theme"):
            val = anchors.get(field_name)
            items = val if isinstance(val, list) else ([val] if val else [])
            for raw_item in items:
                norm = str(raw_item).strip()
                if norm:
                    anchor_index.setdefault(f"{field_name}:{norm}", set()).add(nid)

    pair_anchors: Dict[Tuple[str, str], List[str]] = {}
    for akey, nids in anchor_index.items():
        if len(nids) < 2:
            continue
        sorted_nids = sorted(nids)
        for i in range(len(sorted_nids)):
            for j in range(i + 1, len(sorted_nids)):
                u, v = sorted_nids[i], sorted_nids[j]
                if (u, v) in existing_pairs:
                    continue
                su, sv = node_map[u].get("scene_id"), node_map[v].get("scene_id")
                # Must span distinct scenes (or distinct chapters/source_refs when scene_id is None)
                if su is not None and sv is not None and su == sv:
                    continue
                if su is None and sv is None and node_map[u].get("source_ref") == node_map[v].get("source_ref"):
                    continue
                pair_anchors.setdefault((u, v), []).append(akey)

    unpaid_ids = unpaid_ids or set()
    cold_ids = cold_ids or set()
    candidates: List[Dict[str, Any]] = []

    for (u, v), shared in pair_anchors.items():
        nu, nv = node_map[u], node_map[v]
        ou = scene_order.get(str(nu.get("scene_id") or ""), 0.0)
        ov = scene_order.get(str(nv.get("scene_id") or ""), 0.0)
        # Order chronologically: earlier node as source, later node as target
        if ov < ou:
            u, v = v, u
            nu, nv = nv, nu
            ou, ov = ov, ou

        score = 0.0
        for akey in shared:
            atype = akey.split(":", 1)[0]
            score += anchor_weights.get(atype, 0.15)

        # Narrative leverage bonuses
        if u in unpaid_ids or v in unpaid_ids:
            score += 0.28
        if u in cold_ids or v in cold_ids or nu["status"] == "cold_backup" or nv["status"] == "cold_backup":
            score += 0.22
        if nu["kind"] == "Foreshadow" or nv["kind"] == "Foreshadow":
            score += 0.15
        if nu["kind"] in ("Question", "Hyp") or nv["kind"] in ("Question", "Hyp"):
            score += 0.12
        dist = abs(ov - ou)
        if dist >= 1:
            score += min(0.15, 0.03 * dist)
        score = round(min(0.99, score), 3)

        # Suggest most natural edge kind
        if nv["kind"] == "Question":
            suggested_kind = "answers"
        elif nu["kind"] == "Foreshadow":
            suggested_kind = "foreshadows"
        elif nu["kind"] == "Claim" or nv["kind"] == "Claim":
            suggested_kind = "supports"
        else:
            suggested_kind = "foreshadows" if dist >= 2 else "supports"

        shared_sorted = sorted(shared)
        candidates.append({
            "source": u,
            "target": v,
            "source_title": nu["title"],
            "target_title": nv["title"],
            "source_kind": nu["kind"],
            "target_kind": nv["kind"],
            "source_scene": nu.get("scene_id"),
            "target_scene": nv.get("scene_id"),
            "shared_anchors": shared_sorted,
            "score": score,
            "suggested_edge_kind": suggested_kind,
            "rationale": (
                f"跨场景共享锚点 [{', '.join(shared_sorted)}]：可将 [{u}: {nu['title']}] "
                f"与 [{v}: {nv['title']}] 桥接为 `{suggested_kind}`，增强伏笔呼应或逻辑闭环。"
            ),
        })

    candidates.sort(key=lambda x: (-x["score"], x["source"], x["target"]))
    result: List[Dict[str, Any]] = []
    for idx, item in enumerate(candidates[:limit], start=1):
        item["id"] = f"BR_{idx:02d}"
        result.append(item)
    return result


# ---------------------------------------------------------------------------
# 9. Max-Heap Priority Focus Queue Assembly
# ---------------------------------------------------------------------------

def _build_focus_queue(
    dung: Dict[str, Any],
    epistemic: Dict[str, Any],
    spatiotemporal: Dict[str, Any],
    sieve2: Dict[str, Any],
    sieve3: Dict[str, Any],
    factor_audit: Optional[Dict[str, Any]],
    bridges: List[Dict[str, Any]],
    top_k: int = 5,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    heap: List[Tuple[float, int, Dict[str, Any]]] = []
    seq = 0

    def push_issue(
        issue_type: str,
        title: str,
        message: str,
        node_ids: List[str],
        scene_ids: List[str],
        question: str,
        suggested_options: List[str],
        quick_action: Optional[Dict[str, Any]] = None,
        priority_boost: float = 0.0,
    ) -> None:
        nonlocal seq
        seq += 1
        base_prio, severity, cat_label, plain_category, why_it_matters = ISSUE_PRIORITIES[issue_type]
        prio = round(min(0.999, base_prio + priority_boost), 3)
        item = {
            "id": f"ISS_{seq:03d}",
            "type": issue_type,
            "category_label": cat_label,
            "plain_category": plain_category,
            "why_it_matters": why_it_matters,
            "priority": prio,
            "severity": severity,
            "title": title,
            "message": message,
            "node_ids": [n for n in node_ids if n],
            "scene_ids": [s for s in scene_ids if s],
            "question": question,
            "suggested_options": suggested_options,
            "quick_action": quick_action or {"type": "jump_only", "target_id": (node_ids or scene_ids or [""])[0], "payload": {}},
        }
        heapq.heappush(heap, (-prio, seq, item))

    # 1. Epistemic Leaks (0.98)
    for leak in epistemic["leaks"]:
        s_ids = [leak["scene_id"]]
        if leak.get("later_learned_scene_id"):
            s_ids.append(leak["later_learned_scene_id"])
        push_issue(
            issue_type="EPISTEMIC_LEAK",
            title=f"信息差穿帮：{leak['character_display']} 提前知晓 {leak['info_display']}",
            message=leak["detail"],
            node_ids=[leak["info_id"]],
            scene_ids=s_ids,
            question=f"在 {leak['scene_id']} 之前，{leak['character_display']} 究竟是如何得知 {leak['info_display']} 的？",
            suggested_options=[
                f"在前置场景补写一条 {leak['character_display']} 获知 {leak['info_id']} 的 learns 铺垫",
                f"将 {leak['info_id']} 写入该角色的 initial_knowledge（开场前已知）",
                f"修改 {leak['scene_id']} 的台词/动作，推迟该推理至获知信息之后再揭晓",
            ],
        )

    # 2. Hard Conflicts (0.95)
    for hc in dung["hard_conflicts"]:
        push_issue(
            issue_type="HARD_CONFLICT",
            title=f"硬逻辑冲突：{', '.join(hc['node_ids'][:2])}",
            message=hc["detail"],
            node_ids=hc["node_ids"],
            scene_ids=[],
            question="这两项已锁定事实/规则不能同时为真，你打算保留哪一条作为铁律？",
            suggested_options=[
                "修正后期剧情事实，使其严格遵守前置 Rule 设定（避免吃书）",
                "为前置 Rule 补充明确例外条件/代价补丁，并新增对应 Fact/Rule 节点",
                "将其中一条改为角色误判/撒谎（降级为 Claim 并挂载 P_honest）",
            ],
        )

    # 3. Spatiotemporal Conflicts (0.94)
    for st in spatiotemporal["conflicts"]:
        push_issue(
            issue_type="SPATIOTEMPORAL_CONFLICT",
            title=f"时空分身：{st['character_display']} 在 {st['when']} 现身多地",
            message=st["detail"],
            node_ids=[],
            scene_ids=st["scene_ids"],
            question=f"{st['character_display']} 如何在「{st['when']}」同时出现在 {' 与 '.join(st['locations'])}？",
            suggested_options=[
                "错开其中一场的 slots.when 时间槽，保证合理通勤/转场耗时",
                "从其中一场的 slots.who 中移除该角色（改为电话/替身/监控出场）",
                "若为蓄意替身诡计，请拆分为真身与替身角色并显式建模",
            ],
        )

    # 4. Cascade Failures (0.90)
    for cf in dung["cascade_failures"]:
        push_issue(
            issue_type="CASCADE_FAILURE",
            title=f"前提坍塌：{cf['node_id']} 因 {cf['failed_premise']} 失效",
            message=cf["detail"],
            node_ids=[cf["node_id"], cf["failed_premise"]],
            scene_ids=[],
            question=f"由于前提 {cf['failed_premise']} 已失效，依赖它的 {cf['node_id']} 该如何处理？",
            suggested_options=[
                f"为 {cf['node_id']} 寻找新的可靠替代前提（新增 Fact + requires 边）",
                f"若 {cf['failed_premise']} 本身是 Gap，先补全缺失情节再关闭 Gap",
                f"顺势让 {cf['node_id']} 推论破产，并在下一场改为反转契机",
            ],
        )

    # 5. Logic Gaps (0.85)
    for gp in dung["logic_gaps"]:
        push_issue(
            issue_type="LOGIC_GAP",
            title=f"逻辑断层：{gp['node_id']} {gp['title']}",
            message=gp["detail"],
            node_ids=[gp["node_id"]],
            scene_ids=[gp["scene_id"]] if gp.get("scene_id") else [],
            question=f"原文/大纲在 {gp['node_id']} 处存在因果断层，是否现在补写过渡设定？",
            suggested_options=[
                "新增 1 条 Fact 事实节点补齐缺失因果，并将该 Gap 标为 resolved",
                "将缺失环节设计为悬念，转化为 Question (Q_conflict) 留到后文揭晓",
                "调整前序场景，删除依赖此断层的跳跃情节",
            ],
        )

    # 6. Sieve 3: Deus-Ex-Machina & OOC Risks (0.80 / 0.79)
    for dw in sieve3["deus_ex_machina_warnings"]:
        push_issue(
            issue_type="DEUS_EX_MACHINA_RISK",
            title=f"机械降神风险：{dw['node_id']} {dw['title']}",
            message=dw["detail"],
            node_ids=[dw["node_id"]],
            scene_ids=[dw["scene_id"]] if dw.get("scene_id") else [],
            question=f"节点 {dw['node_id']} 依赖过多未铺垫巧合，如何让这一转折更令人信服？",
            suggested_options=[
                "在前 1–3 场补埋 1 条 Foreshadow 伏笔节点并连向本节点，降低 unseeded_assumptions",
                "给转折加上代价或限制条件（改为人物主动布局而非天降巧合）",
                "保留高戏剧张力（如爽剧刻意为之），但在 note 写明题材豁免理由并调低巧合等级",
            ],
        )
    for ow in sieve3["ooc_warnings"]:
        push_issue(
            issue_type="OOC_RISK",
            title=f"人物 OOC 风险：{ow['node_id']} {ow['title']}",
            message=ow["detail"],
            node_ids=[ow["node_id"]],
            scene_ids=[ow["scene_id"]] if ow.get("scene_id") else [],
            question=f"角色在 {ow['node_id']} 的选择疑似违背核心动机，需要如何合理化？",
            suggested_options=[
                "补充角色被迫妥协的外部筹码/威胁（新增 Fact 压力源）",
                "在角色档案补齐隐藏动机或心理铺垫场景",
                "改写该场行为，使角色按既有性格做出更锐利的反制",
            ],
        )

    # 7. Multi-Interpretation Tiebreak (0.78)
    for tb in dung["tiebreaks"]:
        push_issue(
            issue_type="MULTI_INTERPRETATION_TIEBREAK",
            title=f"多不动点僵局：存在 {tb['extension_count']} 套自洽解释",
            message=tb["detail"],
            node_ids=tb["undecided_nodes"],
            scene_ids=[],
            question="当前已有证据无法在竞争假说间一锤定音，你是否需要新增破局铁证？",
            suggested_options=[
                "新增一条决定性 Fact 线索攻击落败假说（或支持胜出假说并否定对立面），收束为唯一不动点",
                "刻意保留双解悬念作为中段误导，待高潮场再投放破局物证",
                "将其中一条竞争假说标注为 red_herring（干扰项）",
            ],
        )

    # 8. Unresolved Goals (0.75)
    for ug in sieve2["unresolved_goals"]:
        push_issue(
            issue_type="UNRESOLVED_GOAL",
            title=f"核心悬念未收束：{ug['node_id']} {ug['title']}",
            message=ug["detail"],
            node_ids=[ug["node_id"]] + ug.get("candidate_answers", []),
            scene_ids=[ug["scene_id"]] if ug.get("scene_id") else [],
            question=f"主线核心疑问 {ug['node_id']} 尚无稳固（IN）的答案闭环，计划如何收尾？",
            suggested_options=[
                "将已有的 Hyp/Candidate 拍板转正并连出 answers 边指向该问题",
                "若本卷刻意留钩（如付费卡点/第一卷结尾），保持 open 并在下一卷承接",
                "补充关键物证让当前未决假说在 Dung 图中胜出为 IN",
            ],
        )

    # 9. Unpaid Foreshadowing (0.68)
    for uf in sieve2["unpaid_foreshadows"]:
        push_issue(
            issue_type="UNPAID_FORESHADOW",
            title=f"伏笔未回收：{uf['node_id']} {uf['title']}",
            message=uf["detail"],
            node_ids=[uf["node_id"]],
            scene_ids=[uf["scene_id"]] if uf.get("scene_id") else [],
            question=f"早期埋下的伏笔 {uf['node_id']} 尚未击发，你准备怎么处理这把契诃夫之枪？",
            suggested_options=[
                "在后期高潮场景新增回收连线（foreshadows / supports），完成闭环",
                "若本意就是误导观众的烟雾弹，将其 status 标记为 red_herring",
                "若留待续集/下一卷启用，将其 status 标记为 cold_backup（冷备份）",
            ],
            quick_action={
                "type": "tag_red_herring",
                "target_id": uf["node_id"],
                "payload": {"status": "red_herring"},
            },
        )

    # 10. Pending Approval (0.62)
    for pn in dung["pending_nodes"]:
        push_issue(
            issue_type="PENDING_APPROVAL",
            title=f"待拍板节点：{pn['node_id']} {pn['title']}",
            message=pn["detail"],
            node_ids=[pn["node_id"]],
            scene_ids=[],
            question=f"候选/假设节点 {pn['node_id']}（{pn['kind']}）是否由你拍板转正写入正式设定？",
            suggested_options=[
                "拍板转正：转为 Fact（status=locked）正式进入主线账本",
                "保留为待验假说：补充支撑/反驳线索后再定夺",
                "废弃或降级为 red_herring / cold_backup",
            ],
            quick_action={
                "type": "promote_node",
                "target_id": pn["node_id"],
                "payload": {"kind": "Fact", "status": "locked"},
            },
        )

    # 11. Redundant Clues from FactorGraph (0.58)
    if factor_audit and not factor_audit.get("skipped"):
        for rc in factor_audit.get("redundant_clues", []):
            push_issue(
                issue_type="REDUNDANT_CLUE",
                title=f"低敏冗余线索：{rc['clue']}（|ΔlogOdds|={rc['max_abs_delta_log_odds']}）",
                message=rc["detail"],
                node_ids=[],
                scene_ids=[],
                question=f"线索 {rc['clue']} 在概率因子图中对目标结论几乎无边际影响，是否需要重构其因果路径？",
                suggested_options=[
                    "检查是否存在隐变量缺失导致的 d-分离，为其接通独立因果链路",
                    "删减或合并该线索以压缩废戏、提升推理紧凑度",
                    "明确将其降级为氛围细节或烟雾弹（red_herring）",
                ],
            )

    # 12. Sieve 2 Orphan Islands (0.55)
    for isl in sieve2["orphan_islands"]:
        push_issue(
            issue_type="ISLAND",
            title=f"逻辑孤岛：{isl['node_id']} {isl['title']}",
            message=isl["detail"],
            node_ids=[isl["node_id"]],
            scene_ids=[isl["scene_id"]] if isl.get("scene_id") else [],
            question=f"节点 {isl['node_id']} 当前游离于核心悬念与冲突之外，应如何安置？",
            suggested_options=[
                "通过 Swanson 桥接或手动连线将其接入主线问题/伏笔链",
                "若为长线世界观储备，标记为 cold_backup（冷备份，不计入废戏警报）",
                "若为故意误导读者的烟雾弹，标记为 red_herring，或考虑删减瘦身",
            ],
            quick_action={
                "type": "tag_cold_backup",
                "target_id": isl["node_id"],
                "payload": {"status": "cold_backup"},
            },
        )

    # 12B. Preferred Enumeration Truncation Notice (0.48)
    if dung.get("preferred_truncated"):
        undec_sample = sorted(
            nid for nid, lbl in (dung.get("grounded") or {}).items() if lbl == "UNDECIDED"
        )[:10]
        trunc_reason = dung.get("preferred_truncation_reason") or "Preferred 枚举触达上限，已回退为 Grounded 底座。"
        push_issue(
            issue_type="PREFERRED_TRUNCATED",
            title="Preferred 多解分支枚举已截断（结果不完整）",
            message=trunc_reason,
            node_ids=undec_sample,
            scene_ids=[],
            question="当前未决互攻节点过多，Preferred 分支搜索已截断，是否需要收束部分冲突或拆分卷纲？",
            suggested_options=[
                "为关键竞争假说补充决定性 Fact 证据，减少未决节点数量至 24 个以内",
                "将非主线支线标为 cold_backup / red_herring 以缩小逻辑图规模",
                "按卷或按独立案件拆分账本分别审计",
            ],
        )

    # 13. Top Swanson ABC Bridge Opportunities (0.45)
    for br in bridges[:2]:
        if br["score"] >= 0.45:
            push_issue(
                issue_type="BRIDGE_OPPORTUNITY",
                title=f"跨场景桥接灵感：{br['source']} → {br['target']}",
                message=br["rationale"],
                node_ids=[br["source"], br["target"]],
                scene_ids=[s for s in (br.get("source_scene"), br.get("target_scene")) if s],
                question=f"是否采纳 Swanson 桥接，将 {br['source']} 与 {br['target']} 连成一条 `{br['suggested_edge_kind']}` 伏笔/呼应边？",
                suggested_options=[
                    f"一键采纳：新增 {br['source']} --{br['suggested_edge_kind']}--> {br['target']}",
                    "暂不采纳：保持两处意象仅作主题平行对照",
                ],
                quick_action={
                    "type": "accept_bridge",
                    "target_id": br["id"],
                    "payload": {
                        "source": br["source"],
                        "target": br["target"],
                        "kind": br["suggested_edge_kind"],
                        "note": f"Swanson 桥接（共享锚点: {', '.join(br['shared_anchors'])}）",
                    },
                },
            )

    all_issues: List[Dict[str, Any]] = []
    while heap:
        _, _, item = heapq.heappop(heap)
        all_issues.append(item)

    focus_queue = all_issues[: max(1, int(top_k))] if all_issues else []
    return focus_queue, all_issues


# ---------------------------------------------------------------------------
# 10. Top-Level Public Audit Orchestrator
# ---------------------------------------------------------------------------

def audit_ledger(
    ledger: Dict[str, Any],
    top_k: int = 5,
    bridge_limit: int = 10,
) -> Dict[str, Any]:
    """Run the full 5-structure Story Logic Studio audit pipeline."""
    validation = validate_ledger(ledger)
    node_map = _normalize_nodes(ledger)
    edges = [e for e in ledger.get("edges", []) if isinstance(e, dict)]

    # Gate A forward rules (with set-union provenance bug fixed!)
    fired_rules, provenance, newly_derived = _run_forward_rules(ledger, node_map)

    # Sieve 1: Dung pure-attack fixed points
    dung = _run_dung_audit(node_map, edges, fired_rules)

    # 5-slot Scene Epistemic & Spatiotemporal audit
    epistemic, spatiotemporal = _run_scene_audits(ledger, node_map)

    # Sieve 2: Island, Chekhov's Gun foreshadowing & keystone leverage
    sieve2 = _run_sieve2(node_map, edges, provenance, dung["grounded"])

    # Sieve 3: Plausibility / Deus-Ex-Machina + FactorGraph sensitivity
    sieve3, factor_audit = _run_sieve3(ledger, node_map)

    # Swanson ABC Cross-Scene Bridges
    unpaid_ids = {u["node_id"] for u in sieve2["unpaid_foreshadows"]}
    cold_ids = set(sieve2["cold_backups"])
    bridges = discover_bridges(
        ledger,
        limit=bridge_limit,
        unpaid_ids=unpaid_ids,
        cold_ids=cold_ids,
    )

    # Max-Heap Focus Queue
    focus_queue, all_issues = _build_focus_queue(
        dung=dung,
        epistemic=epistemic,
        spatiotemporal=spatiotemporal,
        sieve2=sieve2,
        sieve3=sieve3,
        factor_audit=factor_audit,
        bridges=bridges,
        top_k=top_k,
    )

    meta = ledger.get("meta") if isinstance(ledger.get("meta"), dict) else {}
    stats = {
        "schema_valid": validation["valid"],
        "characters_count": len(ledger.get("characters", []) or []),
        "scenes_count": len(ledger.get("scenes", []) or []),
        "nodes_count": len(node_map),
        "edges_count": len(edges),
        "fired_rules_count": len(fired_rules),
        "newly_derived_nodes": newly_derived,
        "hard_conflicts_count": len(dung["hard_conflicts"]),
        "cascade_failures_count": len(dung["cascade_failures"]),
        "epistemic_leaks_count": len(epistemic["leaks"]),
        "spatiotemporal_conflicts_count": len(spatiotemporal["conflicts"]),
        "preferred_extensions_count": len(dung["preferred_extensions"]),
        "preferred_truncated": bool(dung.get("preferred_truncated", False)),
        "preferred_truncation_reason": dung.get("preferred_truncation_reason"),
        "undermined_claims_count": len(dung["undermined_claims"]),
        "pending_nodes_count": len(dung["pending_nodes"]),
        "logic_gaps_count": len(dung["logic_gaps"]),
        "unpaid_foreshadows_count": len(sieve2["unpaid_foreshadows"]),
        "orphan_islands_count": len(sieve2["orphan_islands"]),
        "red_herrings_count": len(sieve2["intentional_red_herrings"]),
        "cold_backups_count": len(sieve2["cold_backups"]),
        "deus_ex_machina_count": len(sieve3["deus_ex_machina_warnings"]),
        "ooc_risks_count": len(sieve3["ooc_warnings"]),
        "bridges_count": len(bridges),
        "total_issues_count": len(all_issues),
        "critical_issues_count": sum(1 for i in all_issues if i["severity"] == "critical"),
    }

    return {
        "schema_version": SCHEMA_VERSION,
        "meta": meta,
        "validation": validation,
        "stats": stats,
        "gate_a": {
            "fired_rules": fired_rules,
            "newly_derived_nodes": newly_derived,
            "provenance": sieve2["provenance"],
        },
        "dung": dung,
        "epistemic": epistemic,
        "spatiotemporal": spatiotemporal,
        "sieve2": sieve2,
        "sieve3": sieve3,
        "factor_audit": factor_audit,
        "bridges": bridges,
        "focus_queue": focus_queue,
        "all_issues": all_issues,
    }


# ---------------------------------------------------------------------------
# 11. Markdown Generators (Reverse Outline & Full Audit Report)
# ---------------------------------------------------------------------------

def generate_outline_markdown(
    ledger: Dict[str, Any], audit_result: Optional[Dict[str, Any]] = None
) -> str:
    """Generate a structured Markdown reverse outline with timeline, epistemic table & foreshadow matrix."""
    res = audit_result if audit_result is not None else audit_ledger(ledger, top_k=5)
    meta = ledger.get("meta") or {}
    characters = ledger.get("characters") or []
    scenes = sorted(
        [s for s in _safe_list(ledger.get("scenes")) if isinstance(s, dict)],
        key=lambda s: (_safe_float(s.get("order"), 0.0), str(s.get("id", ""))),
    )
    node_map = _normalize_nodes(ledger)
    edges = ledger.get("edges") or []

    lines: List[str] = []
    lines.append(f"# 逆向大纲：{meta.get('title', '未命名作品')}")
    lines.append("")
    lines.append(f"- **体裁**：`{meta.get('format', 'unknown')}` ｜ **题材**：{meta.get('genre', '—')} ｜ **结构**：{meta.get('act_structure', '—')}")
    if meta.get("logline"):
        lines.append(f"- **核心梗概（Logline）**：{meta['logline']}")
    lines.append("")

    # 1. Characters
    lines.append("## 一、核心角色与初始认知边界")
    lines.append("")
    lines.append("| 角色 | 定位 | 核心动机 | 初始已知线索 | 隐藏秘密 |")
    lines.append("| :--- | :--- | :--- | :--- | :--- |")
    for ch in characters:
        init_k = ", ".join(ch.get("initial_knowledge") or []) or "无"
        secrets = "；".join(ch.get("secrets") or []) or "无"
        lines.append(
            f"| **{ch.get('name', ch.get('id'))}** (`{ch.get('id')}`) | {ch.get('role', '—')} | "
            f"{ch.get('core_motivation', '—')} | {init_k} | {secrets} |"
        )
    lines.append("")

    # 2. Scene Timeline (5-Slot)
    lines.append("## 二、场景时间线（Johnson-Laird 5 槽位）")
    lines.append("")
    for sc in scenes:
        slots = sc.get("slots") or {}
        who = ", ".join(slots.get("who") or []) or "—"
        what = "；".join(slots.get("what") or []) or "—"
        lines.append(
            f"### {sc.get('order')}. [{sc.get('id')}] {sc.get('act_or_chapter', '')} · {sc.get('title', '')}"
        )
        lines.append(f"- **时空人物**：`When={slots.get('when') or '—'}` ｜ `Where={slots.get('where') or '—'}` ｜ `Who={who}`")
        lines.append(f"- **核心事件**：{what}")
        if sc.get("summary"):
            lines.append(f"- **剧情摘要**：{sc['summary']}")
        if sc.get("hook_or_payoff"):
            lines.append(f"- **钩子 / 兑现**：{sc['hook_or_payoff']}")
        lines.append("")

    # 3. Epistemic Evolution Table
    lines.append("## 三、角色信息差演进表（Epistemic Timeline）")
    lines.append("")
    lines.append("| 顺序 | 场景 | 新增获知（Learns） | 场景依赖（Requires） | 刻意隐瞒（Conceals） | 穿帮检测 |")
    lines.append("| :---: | :--- | :--- | :--- | :--- | :---: |")
    for row in res["epistemic"]["timeline"]:
        learns_s = "；".join(f"{x['character_display']}←{x['info_id']}" for x in row["learns"]) or "—"
        reqs_s = "；".join(
            f"{'✅' if x['satisfied'] else '❌'}{x['character_display']}需{x['info_id']}"
            for x in row["requires"]
        ) or "—"
        conc_s = "；".join(f"{x['character_display']}隐瞒{x['info_id']}" for x in row["conceals"]) or "—"
        flag = f"⚠️ {row['leaks_count']} 处穿帮" if row["leaks_count"] else "✅ 正常"
        lines.append(f"| {row['order']} | `{row['scene_id']}` {row['title']} | {learns_s} | {reqs_s} | {conc_s} | {flag} |")
    lines.append("")

    # 4. Foreshadowing & Payoff Matrix
    lines.append("## 四、伏笔与核心问题回收矩阵")
    lines.append("")
    fs_nodes = [nd for nd in node_map.values() if nd["kind"] == "Foreshadow"]
    if fs_nodes:
        lines.append("| 伏笔 ID | 标题 | 埋设场景 | 状态 | 下游回收指向 | 审计判定 |")
        lines.append("| :--- | :--- | :--- | :---: | :--- | :--- |")
        unpaid_set = {u["node_id"] for u in res["sieve2"]["unpaid_foreshadows"]}
        for nd in sorted(fs_nodes, key=lambda x: x["id"]):
            payoffs = [
                f"{e['target']}({e['kind']})"
                for e in edges
                if e.get("source") == nd["id"] and e.get("kind") in ("foreshadows", "supports", "attacks", "answers")
            ]
            verdict = "⚠️ 未回收" if nd["id"] in unpaid_set else (
                "🎭 烟雾弹" if nd["status"] == "red_herring" else (
                    "🧊 冷备份" if nd["status"] == "cold_backup" else "✅ 已闭环"
                )
            )
            lines.append(
                f"| `{nd['id']}` | {nd['title']} | `{nd.get('scene_id') or '—'}` | `{nd['status']}` | "
                f"{', '.join(payoffs) or '无'} | {verdict} |"
            )
    else:
        lines.append("当前账本暂无显式 `Foreshadow` 节点。")
    lines.append("")

    # 5. Core Questions & Undermined Claims
    lines.append("## 五、主线悬念与已戳穿证词")
    lines.append("")
    for nid, nd in sorted(node_map.items()):
        if nd["kind"] == "Question":
            lines.append(f"- **`{nid}` ({nd.get('q_type') or 'Question'})** [{nd['status']}]：{nd['title']} — {nd['text']}")
    if res["dung"]["undermined_claims"]:
        lines.append("")
        lines.append("**已戳穿的证词/谎言（`P_honest = OUT`）**：")
        for uc in res["dung"]["undermined_claims"]:
            lines.append(f"- `{uc['claim_id']}` {uc['title']}（发言人：`{uc['speaker']}`，被 `{', '.join(uc['undermined_by'])}` 击穿）")
    lines.append("")

    return "\n".join(lines)


def generate_report_markdown(
    ledger: Dict[str, Any],
    audit_result: Optional[Dict[str, Any]] = None,
    top_k: int = 10,
) -> str:
    """Generate a full structured Markdown audit report."""
    res = audit_result if audit_result is not None else audit_ledger(ledger, top_k=top_k)
    meta = res.get("meta") or {}
    st = res["stats"]

    lines: List[str] = []
    lines.append(f"# 故事逻辑审计报告：{meta.get('title', '未命名作品')}")
    lines.append("")
    lines.append(f"> 体裁：`{meta.get('format', 'unknown')}` ｜ 题材：{meta.get('genre', '—')} ｜ Schema v{res['schema_version']}")
    lines.append("")

    # Summary KPI table
    lines.append("## 一、体检总览（三道筛 + 5 槽位场景审计）")
    lines.append("")
    lines.append("| 指标 | 数值 | 说明 |")
    lines.append("| :--- | :---: | :--- |")
    lines.append(f"| Schema 校验 | {'✅ 通过' if st['schema_valid'] else '❌ 有错'} | 角色 {st['characters_count']} / 场景 {st['scenes_count']} / 节点 {st['nodes_count']} / 连边 {st['edges_count']} |")
    lines.append(f"| 信息差穿帮 (`EPISTEMIC_LEAK`) | **{st['epistemic_leaks_count']}** | 角色在合法获知前使用了信息 |")
    lines.append(f"| 时空分身冲突 (`SPATIOTEMPORAL_CONFLICT`) | **{st['spatiotemporal_conflicts_count']}** | 同一时间现身多个地点 |")
    lines.append(f"| 第 1 筛 · 硬冲突 / 吃书 (`HARD_CONFLICT`) | **{st['hard_conflicts_count']}** | 锁定事实或规则冲突 / 被击倒 |")
    lines.append(f"| 第 1 筛 · 前提连锁失效 (`CASCADE_FAILURE`) | **{st['cascade_failures_count']}** | 必要前提失效引发级联坍塌 |")
    lines.append(f"| 第 1 筛 · Preferred 解释分支数 | **{st['preferred_extensions_count']}** | `>= 2` 表示存在多套自洽解释待破局 |")
    lines.append(f"| 第 2 筛 · 未回收伏笔 / 孤岛 | **{st['unpaid_foreshadows_count']} / {st['orphan_islands_count']}** | 已区分烟雾弹 {st['red_herrings_count']}、冷备份 {st['cold_backups_count']} |")
    lines.append(f"| 第 3 筛 · 机械降神 / OOC 预警 | **{st['deus_ex_machina_count']} / {st['ooc_risks_count']}** | 高巧合、多无铺垫假设或动机违和 |")
    lines.append(f"| 待拍板候选 / 显式断层 | **{st['pending_nodes_count']} / {st['logic_gaps_count']}** | 需作者确认或补全 |")
    lines.append(f"| Swanson 跨场景桥接机会 | **{st['bridges_count']}** | 共享锚点但尚未连边的高价值组合 |")
    lines.append("")

    # Max-Heap Focus Queue
    lines.append(f"## 二、最大堆优先级修复队列（Top-{min(top_k, len(res['all_issues']))}）")
    lines.append("")
    queue = res["all_issues"][:top_k]
    if not queue:
        lines.append("✅ 未发现待修复问题，逻辑结构完全闭环！")
    else:
        for idx, item in enumerate(queue, start=1):
            lines.append(
                f"### {idx}. [{item['category_label']}] {item['title']} (`{item['type']}` · 优先级 `{item['priority']}` · `{item['severity']}`)"
            )
            lines.append(f"- **诊断**：{item['message']}")
            if item["node_ids"] or item["scene_ids"]:
                refs = []
                if item["node_ids"]:
                    refs.append("节点: " + ", ".join(f"`{n}`" for n in item["node_ids"]))
                if item["scene_ids"]:
                    refs.append("场景: " + ", ".join(f"`{s}`" for s in item["scene_ids"]))
                lines.append(f"- **定位**：{' ｜ '.join(refs)}")
            lines.append(f"- **焦点反问**：{item['question']}")
            lines.append("- **建议修复选项**：")
            for opt_i, opt in enumerate(item["suggested_options"], start=1):
                lines.append(f"  {opt_i}. {opt}")
            lines.append("")

    # Dung Preferred Extensions
    lines.append("## 三、Dung 攻击图不动点视图")
    lines.append("")
    lines.append(f"- 归约后底层攻击边总数：`{res['dung']['attack_edges_count']}`")
    for pv in res["dung"]["preferred_extensions"]:
        dist = ", ".join(pv["distinguishing_in"]) or "（唯一解，无分歧节点）"
        lines.append(f"- **{pv['label']} (`{pv['id']}`)**：IN={len(pv['in_nodes'])} / OUT={len(pv['out_nodes'])} / UNDEC={len(pv['undecided_nodes'])} ｜ 关键差异节点：`{dist}`")
    lines.append("")

    # Keystone Leverage
    lines.append("## 四、核心承重墙节点（Keystone Leverage Top-5）")
    lines.append("")
    lines.append("| 节点 | 类型 | 入度 | 出度 | 下游影响节点数 | 承重评分 |")
    lines.append("| :--- | :---: | :---: | :---: | :---: | :---: |")
    for ks in res["sieve2"]["top_keystones"][:5]:
        lines.append(
            f"| `{ks['node_id']}` {ks['title']} | `{ks['kind']}` | {ks['in_degree']} | "
            f"{ks['out_degree']} | {ks['downstream_reach']} | **{ks['leverage_score']}** |"
        )
    lines.append("")

    # FactorGraph Sensitivity
    fa = res.get("factor_audit")
    if fa and not fa.get("skipped") and fa.get("targets"):
        lines.append("## 五、第 3 筛概率因子图：关键线索留一法灵敏度（`ΔlogOdds`）")
        lines.append("")
        post_str = " ｜ ".join(f"`P({k}=1)` = **{v:.4f}**" for k, v in fa["posteriors"].items())
        lines.append(f"- **后验分布**：{post_str}")
        lines.append("")
        prim = fa["primary_target"]
        lines.append(f"针对主目标 **`{prim}`** 的留一法边际影响排序：")
        lines.append("")
        lines.append("| 线索变量 | 说明 | 保留时概率 | 移除后概率 | `ΔP` | `ΔlogOdds` | 判定 |")
        lines.append("| :--- | :--- | :---: | :---: | :---: | :---: | :---: |")
        for row in fa["sensitivity"].get(prim, []):
            lines.append(
                f"| `{row['clue']}` | {row['label']} | {row['p_with']:.4f} | {row['p_without']:.4f} | "
                f"{row['delta_p']:+.4f} | **{row['delta_log_odds']:+.4f}** | `{row['impact_level']}` |"
            )
        lines.append("")

    # Swanson Bridges
    if res["bridges"]:
        lines.append("## 六、Swanson ABC 跨场景伏笔/回调桥接建议")
        lines.append("")
        for br in res["bridges"][:5]:
            lines.append(
                f"- **`{br['id']}` (分值 {br['score']})**：`{br['source']}` ({br['source_title']}) "
                f"—`{br['suggested_edge_kind']}`→ `{br['target']}` ({br['target_title']}) ｜ 共享锚点：`{', '.join(br['shared_anchors'])}`"
            )
        lines.append("")

    return "\n".join(lines)


# ---------------------------------------------------------------------------
# 11B. Incremental Graph-Memory Context, Safe Patch Merge & Offline Extractor
# ---------------------------------------------------------------------------

BASELINE_50K_NOVEL_CHARS = 50000

_PROP_KEYWORDS = (
    "黄铜怀表", "怀表", "翡翠玉佩", "玉佩", "黄铜哨子", "哨子", "银纽扣", "纽扣",
    "红泥", "红土", "钥匙", "血迹", "暗门", "密码", "信封", "监控", "录像",
    "伤痕", "戒指", "U盘", "日记", "照片", "匕首", "药瓶", "车票", "手套",
    "袖扣", "印章", "公章", "病历", "蓝图", "毒药", "录音", "纸条", "项链",
    "手稿", "契约", "打火机", "镇纸", "冰柱", "草药", "账簿", "档案",
    "明火", "红线", "寿元", "冷却",
)

_LOCATION_KEYWORDS = (
    "钟楼书房", "三号行李车厢", "行李车厢", "餐车尾箱", "餐车", "车厢", "包厢", "尾箱",
    "监控室", "地下机房", "地下车库", "地下室", "票务室", "调度室", "档案室", "保安室",
    "宴会厅", "会议室", "董事会", "审讯室", "实验室", "手术室", "图书馆", "书房",
    "大厅", "客厅", "玄关", "花圃", "花园", "走廊", "酒窖", "机房", "办公室",
    "医院", "病房", "警局", "法庭", "车站", "站台", "月台", "铁轨", "天台", "密室",
    "餐厅", "卧室", "厨房", "阳台", "阁楼", "后院", "仓库", "车库", "书店", "咖啡馆",
    "咖啡厅", "酒吧", "酒店", "别墅", "古宅", "灯塔", "船舱", "甲板", "码头", "电梯",
    "车内", "酒馆", "客栈", "大殿", "悬崖", "海崖",
)

_RULE_RE = re.compile(
    r"(?:规则|铁律|守则|禁令|禁忌|严禁|禁止|不得|必须|冷却\s*\d+\s*小时|代价|"
    r"一旦[^，。！？\n]{1,18}(?:就会|便会|必将|立刻|即死|失效|反噬))"
)
_SCENE_HEADER_RE = re.compile(
    r"(?:【第[0-9一二三四五六七八九十百千万]+[章节场幕集回][^】\n]{0,16}】[^\n。！？]{0,28}|"
    r"第[0-9一二三四五六七八九十百千万]+[章节场幕集回][^\n。！？]{0,24}|"
    r"\b(?:INT\./EXT|EXT\./INT|INT|EXT)\.\s*[^\n]+|"
    r"(?:内/外景|内景|外景)\s*[·・:：\-\s][^\n]+)"
)
_BRACKET_EP_SLUG_RE = re.compile(
    r"^\s*【(第[0-9一二三四五六七八九十百千万]+[章节场幕集回][^】\n]{0,16})】\s*([^\n]*)\s*$"
)
_EN_SCENE_SLUG_RE = re.compile(
    r"^\s*(?:INT\./EXT|EXT\./INT|INT|EXT)\.\s*([^-–—\n]+?)(?:\s*[-–—]\s*([^\n]+))?\s*$",
    re.IGNORECASE,
)
_CN_SCENE_SLUG_RE = re.compile(
    r"^\s*(?:内/外景|内景|外景)\s*[·・:：\-\s]\s*([^·・\-–—\s\n]+)(?:\s*[·・\-–—\s]+\s*([^\n]+))?"
)
_SLUG_LOC_TIME_SPLIT_RE = re.compile(
    r"^\s*(.+?)\s*[-–—]\s*(日|夜|晨|昏|晚|清晨|傍晚|黄昏|深夜|午夜|凌晨|白天|白昼|晚上|"
    r"DAY|NIGHT|MORNING|EVENING|DAWN|DUSK|MIDNIGHT|CONTINUOUS|LATER)\s*$",
    re.IGNORECASE,
)
_TIME_CUE_RE = re.compile(
    r"(?:Day\s*\d+\s*[0-2]?\d[:：][0-5]\d|Night\s*\d+\s*[0-2]?\d[:：][0-5]\d|"
    r"[0-2]?\d[:：][0-5]\d|午夜[0零]点|深夜|午夜|凌晨|傍晚|黄昏|次日|次晨|当晚|三年前|五年前|十年前|"
    r"\b(?:DAY|NIGHT|MORNING|EVENING|DAWN|DUSK|MIDNIGHT)\b)",
    re.IGNORECASE,
)
_SCRIPT_DIALOGUE_RE = re.compile(
    r"^([\u4e00-\u9fa5A-Za-z][\u4e00-\u9fa5A-Za-z0-9_]{0,5})(?:\s*[（(]([^）)\n]{1,18})[）)])?\s*[:：]\s*[“\"「『]?(.+?)[”\"」』]?$"
)
_EN_SCRIPT_DIALOGUE_RE = re.compile(
    r"^([A-Z][A-Za-z0-9_ ]{1,18})(?:\s*\(([^)\n]{1,24})\))?\s*:\s*[\"“]?(.+?)[\"”]?$"
)
_NARRATIVE_DIALOGUE_RE = re.compile(
    r"([\u4e00-\u9fa5]{1,5}?)(?:冷笑|皱眉|低声|大声|怒极|急忙|连忙|缓缓|突然|冷冷|沉声|冷声|厉声|淡淡|微微)?(?:说道|说|道|喊道|喊|宣布|喝道|警告|厉声道|冷声道|沉声道|笑道|叫道|问道|问|大喊|惊呼|低语|冷笑|否认|矢口否认|辩解|辩称|声称|宣称|"
    r"低声道|咬定|回道|反驳|质问|解释|交代|承认|摇头|怒道|怒喝|淡淡道|微笑道|嗤笑)"
    r"[^“\"「『\n]{0,12}[“\"「『]([^”\"」』]+)[”\"」』]"
)
_SPEAKER_MOOD_SUFFIX_RE = re.compile(
    r"(?:冷笑|皱眉|低声|大声|怒极|怒|急忙|连忙|缓缓|暗自|冷冷|沉声|冷声|厉声|淡淡|微笑|摇头)$"
)
_ROLE_TITLE_PREFIX_RE = re.compile(
    r"^(?:商人|富商|管家|医生|警官|侦探|警长|教授|律师|老板|经理|总裁|秘书|保姆|侍者|乘客|"
    r"嫌疑人|目击者|受害者|死者|船长|车长|少爷|小姐|大小姐|真千金|假千金|学徒|店主|乘务员|"
    r"检票官|保安|厨师|司机|护士|记者|编辑|作家|导演|演员|检察官|法官|道长|法师|宗主|长老)"
    r"([\u4e00-\u9fa5]{2,3})$"
)
_QUOTED_SPEECH_RE = re.compile(r"[“「『]([^”」』]{2,120})[”」』]")
_DENIAL_RE = re.compile(
    r"(?:绝没|从未|没有去过|没去过|没离开|不是我|根本没|不可能|胡说|撒谎|否认|一直在|并未|绝非|never left|didn't go|wasn't me)",
    re.IGNORECASE,
)
_EVIDENCE_REFUTE_RE = re.compile(
    r"(?:监控|录像|拍到|铁证|证实|戳穿|拆穿|化验|指纹|DNA|存证|时间戳|蓝图|亲眼看到|揭穿|footage|camera|proves)",
    re.IGNORECASE,
)
_RULE_VIOLATION_RE = re.compile(
    r"(?:违背|无视|打破|强行|连续.{0,6}次|零损耗|无冷却|毫发无损|点燃|擅自)"
)
_QUESTION_RE = re.compile(
    r"(?:[？?]$|究竟|到底|为什么|为何|是谁|怎么可能|如何才能|真凶是谁|真相究竟)"
)
_DISCOVERY_RE = re.compile(
    r"(?:发现|摸到|藏着|沾着|遗落|闪过|露出|捡到|夹着|刻着|残留|注意|看见|特写|滑落|揣走|藏在)"
)
_NON_SPEAKER_PREFIXES = {
    "此时", "这时", "突然", "忽然", "然而", "但是", "随后", "接着", "同时",
    "众人", "大家", "屏幕", "镜头", "声音", "系统", "规则", "守则", "现场",
    "NOTE", "SCENE", "TIME", "PLACE", "TITLE", "ACT", "INT", "EXT",
}


def _strip_speaker_decorations(raw_name: str) -> str:
    s = str(raw_name or "").strip()
    if not s:
        return ""
    prev = None
    while prev != s:
        prev = s
        s = _SPEAKER_MOOD_SUFFIX_RE.sub("", s).strip()
    m_role = _ROLE_TITLE_PREFIX_RE.match(s)
    if m_role:
        s = m_role.group(1).strip()
    return s


def _canonicalize_char_name(
    raw_name: str,
    norm_name_to_id: Dict[str, str],
    id_to_name: Dict[str, str],
) -> Tuple[str, Optional[str]]:
    """
    Normalize a speaker/character name and match against existing characters
    (case-insensitive exact match OR occupation-prefix alias like 商人周明 <-> 周明).
    Returns (canonical_name, matched_char_id_or_None).
    """
    raw_clean = str(raw_name or "").strip()
    if not raw_clean:
        return "", None
    stripped = _strip_speaker_decorations(raw_clean) or raw_clean

    for cand in (stripped, raw_clean):
        key = cand.lower()
        if key in norm_name_to_id:
            cid = norm_name_to_id[key]
            return id_to_name.get(cid, cand), cid

    # Check if an existing character's stripped form matches our stripped form (e.g. existing 商人周明 vs new 周明)
    s_low = stripped.lower()
    if len(stripped) >= 2:
        for cid, existing_name in id_to_name.items():
            ex_stripped = _strip_speaker_decorations(existing_name).lower()
            if ex_stripped and ex_stripped == s_low:
                return existing_name, cid

    return stripped, None


def _estimate_tokens(text: str) -> int:
    """Estimate LLM tokens for mixed CJK + ASCII text (~1.5 CJK chars or 4 ASCII chars per token)."""
    if not text:
        return 0
    cjk = 0
    other = 0
    for ch in text:
        code = ord(ch)
        if (0x4E00 <= code <= 0x9FFF) or (0x3000 <= code <= 0x303F) or (0xFF00 <= code <= 0xFFEF):
            cjk += 1
        else:
            other += 1
    return max(1, int(math.ceil(cjk / 1.5 + other / 4.0)))


def _estimate_tokens_from_char_count(char_count: int) -> int:
    if char_count <= 0:
        return 0
    return max(1, int(math.ceil(char_count / 1.55)))


def _truncate_label(text: str, max_len: int = 26) -> str:
    cleaned = re.sub(r"\s+", " ", text).strip(" ，。！？；：、\"“”「」『』")
    if len(cleaned) <= max_len:
        return cleaned
    return cleaned[: max_len - 1] + "…"


def _extract_anchor_strings(node: Dict[str, Any]) -> List[str]:
    anchors = node.get("anchors") or {}
    if not isinstance(anchors, dict):
        return []
    out: List[str] = []
    for k in ("who", "where", "what", "theme", "when"):
        val = anchors.get(k)
        items = val if isinstance(val, list) else ([val] if val else [])
        for it in items:
            s = str(it).strip()
            if s and s not in out:
                out.append(s)
    return out


def build_compact_graph_context(
    ledger: Dict[str, Any],
    focus_node_ids: Optional[List[str]] = None,
    raw_text_chars: int = 0,
) -> Dict[str, Any]:
    """
    Build an ultra-compact, token-saving text digest of the existing story graph
    (no full prose!) so an LLM only reads existing nodes, scene timeline, active
    character knowledge, and open questions/foreshadows.
    """
    meta = ledger.get("meta") if isinstance(ledger.get("meta"), dict) else {}
    characters = [c for c in _safe_list(ledger.get("characters")) if isinstance(c, dict) and c.get("id")]
    scenes_sorted = sorted(
        [s for s in _safe_list(ledger.get("scenes")) if isinstance(s, dict) and s.get("id")],
        key=lambda s: (_safe_float(s.get("order"), 0.0), str(s.get("id"))),
    )
    scene_map = {str(s["id"]): s for s in scenes_sorted}
    node_map = _normalize_nodes(ledger)
    edges = [e for e in _safe_list(ledger.get("edges")) if isinstance(e, dict)]
    rules = [r for r in _safe_list(ledger.get("rules")) if isinstance(r, dict)]

    # Lightweight audit pass for character knowledge, unpaid foreshadows, and active alerts
    fired_rules, provenance, _ = _run_forward_rules(ledger, dict(node_map))
    dung = _run_dung_audit(node_map, edges, fired_rules)
    epistemic, spatiotemporal = _run_scene_audits(ledger, node_map)
    sieve2 = _run_sieve2(node_map, edges, provenance, dung["grounded"])

    open_question_ids = sorted(
        nid
        for nid, nd in node_map.items()
        if nd["kind"] == "Question" and nd["status"] != "resolved"
    )
    unpaid_fs_ids = sorted(u["node_id"] for u in sieve2["unpaid_foreshadows"])

    # Determine included subset (either full graph or focused 1-hop neighborhood)
    clean_focus = [str(x).strip() for x in (focus_node_ids or []) if str(x).strip()]
    focus_mode = bool(clean_focus)
    if focus_mode:
        included_nodes: Set[str] = set()
        included_scenes: Set[str] = set()
        for fid in clean_focus:
            if fid in node_map:
                included_nodes.add(fid)
                if node_map[fid].get("scene_id") in scene_map:
                    included_scenes.add(str(node_map[fid]["scene_id"]))
            elif fid in scene_map:
                included_scenes.add(fid)
                for nid, nd in node_map.items():
                    if nd.get("scene_id") == fid:
                        included_nodes.add(nid)
        # Expand 1-hop across edges and Gate-A rules
        frontier = set(included_nodes)
        for ed in edges:
            src, tgt = str(ed.get("source") or ""), str(ed.get("target") or "")
            if src in frontier and tgt in node_map:
                included_nodes.add(tgt)
            if tgt in frontier and src in node_map:
                included_nodes.add(src)
        for rl in rules:
            cid = str(rl.get("conclusion_id") or "")
            prems = [str(p) for p in (rl.get("required_premises") or [])]
            if cid in frontier:
                included_nodes.update(p for p in prems if p in node_map)
            if any(p in frontier for p in prems) and cid in node_map:
                included_nodes.add(cid)
        # Always retain open questions & unpaid foreshadows so LLM preserves story targets
        included_nodes.update(open_question_ids)
        included_nodes.update(unpaid_fs_ids)
        for nid in list(included_nodes):
            sc_ref = node_map[nid].get("scene_id")
            if sc_ref and sc_ref in scene_map:
                included_scenes.add(str(sc_ref))
        # Ensure at least the latest scene is present for timeline continuity
        if scenes_sorted and not included_scenes:
            included_scenes.add(str(scenes_sorted[-1]["id"]))
    else:
        included_nodes = set(node_map.keys())
        included_scenes = set(scene_map.keys())

    included_scene_list = [s for s in scenes_sorted if str(s["id"]) in included_scenes]
    included_node_list = [node_map[nid] for nid in sorted(included_nodes)]
    included_edges = [
        e
        for e in edges
        if str(e.get("source") or "") in (included_nodes | included_scenes)
        and str(e.get("target") or "") in (included_nodes | included_scenes)
    ]

    lines: List[str] = []
    meta_parts = [
        f"标题:{meta.get('title', '未命名')}",
        f"体裁:{meta.get('format', 'novel')}",
    ]
    if meta.get("genre"):
        meta_parts.append(f"题材:{meta['genre']}")
    if meta.get("logline"):
        meta_parts.append(f"梗概:{_truncate_label(str(meta['logline']), 60)}")
    lines.append("[META] " + " | ".join(meta_parts))

    if characters:
        lines.append("[CHARACTERS]")
        final_k = epistemic.get("final_knowledge", {})
        for ch in characters:
            cid = str(ch["id"])
            cname = str(ch.get("name") or cid)
            crole = str(ch.get("role") or "character")
            known_ids = final_k.get(cid, ch.get("initial_knowledge") or [])
            known_s = ",".join(str(k) for k in known_ids) if known_ids else "无"
            lines.append(f"- {cid}({cname}/{crole}) 已知:[{known_s}]")

    if included_scene_list:
        lines.append("[SCENES]")
        for sc in included_scene_list:
            slots = sc.get("slots") if isinstance(sc.get("slots"), dict) else {}
            when_s = str(slots.get("when") or "-")
            where_s = str(slots.get("where") or "-")
            who_s = ",".join(str(w) for w in (slots.get("who") or [])) or "-"
            lines.append(
                f"- {sc['id']} | #{sc.get('order', 0)} | {when_s} | {where_s} | who:{who_s} | {sc.get('title', sc['id'])}"
            )

    if included_node_list:
        lines.append("[NODES]")
        for nd in included_node_list:
            extras: List[str] = []
            if nd.get("scene_id"):
                extras.append(f"sc={nd['scene_id']}")
            if nd.get("speaker"):
                extras.append(f"speaker={nd['speaker']}")
            if nd.get("q_type"):
                extras.append(str(nd["q_type"]))
            g_lbl = dung["grounded"].get(nd["id"])
            if g_lbl and g_lbl != "IN":
                extras.append(f"dung={g_lbl}")
            anc = _extract_anchor_strings(nd)[:4]
            if anc:
                extras.append("anchors=" + "/".join(anc))
            extra_s = f" ({', '.join(extras)})" if extras else ""
            lines.append(f"- {nd['id']} [{nd['kind']}/{nd['status']}] {nd['title']}{extra_s}")

    if included_edges:
        edge_tokens = [
            f"{e.get('source')}-{e.get('kind')}->{e.get('target')}" for e in included_edges
        ]
        lines.append("[EDGES] " + "; ".join(edge_tokens))

    if open_question_ids:
        lines.append("[OPEN_QUESTIONS]")
        for qid in open_question_ids:
            q = node_map[qid]
            lines.append(f"- {qid} ({q.get('q_type') or 'Q_goal'}): {q['title']}")

    if unpaid_fs_ids:
        lines.append("[UNPAID_FORESHADOWS]")
        for fid in unpaid_fs_ids:
            fnd = node_map[fid]
            lines.append(f"- {fid}: {fnd['title']} (sc={fnd.get('scene_id') or '-'})")

    active_alerts: List[str] = []
    for lk in epistemic["leaks"]:
        active_alerts.append(f"信息差穿帮:{lk['scene_id']}/{lk['character']}缺{lk['info_id']}")
    for hc in dung["hard_conflicts"]:
        active_alerts.append(f"硬冲突:{','.join(hc['node_ids'][:2])}")
    for stc in spatiotemporal["conflicts"]:
        active_alerts.append(f"时空分身:{stc['character']}@{stc['when']}")
    if active_alerts:
        lines.append("[ACTIVE_ALERTS] " + "; ".join(active_alerts[:5]))

    prompt_context = "\n".join(lines)
    graph_tokens = _estimate_tokens(prompt_context)
    raw_chars_int = max(0, int(raw_text_chars or 0))
    raw_tokens = _estimate_tokens_from_char_count(raw_chars_int) if raw_chars_int > 0 else 0
    saved_tokens = max(0, raw_tokens - graph_tokens) if raw_tokens > 0 else 0
    saved_pct = round(100.0 * saved_tokens / raw_tokens, 1) if raw_tokens > 0 else 0.0

    baseline_50k_tokens = _estimate_tokens_from_char_count(BASELINE_50K_NOVEL_CHARS)
    baseline_50k_saved_pct = round(
        100.0 * max(0, baseline_50k_tokens - graph_tokens) / baseline_50k_tokens, 1
    )

    return {
        "prompt_context": prompt_context,
        "included_node_ids": sorted(included_nodes),
        "included_scene_ids": [str(s["id"]) for s in included_scene_list],
        "open_question_ids": open_question_ids,
        "unpaid_foreshadow_ids": unpaid_fs_ids,
        "stats": {
            "nodes_included": len(included_node_list),
            "total_nodes": len(node_map),
            "scenes_included": len(included_scene_list),
            "total_scenes": len(scenes_sorted),
            "edges_included": len(included_edges),
            "focus_mode": focus_mode,
            "prompt_chars": len(prompt_context),
            "estimated_graph_tokens": graph_tokens,
            "raw_text_chars": raw_chars_int,
            "estimated_raw_text_tokens": raw_tokens,
            "saved_tokens": saved_tokens,
            "saved_pct": saved_pct,
            "baseline_50k_novel_tokens": baseline_50k_tokens,
            "baseline_50k_novel_saved_pct": baseline_50k_saved_pct,
        },
    }


def _valid_pos(pos: Any) -> Optional[Tuple[float, float]]:
    if not isinstance(pos, dict):
        return None
    x, y = pos.get("x"), pos.get("y")
    if isinstance(x, (int, float)) and isinstance(y, (int, float)):
        return float(x), float(y)
    return None


def _is_overlapping(
    x: float,
    y: float,
    occupied: List[Tuple[float, float]],
    dx_min: float = 250.0,
    dy_min: float = 140.0,
) -> bool:
    for ox, oy in occupied:
        if abs(ox - x) < dx_min and abs(oy - y) < dy_min:
            return True
    return False


def _allocate_position(
    target_x: float,
    target_y: float,
    occupied: List[Tuple[float, float]],
    y_step: float = 175.0,
    col_step: float = 310.0,
    max_y: float = 1080.0,
) -> Dict[str, int]:
    x = float(target_x)
    y = float(target_y)
    guard = 0
    while _is_overlapping(x, y, occupied) and guard < 200:
        guard += 1
        y += y_step
        if y > max_y:
            y = 260.0
            x += col_step
    occupied.append((x, y))
    return {"x": int(round(x)), "y": int(round(y))}


def _unique_id(desired: str, used: Set[str], prefix: str, tag: str = "") -> str:
    base = re.sub(r"[^A-Za-z0-9_\-]", "_", str(desired or "").strip()) or prefix
    if base not in used:
        used.add(base)
        return base
    if tag:
        tagged = f"{base}_{tag}"
        if tagged not in used:
            used.add(tagged)
            return tagged
    idx = 2
    while f"{base}_{idx}" in used:
        idx += 1
    final_id = f"{base}_{idx}"
    used.add(final_id)
    return final_id


def merge_incremental_patch(
    ledger: Dict[str, Any],
    patch: Dict[str, Any],
    paragraph_id: str = "",
    paragraph_index: int = 0,
    auto_position: bool = True,
) -> Dict[str, Any]:
    """
    Safely merge an incremental JSON patch ({characters?, scenes?, nodes?, edges?})
    into an existing story ledger WITHOUT scrambling existing layout or duplicating IDs.
    Preserves intentional edge references to existing nodes while remapping colliding new IDs.
    """
    updated = copy.deepcopy(ledger) if isinstance(ledger, dict) else {}
    updated.setdefault("schema_version", SCHEMA_VERSION)
    if not isinstance(updated.get("meta"), dict):
        updated["meta"] = {"title": "未命名故事", "format": "novel", "version": "2.0"}
    for lk in ("characters", "scenes", "nodes", "edges", "rules"):
        if not isinstance(updated.get(lk), list):
            updated[lk] = []

    if not isinstance(patch, dict):
        return {
            "ledger": updated,
            "added_character_ids": [],
            "added_scene_ids": [],
            "added_node_ids": [],
            "added_edge_ids": [],
            "id_remap": {},
        }

    tag = re.sub(r"[^A-Za-z0-9_]", "", str(paragraph_id or "")) or (
        f"P{_safe_int(paragraph_index):02d}" if paragraph_index else ""
    )
    origin_ref = str(paragraph_id or "").strip() or (
        f"P{_safe_int(paragraph_index):02d}" if paragraph_index else ""
    )

    # Snapshot existing IDs & layout positions (NEVER mutate existing positions!)
    existing_chars_by_id: Dict[str, Dict[str, Any]] = {}
    existing_chars_norm_to_id: Dict[str, str] = {}
    existing_chars_id_to_name: Dict[str, str] = {}
    for ch in updated["characters"]:
        if isinstance(ch, dict) and ch.get("id"):
            cid = str(ch["id"])
            existing_chars_by_id[cid] = ch
            cname = str(ch.get("name") or cid).strip()
            existing_chars_id_to_name[cid] = cname
            if cname:
                existing_chars_norm_to_id[cname.lower()] = cid

    existing_scenes_by_id: Dict[str, Dict[str, Any]] = {}
    existing_nodes_by_id: Dict[str, Dict[str, Any]] = {}
    existing_edge_ids: Set[str] = set()
    existing_edge_triples: Set[Tuple[str, str, str]] = set()
    occupied: List[Tuple[float, float]] = []
    scene_positions: Dict[str, Tuple[float, float]] = {}
    max_x = -250.0
    max_order = 0.0

    for sc in updated["scenes"]:
        if isinstance(sc, dict) and sc.get("id"):
            sid = str(sc["id"])
            existing_scenes_by_id[sid] = sc
            max_order = max(max_order, _safe_float(sc.get("order"), 0.0))
            pos = _valid_pos(sc.get("position"))
            if pos:
                occupied.append(pos)
                scene_positions[sid] = pos
                max_x = max(max_x, pos[0])

    for nd in updated["nodes"]:
        if isinstance(nd, dict) and nd.get("id"):
            nid = str(nd["id"])
            existing_nodes_by_id[nid] = nd
            pos = _valid_pos(nd.get("position"))
            if pos:
                occupied.append(pos)
                max_x = max(max_x, pos[0])

    for ed in updated["edges"]:
        if isinstance(ed, dict):
            if ed.get("id"):
                existing_edge_ids.add(str(ed["id"]))
            existing_edge_triples.add(
                (str(ed.get("source") or ""), str(ed.get("target") or ""), str(ed.get("kind") or ""))
            )

    used_char_ids: Set[str] = set(existing_chars_by_id.keys())
    used_entity_ids: Set[str] = set(existing_scenes_by_id.keys()) | set(existing_nodes_by_id.keys())
    used_edge_ids: Set[str] = set(existing_edge_ids)

    char_remap: Dict[str, str] = {}
    char_name_remap: Dict[str, str] = {}
    id_remap: Dict[str, str] = {}
    added_character_ids: List[str] = []
    added_scene_ids: List[str] = []
    added_node_ids: List[str] = []
    added_edge_ids: List[str] = []

    # 1. Merge characters (deduplicate by id OR case-insensitive / role-prefix canonical name)
    for raw_ch in _safe_list(patch.get("characters")):
        if not isinstance(raw_ch, dict):
            continue
        raw_id = str(raw_ch.get("id") or "").strip()
        raw_name = str(raw_ch.get("name") or raw_id).strip()
        if not raw_name and not raw_id:
            continue
        if raw_id and raw_id in existing_chars_by_id:
            char_remap[raw_id] = raw_id
            canon_nm = existing_chars_id_to_name.get(raw_id, raw_name)
            if raw_name:
                char_name_remap[raw_name] = canon_nm
            continue

        canon_name, matched_id = _canonicalize_char_name(
            raw_name, existing_chars_norm_to_id, existing_chars_id_to_name
        )
        if matched_id:
            if raw_id:
                char_remap[raw_id] = matched_id
            if raw_name:
                char_name_remap[raw_name] = canon_name
            continue

        new_cid = _unique_id(raw_id or f"char_{len(used_char_ids) + 1}", used_char_ids, "char", tag)
        if raw_id and raw_id != new_cid:
            char_remap[raw_id] = new_cid
        final_name = canon_name or raw_name or new_cid
        if raw_name and raw_name != final_name:
            char_name_remap[raw_name] = final_name
        ch_obj = {
            "id": new_cid,
            "name": final_name,
            "role": str(raw_ch.get("role") or "supporting"),
            "core_motivation": str(raw_ch.get("core_motivation") or ""),
            "secrets": _safe_str_list(raw_ch.get("secrets")),
            "initial_knowledge": _safe_str_list(raw_ch.get("initial_knowledge")),
        }
        updated["characters"].append(ch_obj)
        existing_chars_by_id[new_cid] = ch_obj
        existing_chars_id_to_name[new_cid] = final_name
        existing_chars_norm_to_id[final_name.lower()] = new_cid
        added_character_ids.append(new_cid)

    # Helper to remap character ref (either char_id or alias name) cleanly
    def _remap_char_ref(ref: str) -> str:
        r = str(ref or "").strip()
        if not r:
            return ""
        if r in char_remap:
            return char_remap[r]
        if r in existing_chars_by_id:
            return r
        _, matched_cid = _canonicalize_char_name(r, existing_chars_norm_to_id, existing_chars_id_to_name)
        return matched_cid or r

    def _remap_anchor_who(who_val: Any) -> List[str]:
        out_who: List[str] = []
        for item in _safe_str_list(who_val):
            mapped = char_name_remap.get(item, item)
            if mapped in char_remap:
                mapped = existing_chars_id_to_name.get(char_remap[mapped], mapped)
            elif mapped in existing_chars_id_to_name:
                mapped = existing_chars_id_to_name[mapped]
            else:
                cn, mcid = _canonicalize_char_name(mapped, existing_chars_norm_to_id, existing_chars_id_to_name)
                if mcid:
                    mapped = cn
                elif cn:
                    mapped = cn
            if mapped and mapped not in out_who:
                out_who.append(mapped)
        return out_who

    # Incremental right-hand column coordinate so canvas grows cleanly left-to-right
    base_col_x = (max_x + 310.0) if occupied else 60.0
    scene_cursor_x = base_col_x

    # 2. Merge scenes
    for raw_sc in _safe_list(patch.get("scenes")):
        if not isinstance(raw_sc, dict):
            continue
        raw_sid = str(raw_sc.get("id") or "").strip()
        raw_title = str(raw_sc.get("title") or raw_sid or "新场景").strip()
        # Idempotency: exact same existing scene ID & title => reuse without duplicating
        if raw_sid and raw_sid in existing_scenes_by_id:
            prev_sc = existing_scenes_by_id[raw_sid]
            if str(prev_sc.get("title") or "").strip() == raw_title:
                continue
        new_sid = _unique_id(raw_sid or f"sc_{len(updated['scenes']) + 1:02d}", used_entity_ids, "sc", tag)
        if raw_sid and raw_sid != new_sid:
            id_remap[raw_sid] = new_sid

        sc_copy = copy.deepcopy(raw_sc)
        sc_copy["id"] = new_sid
        sc_copy["title"] = raw_title
        raw_ord = sc_copy.get("order")
        if isinstance(raw_ord, (int, float)) and not isinstance(raw_ord, bool) and math.isfinite(raw_ord):
            max_order = max(max_order, float(raw_ord))
        else:
            parsed_ord = _safe_float(raw_ord, float("nan"))
            if math.isfinite(parsed_ord):
                sc_copy["order"] = int(parsed_ord) if parsed_ord.is_integer() else parsed_ord
                max_order = max(max_order, parsed_ord)
            else:
                max_order += 1.0
                sc_copy["order"] = int(max_order) if max_order.is_integer() else max_order
        sc_copy["act_or_chapter"] = str(sc_copy.get("act_or_chapter") or origin_ref or f"第{int(max_order)}场")
        sc_copy["summary"] = str(sc_copy.get("summary") or "")
        if not sc_copy.get("source_ref") and origin_ref:
            sc_copy["source_ref"] = origin_ref
        if origin_ref and not sc_copy.get("meta_origin"):
            sc_copy["meta_origin"] = origin_ref
        sc_copy["hook_or_payoff"] = str(sc_copy.get("hook_or_payoff") or "")

        slots = sc_copy.get("slots") if isinstance(sc_copy.get("slots"), dict) else {}
        dedup_who: List[str] = []
        for w in _safe_str_list(slots.get("who")):
            mw = _remap_char_ref(w)
            if mw and mw not in dedup_who:
                dedup_who.append(mw)
        slots["who"] = dedup_who
        slots["when"] = str(slots.get("when") or "")
        slots["where"] = str(slots.get("where") or "")
        slots["what"] = _safe_str_list(slots.get("what"))
        epi = slots.get("epistemic") if isinstance(slots.get("epistemic"), dict) else {}
        for sub_k in ("learns", "requires", "conceals"):
            clean_entries: List[Dict[str, Any]] = []
            for entry in _safe_list(epi.get(sub_k)):
                if isinstance(entry, dict) and entry.get("character") and entry.get("info_id"):
                    e_copy = dict(entry)
                    e_copy["character"] = _remap_char_ref(str(entry["character"]))
                    clean_entries.append(e_copy)
            epi[sub_k] = clean_entries
        slots["epistemic"] = epi
        sc_copy["slots"] = slots

        given_pos = _valid_pos(sc_copy.get("position"))
        if auto_position and (given_pos is None or _is_overlapping(given_pos[0], given_pos[1], occupied)):
            sc_copy["position"] = _allocate_position(scene_cursor_x, 60.0, occupied, y_step=200.0, col_step=340.0)
            scene_cursor_x = float(sc_copy["position"]["x"]) + 340.0
        elif given_pos is not None:
            occupied.append(given_pos)
        sc_pos = _valid_pos(sc_copy.get("position"))
        if sc_pos:
            scene_positions[new_sid] = sc_pos

        updated["scenes"].append(sc_copy)
        existing_scenes_by_id[new_sid] = sc_copy
        added_scene_ids.append(new_sid)

    # 3. Merge nodes
    node_col_x = (
        scene_positions[added_scene_ids[0]][0]
        if added_scene_ids and added_scene_ids[0] in scene_positions
        else base_col_x
    )
    node_cursor_y = 290.0 if added_scene_ids else 240.0

    for raw_nd in _safe_list(patch.get("nodes")):
        if not isinstance(raw_nd, dict):
            continue
        raw_nid = str(raw_nd.get("id") or "").strip()
        raw_title = str(raw_nd.get("title") or raw_nid or "新节点").strip()
        raw_text = str(raw_nd.get("text") or raw_title).strip()
        # Idempotency check: exact duplicate existing node (same id + same title + same text)
        if raw_nid and raw_nid in existing_nodes_by_id:
            prev_nd = existing_nodes_by_id[raw_nid]
            if (
                str(prev_nd.get("title") or "").strip() == raw_title
                and str(prev_nd.get("text") or "").strip() == raw_text
            ):
                continue

        kind = str(raw_nd.get("kind") or "Fact")
        if kind not in VALID_NODE_KINDS:
            kind = "Fact"
        status = str(raw_nd.get("status") or _default_node_status(kind))
        if status not in VALID_NODE_STATUSES:
            status = _default_node_status(kind)

        prefix_map = {
            "Fact": "F",
            "Claim": "C",
            "Rule": "RL",
            "Foreshadow": "FS",
            "Question": "Q",
            "Candidate": "Cand",
            "Hyp": "H",
            "Gap": "GAP",
        }
        default_nid = f"{prefix_map.get(kind, 'N')}_{len(updated['nodes']) + 1:02d}"
        new_nid = _unique_id(raw_nid or default_nid, used_entity_ids, prefix_map.get(kind, "N"), tag)
        if raw_nid and raw_nid != new_nid:
            id_remap[raw_nid] = new_nid

        nd_copy = copy.deepcopy(raw_nd)
        nd_copy["id"] = new_nid
        nd_copy["kind"] = kind
        nd_copy["title"] = raw_title
        nd_copy["text"] = raw_text
        nd_copy["status"] = status
        if not nd_copy.get("source_ref") and origin_ref:
            nd_copy["source_ref"] = origin_ref
        if origin_ref and not nd_copy.get("meta_origin"):
            nd_copy["meta_origin"] = origin_ref

        raw_sc_ref = nd_copy.get("scene_id")
        if raw_sc_ref:
            mapped_sc = id_remap.get(str(raw_sc_ref), str(raw_sc_ref))
            nd_copy["scene_id"] = mapped_sc if mapped_sc in existing_scenes_by_id else None
        else:
            nd_copy["scene_id"] = None

        if kind == "Claim":
            spk = nd_copy.get("speaker")
            nd_copy["speaker"] = _remap_char_ref(str(spk)) if spk else None
            nd_copy["p_honest_id"] = nd_copy.get("p_honest_id") or f"P_honest_{new_nid}"
        else:
            nd_copy.setdefault("speaker", None)
            nd_copy.setdefault("p_honest_id", None)

        if kind == "Question":
            qt = nd_copy.get("q_type")
            nd_copy["q_type"] = qt if qt in VALID_Q_TYPES else "Q_goal"
        else:
            nd_copy.setdefault("q_type", None)

        anc = nd_copy.get("anchors") if isinstance(nd_copy.get("anchors"), dict) else {}
        nd_copy["anchors"] = {
            "who": _remap_anchor_who(anc.get("who")),
            "when": str(anc.get("when") or ""),
            "where": str(anc.get("where") or ""),
            "what": _safe_str_list(anc.get("what")),
            "theme": _safe_str_list(anc.get("theme")),
        }
        cost = nd_copy.get("assumptions_cost") if isinstance(nd_copy.get("assumptions_cost"), dict) else {}
        cl = str(cost.get("coincidence_level") or "low").lower()
        nd_copy["assumptions_cost"] = {
            "unseeded_assumptions": _safe_int(cost.get("unseeded_assumptions"), 0),
            "coincidence_level": cl if cl in VALID_COINCIDENCE_LEVELS else "low",
            "ooc_risk": bool(cost.get("ooc_risk", False)),
            "note": str(cost.get("note") or ""),
        }

        given_pos = _valid_pos(nd_copy.get("position"))
        if auto_position and (given_pos is None or _is_overlapping(given_pos[0], given_pos[1], occupied)):
            preferred_x = node_col_x
            if nd_copy["scene_id"] in added_scene_ids and nd_copy["scene_id"] in scene_positions:
                preferred_x = scene_positions[nd_copy["scene_id"]][0]
            nd_copy["position"] = _allocate_position(
                preferred_x, node_cursor_y, occupied, y_step=170.0, col_step=310.0
            )
            node_cursor_y = float(nd_copy["position"]["y"]) + 170.0
        elif given_pos is not None:
            occupied.append(given_pos)

        updated["nodes"].append(nd_copy)
        existing_nodes_by_id[new_nid] = nd_copy
        added_node_ids.append(new_nid)

    # Also remap newly added scenes' epistemic info_ids if they pointed to remapped patch nodes
    for sid in added_scene_ids:
        sc = existing_scenes_by_id[sid]
        epi = (sc.get("slots") or {}).get("epistemic") or {}
        for sub_k in ("learns", "requires", "conceals"):
            for entry in epi.get(sub_k, []) or []:
                if isinstance(entry, dict) and entry.get("info_id"):
                    old_info = str(entry["info_id"])
                    if old_info in id_remap:
                        entry["info_id"] = id_remap[old_info]

    # Collect valid edge endpoints (including auto P_honest_* IDs)
    p_honest_ids = {
        str(nd.get("p_honest_id") or f"P_honest_{nid}")
        for nid, nd in existing_nodes_by_id.items()
        if nd.get("kind") == "Claim"
    }
    valid_endpoints = set(existing_nodes_by_id.keys()) | set(existing_scenes_by_id.keys()) | p_honest_ids

    # 4. Merge edges (preserve existing-ledger targets while remapping colliding patch IDs)
    for raw_ed in _safe_list(patch.get("edges")):
        if not isinstance(raw_ed, dict):
            continue
        raw_src = str(raw_ed.get("source") or "").strip()
        raw_tgt = str(raw_ed.get("target") or "").strip()
        if not raw_src or not raw_tgt:
            continue
        src = id_remap.get(raw_src, raw_src)
        tgt = id_remap.get(raw_tgt, raw_tgt)
        if src == tgt or src not in valid_endpoints or tgt not in valid_endpoints:
            continue
        ekind = str(raw_ed.get("kind") or "supports")
        if ekind not in VALID_EDGE_KINDS:
            ekind = "supports"
        triple = (src, tgt, ekind)
        if triple in existing_edge_triples:
            continue
        existing_edge_triples.add(triple)

        raw_eid = str(raw_ed.get("id") or "").strip()
        new_eid = _unique_id(raw_eid or f"E_{len(updated['edges']) + 1:02d}", used_edge_ids, "E", tag)
        if raw_eid and raw_eid != new_eid:
            id_remap[raw_eid] = new_eid

        ed_obj: Dict[str, Any] = {
            "id": new_eid,
            "source": src,
            "target": tgt,
            "kind": ekind,
            "note": str(raw_ed.get("note") or ""),
        }
        if origin_ref:
            ed_obj["meta_origin"] = origin_ref
        updated["edges"].append(ed_obj)
        added_edge_ids.append(new_eid)

    return {
        "ledger": updated,
        "added_character_ids": added_character_ids,
        "added_scene_ids": added_scene_ids,
        "added_node_ids": added_node_ids,
        "added_edge_ids": added_edge_ids,
        "id_remap": id_remap,
    }


def _is_script_dialogue_line(line: str) -> bool:
    """Return True if a single line looks like '角色名（动作）：台词' or 'ALICE: dialogue'."""
    s = line.strip()
    if not s or _TIME_CUE_RE.match(s) or _EN_SCENE_SLUG_RE.match(s) or _CN_SCENE_SLUG_RE.match(s) or _BRACKET_EP_SLUG_RE.match(s):
        return False
    m = _SCRIPT_DIALOGUE_RE.match(s)
    if m:
        spk = m.group(1).strip()
        if (
            spk not in _NON_SPEAKER_PREFIXES
            and spk.upper() not in _NON_SPEAKER_PREFIXES
            and not re.search(r"心生|疑窦|觉得|发现|想起|暗想|规则|守则|铁律|提示", spk)
            and (len(spk) <= 3 or spk.isascii() or bool(m.group(2)))
        ):
            return True
    m_en = _EN_SCRIPT_DIALOGUE_RE.match(s)
    if m_en and m_en.group(1).strip().upper() not in _NON_SPEAKER_PREFIXES:
        return True
    return False


def _split_chinese_sentences(text: str) -> List[str]:
    """
    Split a paragraph into clean sentences without breaking inside quotation marks
    or splitting multi-sentence script dialogue lines ('角色（动作）：句子1？句子2！').
    """
    sentences: List[str] = []
    open_q = {"“", "「", "『"}
    close_q = {"”", "」", "』"}
    end_punct = {"。", "！", "？", "!", "?"}

    for raw_line in text.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        line = raw_line.strip()
        if not line:
            continue
        # Keep script dialogue lines and scene sluglines intact as whole units!
        if (
            _is_script_dialogue_line(line)
            or _EN_SCENE_SLUG_RE.match(line)
            or _CN_SCENE_SLUG_RE.match(line)
            or _BRACKET_EP_SLUG_RE.match(line)
        ):
            sentences.append(line)
            continue

        buf: List[str] = []
        in_quote = False
        for ch in line:
            prev_ch = buf[-1] if buf else ""
            buf.append(ch)
            if ch in open_q:
                in_quote = True
            elif ch in close_q:
                in_quote = False
                if prev_ch in end_punct:
                    seg = "".join(buf).strip()
                    if seg:
                        sentences.append(seg)
                    buf = []
            elif ch in end_punct and not in_quote:
                seg = "".join(buf).strip()
                if seg:
                    sentences.append(seg)
                buf = []
        tail = "".join(buf).strip()
        if tail:
            sentences.append(tail)
    return sentences


def extract_paragraph_offline(
    ledger: Dict[str, Any],
    paragraph_text: str,
    paragraph_id: str = "P01",
    scene_id: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Zero-API-key deterministic heuristic extractor for live paragraph-by-paragraph
    Write-to-Graph construction. Produces an incremental patch ready for
    `merge_incremental_patch`, with zero hallucinated prose.
    """
    raw_text = str(paragraph_text or "").strip()
    pid = re.sub(r"[^A-Za-z0-9_\-]", "_", str(paragraph_id or "P01").strip()) or "P01"
    if not raw_text:
        return {
            "paragraph_id": pid,
            "active_scene_id": scene_id,
            "characters": [],
            "scenes": [],
            "nodes": [],
            "edges": [],
            "extraction_summary": "空段落，未生成新节点。",
        }

    existing_chars = [c for c in _safe_list(ledger.get("characters")) if isinstance(c, dict) and c.get("id")]
    char_norm_to_id: Dict[str, str] = {}
    char_id_to_name: Dict[str, str] = {}
    for ch in existing_chars:
        cid = str(ch["id"])
        cname = str(ch.get("name") or cid).strip()
        char_id_to_name[cid] = cname
        if cname:
            char_norm_to_id[cname.lower()] = cid

    existing_scenes = sorted(
        [s for s in _safe_list(ledger.get("scenes")) if isinstance(s, dict) and s.get("id")],
        key=lambda s: (_safe_float(s.get("order"), 0.0), str(s.get("id"))),
    )
    existing_nodes = _normalize_nodes(ledger)

    active_scene_id = scene_id
    if not active_scene_id and existing_scenes:
        active_scene_id = str(existing_scenes[-1]["id"])
    latest_scene = next((s for s in existing_scenes if str(s["id"]) == active_scene_id), None)
    latest_where = str(((latest_scene or {}).get("slots") or {}).get("where") or "")
    latest_when = str(((latest_scene or {}).get("slots") or {}).get("when") or "")

    patch_chars: List[Dict[str, Any]] = []
    patch_scenes: List[Dict[str, Any]] = []
    patch_nodes: List[Dict[str, Any]] = []
    patch_edges: List[Dict[str, Any]] = []

    def ensure_char(name: str) -> Tuple[str, str]:
        canon_name, matched_id = _canonicalize_char_name(name, char_norm_to_id, char_id_to_name)
        if matched_id:
            return matched_id, canon_name
        clean_name = canon_name or str(name or "").strip()
        new_cid = f"char_{pid}_{len(patch_chars) + 1}"
        char_norm_to_id[clean_name.lower()] = new_cid
        char_id_to_name[new_cid] = clean_name
        patch_chars.append({
            "id": new_cid,
            "name": clean_name,
            "role": "supporting",
            "core_motivation": "",
            "secrets": [],
            "initial_knowledge": [],
        })
        return new_cid, clean_name

    def match_who(text: str) -> List[str]:
        found: List[str] = []
        low_text = text.lower()
        for cid, cname in char_id_to_name.items():
            if not cname:
                continue
            if cname in text or (cname.isascii() and len(cname) >= 2 and re.search(rf"(?<![A-Za-z0-9_]){re.escape(cname.lower())}(?![A-Za-z0-9_])", low_text)):
                if cname not in found:
                    found.append(cname)
            else:
                stripped = _strip_speaker_decorations(cname)
                if stripped and len(stripped) >= 2 and stripped in text and cname not in found:
                    found.append(cname)
        return sorted(set(found))

    def match_props(text: str) -> List[str]:
        found: List[str] = []
        for kw in _PROP_KEYWORDS:
            if kw in text and not any(kw in prev and kw != prev for prev in found):
                found.append(kw)
        return found

    def match_location(text: str) -> str:
        for loc in _LOCATION_KEYWORDS:
            if loc in text:
                return loc
        return ""

    def match_time(text: str) -> str:
        m = _TIME_CUE_RE.search(text)
        return m.group(0).strip() if m else ""

    sentences = _split_chinese_sentences(raw_text)
    para_time = (match_time(sentences[0]) if sentences else "") or match_time(raw_text)
    para_where = (match_location(sentences[0]) if sentences else "") or match_location(raw_text)
    para_who_names = match_who(raw_text)

    # 1. Detect Scene / Chapter Header (Chinese chapter/short-drama 【第X集】 / INT./EXT. / 内景·外景)
    first_sent = sentences[0] if sentences else ""
    bracket_slug = _BRACKET_EP_SLUG_RE.match(first_sent) if first_sent else None
    en_slug = _EN_SCENE_SLUG_RE.match(first_sent) if first_sent else None
    cn_slug = _CN_SCENE_SLUG_RE.match(first_sent) if first_sent else None
    header_match = _SCENE_HEADER_RE.search(first_sent) if first_sent else None
    sc_act_label = pid

    if bracket_slug:
        ep_tag = bracket_slug.group(1).strip()
        rest = (bracket_slug.group(2) or "").strip()
        sc_act_label = ep_tag
        m_lt = _SLUG_LOC_TIME_SPLIT_RE.match(rest) if rest else None
        if m_lt:
            para_where = m_lt.group(1).strip() or para_where
            para_time = m_lt.group(2).strip() or para_time
        elif rest and not para_where:
            para_where = rest
    elif en_slug:
        if en_slug.group(1):
            para_where = en_slug.group(1).strip()
        if en_slug.group(2):
            para_time = en_slug.group(2).strip()
        sc_act_label = first_sent.split(".", 1)[0].strip().upper()
    elif cn_slug:
        if cn_slug.group(1):
            para_where = cn_slug.group(1).strip()
        if cn_slug.group(2):
            para_time = cn_slug.group(2).strip()
        sc_act_label = first_sent[:2]

    is_new_scene = bool(header_match or bracket_slug or en_slug or cn_slug) or (
        bool(para_time and para_where) and (para_where != latest_where or para_time != latest_when)
    )
    if is_new_scene:
        new_sc_id = f"sc_{pid}"
        if bracket_slug:
            ep_tag = bracket_slug.group(1).strip()
            rest = (bracket_slug.group(2) or "").strip()
            clean_title_src = f"{ep_tag} · {rest}" if rest else ep_tag
            sc_title = _truncate_label(clean_title_src, 24)
        elif en_slug:
            loc_t = (en_slug.group(1) or "").strip()
            tm_t = (en_slug.group(2) or "").strip()
            sc_title = _truncate_label(f"{loc_t} ({tm_t})" if tm_t else loc_t, 24)
        elif cn_slug:
            loc_t = (cn_slug.group(1) or "").strip()
            tm_t = (cn_slug.group(2) or "").strip()
            sc_title = _truncate_label(f"{loc_t} · {tm_t}" if tm_t else loc_t, 24)
        elif header_match:
            clean_hdr = header_match.group(0).replace("【", "").replace("】", " ").strip()
            sc_title = _truncate_label(clean_hdr, 24)
            sc_act_label = clean_hdr[:14]
        else:
            sc_title = _truncate_label(f"{para_time} {para_where}".strip() or first_sent, 24)

        next_order = max((_safe_float(s.get("order"), 0.0) for s in existing_scenes), default=0.0) + 1.0
        who_ids = [char_norm_to_id[n.lower()] for n in para_who_names if n.lower() in char_norm_to_id]
        patch_scenes.append({
            "id": new_sc_id,
            "order": int(next_order) if next_order.is_integer() else next_order,
            "act_or_chapter": sc_act_label,
            "title": sc_title,
            "summary": _truncate_label(raw_text, 90),
            "source_ref": pid,
            "slots": {
                "who": who_ids,
                "when": para_time,
                "where": para_where,
                "what": [_truncate_label(s, 28) for s in sentences[:2]],
                "epistemic": {"learns": [], "requires": [], "conceals": []},
            },
            "hook_or_payoff": "",
        })
        active_scene_id = new_sc_id
        # If first sentence was ONLY a scene heading / short time+location lead-in, consume it so it doesn't spawn a stub Fact
        is_short_time_loc_lead = (
            bool(first_sent)
            and len(first_sent) <= 22
            and bool(match_time(first_sent))
            and bool(match_location(first_sent))
            and not _QUOTED_SPEECH_RE.search(first_sent)
            and not _QUESTION_RE.search(first_sent)
            and not _RULE_RE.search(first_sent)
        )
        if (
            bracket_slug
            or en_slug
            or cn_slug
            or is_short_time_loc_lead
            or (header_match and len(first_sent) <= len(header_match.group(0)) + 4)
        ):
            sentences = sentences[1:]

    node_seq = 0
    captured_fact_or_beat = False

    def make_node_id(prefix: str) -> str:
        nonlocal node_seq
        node_seq += 1
        return f"{prefix}_{pid}_{node_seq}"

    # 2. Classify sentences cleanly (Rule / Claim / Question / Foreshadow / Fact)
    remaining_beats: List[str] = []

    for sent in sentences:
        s_who = match_who(sent)
        s_props = match_props(sent)
        s_where = match_location(sent) or para_where
        s_when = match_time(sent) or para_time

        # 2a. Script dialogue line: "角色名（动作）：台词" or "ALICE (quietly): ..."
        m_script = _SCRIPT_DIALOGUE_RE.match(sent)
        if m_script:
            cand_spk = m_script.group(1).strip()
            has_stage_dir = bool(m_script.group(2))
            if (
                cand_spk in _NON_SPEAKER_PREFIXES
                or cand_spk.upper() in _NON_SPEAKER_PREFIXES
                or _TIME_CUE_RE.match(sent)
                or re.search(r"心生|疑窦|觉得|发现|想起|暗想|规则|守则|铁律|提示", cand_spk)
                or (len(cand_spk) > 3 and not has_stage_dir and cand_spk.lower() not in char_norm_to_id and not cand_spk.isascii())
            ):
                m_script = None
        if not m_script:
            m_en_script = _EN_SCRIPT_DIALOGUE_RE.match(sent)
            if m_en_script:
                cand_en = m_en_script.group(1).strip()
                if cand_en.upper() not in _NON_SPEAKER_PREFIXES and not _TIME_CUE_RE.match(sent):
                    m_script = m_en_script
        m_narr = _NARRATIVE_DIALOGUE_RE.search(sent) if not m_script else None

        if m_script and m_script.group(1).strip() not in _NON_SPEAKER_PREFIXES:
            raw_spk = m_script.group(1).strip()
            quote_text = m_script.group(3).strip()
            spk_id, spk_name = ensure_char(raw_spk)
            nid = make_node_id("C")
            who_list = sorted(set(s_who + [spk_name]))
            patch_nodes.append({
                "id": nid,
                "kind": "Claim",
                "title": _truncate_label(f"{spk_name}：{quote_text}", 26),
                "text": sent,
                "source_ref": pid,
                "status": "locked",
                "scene_id": active_scene_id,
                "speaker": spk_id,
                "p_honest_id": f"P_honest_{nid}",
                "q_type": None,
                "anchors": {"who": who_list, "when": s_when, "where": s_where, "what": s_props, "theme": ["台词证词"]},
                "assumptions_cost": {"unseeded_assumptions": 0, "coincidence_level": "low", "ooc_risk": False, "note": ""},
            })
            captured_fact_or_beat = True
            continue

        if m_narr and m_narr.group(1).strip() not in _NON_SPEAKER_PREFIXES:
            raw_spk = m_narr.group(1).strip()
            quote_text = m_narr.group(2).strip()
            spk_id, spk_name = ensure_char(raw_spk)
            who_list = sorted(set(s_who + [spk_name]))
            # If the quote explicitly proclaims a world/venue rule (e.g. "列车规则：严禁..."), emit Rule instead of Claim
            if _RULE_RE.search(quote_text) and not _RULE_VIOLATION_RE.search(quote_text) and not _DENIAL_RE.search(quote_text):
                nid = make_node_id("RL")
                patch_nodes.append({
                    "id": nid,
                    "kind": "Rule",
                    "title": _truncate_label(quote_text, 26),
                    "text": sent,
                    "source_ref": pid,
                    "status": "locked",
                    "scene_id": active_scene_id,
                    "speaker": None,
                    "p_honest_id": None,
                    "q_type": None,
                    "anchors": {"who": who_list, "when": s_when, "where": s_where, "what": s_props, "theme": ["规则设定"]},
                    "assumptions_cost": {"unseeded_assumptions": 0, "coincidence_level": "low", "ooc_risk": False, "note": ""},
                })
                captured_fact_or_beat = True
                continue
            nid = make_node_id("C")
            patch_nodes.append({
                "id": nid,
                "kind": "Claim",
                "title": _truncate_label(f"{spk_name}声称：{quote_text}", 26),
                "text": sent,
                "source_ref": pid,
                "status": "locked",
                "scene_id": active_scene_id,
                "speaker": spk_id,
                "p_honest_id": f"P_honest_{nid}",
                "q_type": None,
                "anchors": {"who": who_list, "when": s_when, "where": s_where, "what": s_props, "theme": ["台词证词"]},
                "assumptions_cost": {"unseeded_assumptions": 0, "coincidence_level": "low", "ooc_risk": False, "note": ""},
            })
            captured_fact_or_beat = True
            continue

        # Standalone quoted speech attributed to a known character in the sentence
        m_qspeech = _QUOTED_SPEECH_RE.search(sent)
        if m_qspeech and s_who:
            spk_name = s_who[0]
            spk_id = char_norm_to_id[spk_name.lower()]
            nid = make_node_id("C")
            patch_nodes.append({
                "id": nid,
                "kind": "Claim",
                "title": _truncate_label(f"{spk_name}：{m_qspeech.group(1)}", 26),
                "text": sent,
                "source_ref": pid,
                "status": "locked",
                "scene_id": active_scene_id,
                "speaker": spk_id,
                "p_honest_id": f"P_honest_{nid}",
                "q_type": None,
                "anchors": {"who": s_who, "when": s_when, "where": s_where, "what": s_props, "theme": ["台词证词"]},
                "assumptions_cost": {"unseeded_assumptions": 0, "coincidence_level": "low", "ooc_risk": False, "note": ""},
            })
            captured_fact_or_beat = True
            continue

        # 2b. World / Game Rule (skip sentences describing rule-breaking violations, which are Facts!)
        if _RULE_RE.search(sent) and not _RULE_VIOLATION_RE.search(sent):
            nid = make_node_id("RL")
            patch_nodes.append({
                "id": nid,
                "kind": "Rule",
                "title": _truncate_label(sent, 26),
                "text": sent,
                "source_ref": pid,
                "status": "locked",
                "scene_id": active_scene_id,
                "speaker": None,
                "p_honest_id": None,
                "q_type": None,
                "anchors": {"who": s_who, "when": s_when, "where": s_where, "what": s_props, "theme": ["规则设定"]},
                "assumptions_cost": {"unseeded_assumptions": 0, "coincidence_level": "low", "ooc_risk": False, "note": ""},
            })
            captured_fact_or_beat = True
            continue

        # 2c. Explicit Question / Mystery
        if _QUESTION_RE.search(sent):
            nid = make_node_id("Q")
            q_type = "Q_conflict" if re.search(r"矛盾|不对|怎么可能|明明|撒谎", sent) else "Q_goal"
            patch_nodes.append({
                "id": nid,
                "kind": "Question",
                "title": _truncate_label(sent, 26),
                "text": sent,
                "source_ref": pid,
                "status": "open",
                "scene_id": active_scene_id,
                "speaker": None,
                "p_honest_id": None,
                "q_type": q_type,
                "anchors": {"who": s_who, "when": s_when, "where": s_where, "what": s_props, "theme": ["悬念提问"]},
                "assumptions_cost": {"unseeded_assumptions": 0, "coincidence_level": "low", "ooc_risk": False, "note": ""},
            })
            captured_fact_or_beat = True
            continue

        # 2d. Hard Evidence / Refutation Fact vs Prop Foreshadow
        if _EVIDENCE_REFUTE_RE.search(sent) or _RULE_VIOLATION_RE.search(sent):
            nid = make_node_id("F")
            patch_nodes.append({
                "id": nid,
                "kind": "Fact",
                "title": _truncate_label(sent, 26),
                "text": sent,
                "source_ref": pid,
                "status": "locked",
                "scene_id": active_scene_id,
                "speaker": None,
                "p_honest_id": None,
                "q_type": None,
                "anchors": {"who": s_who, "when": s_when, "where": s_where, "what": s_props, "theme": ["客观证据"]},
                "assumptions_cost": {"unseeded_assumptions": 0, "coincidence_level": "low", "ooc_risk": False, "note": ""},
            })
            captured_fact_or_beat = True
            continue

        if s_props and (_DISCOVERY_RE.search(sent) or len(s_props) >= 1):
            nid = make_node_id("FS")
            patch_nodes.append({
                "id": nid,
                "kind": "Foreshadow",
                "title": _truncate_label(sent, 26),
                "text": sent,
                "source_ref": pid,
                "status": "locked",
                "scene_id": active_scene_id,
                "speaker": None,
                "p_honest_id": None,
                "q_type": None,
                "anchors": {"who": s_who, "when": s_when, "where": s_where, "what": s_props, "theme": ["关键道具"]},
                "assumptions_cost": {"unseeded_assumptions": 0, "coincidence_level": "low", "ooc_risk": False, "note": ""},
            })
            captured_fact_or_beat = True
            continue

        remaining_beats.append(sent)

    # 2e. Fallback concise Fact beat if narrative prose wasn't captured yet (zero hallucination!)
    if remaining_beats and (not captured_fact_or_beat or len("".join(remaining_beats)) >= 14):
        beat_text = " ".join(remaining_beats[:2])
        b_who = match_who(beat_text)
        b_props = match_props(beat_text)
        b_where = match_location(beat_text) or para_where
        b_when = match_time(beat_text) or para_time
        nid = make_node_id("F")
        patch_nodes.append({
            "id": nid,
            "kind": "Fact",
            "title": _truncate_label(remaining_beats[0], 26),
            "text": beat_text,
            "source_ref": pid,
            "status": "locked",
            "scene_id": active_scene_id,
            "speaker": None,
            "p_honest_id": None,
            "q_type": None,
            "anchors": {"who": b_who, "when": b_when, "where": b_where, "what": b_props, "theme": ["剧情进展"]},
            "assumptions_cost": {"unseeded_assumptions": 0, "coincidence_level": "low", "ooc_risk": False, "note": ""},
        })

    # Update newly created scene's who list with any speakers discovered during extraction
    if patch_scenes:
        sc_who = set(patch_scenes[0]["slots"]["who"])
        for nd in patch_nodes:
            if nd.get("speaker"):
                sc_who.add(str(nd["speaker"]))
            for nm in (nd.get("anchors") or {}).get("who", []):
                if nm.lower() in char_norm_to_id:
                    sc_who.add(char_norm_to_id[nm.lower()])
        patch_scenes[0]["slots"]["who"] = sorted(sc_who)

    # 3. Auto-link new nodes to existing ledger nodes (and within-patch nodes) via high-confidence anchor overlaps
    edge_seq = 0
    seen_pairs: Set[Tuple[str, str]] = set()

    def add_edge(src: str, tgt: str, kind: str, note: str) -> None:
        nonlocal edge_seq
        if not src or not tgt or src == tgt or (src, tgt) in seen_pairs:
            return
        seen_pairs.add((src, tgt))
        edge_seq += 1
        patch_edges.append({
            "id": f"E_{pid}_{edge_seq}",
            "source": src,
            "target": tgt,
            "kind": kind,
            "note": note,
        })

    def node_tokens(nd: Dict[str, Any]) -> Tuple[Set[str], Set[str], Set[str]]:
        anc = nd.get("anchors") or {}
        who_s = {str(x).strip() for x in (anc.get("who") or []) if str(x).strip()}
        what_s = {str(x).strip() for x in (anc.get("what") or []) if str(x).strip()}
        where_s = {str(anc.get("where") or "").strip()} - {""}
        text_blob = f"{nd.get('title', '')} {nd.get('text', '')}"
        for kw in _PROP_KEYWORDS:
            if kw in text_blob:
                what_s.add(kw)
        for loc in _LOCATION_KEYWORDS:
            if loc in text_blob:
                where_s.add(loc)
        for cname in char_id_to_name.values():
            if cname and cname in text_blob:
                who_s.add(cname)
        return who_s, what_s, where_s

    all_prior_nodes: Dict[str, Dict[str, Any]] = dict(existing_nodes)
    for new_nd in patch_nodes:
        n_id = new_nd["id"]
        n_kind = new_nd["kind"]
        n_text = f"{new_nd['title']} {new_nd['text']}"
        n_who, n_what, n_where = node_tokens(new_nd)
        is_denial = bool(_DENIAL_RE.search(n_text))
        is_refute = bool(_EVIDENCE_REFUTE_RE.search(n_text))
        is_rule_break = bool(_RULE_VIOLATION_RE.search(n_text))

        scored_links: List[Tuple[float, str, str, str, str]] = []
        for old_id, old_nd in all_prior_nodes.items():
            if old_id == n_id or old_nd["kind"] == "Gap":
                continue
            o_who, o_what, o_where = node_tokens(old_nd)
            shared_what = n_what & o_what
            shared_who = n_who & o_who
            shared_where = n_where & o_where
            overlap = 2.0 * len(shared_what) + 1.0 * len(shared_who) + 1.2 * len(shared_where)
            if overlap < 1.8:
                continue

            shared_desc = "、".join(sorted(shared_what | shared_where | shared_who)[:3])
            # Decide exact semantic relation
            if n_kind == "Claim" and is_denial and old_nd["kind"] in ("Fact", "Candidate", "Hyp"):
                scored_links.append((overlap + 2.0, n_id, old_id, "contradicts", f"台词否认与已有节点共享[{shared_desc}]"))
            elif n_kind == "Fact" and is_refute and old_nd["kind"] == "Claim":
                scored_links.append((overlap + 2.5, n_id, old_id, "undermines", f"客观证据击穿证词（共享[{shared_desc}]）"))
            elif n_kind == "Fact" and is_rule_break and old_nd["kind"] == "Rule":
                scored_links.append((overlap + 2.5, n_id, old_id, "contradicts", f"疑似违背既定规则（共享[{shared_desc}]）"))
            elif old_nd["kind"] == "Foreshadow" and n_kind in ("Fact", "Hyp", "Candidate") and shared_what:
                scored_links.append((overlap + 2.2, old_id, n_id, "foreshadows", f"伏笔道具[{shared_desc}]在新段落回收"))
            elif old_nd["kind"] == "Question" and n_kind in ("Fact", "Candidate", "Hyp"):
                scored_links.append((overlap + 1.0, n_id, old_id, "supports", f"新线索呼应既有疑问（共享[{shared_desc}]）"))
            elif n_kind == "Question" and old_nd["kind"] in ("Fact", "Claim", "Foreshadow"):
                scored_links.append((overlap + 0.8, old_id, n_id, "supports", f"已有线索指向新提问（共享[{shared_desc}]）"))
            elif shared_what and n_kind != "Foreshadow":
                scored_links.append((overlap + 0.5, n_id, old_id, "supports", f"共享核心道具/锚点[{shared_desc}]"))

        scored_links.sort(key=lambda x: (-x[0], x[1], x[2]))
        for _, s_id, t_id, ek, note in scored_links[:2]:
            add_edge(s_id, t_id, ek, note)

        # Allow subsequent sentences in the SAME paragraph to link to earlier nodes from this paragraph
        all_prior_nodes[n_id] = new_nd

    summary = (
        f"段落 {pid} 离线抽取完成：+{len(patch_scenes)} 场景 / +{len(patch_nodes)} 节点 / +{len(patch_edges)} 连边"
    )
    return {
        "paragraph_id": pid,
        "active_scene_id": active_scene_id,
        "characters": patch_chars,
        "scenes": patch_scenes,
        "nodes": patch_nodes,
        "edges": patch_edges,
        "extraction_summary": summary,
    }


def _print_context_text(ctx: Dict[str, Any]) -> None:
    st = ctx["stats"]
    print(
        f"=== Compact Graph Context | nodes={st['nodes_included']}/{st['total_nodes']} "
        f"scenes={st['scenes_included']}/{st['total_scenes']} "
        f"graph_tokens~={st['estimated_graph_tokens']} | "
        f"50k_novel_saved={st['baseline_50k_novel_saved_pct']}%"
        + (
            f" | raw_chars={st['raw_text_chars']} raw_tokens~={st['estimated_raw_text_tokens']} "
            f"saved={st['saved_tokens']} ({st['saved_pct']}%)"
            if st["raw_text_chars"] > 0
            else ""
        )
        + " ==="
    )
    print(ctx["prompt_context"])


# ---------------------------------------------------------------------------
# 11C. Entity-Invariant Story Blueprints (Deconstruct -> Save -> Instantiate)
# ---------------------------------------------------------------------------

BLUEPRINT_VERSION = "1.0"

_ROLE_LABELS_CN: Dict[str, str] = {
    "protagonist": "核心主角",
    "detective": "侦探 / 破局者",
    "antagonist": "核心反派 / 幕后黑手",
    "suspect": "关键嫌疑人",
    "ally": "关键盟友 / 助攻",
    "witness": "关键证人",
    "supporting": "关键配角",
}

_ROLE_SORT_PRIORITY: Dict[str, int] = {
    "protagonist": 0,
    "detective": 0,
    "antagonist": 1,
    "suspect": 2,
    "ally": 3,
    "witness": 4,
    "supporting": 5,
}

_ABSTRACT_PROP_SKIP = {
    "真凶", "行踪真相", "不在场证明", "剧情进展", "主线悬念", "台词证词",
    "悬念提问", "规则设定", "客观证据", "关键道具", "证词谎言", "潜入路径",
    "凶器消失", "逃离站台", "真假千金",
}

_STRUCTURAL_KEYS_NO_SUB = {
    "id", "kind", "status", "q_type", "source", "target", "scene_id",
    "speaker", "p_honest_id", "info_id", "character", "conclusion_id",
    "conclusion_kind", "exception_id", "format", "schema_version", "version",
    "blueprint_version", "meta_origin",
}


def _slugify_blueprint_id(name: str, fallback_prefix: str = "bp") -> str:
    raw = str(name or "").strip()
    ascii_part = re.sub(r"[^a-zA-Z0-9]+", "_", raw).strip("_").lower()
    if len(ascii_part) >= 3:
        slug = f"{fallback_prefix}_{ascii_part[:36]}"
    else:
        digest = hashlib.sha1((raw or "custom_blueprint").encode("utf-8")).hexdigest()[:10]
        slug = f"{fallback_prefix}_{digest}"
    return re.sub(r"[^a-zA-Z0-9_-]", "_", slug)


_PLACEHOLDER_RE = re.compile(r"\{\{([A-Za-z0-9_]+)\}\}")


def _compile_single_pass_replacer(replacements: List[Tuple[str, str]]) -> Tuple[Optional[re.Pattern], Dict[str, str]]:
    """
    Build a longest-first single-pass regex replacer immune to substring corruption,
    regex meta-characters, and chained double-substitution. Pure ASCII tokens get
    word boundaries so short names like 'Al' or 'K' never mangle longer words.
    """
    filtered = [(old_s, new_s) for old_s, new_s in replacements if old_s]
    filtered.sort(key=lambda pair: (-len(pair[0]), pair[0]))
    if not filtered:
        return None, {}
    mapping: Dict[str, str] = {}
    parts: List[str] = []
    for old_s, new_s in filtered:
        if old_s in mapping:
            continue
        mapping[old_s] = new_s
        esc = re.escape(old_s)
        if old_s.isascii() and re.fullmatch(r"[A-Za-z0-9_]+", old_s):
            parts.append(rf"(?<![A-Za-z0-9_]){esc}(?![A-Za-z0-9_])")
        else:
            parts.append(esc)
    return re.compile("|".join(parts)), mapping


def _apply_string_map(obj: Any, replacements: List[Tuple[str, str]], parent_key: str = "") -> Any:
    pattern, mapping = _compile_single_pass_replacer(replacements)
    if pattern is None:
        return obj

    def _walk(val: Any, pkey: str) -> Any:
        if isinstance(val, str):
            if pkey in _STRUCTURAL_KEYS_NO_SUB:
                return val
            return pattern.sub(lambda m: mapping.get(m.group(0), m.group(0)), val)
        if isinstance(val, list):
            return [_walk(item, pkey) for item in val]
        if isinstance(val, dict):
            return {k: _walk(v, str(k)) for k, v in val.items()}
        return val

    return _walk(obj, parent_key)


def _apply_placeholders(obj: Any, resolved: Dict[str, str], parent_key: str = "") -> Any:
    """Single-pass {{KEY}} substitution immune to special chars and chained replacement."""
    def _walk(val: Any, pkey: str) -> Any:
        if isinstance(val, str):
            if pkey in _STRUCTURAL_KEYS_NO_SUB:
                return val
            return _PLACEHOLDER_RE.sub(lambda m: resolved.get(m.group(1), m.group(0)), val)
        if isinstance(val, list):
            return [_walk(item, pkey) for item in val]
        if isinstance(val, dict):
            return {k: _walk(v, str(k)) for k, v in val.items()}
        return val

    return _walk(obj, parent_key)


def abstract_ledger_to_blueprint(
    ledger: Dict[str, Any],
    name: str = "",
    description: str = "",
    source_work: str = "",
    tags: Optional[List[str]] = None,
    blueprint_id: str = "",
    is_builtin: bool = False,
) -> Dict[str, Any]:
    """
    Entity-Invariance abstraction: converts any valid story_ledger into a
    reusable parameterized Blueprint v1.0 ({{ROLE_1}}, {{LOC_1}}, {{PROP_1}}),
    preserving 100% of structural topology, epistemic flow, and canvas layout.
    """
    tpl = copy.deepcopy(ledger) if isinstance(ledger, dict) else {}
    meta = tpl.get("meta") if isinstance(tpl.get("meta"), dict) else {}
    fmt = str(meta.get("format") or "novel")
    if fmt not in VALID_FORMATS:
        fmt = "novel"
    genre = str(meta.get("genre") or "通用叙事")
    orig_title = str(meta.get("title") or "故事骨架")
    bp_name = str(name or "").strip() or f"{orig_title} · 结构蓝图"
    bp_source = str(source_work or "").strip() or orig_title
    bp_id = re.sub(r"[^a-zA-Z0-9_-]", "_", str(blueprint_id or "").strip()) or _slugify_blueprint_id(bp_name)

    characters = [c for c in _safe_list(tpl.get("characters")) if isinstance(c, dict) and c.get("id")]
    scenes = sorted(
        [s for s in _safe_list(tpl.get("scenes")) if isinstance(s, dict) and s.get("id")],
        key=lambda s: (_safe_float(s.get("order"), 0.0), str(s.get("id"))),
    )
    nodes = [n for n in _safe_list(tpl.get("nodes")) if isinstance(n, dict) and n.get("id")]
    edges = [e for e in _safe_list(tpl.get("edges")) if isinstance(e, dict)]

    # 1. Extract Role Slots & normalize character IDs to char_role_1..N
    sorted_chars = sorted(
        characters,
        key=lambda c: (_ROLE_SORT_PRIORITY.get(str(c.get("role") or "supporting"), 9), str(c.get("id"))),
    )
    role_slots: List[Dict[str, str]] = []
    char_id_remap: Dict[str, str] = {}
    text_replacements: List[Tuple[str, str]] = []
    seen_role_names: Set[str] = set()

    for idx, ch in enumerate(sorted_chars[:6], start=1):
        key = f"ROLE_{idx}"
        new_cid = f"char_role_{idx}"
        old_cid = str(ch["id"])
        cname = str(ch.get("name") or old_cid).strip()
        crole = str(ch.get("role") or "supporting")
        role_cn = _ROLE_LABELS_CN.get(crole, crole)
        hint = str(ch.get("core_motivation") or role_cn)
        char_id_remap[old_cid] = new_cid
        ch["id"] = new_cid
        ch["name"] = f"{{{{{key}}}}}"
        role_slots.append({
            "key": key,
            "label": f"角色 {idx}（{role_cn}）",
            "role": crole,
            "default_value": cname,
            "hint": hint,
        })
        # Guard: only globally substitute names with len>=2 (or pure ASCII token with word boundaries)
        # so 1-char CJK names like '林' never corrupt unrelated words like '森林'!
        if cname and cname not in seen_role_names:
            seen_role_names.add(cname)
            if len(cname) >= 2 or (cname.isascii() and cname.isalnum()):
                text_replacements.append((cname, f"{{{{{key}}}}}"))

    # Remap character IDs across scenes & nodes so template carries zero concrete char IDs
    for sc in scenes:
        slots = sc.get("slots") if isinstance(sc.get("slots"), dict) else {}
        slots["who"] = [char_id_remap.get(str(w), str(w)) for w in (slots.get("who") or [])]
        epi = slots.get("epistemic") if isinstance(slots.get("epistemic"), dict) else {}
        for sub_k in ("learns", "requires", "conceals"):
            for entry in epi.get(sub_k, []) or []:
                if isinstance(entry, dict) and entry.get("character"):
                    c_ref = str(entry["character"])
                    entry["character"] = char_id_remap.get(c_ref, c_ref)
    for nd in nodes:
        if nd.get("speaker"):
            s_ref = str(nd["speaker"])
            nd["speaker"] = char_id_remap.get(s_ref, s_ref)

    # 2. Extract Location Slots (LOC_1..LOC_4)
    loc_candidates: List[str] = []
    for sc in scenes:
        wh = str(((sc.get("slots") or {}).get("where") or "")).strip()
        if wh and len(wh) >= 2 and wh not in loc_candidates and wh not in seen_role_names:
            loc_candidates.append(wh)
    for nd in nodes:
        wh = str(((nd.get("anchors") or {}).get("where") or "")).strip()
        if wh and len(wh) >= 2 and wh not in loc_candidates and wh not in seen_role_names:
            loc_candidates.append(wh)

    location_slots: List[Dict[str, str]] = []
    seen_locs: Set[str] = set()
    for idx, loc in enumerate(loc_candidates[:4], start=1):
        key = f"LOC_{idx}"
        seen_locs.add(loc)
        location_slots.append({
            "key": key,
            "label": f"核心地点 {idx}",
            "default_value": loc,
        })
        text_replacements.append((loc, f"{{{{{key}}}}}"))

    # 3. Extract Prop / Key Clue Slots (PROP_1..PROP_4), prioritizing Foreshadow anchors
    prop_candidates: List[str] = []
    prioritized_nodes = sorted(nodes, key=lambda n: (0 if n.get("kind") == "Foreshadow" else 1, str(n.get("id"))))
    for nd in prioritized_nodes:
        what_list = ((nd.get("anchors") or {}).get("what") or [])
        if not isinstance(what_list, list):
            continue
        for item in what_list:
            s = str(item).strip()
            if (
                s
                and len(s) >= 2
                and s not in prop_candidates
                and s not in seen_role_names
                and s not in seen_locs
                and s not in _ABSTRACT_PROP_SKIP
            ):
                prop_candidates.append(s)

    prop_slots: List[Dict[str, str]] = []
    for idx, prop in enumerate(prop_candidates[:4], start=1):
        key = f"PROP_{idx}"
        prop_slots.append({
            "key": key,
            "label": f"关键道具 / 线索 {idx}",
            "default_value": prop,
        })
        text_replacements.append((prop, f"{{{{{key}}}}}"))

    # 4. Longest-first substitution across template_ledger
    text_replacements.sort(key=lambda pair: (-len(pair[0]), pair[0]))

    # Clean source refs to template beat markers before substitution
    for idx, sc in enumerate(scenes, start=1):
        sc["source_ref"] = f"TPL:S{idx:02d}"
        sc.pop("meta_origin", None)
    for idx, nd in enumerate(nodes, start=1):
        nd["source_ref"] = f"TPL:N{idx:02d}"
        nd.pop("meta_origin", None)
    for ed in edges:
        ed.pop("meta_origin", None)

    tpl["schema_version"] = SCHEMA_VERSION
    tpl["scenes"] = scenes
    tpl["nodes"] = nodes
    tpl["edges"] = edges
    tpl["characters"] = characters
    # Drop concrete story-specific factor_model on auto-abstracted blueprints so instantiated stories stay clean
    if not is_builtin:
        tpl["factor_model"] = None

    tpl = _apply_string_map(tpl, text_replacements)
    tpl["meta"] = {
        "title": f"{bp_name}（模版）",
        "format": fmt,
        "genre": genre,
        "logline": str((tpl.get("meta") or {}).get("logline") or f"套用「{bp_name}」生成的故事骨架。"),
        "act_structure": str(meta.get("act_structure") or "模版复用结构"),
        "version": SCHEMA_VERSION,
    }

    structure_dna = {
        "scenes_count": len(scenes),
        "nodes_count": len(nodes),
        "edges_count": len(edges),
        "foreshadows_count": sum(1 for n in nodes if n.get("kind") == "Foreshadow"),
        "claims_count": sum(1 for n in nodes if n.get("kind") == "Claim"),
        "rules_count": sum(1 for n in nodes if n.get("kind") == "Rule"),
        "questions_count": sum(1 for n in nodes if n.get("kind") == "Question"),
    }

    clean_tags = [str(t).strip() for t in (tags or []) if str(t).strip()]
    if not clean_tags:
        clean_tags = [fmt, genre.split("/")[0].strip()]

    bp_desc = str(description or "").strip() or (
        f"从「{bp_source}」脱敏拆解的可复用结构模版：包含 {structure_dna['scenes_count']} 场戏、"
        f"{structure_dna['nodes_count']} 个逻辑节点、{structure_dna['edges_count']} 条关系边与 "
        f"{len(role_slots)} 个角色槽位。"
    )

    return {
        "blueprint_version": BLUEPRINT_VERSION,
        "id": bp_id,
        "name": bp_name,
        "format": fmt,
        "genre": genre,
        "source_work": bp_source,
        "description": bp_desc,
        "tags": clean_tags,
        "is_builtin": bool(is_builtin),
        "created_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "slots": {
            "roles": role_slots,
            "locations": location_slots,
            "props": prop_slots,
        },
        "structure_dna": structure_dna,
        "template_ledger": tpl,
    }


def extract_article_to_blueprint_offline(
    article_text: str,
    name: str = "",
    fmt: str = "novel",
    genre: str = "",
    source_work: str = "",
    description: str = "",
    tags: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """
    Zero-API-key article/chapter structural deconstructor:
    splits raw text into paragraphs, runs extract_paragraph_offline +
    merge_incremental_patch sequentially, then abstracts concrete entities
    into a reusable Blueprint v1.0 ready to save & instantiate later.
    """
    raw = str(article_text or "").strip()
    clean_fmt = fmt if fmt in VALID_FORMATS else "novel"
    clean_genre = str(genre or "").strip() or "拆书结构模版"
    bp_title = str(name or "").strip() or (f"{source_work} · 架构模版" if source_work else "好文拆解结构模版")

    # Split into natural paragraphs
    paragraphs = [p.strip() for p in re.split(r"\r?\n\s*\r?\n", raw) if p.strip()]
    if len(paragraphs) == 1 and "\n" in paragraphs[0]:
        lines = [ln.strip() for ln in paragraphs[0].splitlines() if ln.strip()]
        if len(lines) >= 2:
            paragraphs = lines
    if len(paragraphs) == 1 and len(paragraphs[0]) > 200:
        sents = _split_chinese_sentences(paragraphs[0])
        if len(sents) >= 3:
            paragraphs = ["".join(sents[i : i + 2]) for i in range(0, len(sents), 2)]

    ledger: Dict[str, Any] = {
        "schema_version": SCHEMA_VERSION,
        "meta": {
            "title": bp_title,
            "format": clean_fmt,
            "genre": clean_genre,
            "logline": _truncate_label(raw, 80) if raw else "由好文章拆解生成的可复用剧情骨架。",
            "act_structure": f"由 {len(paragraphs)} 段文本自动拆解的结构骨架",
            "version": SCHEMA_VERSION,
        },
        "characters": [],
        "scenes": [],
        "nodes": [],
        "edges": [],
        "rules": [],
        "factor_model": None,
    }

    active_sc: Optional[str] = None
    for idx, p_text in enumerate(paragraphs[:24], start=1):
        pid = f"P{idx:02d}"
        patch = extract_paragraph_offline(ledger, p_text, paragraph_id=pid, scene_id=active_sc)
        mres = merge_incremental_patch(ledger, patch, paragraph_id=pid, paragraph_index=idx)
        ledger = mres["ledger"]
        if mres["added_scene_ids"]:
            active_sc = mres["added_scene_ids"][-1]
        elif patch.get("active_scene_id"):
            active_sc = patch["active_scene_id"]

    # Guarantee at least 1 Scene, 1 Character, and 1 Q_goal anchor so every extracted blueprint is rich & actionable
    if not ledger["characters"]:
        ledger["characters"].append({
            "id": "char_role_1",
            "name": "主角",
            "role": "protagonist",
            "core_motivation": "推动核心目标并化解冲突",
            "secrets": [],
            "initial_knowledge": [],
        })
    if not ledger["scenes"]:
        ledger["scenes"].append({
            "id": "sc_01",
            "order": 1,
            "act_or_chapter": "第1场",
            "title": "核心开篇场景",
            "summary": _truncate_label(raw, 80),
            "source_ref": "TPL:S01",
            "slots": {
                "who": [ledger["characters"][0]["id"]],
                "when": "开篇节点",
                "where": "主场景",
                "what": ["确立核心冲突"],
                "epistemic": {"learns": [], "requires": [], "conceals": []},
            },
            "hook_or_payoff": "",
            "position": {"x": 60, "y": 60},
        })
    if not any(n.get("kind") == "Question" for n in ledger["nodes"]):
        q_patch = {
            "nodes": [
                {
                    "id": "Q_goal_1",
                    "kind": "Question",
                    "title": "主线核心悬念与目标收束",
                    "text": "套用本模版时的终极故事核心问题。",
                    "status": "open",
                    "scene_id": ledger["scenes"][-1]["id"],
                    "q_type": "Q_goal",
                }
            ],
            "edges": (
                [
                    {
                        "id": "E_goal_link",
                        "source": ledger["nodes"][-1]["id"],
                        "target": "Q_goal_1",
                        "kind": "supports",
                        "note": "收束至主线核心悬念",
                    }
                ]
                if ledger["nodes"]
                else []
            ),
        }
        ledger = merge_incremental_patch(ledger, q_patch, paragraph_id="GOAL")["ledger"]

    return abstract_ledger_to_blueprint(
        ledger,
        name=bp_title,
        description=description,
        source_work=source_work or bp_title,
        tags=tags,
        is_builtin=False,
    )


def instantiate_blueprint(
    blueprint: Dict[str, Any],
    bindings: Optional[Dict[str, str]] = None,
    new_title: str = "",
    new_logline: str = "",
) -> Dict[str, Any]:
    """
    Instantiate a saved Blueprint v1.0 into a fresh, schema-valid story_ledger v2.0
    by substituting all {{ROLE_*}}, {{LOC_*}}, {{PROP_*}} placeholders with user
    bindings (gracefully falling back to each slot's default_value when omitted).
    """
    if not isinstance(blueprint, dict) or not isinstance(blueprint.get("template_ledger"), dict):
        raise ValueError("Invalid blueprint: missing template_ledger object.")

    slots_cfg = blueprint.get("slots") if isinstance(blueprint.get("slots"), dict) else {}
    resolved: Dict[str, str] = {}
    for group in ("roles", "locations", "props"):
        for slot in slots_cfg.get(group, []) or []:
            if isinstance(slot, dict) and slot.get("key"):
                resolved[str(slot["key"])] = str(slot.get("default_value") or slot["key"])

    for k, v in (bindings or {}).items():
        ks = str(k).strip()
        vs = str(v).strip() if v is not None else ""
        if ks and vs:
            resolved[ks] = vs

    ledger = copy.deepcopy(blueprint["template_ledger"])
    ledger = _apply_placeholders(ledger, resolved)
    ledger["schema_version"] = SCHEMA_VERSION

    meta = ledger.get("meta") if isinstance(ledger.get("meta"), dict) else {}
    bp_name = str(blueprint.get("name") or "未命名模版")
    meta["title"] = str(new_title or "").strip() or f"{bp_name}（套用版）"
    if str(new_logline or "").strip():
        meta["logline"] = str(new_logline).strip()
    meta["format"] = str(blueprint.get("format") or meta.get("format") or "novel")
    if meta["format"] not in VALID_FORMATS:
        meta["format"] = "novel"
    meta["genre"] = str(blueprint.get("genre") or meta.get("genre") or "通用叙事")
    meta["version"] = SCHEMA_VERSION
    meta["blueprint_source"] = {
        "id": str(blueprint.get("id") or ""),
        "name": bp_name,
        "source_work": str(blueprint.get("source_work") or ""),
    }
    ledger["meta"] = meta

    # Normalize beat markers and reopen resolved questions/gaps for a fresh story canvas
    for idx, sc in enumerate(ledger.get("scenes", []) or [], start=1):
        if isinstance(sc, dict):
            sc["source_ref"] = f"TPL#S{idx:02d}"
    for idx, nd in enumerate(ledger.get("nodes", []) or [], start=1):
        if isinstance(nd, dict):
            nd["source_ref"] = f"TPL#N{idx:02d}"
            if nd.get("kind") in ("Question", "Gap") and nd.get("status") == "resolved":
                nd["status"] = "open"

    return ledger


# ---------------------------------------------------------------------------
# 11D. Flowchart-to-Chapter-Outline & Constrained Prose Compiler
# ---------------------------------------------------------------------------

VALID_PROSE_STYLES = {"novel", "mystery", "screenplay", "short_drama"}

_PROSE_STYLE_META: Dict[str, Dict[str, str]] = {
    "novel": {
        "label": "小说 / 网文正文",
        "format_rules": (
            "采用成熟商业小说/网文叙事笔法：以具体感官动作与对话推进冲突，避免干瘪流水账；"
            "保持节奏张力与情绪递进，章尾严格落在本场悬念钩子上。"
        ),
        "default_pov": "第三人称有限视角",
        "default_tone": "紧凑悬念、画面感强、情绪递进",
    },
    "mystery": {
        "label": "推理 / 悬疑正文",
        "format_rules": (
            "严格遵循本格/公平推理叙事原则：精确呈现时间、空间与物证细节，所有关键线索公平展示给读者；"
            "人物台词保留潜台词与信息差克制，绝不替未获知信息的角色提前开天眼或暴露后续反转。"
        ),
        "default_pov": "侦探 / 核心调查者有限视角",
        "default_tone": "冷静克制、细节精准、层层逼近",
    },
    "screenplay": {
        "label": "标准影视剧本",
        "format_rules": (
            "采用标准影视剧本格式：使用 `INT./EXT. 地点 - 时间` 场号标题，动作描述只写镜头可见、麦克风可听的外部行为，"
            "避免大段不可视内心独白；角色台词凝练有潜台词，关键伏笔用【特写】提示。"
        ),
        "default_pov": "客观镜头视角",
        "default_tone": "画面剪辑感强、潜台词克制、场尾留切点",
    },
    "short_drama": {
        "label": "爆款竖屏短剧脚本",
        "format_rules": (
            "采用 60–120 秒爆款竖屏短剧脚本格式（含时间轴节拍）："
            "前 3 秒必须抛出强冲突/强钩子画面，台词短平快、情绪直给、信息密度高，"
            "中段埋入特写伏笔或反手打脸反转，集尾定格强付费卡点悬念。"
        ),
        "default_pov": "高张力双人特写与正反打镜头视角",
        "default_tone": "高能强反转、情绪直给、3秒留人、集尾卡点",
    },
}

_EXTERIOR_PLACE_CUES = (
    "街道", "广场", "花圃", "花园", "院子", "后院", "天台", "悬崖", "海崖",
    "码头", "甲板", "月台", "站台", "铁轨", "雪地", "窗外", "盘山路", "森林", "屋顶",
)

_CHAPTER_WARNING_TYPES = {
    "EPISTEMIC_LEAK",
    "HARD_CONFLICT",
    "SPATIOTEMPORAL_CONFLICT",
    "LOGIC_GAP",
    "CASCADE_FAILURE",
    "DEUS_EX_MACHINA_RISK",
    "OOC_RISK",
}


def _normalize_prose_style(style: str, fallback_format: str = "novel") -> str:
    s = str(style or "").strip().lower()
    if s in VALID_PROSE_STYLES:
        return s
    if s == "mystery_script":
        return "mystery"
    if not s:
        if fallback_format == "mystery_script":
            return "mystery"
        if fallback_format in VALID_PROSE_STYLES:
            return fallback_format
    return "novel"


def _render_chapter_beat_markdown(
    chapter: Dict[str, Any],
    style_label: str,
    pov: str,
    tone: str,
    word_target: int,
) -> str:
    lines: List[str] = []
    act_prefix = f"{chapter['act_or_chapter']} · " if chapter.get("act_or_chapter") else ""
    lines.append(f"## 第 {chapter['chapter_index']} 章｜{act_prefix}{chapter['title']} (`{chapter['scene_id']}`)")
    lines.append("")
    who_desc = "、".join(
        f"{w['name']}({w['role']})" if w.get("role") else w["name"]
        for w in chapter.get("who", [])
    ) or "—"
    lines.append(
        f"- **时空人物**：`When={chapter.get('when') or '—'}` ｜ `Where={chapter.get('where') or '—'}` ｜ `Who={who_desc}`"
    )
    lines.append(
        f"- **成文配置**：风格 `{style_label}` ｜ 视角 `{pov}` ｜ 基调 `{tone}` ｜ 目标字数约 `{word_target}` 字"
    )
    if chapter.get("summary"):
        lines.append(f"- **剧情摘要**：{chapter['summary']}")
    if chapter.get("what"):
        lines.append(f"- **核心动作节拍**：{' → '.join(chapter['what'])}")
    lines.append("")

    # Must-include facts
    lines.append("### 1. 必写硬事实与世界规则（Must Include）")
    facts = chapter.get("must_include_facts") or []
    if facts:
        for f in facts:
            rel_tag = "前置依赖" if f.get("relation") == "required_premise" else "本场锁定"
            st_tag = f" / `{f['status']}`" if f.get("status") not in ("locked", "") else ""
            lines.append(f"- **`{f['id']}`** [{f['kind']}{st_tag} · {rel_tag}] **{f['title']}**：{f['text']}")
    else:
        lines.append("- （本场暂无显式锁定的 Fact/Rule 节点，按场景摘要推进）")
    lines.append("")

    # Character claims
    claims = chapter.get("character_claims") or []
    if claims:
        lines.append("### 2. 角色证词与台词潜台词（Claims）")
        for cl in claims:
            subtext_note = (
                f" ⚠️ **后续将被 `{', '.join(cl['undermined_by'])}` 戳穿：本场须演得自然可信，严禁提前露馅！**"
                if cl.get("is_undermined_later")
                else ""
            )
            lines.append(
                f"- **`{cl['id']}`** 发言人 **{cl['speaker_name']}**：{cl['title']} —— 「{cl['text']}」{subtext_note}"
            )
        lines.append("")

    # Epistemic learns
    learns = chapter.get("epistemic_learns") or []
    if learns:
        lines.append("### 3. 本场新获知信息（Epistemic Learns）")
        for lr in learns:
            lines.append(
                f"- **{lr['character_name']}** 获知 `{lr['info_id']}`（{lr['info_title']}）← 途径：{lr['via']}"
            )
        lines.append("")

    # Anti-spoiler locklist (DO NOT LEAK)
    dnl = chapter.get("do_not_leak") or []
    lines.append("### 4. 严禁提前剧透锁单（DO NOT LEAK）")
    if dnl:
        for item in dnl:
            lines.append(
                f"- 🚫 **{item['character_name']}** 此时**尚未得知** `{item['info_id']}`（{item['title']}）"
                f"—— 直到后续场景 `{item['learned_in_scene_id']}`（order={item['learned_in_order']}）才首次获知，严禁在本章言行或心理活动中提前泄露！"
            )
    else:
        lines.append("- ✅ 本场出场角色无待屏蔽的后续获知信息。")
    lines.append("")

    # Foreshadow plant & payoff
    fs_plant = chapter.get("foreshadow_plant") or []
    fs_payoff = chapter.get("foreshadow_payoff") or []
    if fs_plant or fs_payoff:
        lines.append("### 5. 伏笔埋设与回收（Foreshadowing）")
        for fp in fs_plant:
            unpaid_note = "（⚠️ 当前尚未连接下游回收节点）" if fp.get("is_unpaid") else ""
            lines.append(f"- **【埋设】`{fp['id']}` {fp['title']}**：{fp['text']}{unpaid_note}")
        for po in fs_payoff:
            lines.append(
                f"- **【回收】`{po['id']}` {po['title']}**（埋于 `{po.get('planted_in_scene_id') or '前文'}`）"
                f" —`{po['edge_kind']}`→ `{po['target_node_id']}` {po['target_title']}"
                + (f"：{po['note']}" if po.get("note") else "")
            )
        lines.append("")

    # Open questions & ending hook
    open_qs = chapter.get("open_questions") or []
    hook = chapter.get("ending_hook") or ""
    if open_qs or hook:
        lines.append("### 6. 核心悬念与章尾钩子")
        for q in open_qs:
            lines.append(f"- **悬念 `{q['id']}` ({q.get('q_type') or 'Question'})**：{q['title']}")
        if hook:
            lines.append(f"- **章尾钩子 / 兑现**：{hook}")
        lines.append("")

    # Audit warnings
    warns = chapter.get("audit_warnings") or []
    if warns:
        lines.append("### 7. 逻辑体检前置预警（写作前须避坑或修复）")
        for w in warns:
            lines.append(f"- ⚠️ **[{w['plain_category']} / `{w['type']}`]** {w['title']}：{w['message']}")
        lines.append("")

    return "\n".join(lines).strip()


def build_chapter_outline_plan(
    ledger: Dict[str, Any],
    scene_ids: Optional[List[str]] = None,
    style: str = "novel",
    pov: str = "",
    tone: str = "",
    word_target: int = 1500,
) -> Dict[str, Any]:
    """
    Compile a story_ledger.json v2.0 flowchart into an ordered, constraint-aware
    chapter outline plan (章纲节拍表) with per-scene facts, claim subtext flags,
    strict anti-spoiler DO NOT LEAK guardrails, foreshadow plant/payoff beats,
    and pre-flight audit warnings.
    """
    if not isinstance(ledger, dict):
        raise ValueError("Ledger must be a JSON object.")

    meta = ledger.get("meta") if isinstance(ledger.get("meta"), dict) else {}
    resolved_style = _normalize_prose_style(style, str(meta.get("format") or "novel"))
    style_cfg = _PROSE_STYLE_META[resolved_style]
    clean_pov = str(pov or "").strip() or style_cfg["default_pov"]
    clean_tone = str(tone or "").strip() or style_cfg["default_tone"]
    clean_word_target = max(200, min(20000, _safe_int(word_target, 1500)))

    audit = audit_ledger(ledger, top_k=50, bridge_limit=5)
    node_map = _normalize_nodes(ledger)
    edges = [e for e in _safe_list(ledger.get("edges")) if isinstance(e, dict)]

    # Character resolution maps
    char_by_id: Dict[str, Dict[str, Any]] = {}
    name_to_id: Dict[str, str] = {}
    for ch in _safe_list(ledger.get("characters")):
        if not isinstance(ch, dict) or not ch.get("id"):
            continue
        cid = str(ch["id"])
        char_by_id[cid] = ch
        if ch.get("name"):
            name_to_id[str(ch["name"]).strip()] = cid

    def resolve_char_id(ref: str) -> str:
        r = str(ref or "").strip()
        if r in char_by_id:
            return r
        if r in name_to_id:
            return name_to_id[r]
        return r

    def char_info(cid: str) -> Dict[str, str]:
        ch = char_by_id.get(cid)
        if ch:
            return {
                "id": cid,
                "name": str(ch.get("name") or cid),
                "role": str(ch.get("role") or "character"),
            }
        return {"id": cid, "name": cid, "role": "character"}

    def char_name(cid: str) -> str:
        ch = char_by_id.get(cid)
        return str(ch.get("name") or cid) if ch else cid

    # Build chronological scene list (with graceful 0-scene fallback)
    raw_scenes = sorted(
        [s for s in _safe_list(ledger.get("scenes")) if isinstance(s, dict) and s.get("id")],
        key=lambda s: (_safe_float(s.get("order"), 0.0), str(s.get("id"))),
    )
    synthetic_mode = len(raw_scenes) == 0
    if synthetic_mode:
        all_scenes: List[Dict[str, Any]] = [
            {
                "id": "sc_auto_01",
                "order": 1,
                "act_or_chapter": "第1章",
                "title": str(meta.get("title") or "主线开篇"),
                "summary": str(meta.get("logline") or "根据当前节点图谱自动汇总生成的单章骨架。"),
                "slots": {
                    "who": list(char_by_id.keys()),
                    "when": "开篇",
                    "where": "主场景",
                    "what": [],
                    "epistemic": {"learns": [], "requires": [], "conceals": []},
                },
                "hook_or_payoff": "",
                "_synthetic": True,
            }
        ]
    else:
        all_scenes = raw_scenes

    scene_order_map: Dict[str, float] = {
        str(sc["id"]): _safe_float(sc.get("order"), 0.0) for sc in all_scenes
    }

    # Index epistemic timeline across ALL scenes to compute exact future-learn lockouts
    timeline_by_scene: Dict[str, Dict[str, Any]] = {}
    first_learned: Dict[Tuple[str, str], Tuple[float, str, str]] = {}
    initial_known: Dict[str, Set[str]] = {
        cid: {str(i) for i in (ch.get("initial_knowledge") or []) if str(i)}
        for cid, ch in char_by_id.items()
    }
    for row in audit["epistemic"]["timeline"]:
        sid = str(row["scene_id"])
        timeline_by_scene[sid] = row
        r_order = _safe_float(row.get("order"), 0.0)
        r_title = str(row.get("title") or sid)
        for lr in row.get("learns", []) or []:
            cid = str(lr.get("character") or "")
            iid = str(lr.get("info_id") or "")
            if not cid or not iid:
                continue
            if iid in initial_known.get(cid, set()):
                continue
            if (cid, iid) not in first_learned:
                first_learned[(cid, iid)] = (r_order, sid, r_title)

    # Filter target scenes while preserving chronological order
    requested_ids = [str(s).strip() for s in _safe_str_list(scene_ids) if str(s).strip()]
    if requested_ids and not synthetic_mode:
        req_set = set(requested_ids)
        selected_scenes = [sc for sc in all_scenes if str(sc["id"]) in req_set]
        if not selected_scenes:
            raise ValueError(f"None of the requested scene_ids exist in ledger: {requested_ids}")
    else:
        selected_scenes = all_scenes

    # Pre-index undermined claims & unpaid foreshadows
    undermined_by_claim: Dict[str, Dict[str, Any]] = {
        str(uc["claim_id"]): uc for uc in audit["dung"].get("undermined_claims", [])
    }
    unpaid_fs_ids: Set[str] = {
        str(u["node_id"]) for u in audit["sieve2"].get("unpaid_foreshadows", [])
    }

    chapters: List[Dict[str, Any]] = []
    total_facts = 0
    total_claims = 0
    total_guardrails = 0
    total_fs_plant = 0
    total_fs_payoff = 0
    total_warnings = 0

    for ch_idx, sc in enumerate(selected_scenes, start=1):
        sid = str(sc["id"])
        cur_order = _safe_float(sc.get("order"), float(ch_idx))
        slots = sc.get("slots") if isinstance(sc.get("slots"), dict) else {}
        who_ids = [resolve_char_id(w) for w in _safe_str_list(slots.get("who"))]
        # Deduplicate while preserving order
        seen_who: Set[str] = set()
        who_resolved: List[Dict[str, str]] = []
        for cid in who_ids:
            if cid and cid not in seen_who:
                seen_who.add(cid)
                who_resolved.append(char_info(cid))

        # Nodes owned by this scene (all nodes if synthetic 0-scene mode)
        scene_nodes = [
            nd
            for nd in sorted(node_map.values(), key=lambda x: x["id"])
            if synthetic_mode or nd.get("scene_id") == sid
        ]
        scene_node_ids = {nd["id"] for nd in scene_nodes}

        # 1. Must-include Facts & Rules (in-scene + direct required premises)
        must_include_facts: List[Dict[str, Any]] = []
        included_fact_ids: Set[str] = set()
        for nd in scene_nodes:
            if nd["kind"] in ("Fact", "Rule"):
                included_fact_ids.add(nd["id"])
                must_include_facts.append({
                    "id": nd["id"],
                    "kind": nd["kind"],
                    "title": nd["title"],
                    "text": nd["text"],
                    "status": nd["status"],
                    "relation": "in_scene",
                    "source_ref": nd.get("source_ref") or "",
                })
        for ed in edges:
            src = str(ed.get("source") or "")
            tgt = str(ed.get("target") or "")
            ekind = str(ed.get("kind") or "")
            if ekind == "requires" and src in scene_node_ids and tgt in node_map and tgt not in included_fact_ids:
                prem = node_map[tgt]
                if prem["kind"] in ("Fact", "Rule"):
                    included_fact_ids.add(tgt)
                    must_include_facts.append({
                        "id": prem["id"],
                        "kind": prem["kind"],
                        "title": prem["title"],
                        "text": prem["text"],
                        "status": prem["status"],
                        "relation": "required_premise",
                        "source_ref": prem.get("source_ref") or "",
                    })

        # 2. Character Claims (with undermined-later subtext flag)
        character_claims: List[Dict[str, Any]] = []
        for nd in scene_nodes:
            if nd["kind"] == "Claim":
                spk_raw = str(nd.get("speaker") or "")
                spk_id = resolve_char_id(spk_raw) if spk_raw else ""
                uc_info = undermined_by_claim.get(nd["id"])
                character_claims.append({
                    "id": nd["id"],
                    "title": nd["title"],
                    "text": nd["text"],
                    "speaker": spk_id,
                    "speaker_name": char_name(spk_id) if spk_id else "未知角色",
                    "p_honest_id": str(nd.get("p_honest_id") or f"P_honest_{nd['id']}"),
                    "is_undermined_later": uc_info is not None,
                    "undermined_by": list(uc_info["undermined_by"]) if uc_info else [],
                    "status": nd["status"],
                })

        # 3. Epistemic learns in this scene
        t_row = timeline_by_scene.get(sid)
        epistemic_learns: List[Dict[str, Any]] = []
        if t_row:
            for lr in t_row.get("learns", []) or []:
                iid = str(lr.get("info_id") or "")
                cid = str(lr.get("character") or "")
                epistemic_learns.append({
                    "character": cid,
                    "character_name": char_name(cid),
                    "info_id": iid,
                    "info_title": node_map[iid]["title"] if iid in node_map else iid,
                    "via": str(lr.get("via") or "场景内得知"),
                })

        # 4. Strict Anti-Spoiler Locklist (DO NOT LEAK):
        # For every character in `who`, lock every info_id they ONLY learn in a strictly later scene (order > cur_order)
        # and do NOT already know at this scene's cumulative snapshot.
        cum_snap = (t_row or {}).get("cumulative_snapshot") or {}
        do_not_leak: List[Dict[str, Any]] = []
        for w_entry in who_resolved:
            cid = w_entry["id"]
            known_now = set(cum_snap.get(cid, [])) | initial_known.get(cid, set())
            future_items: List[Tuple[float, str, str, str]] = []
            for (fk_cid, fk_iid), (f_order, f_sid, f_stitle) in first_learned.items():
                if fk_cid == cid and f_order > cur_order and fk_iid not in known_now:
                    future_items.append((f_order, fk_iid, f_sid, f_stitle))
            future_items.sort(key=lambda x: (x[0], x[1]))
            for f_order, fk_iid, f_sid, f_stitle in future_items:
                do_not_leak.append({
                    "character": cid,
                    "character_name": w_entry["name"],
                    "info_id": fk_iid,
                    "title": node_map[fk_iid]["title"] if fk_iid in node_map else fk_iid,
                    "learned_in_scene_id": f_sid,
                    "learned_in_order": f_order,
                    "learned_in_scene_title": f_stitle,
                })

        # 5. Foreshadow Plant & Payoff
        foreshadow_plant: List[Dict[str, Any]] = []
        for nd in scene_nodes:
            if nd["kind"] == "Foreshadow":
                payoff_targets = [
                    str(e.get("target") or "")
                    for e in edges
                    if str(e.get("source") or "") == nd["id"]
                    and str(e.get("kind") or "") in ("foreshadows", "supports", "attacks", "answers", "undermines")
                    and str(e.get("target") or "") in node_map
                ]
                foreshadow_plant.append({
                    "id": nd["id"],
                    "title": nd["title"],
                    "text": nd["text"],
                    "status": nd["status"],
                    "is_unpaid": nd["id"] in unpaid_fs_ids,
                    "payoff_targets": payoff_targets,
                })

        foreshadow_payoff: List[Dict[str, Any]] = []
        seen_payoff_pairs: Set[Tuple[str, str]] = set()
        for ed in edges:
            src = str(ed.get("source") or "")
            tgt = str(ed.get("target") or "")
            ekind = str(ed.get("kind") or "")
            fs_id: Optional[str] = None
            target_id: Optional[str] = None
            if (
                ekind in ("foreshadows", "supports", "attacks", "answers", "undermines")
                and src in node_map
                and node_map[src]["kind"] == "Foreshadow"
                and tgt in scene_node_ids
            ):
                fs_id, target_id = src, tgt
            elif (
                ekind == "requires"
                and src in scene_node_ids
                and tgt in node_map
                and node_map[tgt]["kind"] == "Foreshadow"
            ):
                fs_id, target_id = tgt, src
            if fs_id and target_id:
                fs_nd = node_map[fs_id]
                fs_scene = fs_nd.get("scene_id")
                fs_order = scene_order_map.get(str(fs_scene), float("-inf")) if fs_scene else float("-inf")
                if (synthetic_mode or (fs_scene != sid and fs_order <= cur_order)) and (fs_id, target_id) not in seen_payoff_pairs:
                    seen_payoff_pairs.add((fs_id, target_id))
                    foreshadow_payoff.append({
                        "id": fs_id,
                        "title": fs_nd["title"],
                        "text": fs_nd["text"],
                        "planted_in_scene_id": fs_scene,
                        "target_node_id": target_id,
                        "target_title": node_map[target_id]["title"],
                        "edge_kind": ekind,
                        "note": str(ed.get("note") or ""),
                    })

        # 6. Open Questions (in-scene or directly linked from this scene's nodes)
        open_questions: List[Dict[str, Any]] = []
        seen_q_ids: Set[str] = set()
        for nd in scene_nodes:
            if nd["kind"] == "Question":
                seen_q_ids.add(nd["id"])
                open_questions.append({
                    "id": nd["id"],
                    "title": nd["title"],
                    "text": nd["text"],
                    "q_type": nd.get("q_type") or "Q_goal",
                    "status": nd["status"],
                    "relation": "in_scene",
                })
        for ed in edges:
            src = str(ed.get("source") or "")
            tgt = str(ed.get("target") or "")
            if src in scene_node_ids and tgt in node_map and node_map[tgt]["kind"] == "Question" and tgt not in seen_q_ids:
                qnd = node_map[tgt]
                seen_q_ids.add(tgt)
                open_questions.append({
                    "id": qnd["id"],
                    "title": qnd["title"],
                    "text": qnd["text"],
                    "q_type": qnd.get("q_type") or "Q_goal",
                    "status": qnd["status"],
                    "relation": f"linked_via_{ed.get('kind') or 'edge'}",
                })

        # 7. Audit warnings touching this scene or its nodes
        audit_warnings: List[Dict[str, Any]] = []
        for iss in audit["all_issues"]:
            if iss["type"] not in _CHAPTER_WARNING_TYPES:
                continue
            touches_scene = sid in (iss.get("scene_ids") or [])
            touches_node = any(nid in scene_node_ids for nid in (iss.get("node_ids") or []))
            if touches_scene or touches_node:
                audit_warnings.append({
                    "id": iss["id"],
                    "type": iss["type"],
                    "severity": iss["severity"],
                    "plain_category": iss["plain_category"],
                    "title": iss["title"],
                    "message": iss["message"],
                    "node_ids": iss["node_ids"],
                    "scene_ids": iss["scene_ids"],
                })

        chapter_item: Dict[str, Any] = {
            "chapter_index": ch_idx,
            "scene_id": sid,
            "order": cur_order,
            "act_or_chapter": str(sc.get("act_or_chapter") or f"第{ch_idx}章"),
            "title": str(sc.get("title") or sid),
            "summary": str(sc.get("summary") or ""),
            "when": str(slots.get("when") or ""),
            "where": str(slots.get("where") or ""),
            "who": who_resolved,
            "what": _safe_str_list(slots.get("what")),
            "must_include_facts": must_include_facts,
            "character_claims": character_claims,
            "epistemic_learns": epistemic_learns,
            "do_not_leak": do_not_leak,
            "foreshadow_plant": foreshadow_plant,
            "foreshadow_payoff": foreshadow_payoff,
            "open_questions": open_questions,
            "ending_hook": str(sc.get("hook_or_payoff") or "").strip(),
            "audit_warnings": audit_warnings,
            "scene_node_ids": sorted(scene_node_ids),
        }
        chapter_item["beat_outline_markdown"] = _render_chapter_beat_markdown(
            chapter_item,
            style_label=style_cfg["label"],
            pov=clean_pov,
            tone=clean_tone,
            word_target=clean_word_target,
        )
        chapters.append(chapter_item)

        total_facts += len(must_include_facts)
        total_claims += len(character_claims)
        total_guardrails += len(do_not_leak)
        total_fs_plant += len(foreshadow_plant)
        total_fs_payoff += len(foreshadow_payoff)
        total_warnings += len(audit_warnings)

    # Assemble full_outline_markdown
    title_str = str(meta.get("title") or "未命名作品")
    md_parts: List[str] = [
        f"# 流程图编译章纲：{title_str}",
        "",
        f"> 写作风格：`{style_cfg['label']}` (`{resolved_style}`) ｜ 视角：{clean_pov} ｜ 基调：{clean_tone} ｜ 单章目标约 {clean_word_target} 字",
        f"> 覆盖章节：{len(chapters)} 场 ｜ 必写事实/规则：{total_facts} ｜ 严禁剧透护栏：{total_guardrails} ｜ 伏笔埋设/回收：{total_fs_plant}/{total_fs_payoff} ｜ 前置预警：{total_warnings}",
        "",
    ]
    if meta.get("logline"):
        md_parts.append(f"**故事梗概**：{meta['logline']}")
        md_parts.append("")
    for ch_item in chapters:
        md_parts.append(ch_item["beat_outline_markdown"])
        md_parts.append("")
        md_parts.append("---")
        md_parts.append("")
    full_outline_markdown = "\n".join(md_parts).strip()

    return {
        "schema_version": SCHEMA_VERSION,
        "meta": {
            "title": title_str,
            "format": str(meta.get("format") or "novel"),
            "genre": str(meta.get("genre") or ""),
            "logline": str(meta.get("logline") or ""),
        },
        "options": {
            "style": resolved_style,
            "style_label": style_cfg["label"],
            "pov": clean_pov,
            "tone": clean_tone,
            "word_target": clean_word_target,
            "scene_ids": [c["scene_id"] for c in chapters],
        },
        "chapters": chapters,
        "full_outline_markdown": full_outline_markdown,
        "summary": {
            "chapters_count": len(chapters),
            "total_facts": total_facts,
            "total_claims": total_claims,
            "total_guardrails": total_guardrails,
            "total_foreshadow_plants": total_fs_plant,
            "total_foreshadow_payoffs": total_fs_payoff,
            "total_warnings": total_warnings,
            "estimated_prompt_tokens": _estimate_tokens(full_outline_markdown),
        },
    }


_HTML_COMMENT_RE = re.compile(r"<!--[\s\S]*?-->")


def _clean_previous_ending(previous_ending: str, max_chars: int = 240) -> str:
    """Strip HTML comment blocks (e.g. DO NOT LEAK checklists) before taking trailing continuity slice."""
    cleaned = _HTML_COMMENT_RE.sub("", str(previous_ending or ""))
    # Also collapse multi-line whitespace so inline continuity lines stay single-paragraph & tidy
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if len(cleaned) <= max_chars:
        return cleaned
    return cleaned[-max_chars:].lstrip()


def _build_do_not_leak_comment_block(chapter_item: Dict[str, Any]) -> str:
    dnl = chapter_item.get("do_not_leak") or []
    if not dnl:
        return "<!-- 严禁剧透检查表：本场出场角色无须屏蔽的后续获知信息 -->"
    lines = ["<!-- 严禁剧透检查表 (DO NOT LEAK) — 成稿终审请逐条核验："]
    for item in dnl:
        lines.append(
            f"  - [ ] {item['character_name']} 严禁提前知晓或暗示 {item['info_id']}「{item['title']}」"
            f"（首次获知于 {item['learned_in_scene_id']} / order={item['learned_in_order']}）"
        )
    lines.append("-->")
    return "\n".join(lines)


def draft_prose_offline(
    ledger: Dict[str, Any],
    chapter_item: Dict[str, Any],
    style: str = "novel",
    pov: str = "",
    tone: str = "",
    word_target: int = 1500,
    previous_ending: str = "",
    custom_beat_notes: str = "",
) -> str:
    """
    Deterministic zero-API-key structured draft generator (novel / mystery /
    screenplay / short_drama). Produces a clean, immediately editable beat-woven
    draft with embedded anti-spoiler guardrails so users can preview & polish
    even without an external LLM API key.
    """
    meta = ledger.get("meta") if isinstance(ledger.get("meta"), dict) else {}
    resolved_style = _normalize_prose_style(style, str(meta.get("format") or "novel"))
    style_cfg = _PROSE_STYLE_META[resolved_style]
    clean_pov = str(pov or "").strip() or style_cfg["default_pov"]
    clean_tone = str(tone or "").strip() or style_cfg["default_tone"]
    clean_words = max(200, min(20000, _safe_int(word_target, 1500)))
    prev_tail = _clean_previous_ending(previous_ending, 240)
    extra_notes = str(custom_beat_notes or "").strip()

    ch_idx = chapter_item.get("chapter_index", 1)
    act_lbl = str(chapter_item.get("act_or_chapter") or f"第{ch_idx}章")
    title = str(chapter_item.get("title") or chapter_item.get("scene_id") or "未命名章节")
    when_s = str(chapter_item.get("when") or "未指定时间")
    where_s = str(chapter_item.get("where") or "主场景")
    who_list = chapter_item.get("who") or []
    who_names = [w["name"] for w in who_list if isinstance(w, dict) and w.get("name")]
    who_joined = "、".join(who_names) or "在场众人"
    lead_char = who_names[0] if who_names else "主角"

    summary = str(chapter_item.get("summary") or "").strip()
    what_beats = chapter_item.get("what") or []
    facts = chapter_item.get("must_include_facts") or []
    claims = chapter_item.get("character_claims") or []
    learns = chapter_item.get("epistemic_learns") or []
    fs_plant = chapter_item.get("foreshadow_plant") or []
    fs_payoff = chapter_item.get("foreshadow_payoff") or []
    open_qs = chapter_item.get("open_questions") or []
    hook = str(chapter_item.get("ending_hook") or "").strip()
    warns = chapter_item.get("audit_warnings") or []

    lines: List[str] = []

    if resolved_style == "screenplay":
        int_ext = "EXT." if any(cue in where_s for cue in _EXTERIOR_PLACE_CUES) else "INT."
        lines.append(f"# 场次 {ch_idx}：{act_lbl} · {title}（影视剧本草稿）")
        lines.append("")
        lines.append(f"> 视角：{clean_pov} ｜ 基调：{clean_tone} ｜ 预计篇幅：约 {clean_words} 字（离线结构化草稿，可直接精修或交由 AI 扩写）")
        lines.append("")
        if prev_tail:
            lines.append(f"【承接上场尾镜】{prev_tail}")
            lines.append("")
        lines.append(f"**{int_ext} {where_s} - {when_s}**")
        lines.append("")
        lines.append(f"△ 镜头推入{where_s}。{who_joined}在场。{summary or '气氛骤然收紧。'}")
        if what_beats:
            lines.append(f"△ 场内动作依次推进：{'；'.join(what_beats)}。")
        lines.append("")
        for f in facts:
            tag = "【铁律提示】" if f["kind"] == "Rule" else "【动作/物证】"
            lines.append(f"△ {tag}（{f['id']}·{f['title']}）{f['text']}")
        if facts:
            lines.append("")
        for cl in claims:
            paren = "（神色镇定，滴水不漏；表演潜台词：此处后续将被戳穿，切忌心虚露馅）" if cl.get("is_undermined_later") else "（正色陈述）"
            lines.append(f"**{cl['speaker_name']}**")
            lines.append(paren)
            lines.append(f"“{cl['text']}”")
            lines.append("")
        for fp in fs_plant:
            lines.append(f"△ 【镜头特写 · 伏笔 {fp['id']}】画面定格于「{fp['title']}」—— {fp['text']}")
        for po in fs_payoff:
            lines.append(
                f"△ 【前情呼应 · 回收 {po['id']}】镜头闪回/对应早先埋下的「{po['title']}」，直接触发「{po['target_title']}」。"
            )
        for lr in learns:
            lines.append(f"△ 【信息揭露】{lr['character_name']}经由「{lr['via']}」当场确认了「{lr['info_title']}」（{lr['info_id']}）。")
        if extra_notes:
            lines.append(f"△ 【导演/作者补充节拍】{extra_notes}")
        lines.append("")
        if hook:
            lines.append(f"△ 【场尾切点】{hook}")
        elif open_qs:
            lines.append(f"△ 【场尾悬念】镜头停在{lead_char}凝重的特写上——{open_qs[0]['title']}")
        lines.append("")
        lines.append("**CUT TO.**")
    elif resolved_style == "short_drama":
        lines.append(f"# 【第{ch_idx}集】{title}（竖屏短剧脚本 · 约 90 秒）")
        lines.append("")
        lines.append(f"> 场景：{where_s} ｜ 时间：{when_s} ｜ 出场：{who_joined} ｜ 节奏基调：{clean_tone} ｜ 目标字数约 {clean_words} 字")
        lines.append("")
        if prev_tail:
            lines.append(f"【前情快剪】{prev_tail}")
            lines.append("")
        lines.append("## 【00:00–00:03 黄金 3 秒钩子】")
        first_fact = facts[0]["title"] if facts else title
        lines.append(f"【急推近景】{where_s}，气氛瞬间引爆！聚焦「{first_fact}」，{who_joined}正面交锋。")
        if summary:
            lines.append(f"【开场强冲突】{summary}")
        lines.append("")
        lines.append("## 【00:04–00:38 冲突加码与强台词对撞】")
        for f in facts:
            lines.append(f"【画面/硬事实 `{f['id']}`】{f['title']} —— {f['text']}")
        for cl in claims:
            sub_hint = "（冷笑笃定，绝不露怯；潜台词：后续被打脸反转）" if cl.get("is_undermined_later") else "（情绪直给）"
            lines.append(f"**{cl['speaker_name']}**{sub_hint}：“{cl['text']}”")
        if not claims and what_beats:
            lines.append(f"【快切节拍】{' → '.join(what_beats)}。")
        lines.append("")
        lines.append("## 【00:39–01:12 伏笔特写与信息反转】")
        for fp in fs_plant:
            lines.append(f"【大特写 · 埋钩 `{fp['id']}`】镜头猛切「{fp['title']}」：{fp['text']}")
        for po in fs_payoff:
            lines.append(f"【爽点回收 `{po['id']}`】此前埋下的「{po['title']}」此刻彻底击发，直指「{po['target_title']}」！")
        for lr in learns:
            lines.append(f"【瞳孔震动】{lr['character_name']}通过「{lr['via']}」当场摸清「{lr['info_title']}」（{lr['info_id']}）！")
        if extra_notes:
            lines.append(f"【补充卡点节拍】{extra_notes}")
        lines.append("")
        lines.append("## 【01:13–01:30 集尾卡点 / 强悬念】")
        if hook:
            lines.append(f"【定格卡点】{hook}")
        elif open_qs:
            lines.append(f"【定格卡点】字幕弹出核心悬念：{open_qs[0]['title']}")
        else:
            lines.append(f"【定格卡点】{lead_char}抬眼冷笑，画面骤黑，留足下一集追更张力。")
        lines.append("【画面骤黑 · 下集预告钩子】")
    elif resolved_style == "mystery":
        lines.append(f"# {act_lbl}：{title}（推理正文草稿）")
        lines.append("")
        lines.append(f"> 叙事视角：{clean_pov} ｜ 文风基调：{clean_tone} ｜ 目标字数：约 {clean_words} 字（离线骨架草稿）")
        lines.append("")
        if prev_tail:
            lines.append(f"承接上文：「{prev_tail}」")
            lines.append("")
        lines.append(f"{when_s}，{where_s}。{who_joined}齐聚于此。{summary or '空气中弥漫着难以忽视的异样气息。'}")
        lines.append("")
        if facts:
            lines.append("现场依次浮现出不容置疑的物理事实与条件约束：")
            for f in facts:
                lines.append(f"- **【物证/设定 `{f['id']}` · {f['title']}】** {f['text']}")
            lines.append("")
        if claims:
            for cl in claims:
                lines.append(f"{cl['speaker_name']}迎上众人目光，语气平稳地陈述道：“{cl['text']}”")
                if cl.get("is_undermined_later"):
                    lines.append(
                        f"> *[公平推理表演提示：`{cl['id']}` 证词将在后文被 `{', '.join(cl['undermined_by'])}` 戳穿；"
                        "此处须保持发言人镇定自然，只留极细微的观察余地，切勿提前揭破。]*"
                    )
            lines.append("")
        if fs_plant or fs_payoff:
            for fp in fs_plant:
                lines.append(f"目光掠过角落时，一个看似不起眼的细节被悄然记入视野——**{fp['title']}**：{fp['text']}")
            for po in fs_payoff:
                lines.append(
                    f"这一瞬间，早先在 `{po.get('planted_in_scene_id') or '前文'}` 留下的细节「{po['title']}」骤然与眼前的「{po['target_title']}」咬合在一起。"
                )
            lines.append("")
        if learns:
            for lr in learns:
                lines.append(f"经过细致核对，{lr['character_name']}凭借「{lr['via']}」，首次坐实了关键信息：**{lr['info_title']}**（`{lr['info_id']}`）。")
            lines.append("")
        if extra_notes:
            lines.append(f"【补充推理节拍】{extra_notes}")
            lines.append("")
        if hook:
            lines.append(f"**{hook}**")
        elif open_qs:
            lines.append(f"所有线索暂时停驻在同一道死结前——{open_qs[0]['title']}")
    else:
        # Standard novel / webnovel prose draft
        lines.append(f"# {act_lbl} {title}")
        lines.append("")
        lines.append(f"> 视角：{clean_pov} ｜ 基调：{clean_tone} ｜ 目标字数：约 {clean_words} 字（离线结构化草稿，可直接精修或交由 AI 扩写）")
        lines.append("")
        if prev_tail:
            lines.append(f"（承接上文尾韵：{prev_tail}）")
            lines.append("")
        lines.append(f"{when_s}，{where_s}。{who_joined}先后现身。{summary or '一场暗流涌动的交锋就此拉开序幕。'}")
        if what_beats:
            lines.append(f"局势顺着几道关键节拍迅速推进：{'；'.join(what_beats)}。")
        lines.append("")
        if facts:
            for f in facts:
                prefix = "铁律在前，" if f["kind"] == "Rule" else ""
                lines.append(f"{prefix}**{f['title']}**——{f['text']}")
            lines.append("")
        if claims:
            for cl in claims:
                lines.append(f"{cl['speaker_name']}开口表态：“{cl['text']}”")
                if cl.get("is_undermined_later"):
                    lines.append(
                        f"> *[潜台词提示：`{cl['id']}` 将在后文被戳穿，本段保持自然克制，不提前露馅。]*"
                    )
            lines.append("")
        if fs_plant:
            for fp in fs_plant:
                lines.append(f"没人立刻察觉，一处细微的伏笔已悄然落下——{fp['title']}：{fp['text']}")
            lines.append("")
        if fs_payoff:
            for po in fs_payoff:
                lines.append(f"早先埋下的「{po['title']}」终于在此刻回响，直接引爆「{po['target_title']}」。")
            lines.append("")
        if learns:
            for lr in learns:
                lines.append(f"{lr['character_name']}借由「{lr['via']}」，终于掌握了「{lr['info_title']}」（`{lr['info_id']}`）。")
            lines.append("")
        if extra_notes:
            lines.append(f"【自定义补充节拍】{extra_notes}")
            lines.append("")
        if hook:
            lines.append(f"**{hook}**")
        elif open_qs:
            lines.append(f"暗夜未歇，真正悬而未决的仍是那个问题：{open_qs[0]['title']}")

    if warns:
        lines.append("")
        lines.append("<!-- 逻辑体检前置预警（定稿前请确认修复）：")
        for w in warns:
            lines.append(f"  - [{w['type']}] {w['title']} — {w['message']}")
        lines.append("-->")

    lines.append("")
    lines.append(_build_do_not_leak_comment_block(chapter_item))
    return "\n".join(lines).strip()


def build_prose_generation_prompt(
    ledger: Dict[str, Any],
    scene_id: Optional[str] = None,
    chapter_plan: Optional[Dict[str, Any]] = None,
    style: str = "novel",
    pov: str = "",
    tone: str = "",
    word_target: int = 1500,
    previous_ending: str = "",
    custom_beat_notes: str = "",
    include_offline_draft: bool = True,
) -> Dict[str, Any]:
    """
    Compile a compact, logic-constrained AI prose/script generation prompt bundle
    directly from the flowchart ledger + chapter beat plan (with strict anti-spoiler
    DO NOT LEAK guardrails, claim subtext instructions, and optional offline draft).
    """
    if not isinstance(ledger, dict):
        raise ValueError("Ledger must be a JSON object.")

    meta = ledger.get("meta") if isinstance(ledger.get("meta"), dict) else {}
    resolved_style = _normalize_prose_style(style, str(meta.get("format") or "novel"))
    style_cfg = _PROSE_STYLE_META[resolved_style]
    clean_pov = str(pov or "").strip() or style_cfg["default_pov"]
    clean_tone = str(tone or "").strip() or style_cfg["default_tone"]
    clean_word_target = max(200, min(20000, _safe_int(word_target, 1500)))
    clean_scene_id = str(scene_id or "").strip() or None
    prev_tail = _clean_previous_ending(previous_ending, 240)
    extra_notes = str(custom_beat_notes or "").strip()

    # Resolve target chapters (reuse provided chapter_plan when compatible)
    target_chapters: List[Dict[str, Any]] = []
    if isinstance(chapter_plan, dict):
        if isinstance(chapter_plan.get("chapters"), list) and chapter_plan["chapters"]:
            if clean_scene_id:
                target_chapters = [
                    c for c in chapter_plan["chapters"]
                    if isinstance(c, dict) and str(c.get("scene_id") or "") == clean_scene_id
                ]
            else:
                target_chapters = [c for c in chapter_plan["chapters"] if isinstance(c, dict)]
        elif chapter_plan.get("scene_id"):
            if not clean_scene_id or str(chapter_plan["scene_id"]) == clean_scene_id:
                target_chapters = [chapter_plan]

    if not target_chapters:
        compiled = build_chapter_outline_plan(
            ledger,
            scene_ids=[clean_scene_id] if clean_scene_id else None,
            style=resolved_style,
            pov=clean_pov,
            tone=clean_tone,
            word_target=clean_word_target,
        )
        target_chapters = compiled["chapters"]

    # Narrow compact graph context to target scene(s) + their nodes (1-hop neighborhood)
    existing_scene_ids = {
        str(s["id"])
        for s in _safe_list(ledger.get("scenes"))
        if isinstance(s, dict) and s.get("id")
    }
    focus_ids: List[str] = []
    seen_focus: Set[str] = set()
    for ch in target_chapters:
        sid = str(ch.get("scene_id") or "")
        if sid in existing_scene_ids and sid not in seen_focus:
            seen_focus.add(sid)
            focus_ids.append(sid)
        for nid in ch.get("scene_node_ids") or []:
            ns = str(nid)
            if ns and ns not in seen_focus:
                seen_focus.add(ns)
                focus_ids.append(ns)
        for bucket in ("must_include_facts", "character_claims", "foreshadow_plant", "open_questions"):
            for item in ch.get(bucket) or []:
                nid = str(item.get("id") or "") if isinstance(item, dict) else ""
                if nid and nid not in seen_focus:
                    seen_focus.add(nid)
                    focus_ids.append(nid)

    ctx = build_compact_graph_context(ledger, focus_node_ids=focus_ids or None)

    # Build System Prompt
    system_prompt = "\n".join([
        f"你是 Story Logic Studio 的【受约束剧情编译器】与资深{style_cfg['label']}主笔。",
        "你的唯一职责：严格按照给定的故事逻辑流程图节拍表、角色认知边界与体裁规范，生成高质量、可直接阅读的成品正文或脚本。",
        "",
        "【五条铁律（绝对不可违背）】",
        f"1. 体裁与文风：{style_cfg['format_rules']}",
        "2. 严禁认知穿帮（DO NOT LEAK）：绝对不允许任何角色在言行、推理或心理活动中提前泄露其“严禁剧透锁单”中的信息。",
        "3. 尊重硬事实与世界规则：所有标注为 Fact/Rule 的节点必须完整、无矛盾地融入情节；绝不擅自吃书。",
        "4. 证词潜台词克制：凡标注 `is_undermined_later=True` 的角色证词，本章必须演得自然可信，只可留极轻微潜台词，严禁提前戳穿或让角色主动露馅。",
        "5. 禁止凭空机械降神：不要擅自新增破坏既有因果的新人物/新神物；若确需细节润滑，须控制在合理生活逻辑内，供写完后通过 `story_sync_paragraph` 回写图谱校验。",
    ])

    # Build User Prompt
    u_lines: List[str] = [
        f"# 写作任务：{meta.get('title', '未命名作品')}（{style_cfg['label']}）",
        "",
        "## 一、写作参数",
        f"- **风格**：`{resolved_style}`（{style_cfg['label']}）",
        f"- **叙事视角（POV）**：{clean_pov}",
        f"- **基调与节奏（Tone）**：{clean_tone}",
        f"- **单章目标字数**：约 {clean_word_target} 字（中文字符）",
    ]
    if extra_notes:
        u_lines.append(f"- **作者补充节拍与情绪指令**：{extra_notes}")
    u_lines.append("")

    if prev_tail:
        u_lines.append("## 二、上文尾段衔接（仅保留末尾约 200 字，无需重复前文）")
        u_lines.append(f"> {prev_tail}")
        u_lines.append("")

    u_lines.append("## 三、紧凑故事图谱上下文（以图代文 · 1-hop 邻域）")
    u_lines.append("```text")
    u_lines.append(ctx["prompt_context"])
    u_lines.append("```")
    u_lines.append("")

    u_lines.append("## 四、待写章节结构化节拍与逻辑硬约束")
    u_lines.append("")

    constraints_checklist: List[Dict[str, Any]] = []
    for ch in target_chapters:
        u_lines.append(ch.get("beat_outline_markdown") or _render_chapter_beat_markdown(
            ch,
            style_label=style_cfg["label"],
            pov=clean_pov,
            tone=clean_tone,
            word_target=clean_word_target,
        ))
        u_lines.append("")

        sid = str(ch.get("scene_id") or "")
        for f in ch.get("must_include_facts") or []:
            constraints_checklist.append({
                "scene_id": sid,
                "category": "must_include_fact",
                "id": f["id"],
                "label": f"必写 [{f['id']}] {f['title']}",
            })
        for cl in ch.get("character_claims") or []:
            constraints_checklist.append({
                "scene_id": sid,
                "category": "claim_subtext",
                "id": cl["id"],
                "is_undermined_later": bool(cl.get("is_undermined_later")),
                "label": (
                    f"台词潜台词 [{cl['id']}] {cl['speaker_name']}（后续将被戳穿，勿提前露馅）"
                    if cl.get("is_undermined_later")
                    else f"台词陈述 [{cl['id']}] {cl['speaker_name']}：{cl['title']}"
                ),
            })
        for dnl in ch.get("do_not_leak") or []:
            constraints_checklist.append({
                "scene_id": sid,
                "category": "do_not_leak",
                "character": dnl["character"],
                "info_id": dnl["info_id"],
                "label": f"严禁剧透：{dnl['character_name']} 不可提前知晓 {dnl['info_id']}「{dnl['title']}」",
            })
        for fp in ch.get("foreshadow_plant") or []:
            constraints_checklist.append({
                "scene_id": sid,
                "category": "foreshadow_plant",
                "id": fp["id"],
                "label": f"埋设伏笔 [{fp['id']}] {fp['title']}",
            })
        for po in ch.get("foreshadow_payoff") or []:
            constraints_checklist.append({
                "scene_id": sid,
                "category": "foreshadow_payoff",
                "id": po["id"],
                "label": f"回收伏笔 [{po['id']}] → {po['target_node_id']}",
            })
        for w in ch.get("audit_warnings") or []:
            constraints_checklist.append({
                "scene_id": sid,
                "category": "audit_warning",
                "type": w["type"],
                "label": f"前置预警 [{w['type']}] {w['title']}",
            })

    u_lines.append("## 五、成稿输出要求")
    u_lines.append(
        f"1. 直接输出完整、流畅的 **{style_cfg['label']}** 正文/脚本（目标约 {clean_word_target} 字），不要输出元解释或复述大纲条目。"
    )
    u_lines.append("2. 逐条覆盖上述 `Must Include` 事实与规则、自然植入伏笔/回收，并以章尾钩子收束。")
    u_lines.append("3. 若上方存在【逻辑体检前置预警】（尤其是 `EPISTEMIC_LEAK` / `HARD_CONFLICT`），写作时请主动规避穿帮，绝不复现逻辑漏洞。")
    u_lines.append("4. 成稿后请将新增正文送入 `story_sync_paragraph` 回写图谱并复跑 `story_audit_ledger` 闭环验错。")

    user_prompt = "\n".join(u_lines).strip()
    combined_prompt = f"=== SYSTEM PROMPT ===\n{system_prompt}\n\n=== USER PROMPT ===\n{user_prompt}"

    offline_draft_markdown = ""
    if include_offline_draft:
        drafts: List[str] = []
        for idx, ch in enumerate(target_chapters):
            drafts.append(
                draft_prose_offline(
                    ledger=ledger,
                    chapter_item=ch,
                    style=resolved_style,
                    pov=clean_pov,
                    tone=clean_tone,
                    word_target=clean_word_target,
                    previous_ending=prev_tail if idx == 0 else "",
                    custom_beat_notes=extra_notes,
                )
            )
        offline_draft_markdown = "\n\n---\n\n".join(drafts)

    context_stats = {
        **ctx["stats"],
        "combined_prompt_tokens": _estimate_tokens(combined_prompt),
        "constraints_count": len(constraints_checklist),
    }

    return {
        "schema_version": SCHEMA_VERSION,
        "style": resolved_style,
        "style_label": style_cfg["label"],
        "scene_id": target_chapters[0]["scene_id"] if len(target_chapters) == 1 else clean_scene_id,
        "scene_ids": [c["scene_id"] for c in target_chapters],
        "pov": clean_pov,
        "tone": clean_tone,
        "word_target": clean_word_target,
        "system_prompt": system_prompt,
        "user_prompt": user_prompt,
        "combined_prompt": combined_prompt,
        "offline_draft_markdown": offline_draft_markdown,
        "context_stats": context_stats,
        "constraints_checklist": constraints_checklist,
        "chapter_plan": target_chapters[0] if len(target_chapters) == 1 else target_chapters,
        "chapters": target_chapters,
    }


# ---------------------------------------------------------------------------
# 12. CLI Entrypoint
# ---------------------------------------------------------------------------

def _configure_stdio() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


def _print_validation_text(val: Dict[str, Any]) -> None:
    status = "VALID" if val["valid"] else "INVALID"
    s = val.get("summary", {})
    print(
        f"[validate] {status} | characters={s.get('characters', 0)} scenes={s.get('scenes', 0)} "
        f"nodes={s.get('nodes', 0)} edges={s.get('edges', 0)} rules={s.get('rules', 0)} "
        f"factor_model={s.get('has_factor_model', False)}"
    )
    for err in val["errors"]:
        print(f"  [ERROR] {err['code']} ({err['path']}): {err['message']}")
    for warn in val["warnings"]:
        print(f"  [WARN]  {warn['code']} ({warn['path']}): {warn['message']}")


def _print_audit_text(res: Dict[str, Any]) -> None:
    meta = res.get("meta") or {}
    st = res["stats"]
    print(f"=== Story Logic Studio Audit: {meta.get('title', 'Untitled')} ({meta.get('format', 'unknown')}) ===")
    print(
        f"Stats: nodes={st['nodes_count']} edges={st['edges_count']} scenes={st['scenes_count']} | "
        f"epistemic_leaks={st['epistemic_leaks_count']} hard_conflicts={st['hard_conflicts_count']} "
        f"spatiotemporal={st['spatiotemporal_conflicts_count']} cascade={st['cascade_failures_count']} "
        f"preferred_exts={st['preferred_extensions_count']} unpaid_fs={st['unpaid_foreshadows_count']} "
        f"islands={st['orphan_islands_count']} deus={st['deus_ex_machina_count']} bridges={st['bridges_count']}"
    )
    print(f"\n--- Top-{len(res['focus_queue'])} Priority Focus Queue (Max-Heap) ---")
    for idx, item in enumerate(res["focus_queue"], start=1):
        print(f"{idx}. [{item['priority']:.2f}][{item['type']}] {item['title']}")
        print(f"   诊断: {item['message']}")
        print(f"   反问: {item['question']}")
    fa = res.get("factor_audit")
    if fa and not fa.get("skipped") and fa.get("targets"):
        print("\n--- FactorGraph Posteriors ---")
        for k, v in fa["posteriors"].items():
            print(f"  P({k}=1 | evidence) = {v:.4f}")
        if fa.get("redundant_clues"):
            print(f"  Redundant clues (|ΔlogOdds|<0.05): {[r['clue'] for r in fa['redundant_clues']]}")


def _print_bridges_text(bridges: List[Dict[str, Any]]) -> None:
    if not bridges:
        print("No Swanson ABC cross-scene bridges discovered.")
        return
    print(f"=== Swanson ABC Bridges ({len(bridges)}) ===")
    for br in bridges:
        print(
            f"- {br['id']} [{br['score']:.3f}] {br['source']}({br['source_title']}) "
            f"--{br['suggested_edge_kind']}--> {br['target']}({br['target_title']}) "
            f"| anchors={br['shared_anchors']}"
        )


def main(argv: Optional[List[str]] = None) -> int:
    _configure_stdio()
    parser = argparse.ArgumentParser(
        prog="story_audit.py",
        description="Story Logic Studio — Zero-dependency story & script logic audit engine.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_val = sub.add_parser("validate", help="Validate story_ledger.json schema & references")
    p_val.add_argument("ledger", help="Path to story_ledger.json")
    p_val.add_argument("--json", action="store_true", help="Output machine-readable JSON")

    p_aud = sub.add_parser("audit", help="Run full 5-structure logic audit")
    p_aud.add_argument("ledger", help="Path to story_ledger.json")
    p_aud.add_argument("--top-k", type=int, default=5, help="Number of top-priority issues in focus_queue")
    p_aud.add_argument("--bridge-limit", type=int, default=10, help="Max Swanson bridges to return")
    p_aud.add_argument("--json", action="store_true", help="Output machine-readable JSON")

    p_br = sub.add_parser("bridges", help="Discover Swanson ABC cross-scene anchor bridges")
    p_br.add_argument("ledger", help="Path to story_ledger.json")
    p_br.add_argument("--limit", type=int, default=10, help="Max number of bridge suggestions")
    p_br.add_argument("--json", action="store_true", help="Output machine-readable JSON")

    p_ctx = sub.add_parser("context", help="Build ultra-compact graph context digest for token-saving LLM calls")
    p_ctx.add_argument("ledger", help="Path to story_ledger.json")
    p_ctx.add_argument("--focus", type=str, default=None, help="Comma-separated focus node/scene IDs (1-hop neighborhood)")
    p_ctx.add_argument("--raw-chars", type=int, default=0, help="Optional raw manuscript character count for savings estimate")
    p_ctx.add_argument("--json", action="store_true", help="Output machine-readable JSON")

    p_out = sub.add_parser("outline", help="Generate Markdown reverse outline")
    p_out.add_argument("ledger", help="Path to story_ledger.json")
    p_out.add_argument("--out", type=str, default=None, help="Optional file path to write Markdown")

    p_rep = sub.add_parser("report", help="Generate full Markdown audit report")
    p_rep.add_argument("ledger", help="Path to story_ledger.json")
    p_rep.add_argument("--top-k", type=int, default=10, help="Max issues listed in report")
    p_rep.add_argument("--out", type=str, default=None, help="Optional file path to write Markdown")

    p_bpe = sub.add_parser("blueprint-extract", help="Abstract a story_ledger.json into a reusable parameterized Blueprint v1.0")
    p_bpe.add_argument("ledger", help="Path to source story_ledger.json")
    p_bpe.add_argument("--name", type=str, required=True, help="Blueprint display name")
    p_bpe.add_argument("--source", type=str, default="", help="Reference source work name")
    p_bpe.add_argument("--description", type=str, default="", help="Optional blueprint description")
    p_bpe.add_argument("--tags", type=str, default="", help="Comma-separated tags")
    p_bpe.add_argument("--out", type=str, default=None, help="Optional output path for blueprint JSON")

    p_bpa = sub.add_parser("blueprint-apply", help="Instantiate a saved Blueprint v1.0 into a fresh story_ledger.json")
    p_bpa.add_argument("blueprint", help="Path to blueprint JSON file")
    p_bpa.add_argument("--title", type=str, default="", help="New story title")
    p_bpa.add_argument("--logline", type=str, default="", help="Optional new story logline")
    p_bpa.add_argument("--bind", action="append", default=[], help="Slot binding KEY=VALUE (repeatable, e.g. --bind ROLE_1=林雾)")
    p_bpa.add_argument("--out", type=str, default=None, help="Optional output path for instantiated story_ledger.json")

    p_cp = sub.add_parser("chapter-plan", help="Compile flowchart ledger into constraint-aware chapter outline beats")
    p_cp.add_argument("ledger", help="Path to story_ledger.json")
    p_cp.add_argument("--scene-ids", type=str, default=None, help="Comma-separated scene IDs to compile (default: all scenes)")
    p_cp.add_argument("--style", type=str, default="novel", choices=["novel", "mystery", "screenplay", "short_drama"], help="Target prose/script style")
    p_cp.add_argument("--pov", type=str, default="", help="Narrative POV (e.g. 林深第三人称有限视角)")
    p_cp.add_argument("--tone", type=str, default="", help="Tone / pacing directives")
    p_cp.add_argument("--word-target", type=int, default=1500, help="Target word count per chapter")
    p_cp.add_argument("--out", type=str, default=None, help="Optional file path to write compiled chapter plan Markdown (or JSON with --json)")
    p_cp.add_argument("--json", action="store_true", help="Output machine-readable JSON")

    p_pp = sub.add_parser("prose-prompt", help="Build constrained AI prose prompt bundle + offline structured draft from flowchart")
    p_pp.add_argument("ledger", help="Path to story_ledger.json")
    p_pp.add_argument("--scene", type=str, default=None, help="Target scene ID (default: all scenes)")
    p_pp.add_argument("--style", type=str, default="novel", choices=["novel", "mystery", "screenplay", "short_drama"], help="Target prose/script style")
    p_pp.add_argument("--pov", type=str, default="", help="Narrative POV")
    p_pp.add_argument("--tone", type=str, default="", help="Tone / pacing directives")
    p_pp.add_argument("--word-target", type=int, default=1500, help="Target word count")
    p_pp.add_argument("--previous-ending", type=str, default="", help="Optional last ~200 chars of previous chapter for smooth transition")
    p_pp.add_argument("--notes", type=str, default="", help="Optional custom author beat/emotion notes")
    p_pp.add_argument("--no-offline-draft", action="store_true", help="Skip generating offline structured draft")
    p_pp.add_argument("--out", type=str, default=None, help="Optional file path to write output Markdown (or JSON with --json)")
    p_pp.add_argument("--json", action="store_true", help="Output machine-readable JSON")

    args = parser.parse_args(argv)

    if args.command == "blueprint-apply":
        bp_data = load_ledger(args.blueprint)
        bindings: Dict[str, str] = {}
        for item in args.bind or []:
            if "=" in item:
                k, v = item.split("=", 1)
                bindings[k.strip()] = v.strip()
        new_ledger = instantiate_blueprint(
            bp_data,
            bindings=bindings,
            new_title=args.title,
            new_logline=args.logline,
        )
        out_json = json.dumps(new_ledger, ensure_ascii=False, indent=2)
        if args.out:
            Path(args.out).parent.mkdir(parents=True, exist_ok=True)
            Path(args.out).write_text(out_json, encoding="utf-8")
            print(f"Instantiated ledger written to: {args.out}")
        else:
            print(out_json)
        return 0

    ledger = load_ledger(args.ledger)

    if args.command == "blueprint-extract":
        tag_list = [t.strip() for t in args.tags.split(",") if t.strip()] if args.tags else None
        bp = abstract_ledger_to_blueprint(
            ledger,
            name=args.name,
            description=args.description,
            source_work=args.source,
            tags=tag_list,
        )
        out_json = json.dumps(bp, ensure_ascii=False, indent=2)
        if args.out:
            Path(args.out).parent.mkdir(parents=True, exist_ok=True)
            Path(args.out).write_text(out_json, encoding="utf-8")
            print(f"Blueprint written to: {args.out}")
        else:
            print(out_json)
        return 0

    if args.command == "validate":
        val = validate_ledger(ledger)
        if args.json:
            print(json.dumps(val, ensure_ascii=False, indent=2))
        else:
            _print_validation_text(val)
        return 0 if val["valid"] else 1

    if args.command == "audit":
        res = audit_ledger(ledger, top_k=args.top_k, bridge_limit=args.bridge_limit)
        if args.json:
            print(json.dumps(res, ensure_ascii=False, indent=2))
        else:
            _print_audit_text(res)
        return 0

    if args.command == "bridges":
        brs = discover_bridges(ledger, limit=args.limit)
        if args.json:
            print(json.dumps(brs, ensure_ascii=False, indent=2))
        else:
            _print_bridges_text(brs)
        return 0

    if args.command == "context":
        focus_ids = (
            [x.strip() for x in args.focus.split(",") if x.strip()]
            if args.focus
            else None
        )
        ctx = build_compact_graph_context(
            ledger,
            focus_node_ids=focus_ids,
            raw_text_chars=args.raw_chars,
        )
        if args.json:
            print(json.dumps(ctx, ensure_ascii=False, indent=2))
        else:
            _print_context_text(ctx)
        return 0

    if args.command == "outline":
        md = generate_outline_markdown(ledger)
        if args.out:
            Path(args.out).write_text(md, encoding="utf-8")
            print(f"Reverse outline written to: {args.out}")
        else:
            print(md)
        return 0

    if args.command == "report":
        md = generate_report_markdown(ledger, top_k=args.top_k)
        if args.out:
            Path(args.out).write_text(md, encoding="utf-8")
            print(f"Audit report written to: {args.out}")
        else:
            print(md)
        return 0

    if args.command == "chapter-plan":
        s_ids = (
            [x.strip() for x in args.scene_ids.split(",") if x.strip()]
            if args.scene_ids
            else None
        )
        plan = build_chapter_outline_plan(
            ledger,
            scene_ids=s_ids,
            style=args.style,
            pov=args.pov,
            tone=args.tone,
            word_target=args.word_target,
        )
        payload = json.dumps(plan, ensure_ascii=False, indent=2) if args.json else plan["full_outline_markdown"]
        if args.out:
            Path(args.out).parent.mkdir(parents=True, exist_ok=True)
            Path(args.out).write_text(payload, encoding="utf-8")
            print(f"Chapter plan written to: {args.out}")
        else:
            print(payload)
        return 0

    if args.command == "prose-prompt":
        bundle = build_prose_generation_prompt(
            ledger,
            scene_id=args.scene,
            style=args.style,
            pov=args.pov,
            tone=args.tone,
            word_target=args.word_target,
            previous_ending=args.previous_ending,
            custom_beat_notes=args.notes,
            include_offline_draft=not args.no_offline_draft,
        )
        if args.json:
            payload = json.dumps(bundle, ensure_ascii=False, indent=2)
        else:
            parts = [bundle["combined_prompt"]]
            if bundle.get("offline_draft_markdown"):
                parts.append("\n\n=== OFFLINE DRAFT PREVIEW ===\n\n" + bundle["offline_draft_markdown"])
            payload = "".join(parts)
        if args.out:
            Path(args.out).parent.mkdir(parents=True, exist_ok=True)
            Path(args.out).write_text(payload, encoding="utf-8")
            print(f"Prose prompt bundle written to: {args.out}")
        else:
            print(payload)
        return 0

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
