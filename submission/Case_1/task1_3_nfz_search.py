"""Task 1.3: Query No-Fly Zone (NFZ) Coordinates (Linear vs. Binary Search)."""

from __future__ import annotations

import math
import random
import time
from typing import Any

from harness.metrics import Metrics, measure_call


def linear_search(
    airspace_ids: list[int], target: int, metrics: Metrics | None = None
) -> int:
    """Scan sequentially for ``target``; works on unsorted or sorted arrays."""
    m = metrics if metrics is not None else Metrics()
    for idx, value in enumerate(airspace_ids):
        m.comparisons += 1
        if value == target:
            return idx
    return -1


def binary_search_iterative(
    sorted_ids: list[int], target: int, metrics: Metrics | None = None
) -> int:
    """Iterative O(log N) binary search counting one three-way key probe per step."""
    m = metrics if metrics is not None else Metrics()
    low = 0
    high = len(sorted_ids) - 1
    while low <= high:
        mid = (low + high) // 2
        val = sorted_ids[mid]
        m.comparisons += 1
        if val == target:
            return mid
        if target < val:
            high = mid - 1
        else:
            low = mid + 1
    return -1


def binary_search_recursive(
    sorted_ids: list[int], target: int, metrics: Metrics | None = None
) -> int:
    """Recursive O(log N) binary search counting all stack frames including -1 base case.

    Counting convention:
        ``metrics.recursive_calls`` increments at function entry, so the terminal
        ``low > high`` call returning ``-1`` is included. ``metrics.extra`` also
        records ``calls_without_base_case`` so both counts are clear.
    """
    m = metrics if metrics is not None else Metrics()

    def _recurse(low: int, high: int) -> int:
        m.recursive_calls += 1
        if low > high:
            return -1
        mid = (low + high) // 2
        val = sorted_ids[mid]
        m.comparisons += 1
        if val == target:
            return mid
        if target < val:
            return _recurse(low, mid - 1)
        return _recurse(mid + 1, high)

    result = _recurse(0, len(sorted_ids) - 1)
    m.extra["include_base_case_in_calls"] = True
    m.extra["calls_without_base_case"] = m.recursive_calls - (1 if result == -1 else 0)
    return result


def calculate_breakeven_queries(n: int = 1_000_000) -> dict[str, Any]:
    """Compute theoretical binary-search depth and sort+search break-even query count q."""
    if n <= 1:
        return {
            "n": n,
            "floor_log2_n": 0,
            "worst_case_calls_with_base_case": 1,
            "worst_case_calls_without_base_case": 0,
            "breakeven_q_avg_case": 1,
            "breakeven_q_worst_case": 1,
        }

    log2_n = math.log2(n)
    floor_log2 = int(math.floor(log2_n))
    sort_cost = n * log2_n
    bin_cost = floor_log2 + 1  # worst-case binary search key comparisons

    # Average unsorted linear search costs N/2 vs sort once + q binary searches.
    q_avg = math.ceil(sort_cost / ((n / 2.0) - bin_cost))
    # Worst-case unsorted linear search costs N.
    q_worst = math.ceil(sort_cost / (n - bin_cost))

    return {
        "n": n,
        "log2_n": round(log2_n, 4),
        "floor_log2_n": floor_log2,
        "worst_case_comparisons": bin_cost,
        "worst_case_calls_with_base_case": floor_log2 + 2,
        "worst_case_calls_without_base_case": floor_log2 + 1,
        "breakeven_q_avg_case": q_avg,
        "breakeven_q_worst_case": q_worst,
    }


def _merge_sort_ints(arr: list[int], metrics: Metrics) -> list[int]:
    """Pure-Python counted Merge Sort so pre-sorting & search share the same tier."""
    n = len(arr)
    if n <= 1:
        return list(arr)
    mid = n // 2
    left = _merge_sort_ints(arr[:mid], metrics)
    right = _merge_sort_ints(arr[mid:], metrics)
    merged: list[int] = []
    i = 0
    j = 0
    while i < len(left) and j < len(right):
        metrics.comparisons += 1
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
    if i < len(left):
        merged.extend(left[i:])
    if j < len(right):
        merged.extend(right[j:])
    return merged


def run_case1_3_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Run Task 1.3 N=10^6 worst-case verification and apples-to-apples q break-even."""
    n_large = 1_000_000
    sorted_million = list(range(n_large))
    target_found = 749_999
    target_miss = 1_000_001

    _, m_lin_miss = measure_call(linear_search, sorted_million, target_miss)
    _, m_iter_miss = measure_call(binary_search_iterative, sorted_million, target_miss)
    _, m_rec_miss = measure_call(binary_search_recursive, sorted_million, target_miss)
    _, m_rec_hit = measure_call(binary_search_recursive, sorted_million, target_found)

    # Apples-to-apples empirical break-even: pure-Python merge sort vs linear search.
    n_emp = 10_000 if quick else 50_000
    rng = random.Random(201)
    unsorted_ids = list(range(n_emp))
    rng.shuffle(unsorted_ids)

    m_sort = Metrics()
    t_sort_start = time.perf_counter()
    sorted_emp = _merge_sort_ints(unsorted_ids, m_sort)
    sort_ms = (time.perf_counter() - t_sort_start) * 1000.0
    sort_comps = m_sort.comparisons

    q_values = [1, 10, 20, 27, 40, 60, 100, 150] if quick else [1, 10, 20, 32, 40, 60, 100, 150]
    empirical_rows: list[dict[str, Any]] = []
    for q in q_values:
        queries = [rng.randrange(0, n_emp) for _ in range(q)]

        t_lin_0 = time.perf_counter()
        lin_comps = 0
        for target in queries:
            m = Metrics()
            linear_search(unsorted_ids, target, m)
            lin_comps += m.comparisons
        lin_ms = (time.perf_counter() - t_lin_0) * 1000.0

        t_bin_0 = time.perf_counter()
        bin_comps = 0
        for target in queries:
            m = Metrics()
            binary_search_iterative(sorted_emp, target, m)
            bin_comps += m.comparisons
        bin_total_ms = sort_ms + (time.perf_counter() - t_bin_0) * 1000.0
        total_sort_bin_comps = sort_comps + bin_comps

        empirical_rows.append(
            {
                "n_emp": n_emp,
                "q": q,
                "linear_total_ms": round(lin_ms, 4),
                "sort_plus_binary_ms": round(bin_total_ms, 4),
                "sort_only_ms": round(sort_ms, 4),
                "linear_comparisons": lin_comps,
                "sort_comparisons": sort_comps,
                "binary_query_comparisons_only": bin_comps,
                "sort_plus_binary_total_comparisons": total_sort_bin_comps,
                "sort_plus_binary_fewer_comparisons": total_sort_bin_comps < lin_comps,
                "sort_plus_binary_wins": bin_total_ms < lin_ms,
            }
        )

    return {
        "theoretical_1e6": calculate_breakeven_queries(1_000_000),
        "theoretical_empirical_n": calculate_breakeven_queries(n_emp),
        "single_lookup_1e6": {
            "linear_miss": m_lin_miss.to_dict(),
            "binary_iterative_miss": m_iter_miss.to_dict(),
            "binary_recursive_miss": m_rec_miss.to_dict(),
            "binary_recursive_hit": m_rec_hit.to_dict(),
        },
        "empirical_breakeven": empirical_rows,
    }
