"""Case 4: Flight Controller Code Audit (F1-F9), Patches & Optimizations."""

from Case_4.task4_1_audit import (
    FRAGMENT_SPECS,
    DefectTriggeredError,
    run_case4_1_benchmarks,
    run_f1,
    run_f2,
    run_f3,
    run_f4,
    run_f5,
    run_f6,
    run_f7,
    run_f8,
    run_f9,
)
from Case_4.task4_2_patched import (
    defect_report_task4_2,
    f5_hardened,
    f7_patched,
    f8_patched,
    run_case4_2_benchmarks,
)
from Case_4.task4_3_optimized import (
    f5_general_power2_log,
    f5_optimized_o1,
    f8_optimized_dp,
    f8_optimized_matrix,
    run_case4_3_benchmarks,
)

__all__ = [
    "FRAGMENT_SPECS",
    "DefectTriggeredError",
    "defect_report_task4_2",
    "f5_general_power2_log",
    "f5_hardened",
    "f5_optimized_o1",
    "f7_patched",
    "f8_optimized_dp",
    "f8_optimized_matrix",
    "f8_patched",
    "run_case4_1_benchmarks",
    "run_case4_2_benchmarks",
    "run_case4_3_benchmarks",
    "run_f1",
    "run_f2",
    "run_f3",
    "run_f4",
    "run_f5",
    "run_f6",
    "run_f7",
    "run_f8",
    "run_f9",
]
