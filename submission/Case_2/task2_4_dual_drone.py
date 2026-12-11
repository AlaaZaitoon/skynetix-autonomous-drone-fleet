"""Task 2.4: Dispatch Dual-Drone Squadron (Sequential Greedy vs 3^n vs W1+W2 UB)."""

from __future__ import annotations

import random
from dataclasses import dataclass
from typing import Any

from Case_2.task2_1_fractional_knapsack import CargoItem, fractional_knapsack_by_ratio
from Case_2.task2_3_01_stress_test import knapsack_01_ratio_greedy
from harness.metrics import Metrics, measure_call


@dataclass(frozen=True)
class DualDroneResult:
    """Combined allocation across Drone 1 (W1) and Drone 2 (W2)."""

    total_value: float
    drone1_value: float
    drone2_value: float
    drone1_weight: float
    drone2_weight: float
    drone1_items: tuple[str, ...]
    drone2_items: tuple[str, ...]


def dual_drone_sequential_greedy(
    items: list[CargoItem],
    w1: float,
    w2: float,
    metrics: Metrics | None = None,
) -> DualDroneResult:
    """Load Drone 1 with 0/1 ratio-greedy, then load Drone 2 from remaining parcels."""
    if w1 < 0 or w2 < 0:
        raise ValueError("drone capacities must be non-negative")
    m = metrics if metrics is not None else Metrics()
    if not items:
        return DualDroneResult(0.0, 0.0, 0.0, 0.0, 0.0, (), ())

    # Tag items with index suffix internally to distinguish items safely by position.
    tagged = [
        CargoItem(f"{idx}::{it.name}", it.weight, it.value, divisible=False)
        for idx, it in enumerate(items)
    ]
    res1 = knapsack_01_ratio_greedy(tagged, w1, metrics=m)
    used_indices = {int(entry.name.split("::", 1)[0]) for entry in res1.selections}

    remaining_tagged = [
        it for idx, it in enumerate(tagged) if idx not in used_indices
    ]
    res2 = knapsack_01_ratio_greedy(remaining_tagged, w2, metrics=m)

    d1_names = tuple(entry.name.split("::", 1)[1] for entry in res1.selections)
    d2_names = tuple(entry.name.split("::", 1)[1] for entry in res2.selections)
    return DualDroneResult(
        total_value=res1.total_value + res2.total_value,
        drone1_value=res1.total_value,
        drone2_value=res2.total_value,
        drone1_weight=res1.total_weight,
        drone2_weight=res2.total_weight,
        drone1_items=d1_names,
        drone2_items=d2_names,
    )


def dual_drone_exhaustive(
    items: list[CargoItem],
    w1: float,
    w2: float,
    metrics: Metrics | None = None,
) -> DualDroneResult:
    """Exact 3^n assignment search (Drone 1, Drone 2, or Base) for n <= 12."""
    if w1 < 0 or w2 < 0:
        raise ValueError("drone capacities must be non-negative")
    n = len(items)
    if n > 14:
        raise ValueError(f"3^n exhaustive search capped at n <= 14, got {n}")
    m = metrics if metrics is not None else Metrics()
    if n == 0:
        m.work_ops += 1
        return DualDroneResult(0.0, 0.0, 0.0, 0.0, 0.0, (), ())

    assignment = [0] * n
    best_assign = [0] * n
    best_val = -1.0
    best_stats = (0.0, 0.0, 0.0, 0.0)

    def _dfs(idx: int, cw1: float, cv1: float, cw2: float, cv2: float) -> None:
        nonlocal best_val, best_stats
        if idx == n:
            m.work_ops += 1
            if cw1 <= w1 + 1e-12 and cw2 <= w2 + 1e-12:
                tot = cv1 + cv2
                if tot > best_val + 1e-12:
                    best_val = tot
                    best_stats = (cv1, cv2, cw1, cw2)
                    best_assign[:] = assignment
            return

        it = items[idx]
        # 0: remain at base
        assignment[idx] = 0
        _dfs(idx + 1, cw1, cv1, cw2, cv2)
        # 1: Drone 1
        assignment[idx] = 1
        _dfs(idx + 1, cw1 + it.weight, cv1 + it.value, cw2, cv2)
        # 2: Drone 2
        assignment[idx] = 2
        _dfs(idx + 1, cw1, cv1, cw2 + it.weight, cv2 + it.value)

    _dfs(0, 0.0, 0.0, 0.0, 0.0)
    d1_names = tuple(items[i].name for i in range(n) if best_assign[i] == 1)
    d2_names = tuple(items[i].name for i in range(n) if best_assign[i] == 2)
    return DualDroneResult(
        total_value=max(0.0, best_val),
        drone1_value=best_stats[0],
        drone2_value=best_stats[1],
        drone1_weight=best_stats[2],
        drone2_weight=best_stats[3],
        drone1_items=d1_names,
        drone2_items=d2_names,
    )


