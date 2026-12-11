"""Task 1.1: Prioritize Delivery Orders by priority-to-distance ratio (descending)."""

from __future__ import annotations

import math
import random
from dataclasses import dataclass
from typing import Any

from harness.metrics import Metrics, measure_call


@dataclass(frozen=True)
class DeliveryOrder:
    """Represents a pending drone delivery parcel."""

    order_id: str
    priority: float
    distance: float

    def __post_init__(self) -> None:
        if self.distance <= 0:
            raise ValueError(f"distance must be positive, got {self.distance}")

    @property
    def ratio(self) -> float:
        """Priority-to-distance ratio used for descending scheduling."""
        return self.priority / self.distance


def _insertion_sort_range(
    arr: list[DeliveryOrder],
    low: int,
    high: int,
    metrics: Metrics,
    shift_budget: int | None = None,
) -> bool:
    """Sort ``arr[low..high]`` descending in-place; returns False if shift_budget exceeded."""
    for i in range(low + 1, high + 1):
        key = arr[i]
        key_ratio = key.ratio
        j = i - 1
        while j >= low:
            metrics.comparisons += 1
            if arr[j].ratio < key_ratio:
                arr[j + 1] = arr[j]
                metrics.shifts += 1
                j -= 1
                if shift_budget is not None and metrics.shifts > shift_budget:
                    return False
            else:
                break
        arr[j + 1] = key
    return True


def insertion_sort(
    orders: list[DeliveryOrder], metrics: Metrics | None = None
) -> list[DeliveryOrder]:
    """Sort delivery orders descending by ratio using Insertion Sort."""
    m = metrics if metrics is not None else Metrics()
    arr = list(orders)
    if len(arr) > 1:
        _insertion_sort_range(arr, 0, len(arr) - 1, m)
    return arr


def selection_sort(
    orders: list[DeliveryOrder], metrics: Metrics | None = None
) -> list[DeliveryOrder]:
    """Sort delivery orders descending by ratio using Selection Sort."""
    m = metrics if metrics is not None else Metrics()
    arr = list(orders)
    n = len(arr)
    for i in range(n - 1):
        best_idx = i
        for j in range(i + 1, n):
            m.comparisons += 1
            if arr[j].ratio > arr[best_idx].ratio:
                best_idx = j
        if best_idx != i:
            arr[i], arr[best_idx] = arr[best_idx], arr[i]
            m.swaps += 1
    return arr


def merge_regional_hubs(
    left_sorted: list[DeliveryOrder],
    right_sorted: list[DeliveryOrder],
    metrics: Metrics | None = None,
) -> list[DeliveryOrder]:
    """Merge two descending-sorted regional manifests into one sorted manifest."""
    m = metrics if metrics is not None else Metrics()
    merged: list[DeliveryOrder] = []
    i = 0
    j = 0
    while i < len(left_sorted) and j < len(right_sorted):
        m.comparisons += 1
        # >= keeps left elements before right on equal ratios (stable merge).
        if left_sorted[i].ratio >= right_sorted[j].ratio:
            merged.append(left_sorted[i])
            i += 1
        else:
            merged.append(right_sorted[j])
            j += 1
        m.shifts += 1

    while i < len(left_sorted):
        merged.append(left_sorted[i])
        i += 1
        m.shifts += 1
    while j < len(right_sorted):
        merged.append(right_sorted[j])
        j += 1
        m.shifts += 1
    return merged


def _merge_sort_impl(
    arr: list[DeliveryOrder], metrics: Metrics, cutoff: int
) -> list[DeliveryOrder]:
    metrics.recursive_calls += 1
    n = len(arr)
    if n <= 1:
        return list(arr)
    if cutoff > 1 and n <= cutoff:
        local = list(arr)
        _insertion_sort_range(local, 0, n - 1, metrics)
        return local
    mid = n // 2
    left = _merge_sort_impl(arr[:mid], metrics, cutoff)
    right = _merge_sort_impl(arr[mid:], metrics, cutoff)
    return merge_regional_hubs(left, right, metrics)


def merge_sort(
    orders: list[DeliveryOrder], metrics: Metrics | None = None
) -> list[DeliveryOrder]:
    """Sort delivery orders descending by ratio using pure Merge Sort."""
    m = metrics if metrics is not None else Metrics()
    return _merge_sort_impl(list(orders), m, cutoff=1)


def _swap(arr: list[DeliveryOrder], i: int, j: int, metrics: Metrics) -> None:
    if i != j:
        arr[i], arr[j] = arr[j], arr[i]
        metrics.swaps += 1


