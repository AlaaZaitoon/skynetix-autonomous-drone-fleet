"""Task 4.1: Flight Controller Code Audit (Fragments F1-F9 Analysis & Safe Runners)."""

from __future__ import annotations

from typing import Any

from harness.metrics import Metrics, measure_call


class DefectTriggeredError(RuntimeError):
    """Raised when a buggy fragment enters an infinite loop or infinite recursion."""

    def __init__(
        self, fragment: str, failing_n: int, reason: str, steps_before_abort: int
    ) -> None:
        super().__init__(f"[{fragment} at n={failing_n}] {reason} (aborted at {steps_before_abort} steps)")
        self.fragment = fragment
        self.failing_n = failing_n
        self.reason = reason
        self.steps_before_abort = steps_before_abort


FRAGMENT_SPECS: dict[str, dict[str, Any]] = {
    "F1": {
        "name": "Triangular Nested Loop",
        "basic_operation": "work()",
        "tight_theta": "Theta(n^2)",
        "recurrence": "Summation: sum_{i=1..n} i = n(n+1)/2",
        "master_theorem": "N/A (iterative summation)",
        "has_defect": False,
    },
    "F2": {
        "name": "Halving Outer Loop, Linear Inner",
        "basic_operation": "work()",
        "tight_theta": "Theta(n)",
        "recurrence": "Summation: n + n/2 + n/4 + ... < 2n",
        "master_theorem": "N/A (geometric iterative sum)",
        "has_defect": False,
    },
    "F3": {
        "name": "Doubling Outer Loop, Full Inner",
        "basic_operation": "work()",
        "tight_theta": "Theta(n log n)",
        "recurrence": "Summation: (floor(log2 n) + 1) * n",
        "master_theorem": "N/A (logarithmic outer stride)",
        "has_defect": False,
    },
    "F4": {
        "name": "Binary Divide & Conquer + Linear Work",
        "basic_operation": "work() / recursive addition",
        "tight_theta": "Theta(n log n)",
        "recurrence": "T(n) = 2T(n/2) + Theta(n)",
        "master_theorem": "Applies (Case 2): a=2, b=2, f(n)=n = Theta(n^(log_2 2))",
        "has_defect": False,
    },
    "F5": {
        "name": "Twin Decrement Recursion",
        "basic_operation": "recursive addition / call",
        "tight_theta": "Theta(2^n)",
        "recurrence": "T(n) = 2T(n-1) + Theta(1), T(0)=1",
        "master_theorem": "Violates Master Theorem: subtractive reduction (n-1), not division (n/b)",
        "has_defect": True,
        "defect_note": "Loops indefinitely if called with n < 0 (missing n <= 0 guard).",
    },
    "F6": {
        "name": "One-Third Shrink + Quadratic Work",
        "basic_operation": "work()",
        "tight_theta": "Theta(n^2)",
        "recurrence": "T(n) = T(n/3) + Theta(n^2)",
        "master_theorem": "Applies (Case 3): a=1, b=3, n^(log_3 1)=1, f(n)=n^2 dominates with c=1/9<1",
        "has_defect": False,
    },
    "F7": {
        "name": "Halving Step From j=1 (Defective)",
        "basic_operation": "work()",
        "tight_theta": "Non-terminating (Defective; Theta(n log n) after fix)",
        "recurrence": "Infinite loop for n >= 1 (j = 1 // 2 = 0 <= n)",
        "master_theorem": "N/A (iterative defect)",
        "has_defect": True,
        "defect_note": "Integer division j = j / 2 collapses j to 0 while loop condition requires j <= n.",
    },
    "F8": {
        "name": "Missing Base Case Fibonacci (Defective)",
        "basic_operation": "recursive addition / call",
        "tight_theta": "Non-terminating for n != 1 (Theta(phi^n) after fix)",
        "recurrence": "T(n) = T(n-1) + T(n-2) + Theta(1)",
        "master_theorem": "Violates Master Theorem: subtractive unequal steps (n-1, n-2), not n/b",
        "has_defect": True,
        "defect_note": "Base check n == 1 omits n <= 0; k(2) invokes k(0) -> k(-1) -> Stack Overflow.",
    },
    "F9": {
        "name": "Sequential Linear + Quadratic Loops",
        "basic_operation": "work()",
        "tight_theta": "Theta(n^2)",
        "recurrence": "Summation: n + n^2",
        "master_theorem": "N/A (sequential dominance)",
        "has_defect": False,
    },
}


def run_f1(n: int, metrics: Metrics | None = None) -> int:
    """F1: Triangular nested loop, Theta(n^2)."""
    m = metrics if metrics is not None else Metrics()
    for i in range(1, n + 1):
        for _ in range(1, i + 1):
            m.work_ops += 1
    return m.work_ops


def run_f2(n: int, metrics: Metrics | None = None) -> int:
    """F2: Geometric halving outer loop, Theta(n)."""
    m = metrics if metrics is not None else Metrics()
    i = n
    while i >= 1:
        for _ in range(1, i + 1):
            m.work_ops += 1
        i = i // 2
    return m.work_ops


