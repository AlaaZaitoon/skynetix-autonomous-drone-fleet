"""Task 1.4: Merge Live Flight Updates across m=5, m=sqrt(n), and m=n regimes."""

from __future__ import annotations

import math
import random
from typing import Any

from harness.metrics import Metrics, measure_call


def merge_two_pointer(
    master: list[int], batch: list[int], metrics: Metrics | None = None
) -> list[int]:
    """Strategy B: Linear two-pointer merge of two sorted ascending arrays.

    Exact comparison bounds for sizes n, m > 0:
      - Minimum comparisons: min(n, m) (all elements of one list precede the other).
      - Maximum comparisons: n + m - 1 (arrays remain interleaved until final element).
    """
    m = metrics if metrics is not None else Metrics()
    merged: list[int] = []
    i = 0
    j = 0
    while i < len(master) and j < len(batch):
        m.comparisons += 1
        if master[i] <= batch[j]:
            merged.append(master[i])
            i += 1
        else:
            merged.append(batch[j])
            j += 1
        m.shifts += 1

    while i < len(master):
        merged.append(master[i])
        i += 1
        m.shifts += 1
    while j < len(batch):
        merged.append(batch[j])
        j += 1
        m.shifts += 1
    return merged


def _merge_sort_asc(arr: list[int], metrics: Metrics) -> list[int]:
    metrics.recursive_calls += 1
    n = len(arr)
    if n <= 1:
        return list(arr)
    mid = n // 2
    left = _merge_sort_asc(arr[:mid], metrics)
    right = _merge_sort_asc(arr[mid:], metrics)
    return merge_two_pointer(left, right, metrics)


def merge_append_resort(
    master: list[int], batch: list[int], metrics: Metrics | None = None
) -> list[int]:
    """Strategy A: Append new batch onto master and re-sort all (n + m) records."""
    m = metrics if metrics is not None else Metrics()
    combined = list(master) + list(batch)
    m.shifts += len(batch)
    return _merge_sort_asc(combined, m)


def merge_binary_insert_shift(
    master: list[int], batch: list[int], metrics: Metrics | None = None
) -> list[int]:
    """Strategy C: Binary-search insertion index for each update and shift array slots."""
    m = metrics if metrics is not None else Metrics()
    arr = list(master)
    for item in batch:
        low = 0
        high = len(arr)
        while low < high:
            mid = (low + high) // 2
            m.comparisons += 1
            if arr[mid] <= item:
                low = mid + 1
            else:
                high = mid
        pos = low
        arr.append(item)
        for idx in range(len(arr) - 1, pos, -1):
            arr[idx] = arr[idx - 1]
            m.shifts += 1
        arr[pos] = item
    return arr


def run_case1_4_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Benchmark Strategies A, B, and C across m=5, m=sqrt(n), and m=n regimes."""
    n = 2_500 if quick else 10_000
    sqrt_n = int(math.isqrt(n))
    regimes = [
        ("m = 5 (micro-batch)", 5),
        (f"m = sqrt(n) ({sqrt_n})", sqrt_n),
        (f"m = n ({n})", n),
    ]
    rng = random.Random(201)
    master = sorted(rng.randint(0, n * 10) for _ in range(n))

    rows: list[dict[str, Any]] = []
    for label, m_size in regimes:
        batch = sorted(rng.randint(0, n * 10) for _ in range(m_size))
        for strat_name, fn in (
            ("Strategy A: Append + Re-sort", merge_append_resort),
            ("Strategy B: Two-Pointer Merge", merge_two_pointer),
            ("Strategy C: Binary Insert + Shift", merge_binary_insert_shift),
        ):
            _, metrics = measure_call(fn, master, batch)
            rows.append(
                {
                    "regime": label,
                    "n": n,
                    "m": m_size,
                    "strategy": strat_name,
                    "comparisons": metrics.comparisons,
                    "shifts": metrics.shifts,
                    "recursive_calls": metrics.recursive_calls,
                    "elapsed_ms": round(metrics.elapsed_ms, 4),
                }
            )

    return {
        "master_size_n": n,
        "regimes": rows,
        "recommendations": {
            "m = 5": "Strategy B (or C when in-place mutation of small tail elements is cheap); B avoids O(n log n) re-sorting.",
            "m = sqrt(n)": "Strategy B (Theta(n + m) linear merge strictly outperforms O(m n) shifting and O((n+m) log(n+m)) re-sort).",
            "m = n": "Strategy B (Theta(2n) linear merge achieves optimal Theta(n) time vs Theta(n^2) shifting or Theta(n log n) re-sort).",
        },
    }