def _quicksort_median3_impl(
    arr: list[DeliveryOrder], low: int, high: int, metrics: Metrics
) -> None:
    metrics.recursive_calls += 1
    size = high - low + 1
    if size <= 1:
        return
    if size == 2:
        metrics.comparisons += 1
        if arr[low].ratio < arr[high].ratio:
            _swap(arr, low, high, metrics)
        return

    mid = (low + high) // 2
    # Order (low, mid, high) descending so arr[low] >= arr[mid] >= arr[high].
    metrics.comparisons += 1
    if arr[low].ratio < arr[mid].ratio:
        _swap(arr, low, mid, metrics)
    metrics.comparisons += 1
    if arr[low].ratio < arr[high].ratio:
        _swap(arr, low, high, metrics)
    metrics.comparisons += 1
    if arr[mid].ratio < arr[high].ratio:
        _swap(arr, mid, high, metrics)

    if size == 3:
        return

    pivot_idx = high - 1
    _swap(arr, mid, pivot_idx, metrics)
    pivot_ratio = arr[pivot_idx].ratio

    # Sentinels at arr[low] (>= pivot) and arr[high - 1] (== pivot) guard bounds.
    i = low
    j = pivot_idx
    while True:
        while True:
            i += 1
            metrics.comparisons += 1
            if arr[i].ratio <= pivot_ratio:
                break
        while True:
            j -= 1
            metrics.comparisons += 1
            if arr[j].ratio >= pivot_ratio:
                break
        if i >= j:
            break
        _swap(arr, i, j, metrics)

    _swap(arr, i, pivot_idx, metrics)
    _quicksort_median3_impl(arr, low, i - 1, metrics)
    _quicksort_median3_impl(arr, i + 1, high, metrics)


def quick_sort_median3(
    orders: list[DeliveryOrder], metrics: Metrics | None = None
) -> list[DeliveryOrder]:
    """Sort delivery orders descending using Quick Sort with median-of-three pivot."""
    m = metrics if metrics is not None else Metrics()
    arr = list(orders)
    if len(arr) > 1:
        _quicksort_median3_impl(arr, 0, len(arr) - 1, m)
    return arr


