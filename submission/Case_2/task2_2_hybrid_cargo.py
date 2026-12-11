"""Task 2.2: Hybrid Cargo Allocation (Mixed Indivisible Crates & Divisible Supplies)."""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any

from Case_2.task2_1_fractional_knapsack import (
    CargoItem,
    _merge_sort_items,
    fractional_knapsack_by_ratio,
)
from harness.metrics import Metrics, measure_call


@dataclass(frozen=True)
class HybridResult:
    """Optimal or heuristic mixed cargo loading result."""

    total_value: float
    total_weight: float
    chosen_indivisible: tuple[str, ...]
    divisible_value: float
    valid_subsets_checked: int


def _prepare_divisible_prefix(
    divisible_items: list[CargoItem], metrics: Metrics
) -> tuple[list[CargoItem], list[float], list[float]]:
    """Sort divisible supplies once descending by ratio and build prefix sums."""
    if not divisible_items:
        return [], [0.0], [0.0]
    sorted_div = _merge_sort_items(
        list(divisible_items), lambda x: x.ratio, True, metrics
    )
    prefix_w = [0.0]
    prefix_v = [0.0]
    for item in sorted_div:
        prefix_w.append(prefix_w[-1] + item.weight)
        prefix_v.append(prefix_v[-1] + item.value)
        metrics.work_ops += 1
    return sorted_div, prefix_w, prefix_v


def _fill_divisible_binary_search(
    sorted_div: list[CargoItem],
    prefix_w: list[float],
    prefix_v: list[float],
    remaining_cap: float,
    metrics: Metrics,
) -> tuple[float, float]:
    """Fill ``remaining_cap`` greedily in O(log m) using prefix sums + binary search."""
    m = len(sorted_div)
    if m == 0 or remaining_cap <= 1e-12:
        return 0.0, 0.0
    if remaining_cap >= prefix_w[m] - 1e-12:
        metrics.comparisons += 1
        return prefix_v[m], prefix_w[m]

    low = 0
    high = m - 1
    while low < high:
        mid = (low + high + 1) // 2
        metrics.comparisons += 1
        if prefix_w[mid] <= remaining_cap + 1e-12:
            low = mid
        else:
            high = mid - 1

    full_count = low
    leftover = max(0.0, remaining_cap - prefix_w[full_count])
    frac_val = leftover * sorted_div[full_count].ratio
    return prefix_v[full_count] + frac_val, prefix_w[full_count] + leftover


def _enumerate_valid_subsets(
    indivisible_crates: list[CargoItem], capacity: float, metrics: Metrics
) -> list[tuple[float, float, tuple[str, ...]]]:
    """Enumerate all subsets of indivisible crates that fit within ``capacity``."""
    k = len(indivisible_crates)
    valid: list[tuple[float, float, tuple[str, ...]]] = []
    for mask in range(1 << k):
        sub_w = 0.0
        sub_v = 0.0
        names: list[str] = []
        for bit in range(k):
            if mask & (1 << bit):
                crate = indivisible_crates[bit]
                sub_w += crate.weight
                sub_v += crate.value
                names.append(crate.name)
                metrics.work_ops += 1
        if sub_w <= capacity + 1e-12:
            valid.append((sub_w, sub_v, tuple(names)))
    return valid


def solve_hybrid_naive(
    indivisible_crates: list[CargoItem],
    divisible_items: list[CargoItem],
    capacity: float,
    metrics: Metrics | None = None,
) -> HybridResult:
    """Version 1 (Naive): Re-scan/sort all m divisible items for every valid subset."""
    if capacity < 0:
        raise ValueError(f"capacity must be non-negative, got {capacity}")
    m = metrics if metrics is not None else Metrics()
    valid_subsets = _enumerate_valid_subsets(indivisible_crates, capacity, m)

    best: HybridResult | None = None
    for sub_w, sub_v, names in valid_subsets:
        rem = max(0.0, capacity - sub_w)
        div_res = fractional_knapsack_by_ratio(
            divisible_items, rem, metrics=m, respect_divisibility=False
        )
        total_v = sub_v + div_res.total_value
        total_w = sub_w + div_res.total_weight
        if best is None or total_v > best.total_value + 1e-12:
            best = HybridResult(
                total_value=total_v,
                total_weight=total_w,
                chosen_indivisible=names,
                divisible_value=div_res.total_value,
                valid_subsets_checked=len(valid_subsets),
            )
    if best is None:
        return HybridResult(0.0, 0.0, (), 0.0, len(valid_subsets))
    return best


