"""Task 2.3: Stress-Test Ratio-Greedy on Indivisible Crates (0/1 Knapsack)."""

from __future__ import annotations

import random
from typing import Any

from Case_2.task2_1_fractional_knapsack import (
    CargoItem,
    KnapsackResult,
    SelectionEntry,
    fractional_knapsack_by_ratio,
)
from harness.metrics import Metrics, measure_call


def knapsack_01_ratio_greedy(
    items: list[CargoItem], capacity: float, metrics: Metrics | None = None
) -> KnapsackResult:
    """0/1 ratio-greedy heuristic: sorts by value/weight and skips overweight crates."""
    indivisible_items = [
        CargoItem(it.name, it.weight, it.value, divisible=False) for it in items
    ]
    return fractional_knapsack_by_ratio(
        indivisible_items, capacity, metrics=metrics, respect_divisibility=True
    )


def knapsack_01_exhaustive(
    items: list[CargoItem], capacity: float, metrics: Metrics | None = None
) -> KnapsackResult:
    """Exact O(2^n) exhaustive subset search for 0/1 Knapsack."""
    if capacity < 0:
        raise ValueError(f"capacity must be non-negative, got {capacity}")
    m = metrics if metrics is not None else Metrics()
    n = len(items)
    if capacity == 0 or n == 0:
        return KnapsackResult(0.0, 0.0, ())

    best_val = -1.0
    best_wt = 0.0
    best_mask = 0

    for mask in range(1 << n):
        m.work_ops += 1
        sub_w = 0.0
        sub_v = 0.0
        for bit in range(n):
            if mask & (1 << bit):
                sub_w += items[bit].weight
                sub_v += items[bit].value
        if sub_w <= capacity + 1e-12 and sub_v > best_val + 1e-12:
            best_val = sub_v
            best_wt = sub_w
            best_mask = mask

    selections = tuple(
        SelectionEntry(items[b].name, items[b].weight, items[b].value, 1.0, False)
        for b in range(n)
        if best_mask & (1 << b)
    )
    return KnapsackResult(max(0.0, best_val), best_wt, selections)


def _require_int(value: float, label: str) -> int:
    if isinstance(value, bool) or abs(value - round(value)) > 1e-9:
        raise ValueError(f"{label} must be an integer for DP, got {value}")
    return int(round(value))