def adaptive_hybrid_sort(
    orders: list[DeliveryOrder],
    metrics: Metrics | None = None,
    k_threshold: int | None = None,
    cutoff: int = 16,
) -> list[DeliveryOrder]:
    """Adaptively sort descending by scanning disorder and capping insertion shifts."""
    m = metrics if metrics is not None else Metrics()
    arr = list(orders)
    n = len(arr)
    if n <= 1:
        m.extra["adjacent_inversions"] = 0
        m.extra["strategy_chosen"] = "already_sorted"
        return arr

    adjacent_inversions = 0
    for i in range(n - 1):
        m.comparisons += 1
        if arr[i].ratio < arr[i + 1].ratio:
            adjacent_inversions += 1

    m.extra["adjacent_inversions"] = adjacent_inversions
    if adjacent_inversions == 0:
        m.extra["strategy_chosen"] = "already_sorted"
        return arr

    threshold = k_threshold if k_threshold is not None else max(2, n // 10)
    if adjacent_inversions <= threshold:
        # Guard against inputs with few adjacent inversions yet O(n^2) total shifts.
        shift_budget = n * max(4, n.bit_length())
        attempt = list(arr)
        if _insertion_sort_range(attempt, 0, n - 1, m, shift_budget=shift_budget):
            m.extra["strategy_chosen"] = "insertion_adaptive"
            return attempt
        m.extra["strategy_chosen"] = "hybrid_merge_insertion_fallback"
        return _merge_sort_impl(arr, m, cutoff=cutoff)

    m.extra["strategy_chosen"] = "hybrid_merge_insertion"
    return _merge_sort_impl(arr, m, cutoff=cutoff)


def estimate_1e6_ops(
    n: int = 1_000_000, ops_per_sec: float = 1e8
) -> dict[str, dict[str, float]]:
    """Estimate operations and runtime in seconds for N=10^6 at 10^8 ops/sec."""
    n_log_n = n * math.log2(n)
    n_sq_half = (n * (n - 1)) / 2.0
    n_sq_quarter = (n * (n - 1)) / 4.0
    formulas = {
        "insertion_best": float(n - 1),
        "insertion_avg": n_sq_quarter,
        "insertion_worst": n_sq_half,
        "selection_all": n_sq_half,
        "merge_sort": n_log_n,
        "quicksort_avg": 1.39 * n_log_n,
        "quicksort_worst": n_sq_half,
    }
    return {
        name: {
            "operations": round(ops, 2),
            "seconds": round(ops / ops_per_sec, 6),
        }
        for name, ops in formulas.items()
    }


def _make_orders(n: int, mode: str, seed: int = 201) -> list[DeliveryOrder]:
    rng = random.Random(seed)
    if mode == "sorted_desc":
        return [DeliveryOrder(f"ORD-{i}", float(n - i + 10), 1.0) for i in range(n)]
    if mode == "reversed_asc":
        return [DeliveryOrder(f"ORD-{i}", float(i + 1), 1.0) for i in range(n)]
    if mode == "nearly_sorted":
        arr = [DeliveryOrder(f"ORD-{i}", float(n - i + 10), 1.0) for i in range(n)]
        swaps = max(1, n // 20)
        for _ in range(swaps):
            idx = rng.randrange(0, max(1, n - 1))
            arr[idx], arr[idx + 1] = arr[idx + 1], arr[idx]
        return arr
    return [
        DeliveryOrder(f"ORD-{i}", float(rng.randint(1, 100)), float(rng.randint(1, 20)))
        for i in range(n)
    ]


def run_case1_1_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Run Task 1.1 small-input comparisons, k-disorder sweep, and regional hub merge."""
    small_sizes = [5, 10, 20] if quick else [5, 10, 20, 50, 100]
    algorithms = {
        "insertion_sort": insertion_sort,
        "selection_sort": selection_sort,
        "merge_sort": merge_sort,
        "quick_sort_median3": quick_sort_median3,
        "adaptive_hybrid_sort": adaptive_hybrid_sort,
    }
    small_input_rows: list[dict[str, Any]] = []
    for n in small_sizes:
        for dist_mode in ("random", "sorted_desc", "reversed_asc", "nearly_sorted"):
            sample = _make_orders(n, dist_mode, seed=201 + n)
            for alg_name, fn in algorithms.items():
                _, m = measure_call(fn, sample)
                small_input_rows.append(
                    {
                        "n": n,
                        "distribution": dist_mode,
                        "algorithm": alg_name,
                        "comparisons": m.comparisons,
                        "swaps": m.swaps,
                        "shifts": m.shifts,
                        "recursive_calls": m.recursive_calls,
                        "elapsed_ms": round(m.elapsed_ms, 4),
                        "extra": m.extra,
                    }
                )

    # Sweep k displaced elements on N=100 to demonstrate adaptive threshold.
    n_k = 100
    k_sweep_rows: list[dict[str, Any]] = []
    rng_k = random.Random(201)
    for k_displaced in (0, 2, 5, 10, 25, 50):
        arr = _make_orders(n_k, "sorted_desc")
        for _ in range(k_displaced):
            i_pos = rng_k.randrange(0, n_k)
            j_pos = rng_k.randrange(0, n_k)
            arr[i_pos], arr[j_pos] = arr[j_pos], arr[i_pos]
        for alg_name in ("insertion_sort", "merge_sort", "quick_sort_median3", "adaptive_hybrid_sort"):
            _, m = measure_call(algorithms[alg_name], arr)
            k_sweep_rows.append(
                {
                    "n": n_k,
                    "k_displaced": k_displaced,
                    "algorithm": alg_name,
                    "comparisons": m.comparisons,
                    "shifts": m.shifts,
                    "elapsed_ms": round(m.elapsed_ms, 4),
                    "strategy_chosen": m.extra.get("strategy_chosen"),
                }
            )

    # Regional hub two-half merge benchmark.
    hub_n = 200 if quick else 1000
    hub_data = _make_orders(hub_n, "random", seed=301)
    half = hub_n // 2
    left_sorted, m_left = measure_call(merge_sort, hub_data[:half])
    right_sorted, m_right = measure_call(merge_sort, hub_data[half:])
    _, m_merge = measure_call(merge_regional_hubs, left_sorted, right_sorted)

    return {
        "small_inputs": small_input_rows,
        "nearly_sorted_k_sweep": k_sweep_rows,
        "two_hub_merge": {
            "total_n": hub_n,
            "left_sort_comparisons": m_left.comparisons,
            "right_sort_comparisons": m_right.comparisons,
            "final_merge_comparisons": m_merge.comparisons,
            "total_ms": round(m_left.elapsed_ms + m_right.elapsed_ms + m_merge.elapsed_ms, 4),
        },
        "estimates_1e6_at_1e8_ops": estimate_1e6_ops(),
    }
