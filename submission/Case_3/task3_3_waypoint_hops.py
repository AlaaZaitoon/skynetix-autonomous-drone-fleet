"""Task 3.3: Count Waypoint Hop Sequences (Naive Recursion vs O(n) DP)."""

from __future__ import annotations

from typing import Any

from harness.metrics import Metrics, measure_call


def waypoint_hops_recursive(n: int, metrics: Metrics | None = None) -> int:
    """Count 1- or 2-level ascent sequences via naive recursion: R(1)=1, R(2)=2."""
    if n < 1:
        raise ValueError(f"altitude levels n must be >= 1, got {n}")
    m = metrics if metrics is not None else Metrics()
    calls = 0

    def _rec(k: int) -> int:
        nonlocal calls
        calls += 1
        if k == 1:
            return 1
        if k == 2:
            return 2
        return _rec(k - 1) + _rec(k - 2)

    try:
        return _rec(n)
    finally:
        m.recursive_calls += calls


def waypoint_hops_dp(n: int, metrics: Metrics | None = None) -> int:
    """Count 1- or 2-level ascent sequences in O(n) time and O(1) space."""
    if n < 1:
        raise ValueError(f"altitude levels n must be >= 1, got {n}")
    m = metrics if metrics is not None else Metrics()
    if n == 1:
        return 1
    if n == 2:
        return 2
    prev2, prev1 = 1, 2
    for _ in range(3, n + 1):
        m.work_ops += 1
        prev2, prev1 = prev1, prev1 + prev2
    return prev1


def build_recursion_tree(n: int = 6) -> dict[str, Any]:
    """Build the complete recursion call tree and overlapping subproblem counts."""
    if n < 1 or n > 12:
        raise ValueError("tree builder supports 1 <= n <= 12")
    counts: dict[int, int] = {}

    def _build(k: int) -> dict[str, Any]:
        counts[k] = counts.get(k, 0) + 1
        if k == 1:
            return {"n": 1, "value": 1, "children": []}
        if k == 2:
            return {"n": 2, "value": 2, "children": []}
        left = _build(k - 1)
        right = _build(k - 2)
        return {"n": k, "value": left["value"] + right["value"], "children": [left, right]}

    tree = _build(n)
    return {
        "n": n,
        "result": tree["value"],
        "total_calls": sum(counts.values()),
        "subproblem_counts": dict(sorted(counts.items(), reverse=True)),
        "tree": tree,
    }


def run_case3_3_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Benchmark naive recursion vs O(n) DP for n = 10, 20, 30, 40."""
    rec_targets = (10, 20, 30) if quick else (10, 20, 30, 40)
    rows: list[dict[str, Any]] = []
    for n in (10, 20, 30, 40):
        dp_val, m_dp = measure_call(waypoint_hops_dp, n)
        if n in rec_targets:
            rec_val, m_rec = measure_call(waypoint_hops_recursive, n)
            rec_status = "MEASURED"
            rec_ms = round(m_rec.elapsed_ms, 4)
            rec_calls = m_rec.recursive_calls
        else:
            rec_val = dp_val
            rec_status = "SKIPPED_IN_QUICK_MODE"
            rec_ms = None
            rec_calls = None

        rows.append(
            {
                "n": n,
                "result": dp_val,
                "naive_status": rec_status,
                "naive_calls": rec_calls,
                "naive_ms": rec_ms,
                "dp_ops": m_dp.work_ops,
                "dp_ms": round(m_dp.elapsed_ms, 4),
                "values_match": rec_val == dp_val,
            }
        )

    return {
        "recursion_tree_n6": build_recursion_tree(6),
        "benchmarks": rows,
    }
