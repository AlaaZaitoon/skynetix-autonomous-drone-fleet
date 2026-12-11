"""Task 4.3: Algorithmic Optimization of the Two Slowest Fragments (F5 and F8)."""

from __future__ import annotations

import time
from typing import Any

from Case_4.task4_2_patched import f5_hardened, f8_patched
from harness.metrics import Metrics, measure_call


def f5_optimized_o1(n: int, metrics: Metrics | None = None) -> int:
    """Optimized F5: g(n) = 2^n * g(0) = 0 for all n >= 0 in Theta(1) time."""
    m = metrics if metrics is not None else Metrics()
    m.work_ops += 1
    return 0


def f5_general_power2_log(
    n: int, base: int = 1, metrics: Metrics | None = None
) -> int:
    """General non-zero-base F5 optimization: compute base * 2^n via binary exponentiation in O(log n)."""
    m = metrics if metrics is not None else Metrics()
    if n <= 0:
        m.work_ops += 1
        return base
    result = 1
    power = 2
    exp = n
    while exp > 0:
        m.work_ops += 1
        if exp & 1:
            result *= power
        exp >>= 1
        if exp > 0:
            power *= power
    return base * result


def f8_optimized_dp(n: int, metrics: Metrics | None = None) -> int:
    """Optimized F8: iterative O(n) time, O(1) space DP matching patched k(n)."""
    m = metrics if metrics is not None else Metrics()
    if n <= 1:
        m.work_ops += 1
        return 1
    prev2, prev1 = 1, 1
    for _ in range(2, n + 1):
        m.work_ops += 1
        prev2, prev1 = prev1, prev1 + prev2
    return prev1


def _mat_mul_2x2(
    a: tuple[tuple[int, int], tuple[int, int]],
    b: tuple[tuple[int, int], tuple[int, int]],
    metrics: Metrics,
) -> tuple[tuple[int, int], tuple[int, int]]:
    metrics.work_ops += 8
    return (
        (a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]),
        (a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]),
    )


def f8_optimized_matrix(n: int, metrics: Metrics | None = None) -> int:
    """Optimized F8: O(log n) 2x2 matrix exponentiation matching patched k(n)."""
    m = metrics if metrics is not None else Metrics()
    if n <= 1:
        m.work_ops += 1
        return 1
    res = ((1, 0), (0, 1))
    base = ((1, 1), (1, 0))
    exp = n
    while exp > 0:
        if exp & 1:
            res = _mat_mul_2x2(res, base, m)
        exp >>= 1
        if exp > 0:
            base = _mat_mul_2x2(base, base, m)
    return res[0][0]


def run_case4_3_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Benchmark F5 and F8 old vs optimized for n=10,20,30,40 with timeout safety."""
    # F5 benchmarks: measure small n empirically, timeout + extrapolate at n=30 and n=40.
    f5_rows: list[dict[str, Any]] = []
    avg_call_sec: float | None = None
    f5_measured_ns = (10, 15, 20) if quick else (10, 15, 20, 24)
    f5_all_ns = (10, 15, 20, 30, 40) if quick else (10, 15, 20, 24, 30, 40)

    for n in f5_all_ns:
        _, m_opt = measure_call(f5_optimized_o1, n)
        _, m_log = measure_call(f5_general_power2_log, n, 1)
        theoretical_calls = (1 << (n + 1)) - 1

        if n in f5_measured_ns:
            m_naive = Metrics()
            t0 = time.perf_counter()
            try:
                f5_hardened(n, m_naive, timeout_sec=10.0)
                elapsed_sec = time.perf_counter() - t0
                status = "MEASURED"
                if n >= 20 and m_naive.recursive_calls > 0:
                    avg_call_sec = elapsed_sec / m_naive.recursive_calls
            except TimeoutError:
                elapsed_sec = time.perf_counter() - t0
                status = "TIMEOUT"
            f5_rows.append(
                {
                    "n": n,
                    "naive_status": status,
                    "naive_calls": m_naive.recursive_calls,
                    "theoretical_calls": theoretical_calls,
                    "naive_ms": round(elapsed_sec * 1000.0, 4),
                    "extrapolated_naive_seconds": round(elapsed_sec, 6),
                    "optimized_o1_ms": round(m_opt.elapsed_ms, 5),
                    "general_ologn_ms": round(m_log.elapsed_ms, 5),
                }
            )
        else:
            # Safety timeout (0.05s in quick, 2.0s in full) -> TIMEOUT + estimate
            timeout_cap = 0.05 if quick else 2.0
            m_naive = Metrics()
            t0 = time.perf_counter()
            try:
                f5_hardened(n, m_naive, timeout_sec=timeout_cap)
                elapsed_sec = time.perf_counter() - t0
                status = "MEASURED"
            except TimeoutError:
                elapsed_sec = time.perf_counter() - t0
                status = "TIMEOUT"
            per_call = avg_call_sec if avg_call_sec is not None else 1e-7
            extrap_sec = theoretical_calls * per_call
            f5_rows.append(
                {
                    "n": n,
                    "naive_status": status,
                    "naive_calls_before_timeout": m_naive.recursive_calls,
                    "theoretical_calls": theoretical_calls,
                    "timeout_cap_sec": timeout_cap,
                    "extrapolated_naive_seconds": round(extrap_sec, 2),
                    "extrapolated_naive_hours": round(extrap_sec / 3600.0, 2),
                    "optimized_o1_ms": round(m_opt.elapsed_ms, 5),
                    "general_ologn_ms": round(m_log.elapsed_ms, 5),
                }
            )

    # F8 benchmarks: naive Fibonacci vs O(n) DP vs O(log n) Matrix Exponentiation.
    f8_targets = (10, 20, 30) if quick else (10, 20, 30, 40)
    f8_rows: list[dict[str, Any]] = []
    for n in (10, 20, 30, 40):
        val_dp, m_dp = measure_call(f8_optimized_dp, n)
        val_mat, m_mat = measure_call(f8_optimized_matrix, n)
        if n in f8_targets:
            val_naive, m_naive = measure_call(f8_patched, n)
            naive_status = "MEASURED"
            naive_calls = m_naive.recursive_calls
            naive_ms = round(m_naive.elapsed_ms, 4)
        else:
            val_naive = val_dp
            naive_status = "SKIPPED_IN_QUICK_MODE"
            naive_calls = None
            naive_ms = None

        f8_rows.append(
            {
                "n": n,
                "value": val_dp,
                "values_match": (val_naive == val_dp == val_mat),
                "naive_status": naive_status,
                "naive_calls": naive_calls,
                "naive_ms": naive_ms,
                "dp_ops": m_dp.work_ops,
                "dp_ms": round(m_dp.elapsed_ms, 5),
                "matrix_ops": m_mat.work_ops,
                "matrix_ms": round(m_mat.elapsed_ms, 5),
            }
        )

    return {"f5_comparison": f5_rows, "f8_comparison": f8_rows}