def solve_hybrid_optimized(
    indivisible_crates: list[CargoItem],
    divisible_items: list[CargoItem],
    capacity: float,
    metrics: Metrics | None = None,
) -> HybridResult:
    """Version 2 (Optimized): Pre-sort once + prefix arrays + O(log m) binary search."""
    if capacity < 0:
        raise ValueError(f"capacity must be non-negative, got {capacity}")
    m = metrics if metrics is not None else Metrics()
    sorted_div, prefix_w, prefix_v = _prepare_divisible_prefix(divisible_items, m)
    valid_subsets = _enumerate_valid_subsets(indivisible_crates, capacity, m)

    best: HybridResult | None = None
    for sub_w, sub_v, names in valid_subsets:
        rem = max(0.0, capacity - sub_w)
        div_v, div_w = _fill_divisible_binary_search(
            sorted_div, prefix_w, prefix_v, rem, m
        )
        total_v = sub_v + div_v
        total_w = sub_w + div_w
        if best is None or total_v > best.total_value + 1e-12:
            best = HybridResult(
                total_value=total_v,
                total_weight=total_w,
                chosen_indivisible=names,
                divisible_value=div_v,
                valid_subsets_checked=len(valid_subsets),
            )
    if best is None:
        return HybridResult(0.0, 0.0, (), 0.0, len(valid_subsets))
    return best


def solve_hybrid_heuristic_fallback(
    indivisible_crates: list[CargoItem],
    divisible_items: list[CargoItem],
    capacity: float,
    metrics: Metrics | None = None,
) -> HybridResult:
    """Polynomial fallback for intractable k (e.g., k=35): multi-seed greedy + 1-swap."""
    if capacity < 0:
        raise ValueError(f"capacity must be non-negative, got {capacity}")
    m = metrics if metrics is not None else Metrics()
    sorted_div, prefix_w, prefix_v = _prepare_divisible_prefix(divisible_items, m)

    def _eval_indices(chosen_indices: set[int]) -> HybridResult:
        sub_w = sum(indivisible_crates[i].weight for i in chosen_indices)
        sub_v = sum(indivisible_crates[i].value for i in chosen_indices)
        rem = max(0.0, capacity - sub_w)
        div_v, div_w = _fill_divisible_binary_search(
            sorted_div, prefix_w, prefix_v, rem, m
        )
        names = tuple(indivisible_crates[i].name for i in sorted(chosen_indices))
        return HybridResult(sub_v + div_v, sub_w + div_w, names, div_v, 1)

    best_set: set[int] = set()
    best_res = _eval_indices(best_set)
    evaluated = 1

    # Seed candidate sets using ratio, total value, and lowest weight orderings.
    n_k = len(indivisible_crates)
    orderings = [
        sorted(range(n_k), key=lambda i: indivisible_crates[i].ratio, reverse=True),
        sorted(range(n_k), key=lambda i: indivisible_crates[i].value, reverse=True),
        sorted(range(n_k), key=lambda i: indivisible_crates[i].weight),
    ]
    for order in orderings:
        picked: set[int] = set()
        rem_w = float(capacity)
        for idx in order:
            m.work_ops += 1
            if indivisible_crates[idx].weight <= rem_w + 1e-12:
                picked.add(idx)
                rem_w -= indivisible_crates[idx].weight
        cand = _eval_indices(picked)
        evaluated += 1
        if cand.total_value > best_res.total_value + 1e-12:
            best_res = cand
            best_set = picked

    # Fast 1-add + 1-swap neighborhood refinement over best_set.
    improved = True
    while improved:
        improved = False
        chosen_list = list(best_set)
        unchosen_list = [i for i in range(n_k) if i not in best_set]
        cur_w = sum(indivisible_crates[i].weight for i in best_set)
        for in_idx in unchosen_list:
            if cur_w + indivisible_crates[in_idx].weight <= capacity + 1e-12:
                cand = _eval_indices(best_set | {in_idx})
                evaluated += 1
                if cand.total_value > best_res.total_value + 1e-12:
                    best_res = cand
                    best_set = best_set | {in_idx}
                    improved = True
                    break
        if improved:
            continue
        for out_idx in chosen_list:
            w_without = cur_w - indivisible_crates[out_idx].weight
            for in_idx in unchosen_list:
                if w_without + indivisible_crates[in_idx].weight <= capacity + 1e-12:
                    trial_set = (best_set - {out_idx}) | {in_idx}
                    cand = _eval_indices(trial_set)
                    evaluated += 1
                    if cand.total_value > best_res.total_value + 1e-12:
                        best_res = cand
                        best_set = trial_set
                        improved = True
                        break
            if improved:
                break

    m.extra["heuristic_fallback"] = True
    m.extra["optimality_guarantee"] = "Sacrificed: polynomial heuristic (no 2^k global proof)"
    return HybridResult(
        total_value=best_res.total_value,
        total_weight=best_res.total_weight,
        chosen_indivisible=best_res.chosen_indivisible,
        divisible_value=best_res.divisible_value,
        valid_subsets_checked=evaluated,
    )


