"""Task 3.4: Min-Max Sensor Calibration (Sequential Scans vs Divide & Conquer)."""

from __future__ import annotations

import random
from typing import Any

from harness.metrics import Metrics, measure_call


def minmax_sequential(
    readings: list[float], metrics: Metrics | None = None
) -> tuple[float, float]:
    """Method A: Two independent sequential scans using 2n - 2 comparisons."""
    if not readings:
        raise ValueError("readings must be non-empty")
    m = metrics if metrics is not None else Metrics()

    min_val = readings[0]
    for val in readings[1:]:
        m.comparisons += 1
        if val < min_val:
            min_val = val

    max_val = readings[0]
    for val in readings[1:]:
        m.comparisons += 1
        if val > max_val:
            max_val = val

    return min_val, max_val


def minmax_divide_conquer(
    readings: list[float], metrics: Metrics | None = None
) -> tuple[float, float]:
    """Method B: Divide & Conquer tournament finding (min, max) in 3n/2 - 2 comps."""
    if not readings:
        raise ValueError("readings must be non-empty")
    m = metrics if metrics is not None else Metrics()

    def _solve(low: int, high: int) -> tuple[float, float]:
        m.recursive_calls += 1
        size = high - low + 1
        if size == 1:
            val = readings[low]
            return val, val
        if size == 2:
            m.comparisons += 1
            a, b = readings[low], readings[high]
            return (a, b) if a <= b else (b, a)

        mid = (low + high) // 2
        l_min, l_max = _solve(low, mid)
        r_min, r_max = _solve(mid + 1, high)
        m.comparisons += 2
        return (l_min if l_min <= r_min else r_min), (l_max if l_max >= r_max else r_max)

    return _solve(0, len(readings) - 1)


def run_case3_4_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Compare Method A and Method B for n = 8, 16, 1024 (and 4096 in full mode)."""
    sizes = (8, 16, 1024) if quick else (8, 16, 1024, 4096)
    rng = random.Random(201)
    rows: list[dict[str, Any]] = []
    for n in sizes:
        data = [round(rng.uniform(-50.0, 150.0), 3) for _ in range(n)]
        res_a, m_a = measure_call(minmax_sequential, data)
        res_b, m_b = measure_call(minmax_divide_conquer, data)
        rows.append(
            {
                "n": n,
                "sequential_comparisons": m_a.comparisons,
                "divide_conquer_comparisons": m_b.comparisons,
                "exact_2n_minus_2": 2 * n - 2,
                "exact_3n_half_minus_2": (3 * n) // 2 - 2,
                "reduction_pct": round(
                    (1.0 - (m_b.comparisons / m_a.comparisons)) * 100.0, 2
                ),
                "results_match": res_a == res_b,
                "sequential_ms": round(m_a.elapsed_ms, 4),
                "divide_conquer_ms": round(m_b.elapsed_ms, 4),
            }
        )
    return {"comparisons_table": rows}