def run_f3(n: int, metrics: Metrics | None = None) -> int:
    """F3: Geometric doubling outer loop, Theta(n log n)."""
    m = metrics if metrics is not None else Metrics()
    i = 1
    while i <= n:
        for _ in range(1, n + 1):
            m.work_ops += 1
        i = i * 2
    return m.work_ops


def run_f4(n: int, metrics: Metrics | None = None) -> int:
    """F4: T(n) = 2T(n/2) + Theta(n) -> Theta(n log n)."""
    m = metrics if metrics is not None else Metrics()

    def _f(x: int) -> int:
        m.recursive_calls += 1
        if x <= 1:
            return 1
        for _ in range(1, x + 1):
            m.work_ops += 1
        return _f(x // 2) + _f(x // 2)

    return _f(n)


def run_f5(n: int, metrics: Metrics | None = None, call_limit: int = 200_000) -> int:
    """F5: g(n) = g(n-1) + g(n-1), Theta(2^n) for n >= 0; diverges for n < 0."""
    m = metrics if metrics is not None else Metrics()

    def _g(x: int) -> int:
        m.recursive_calls += 1
        if m.recursive_calls > call_limit or x < -5:
            raise DefectTriggeredError(
                "F5", n, f"Missing n <= 0 guard caused divergence at x={x}", m.recursive_calls
            )
        if x == 0:
            return 0
        return _g(x - 1) + _g(x - 1)

    return _g(n)


def run_f6(n: int, metrics: Metrics | None = None) -> int:
    """F6: T(n) = T(n/3) + Theta(n^2) -> Theta(n^2)."""
    m = metrics if metrics is not None else Metrics()

    def _h(x: int) -> int:
        m.recursive_calls += 1
        if x <= 1:
            return 1
        for _ in range(1, x * x + 1):
            m.work_ops += 1
        return _h(x // 3)

    return _h(n)


def run_f7(n: int, metrics: Metrics | None = None, step_limit: int = 10_000) -> int:
    """F7 (Defective): j = j // 2 from j=1 sticks at 0 and infinite loops for n >= 1."""
    m = metrics if metrics is not None else Metrics()
    for _ in range(1, n + 1):
        j = 1
        while j <= n:
            m.work_ops += 1
            if m.work_ops > step_limit:
                raise DefectTriggeredError(
                    "F7",
                    n,
                    "Integer division j = j // 2 sets j = 0 while condition j <= n stays true",
                    m.work_ops,
                )
            j = j // 2
    return m.work_ops


def run_f8(n: int, metrics: Metrics | None = None, call_limit: int = 50_000) -> int:
    """F8 (Defective): base check n == 1 omits n <= 0, failing for n != 1."""
    m = metrics if metrics is not None else Metrics()

    def _k(x: int) -> int:
        m.recursive_calls += 1
        if m.recursive_calls > call_limit or x < -5:
            raise DefectTriggeredError(
                "F8",
                n,
                f"Base check if (n == 1) skipped x={x}, causing infinite negative recursion",
                m.recursive_calls,
            )
        if x == 1:
            return 1
        return _k(x - 1) + _k(x - 2)

    return _k(n)


def run_f9(n: int, metrics: Metrics | None = None) -> int:
    """F9: Sequential Theta(n) + Theta(n^2) -> Theta(n^2)."""
    m = metrics if metrics is not None else Metrics()
    for _ in range(1, n + 1):
        m.work_ops += 1
    for _ in range(1, n + 1):
        for _ in range(1, n + 1):
            m.work_ops += 1
    return m.work_ops


def run_case4_1_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Audit F1-F9 empirically on safe test inputs and capture defect triggers."""
    n_test = 12 if quick else 16
    safe_runners = {
        "F1": run_f1,
        "F2": run_f2,
        "F3": run_f3,
        "F4": run_f4,
        "F5": run_f5,
        "F6": run_f6,
        "F9": run_f9,
    }
    measurements: dict[str, Any] = {}
    for fid, fn in safe_runners.items():
        val, m = measure_call(fn, n_test)
        measurements[fid] = {
            "n": n_test,
            "return_value": val,
            "work_ops": m.work_ops,
            "recursive_calls": m.recursive_calls,
            "elapsed_ms": round(m.elapsed_ms, 4),
            "tight_theta": FRAGMENT_SPECS[fid]["tight_theta"],
        }

    for buggy_id, fn, bad_n in (("F7", run_f7, 1), ("F8", run_f8, 2)):
        try:
            fn(bad_n)
        except DefectTriggeredError as exc:
            measurements[buggy_id] = {
                "n": bad_n,
                "status": "DEFECT_TRIGGERED",
                "reason": exc.reason,
                "steps_before_abort": exc.steps_before_abort,
                "tight_theta": FRAGMENT_SPECS[buggy_id]["tight_theta"],
            }

    return {"specs": FRAGMENT_SPECS, "audit_runs": measurements}