def estimate_hybrid_k20_m1e5(k: int = 20, m: int = 100_000) -> dict[str, Any]:
    """Theoretical operation-count estimates for k=20 indivisible and m=10^5 divisible."""
    subsets = 1 << k
    log2_m = math.log2(m)
    naive_scan_ops = subsets * m
    naive_resort_ops = round(subsets * m * log2_m)
    optimized_ops = round(m * log2_m + m + subsets * log2_m)
    return {
        "k": k,
        "m": m,
        "subsets_2_pow_k": subsets,
        "naive_scan_ops": naive_scan_ops,
        "naive_resort_ops": naive_resort_ops,
        "optimized_ops": optimized_ops,
        "speedup_vs_scan": round(naive_scan_ops / optimized_ops, 2),
        "speedup_vs_resort": round(naive_resort_ops / optimized_ops, 2),
        "k35_subsets": 1 << 35,
    }


def run_case2_2_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Compare Naive vs Optimized Hybrid Cargo across growing divisible pools m."""
    crates = [
        CargoItem(f"Crate-{i}", float(12 + (i * 5) % 25), float(40 + i * 11), False)
        for i in range(6 if quick else 8)
    ]
    m_sizes = [25, 100, 300] if quick else [50, 200, 600, 1200]
    comparison_rows: list[dict[str, Any]] = []
    for m_size in m_sizes:
        divis = [
            CargoItem(f"Fluid-{j}", float(5 + (j % 15)), float(12 + (j * 7) % 45), True)
            for j in range(m_size)
        ]
        res_n, m_n = measure_call(solve_hybrid_naive, crates, divis, 120.0)
        res_o, m_o = measure_call(solve_hybrid_optimized, crates, divis, 120.0)
        comparison_rows.append(
            {
                "k": len(crates),
                "m": m_size,
                "optimal_value": round(res_o.total_value, 4),
                "values_match": abs(res_n.total_value - res_o.total_value) < 1e-6,
                "naive_ms": round(m_n.elapsed_ms, 4),
                "optimized_ms": round(m_o.elapsed_ms, 4),
                "naive_ops": m_n.comparisons + m_n.work_ops,
                "optimized_ops": m_o.comparisons + m_o.work_ops,
            }
        )

    crates_35 = [
        CargoItem(f"HeavyCrate-{i}", float(8 + (i % 13)), float(25 + (i * 3) % 70), False)
        for i in range(35)
    ]
    div_100 = [CargoItem(f"Bulk-{j}", 10.0, float(15 + (j % 20)), True) for j in range(100)]
    res_35, m_35 = measure_call(solve_hybrid_heuristic_fallback, crates_35, div_100, 150.0)

    return {
        "empirical_naive_vs_optimized": comparison_rows,
        "estimates_k20_m1e5": estimate_hybrid_k20_m1e5(),
        "k35_fallback_demo": {
            "k": 35,
            "m": 100,
            "capacity": 150.0,
            "heuristic_value": round(res_35.total_value, 4),
            "chosen_crates_count": len(res_35.chosen_indivisible),
            "elapsed_ms": round(m_35.elapsed_ms, 4),
            "candidates_evaluated": res_35.valid_subsets_checked,
        },
    }