def knapsack_01_dp(
    items: list[CargoItem], capacity: int, metrics: Metrics | None = None
) -> KnapsackResult:
    """Exact O(nW) bottom-up Dynamic Programming solver for integer-weight 0/1 Knapsack."""
    w_cap = _require_int(capacity, "capacity")
    if w_cap < 0:
        raise ValueError(f"capacity must be non-negative, got {capacity}")
    int_weights = [_require_int(it.weight, f"item '{it.name}' weight") for it in items]

    m = metrics if metrics is not None else Metrics()
    n = len(items)
    if w_cap == 0 or n == 0:
        return KnapsackResult(0.0, 0.0, ())

    dp: list[list[float]] = [[0.0] * (w_cap + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        wi = int_weights[i - 1]
        vi = items[i - 1].value
        prev_row = dp[i - 1]
        curr_row = dp[i]
        for w in range(w_cap + 1):
            m.work_ops += 1
            best = prev_row[w]
            if wi <= w:
                cand = prev_row[w - wi] + vi
                if cand > best:
                    best = cand
            curr_row[w] = best

    chosen: list[SelectionEntry] = []
    rem_w = w_cap
    total_wt = 0.0
    for i in range(n, 0, -1):
        if abs(dp[i][rem_w] - dp[i - 1][rem_w]) > 1e-9:
            item = items[i - 1]
            chosen.append(SelectionEntry(item.name, item.weight, item.value, 1.0, False))
            rem_w -= int_weights[i - 1]
            total_wt += item.weight

    chosen.reverse()
    return KnapsackResult(dp[n][w_cap], total_wt, tuple(chosen))


def counterexample_3_item_01() -> dict[str, Any]:
    """3-item instance where ratio-greedy solves fractional optimally but fails 0/1."""
    return {
        "capacity": 50.0,
        "items": [
            {"name": "Sensor Pod A", "weight": 10.0, "value": 60.0, "divisible": False},
            {"name": "Battery Pack B", "weight": 20.0, "value": 100.0, "divisible": False},
            {"name": "Relay Core C", "weight": 30.0, "value": 120.0, "divisible": False},
        ],
        "expected_fractional_opt": 240.0,
        "expected_greedy_01": 160.0,
        "expected_exact_01": 220.0,
    }


def run_01_stress_test(
    num_instances: int = 100, n: int = 12, seed: int = 201
) -> dict[str, Any]:
    """Benchmark Ratio-Greedy vs 2^n Exhaustive and O(nW) DP across >=100 trials."""
    rng = random.Random(seed)
    exact_matches = 0
    dp_matches_all = True
    gaps_pct: list[float] = []
    greedy_ms_total = 0.0
    exhaustive_ms_total = 0.0
    dp_ms_total = 0.0

    for idx in range(num_instances):
        items = [
            CargoItem(
                name=f"Crate-{idx}-{i}",
                weight=float(rng.randint(5, 40)),
                value=float(rng.randint(15, 120)),
                divisible=False,
            )
            for i in range(n)
        ]
        total_w = sum(int(it.weight) for it in items)
        cap = max(int(max(it.weight for it in items)), int(0.45 * total_w))

        res_g, m_g = measure_call(knapsack_01_ratio_greedy, items, cap)
        res_e, m_e = measure_call(knapsack_01_exhaustive, items, cap)
        res_d, m_d = measure_call(knapsack_01_dp, items, cap)

        greedy_ms_total += m_g.elapsed_ms
        exhaustive_ms_total += m_e.elapsed_ms
        dp_ms_total += m_d.elapsed_ms

        if abs(res_e.total_value - res_d.total_value) > 1e-6:
            dp_matches_all = False

        opt_val = res_e.total_value
        if abs(res_g.total_value - opt_val) <= 1e-9:
            exact_matches += 1
            gaps_pct.append(0.0)
        elif opt_val > 0:
            gaps_pct.append(((opt_val - res_g.total_value) / opt_val) * 100.0)

    return {
        "num_instances": num_instances,
        "n": n,
        "greedy_exact_optimal_count": exact_matches,
        "greedy_exact_optimal_pct": round((exact_matches / num_instances) * 100.0, 2)
        if num_instances > 0
        else 0.0,
        "avg_optimality_gap_pct": round(sum(gaps_pct) / len(gaps_pct), 4)
        if gaps_pct
        else 0.0,
        "max_optimality_gap_pct": round(max(gaps_pct, default=0.0), 4),
        "dp_matches_exhaustive_all": dp_matches_all,
        "total_greedy_ms": round(greedy_ms_total, 4),
        "total_exhaustive_ms": round(exhaustive_ms_total, 4),
        "total_dp_ms": round(dp_ms_total, 4),
        "gap_distribution_pct": [round(g, 2) for g in gaps_pct],
    }


def run_case2_3_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Run Task 2.3 3-item counterexample and >=100-instance stress test."""
    ce = counterexample_3_item_01()
    ce_items = [CargoItem(**d) for d in ce["items"]]
    cap = ce["capacity"]
    return {
        "counterexample_3_item": {
            "capacity": cap,
            "greedy_01": knapsack_01_ratio_greedy(ce_items, cap).total_value,
            "exact_01_exhaustive": knapsack_01_exhaustive(ce_items, cap).total_value,
            "exact_01_dp": knapsack_01_dp(ce_items, int(cap)).total_value,
            "fractional_opt": fractional_knapsack_by_ratio(
                ce_items, cap, respect_divisibility=False
            ).total_value,
        },
        "stress_test_n12": run_01_stress_test(
            num_instances=100 if quick else 200, n=12, seed=201
        ),
    }
