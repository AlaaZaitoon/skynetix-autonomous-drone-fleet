"""Task 4.2: Defect Patches for Fragments F5, F7, and F8."""

from __future__ import annotations

import time
from typing import Any

from harness.metrics import Metrics, measure_call


def f5_hardened(
    n: int, metrics: Metrics | None = None, timeout_sec: float | None = None
) -> int:
    """Hardened F5: guard negative inputs with n <= 0 base case; Theta(2^n)."""
    m = metrics if metrics is not None else Metrics()
    calls = 0
    deadline = (time.perf_counter() + timeout_sec) if timeout_sec is not None else None

    def _g(x: int) -> int:
        nonlocal calls
        calls += 1
        if deadline is not None and (calls & 0xFFFF) == 0:
            if time.perf_counter() > deadline:
                raise TimeoutError(f"F5 exceeded {timeout_sec}s timeout at {calls} calls")
        if x <= 0:
            return 0
        return _g(x - 1) + _g(x - 1)

    try:
        return _g(n)
    finally:
        m.recursive_calls += calls


def f7_patched(n: int, metrics: Metrics | None = None) -> int:
    """Patched F7: replace j = j // 2 with geometric stride j = j * 2 -> Theta(n log n)."""
    m = metrics if metrics is not None else Metrics()
    for _ in range(1, n + 1):
        j = 1
        while j <= n:
            m.work_ops += 1
            j = j * 2
    return m.work_ops


def f8_patched(
    n: int, metrics: Metrics | None = None, timeout_sec: float | None = None
) -> int:
    """Patched F8: replace if (n == 1) with if (n <= 1) -> Theta(phi^n)."""
    m = metrics if metrics is not None else Metrics()
    calls = 0
    deadline = (time.perf_counter() + timeout_sec) if timeout_sec is not None else None

    def _k(x: int) -> int:
        nonlocal calls
        calls += 1
        if deadline is not None and (calls & 0xFFFF) == 0:
            if time.perf_counter() > deadline:
                raise TimeoutError(f"F8 exceeded {timeout_sec}s timeout at {calls} calls")
        if x <= 1:
            return 1
        return _k(x - 1) + _k(x - 2)

    try:
        return _k(n)
    finally:
        m.recursive_calls += calls


def defect_report_task4_2() -> list[dict[str, Any]]:
    """Structured defect report for Task 4.2."""
    return [
        {
            "fragment": "F7",
            "minimal_failing_input": "n = 1 (all n >= 1)",
            "bug_explanation": "Loop starts at j = 1 and executes integer division j = j / 2 -> j = 0, so j <= n remains permanently true.",
            "patched_code": "for (int i = 1; i <= n; i++) for (int j = 1; j <= n; j = j * 2) work();",
            "revised_complexity": "Theta(n log n)",
        },
        {
            "fragment": "F8",
            "minimal_failing_input": "n = 0 (minimal overall) and n = 2 (minimal positive; all n != 1)",
            "bug_explanation": "Base condition if (n == 1) skips n <= 0; k(2) calls k(1) + k(0), sending k(0) into infinite negative recursion.",
            "patched_code": "int k(int n) { if (n <= 1) return 1; return k(n - 1) + k(n - 2); }",
            "revised_complexity": "Theta(phi^n) where phi = (1 + sqrt(5)) / 2",
        },
        {
            "fragment": "F5 (Defensive Hardening)",
            "minimal_failing_input": "n = -1 (any negative n)",
            "bug_explanation": "Base condition if (n == 0) does not stop negative inputs.",
            "patched_code": "int g(int n) { if (n <= 0) return 0; return g(n - 1) + g(n - 1); }",
            "revised_complexity": "Theta(2^n)",
        },
    ]


def run_case4_2_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Verify patched F7 and F8 terminate cleanly on formerly crashing edge inputs."""
    del quick
    _, m7_1 = measure_call(f7_patched, 1)
    _, m7_16 = measure_call(f7_patched, 16)
    v8_0, m8_0 = measure_call(f8_patched, 0)
    v8_2, m8_2 = measure_call(f8_patched, 2)
    v8_10, m8_10 = measure_call(f8_patched, 10)
    return {
        "defect_report": defect_report_task4_2(),
        "patched_verification": {
            "F7_n1_ops": m7_1.work_ops,
            "F7_n16_ops": m7_16.work_ops,
            "F8_n0": {"value": v8_0, "calls": m8_0.recursive_calls},
            "F8_n2": {"value": v8_2, "calls": m8_2.recursive_calls},
            "F8_n10": {"value": v8_10, "calls": m8_10.recursive_calls},
        },
    }