def dual_drone_upper_bound(
    items: list[CargoItem],
    w1: float,
    w2: float,
    metrics: Metrics | None = None,
) -> float:
    """Theoretical upper bound: single fractional knapsack with capacity W1 + W2."""
    if w1 < 0 or w2 < 0:
        raise ValueError("drone capacities must be non-negative")
    return fractional_knapsack_by_ratio(
        items, w1 + w2, metrics=metrics, respect_divisibility=False
    ).total_value


def dual_drone_failing_instance() -> dict[str, Any]:
    """Concrete 4-parcel instance where sequential greedy loses to 3^n optimum."""
    return {
        "w1": 10.0,
        "w2": 8.0,
        "items": [
            {"name": "Telemetry Hub A", "weight": 6.0, "value": 13.0, "divisible": False},
            {"name": "Cryo Cell B", "weight": 5.0, "value": 10.0, "divisible": False},
            {"name": "Cryo Cell C", "weight": 5.0, "value": 10.0, "divisible": False},
            {"name": "Optical Pod D", "weight": 4.0, "value": 7.0, "divisible": False},
        ],
        "expected_sequential_greedy": 30.0,
        "expected_exhaustive_3n": 33.0,
        "expected_upper_bound": 36.5,
    }


def run_case2_4_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Run Task 2.4 failing instance and random dual-drone squadron comparison."""
    inst = dual_drone_failing_instance()
    items = [CargoItem(**d) for d in inst["items"]]
    w1, w2 = inst["w1"], inst["w2"]

    res_g, _ = measure_call(dual_drone_sequential_greedy, items, w1, w2)
    res_e, m_e = measure_call(dual_drone_exhaustive, items, w1, w2)
    ub, _ = measure_call(dual_drone_upper_bound, items, w1, w2)

    rng = random.Random(201)
    n_items = 8 if quick else 10
    num_trials = 15 if quick else 25
    random_rows: list[dict[str, Any]] = []

    for trial in range(num_trials):
        pool = [
            CargoItem(
                f"P-{trial}-{i}",
                float(rng.randint(3, 15)),
                float(rng.randint(8, 45)),
                divisible=False,
            )
            for i in range(n_items)
        ]
        tot_w = sum(it.weight for it in pool)
        cap1 = round(0.32 * tot_w)
        cap2 = round(0.24 * tot_w)

        tg, mg = measure_call(dual_drone_sequential_greedy, pool, cap1, cap2)
        te, me = measure_call(dual_drone_exhaustive, pool, cap1, cap2)
        tub = dual_drone_upper_bound(pool, cap1, cap2)
        gap_greedy = ((te.total_value - tg.total_value) / te.total_value * 100.0) if te.total_value > 0 else 0.0
        gap_ub = ((tub - te.total_value) / tub * 100.0) if tub > 0 else 0.0

        random_rows.append(
            {
                "trial": trial,
                "n": n_items,
                "w1": cap1,
                "w2": cap2,
                "greedy_value": round(tg.total_value, 4),
                "exact_3n_value": round(te.total_value, 4),
                "upper_bound_value": round(tub, 4),
                "greedy_gap_pct": round(gap_greedy, 2),
                "ub_integrality_gap_pct": round(gap_ub, 2),
                "greedy_ms": round(mg.elapsed_ms, 4),
                "exact_3n_ms": round(me.elapsed_ms, 4),
            }
        )

    suboptimal_count = sum(
        1 for r in random_rows if r["greedy_value"] < r["exact_3n_value"] - 1e-9
    )
    return {
        "failing_instance": {
            "w1": w1,
            "w2": w2,
            "greedy_value": res_g.total_value,
            "greedy_drone1": list(res_g.drone1_items),
            "greedy_drone2": list(res_g.drone2_items),
            "exact_3n_value": res_e.total_value,
            "exact_drone1": list(res_e.drone1_items),
            "exact_drone2": list(res_e.drone2_items),
            "upper_bound_value": ub,
            "states_evaluated": m_e.work_ops,
        },
        "random_trials": random_rows,
        "summary": {
            "trials": num_trials,
            "n_items": n_items,
            "greedy_suboptimal_count": suboptimal_count,
            "avg_greedy_gap_pct": round(
                sum(r["greedy_gap_pct"] for r in random_rows) / num_trials, 3
            ),
            "avg_ub_gap_pct": round(
                sum(r["ub_integrality_gap_pct"] for r in random_rows) / num_trials, 3
            ),
        },
    }
