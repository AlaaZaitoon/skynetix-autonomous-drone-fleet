"""Unified SkyNetix Benchmark & Verification CLI Runner."""

from __future__ import annotations

import argparse
import json
import platform
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from Case_1.task1_1_prioritize import run_case1_1_benchmarks
from Case_1.task1_2_duplicates import run_case1_2_benchmarks
from Case_1.task1_3_nfz_search import run_case1_3_benchmarks
from Case_1.task1_4_merge_updates import run_case1_4_benchmarks
from Case_2.hand_trace_instance import solve_official_hand_trace
from Case_2.task2_1_fractional_knapsack import run_case2_1_benchmarks
from Case_2.task2_2_hybrid_cargo import run_case2_2_benchmarks
from Case_2.task2_3_01_stress_test import run_case2_3_benchmarks
from Case_2.task2_4_dual_drone import run_case2_4_benchmarks
from Case_3.task3_1_battery_hanoi import run_case3_1_benchmarks
from Case_3.task3_2_wear_cost import run_case3_2_benchmarks
from Case_3.task3_3_waypoint_hops import run_case3_3_benchmarks
from Case_3.task3_4_minmax_sensors import run_case3_4_benchmarks
from Case_4.task4_1_audit import run_case4_1_benchmarks
from Case_4.task4_2_patched import run_case4_2_benchmarks
from Case_4.task4_3_optimized import run_case4_3_benchmarks


def run_case_1(quick: bool = True) -> dict[str, Any]:
    """Execute all Case 1 empirical benchmarks."""
    return {
        "task_1_1": run_case1_1_benchmarks(quick=quick),
        "task_1_2": run_case1_2_benchmarks(quick=quick),
        "task_1_3": run_case1_3_benchmarks(quick=quick),
        "task_1_4": run_case1_4_benchmarks(quick=quick),
    }


def run_case_2(quick: bool = True) -> dict[str, Any]:
    """Execute all Case 2 empirical benchmarks and Official Hand-Trace verification."""
    return {
        "task_2_1": run_case2_1_benchmarks(quick=quick),
        "task_2_2": run_case2_2_benchmarks(quick=quick),
        "task_2_3": run_case2_3_benchmarks(quick=quick),
        "task_2_4": run_case2_4_benchmarks(quick=quick),
        "hand_trace": solve_official_hand_trace(),
    }


def run_case_3(quick: bool = True) -> dict[str, Any]:
    """Execute all Case 3 combinatorics & hangar benchmarks."""
    return {
        "task_3_1": run_case3_1_benchmarks(quick=quick),
        "task_3_2": run_case3_2_benchmarks(quick=quick),
        "task_3_3": run_case3_3_benchmarks(quick=quick),
        "task_3_4": run_case3_4_benchmarks(quick=quick),
    }


def run_case_4(quick: bool = True) -> dict[str, Any]:
    """Execute all Case 4 code audit, patch, and optimization benchmarks."""
    return {
        "task_4_1": run_case4_1_benchmarks(quick=quick),
        "task_4_2": run_case4_2_benchmarks(quick=quick),
        "task_4_3": run_case4_3_benchmarks(quick=quick),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Run SkyNetix benchmarks and export JSON results."
    )
    parser.add_argument(
        "--case",
        type=int,
        choices=[1, 2, 3, 4],
        default=None,
        help="Run benchmarks for a specific case (default: all four cases).",
    )
    mode_group = parser.add_mutually_exclusive_group()
    mode_group.add_argument(
        "--quick",
        action="store_true",
        help="Run fast benchmark suite (default).",
    )
    mode_group.add_argument(
        "--full",
        action="store_true",
        help="Run full heavy benchmark suite including n=40 empirical runs.",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=Path(__file__).resolve().parent.parent / "output" / "benchmarks.json",
        help="Output JSON file path.",
    )
    args = parser.parse_args(argv)
    quick = not args.full

    payload: dict[str, Any] = {
        "meta": {
            "project": "SkyNetix Autonomous Drone Fleet",
            "mode": "quick" if quick else "full",
            "python_version": sys.version.split()[0],
            "platform": platform.platform(),
            "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        }
    }

    selected = [args.case] if args.case is not None else [1, 2, 3, 4]
    case_runners = {
        1: ("case_1", "Running Case 1 benchmarks...", run_case_1),
        2: ("case_2", "Running Case 2 benchmarks...", run_case_2),
        3: ("case_3", "Running Case 3 benchmarks...", run_case_3),
        4: ("case_4", "Running Case 4 benchmarks...", run_case_4),
    }
    for case_num in selected:
        key, banner, fn = case_runners[case_num]
        print(banner, flush=True)
        payload[key] = fn(quick=quick)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"Benchmarks written to: {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
