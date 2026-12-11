"""Task 3.2: Battery Wear & Handling Cost Analysis."""

from __future__ import annotations

from typing import Any

from Case_3.task3_1_battery_hanoi import hanoi_battery_moves
from harness.metrics import Metrics


def closed_form_wear_cost(n: int) -> int:
    """Closed-form cumulative handling cost C(n) = 2^(n+1) - n - 2."""
    if n < 0:
        raise ValueError(f"stack height n must be non-negative, got {n}")
    return (1 << (n + 1)) - n - 2


def simulate_battery_wear(
    n: int, metrics: Metrics | None = None
) -> dict[str, Any]:
    """Simulate Hanoi moves and verify per-module moves 2^(n-i) and wear i * 2^(n-i)."""
    if n < 0:
        raise ValueError(f"stack height n must be non-negative, got {n}")
    m = metrics if metrics is not None else Metrics()
    if n == 0:
        return {
            "n": 0,
            "total_moves": 0,
            "simulated_cost": 0,
            "closed_form_cost": 0,
            "per_module": [],
            "max_wear_modules": [],
            "max_wear_cost": 0,
        }

    moves = hanoi_battery_moves(n, metrics=m)
    move_counts = {i: 0 for i in range(1, n + 1)}
    for module_id, _, _ in moves:
        move_counts[module_id] += 1

    per_module: list[dict[str, int]] = []
    total_cost = 0
    for i in range(1, n + 1):
        cnt = move_counts[i]
        wear = i * cnt
        total_cost += wear
        per_module.append(
            {
                "module": i,
                "moves": cnt,
                "expected_moves": 1 << (n - i),
                "wear_cost": wear,
            }
        )

    max_wear = max(entry["wear_cost"] for entry in per_module)
    max_modules = [entry["module"] for entry in per_module if entry["wear_cost"] == max_wear]

    return {
        "n": n,
        "total_moves": len(moves),
        "simulated_cost": total_cost,
        "closed_form_cost": closed_form_wear_cost(n),
        "per_module": per_module,
        "max_wear_modules": max_modules,
        "max_wear_cost": max_wear,
    }


def verify_wear_table(max_n: int = 10) -> list[dict[str, Any]]:
    """Verify simulated wear cost against closed-form 2^(n+1) - n - 2 for n = 1..max_n."""
    rows: list[dict[str, Any]] = []
    for n in range(1, max_n + 1):
        sim = simulate_battery_wear(n)
        rows.append(
            {
                "n": n,
                "total_moves": sim["total_moves"],
                "simulated_cost": sim["simulated_cost"],
                "closed_form_cost": sim["closed_form_cost"],
                "matches_formula": sim["simulated_cost"] == sim["closed_form_cost"],
                "max_wear_modules": sim["max_wear_modules"],
                "max_wear_cost": sim["max_wear_cost"],
            }
        )
    return rows


def run_case3_2_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Run Task 3.2 programmatic verification for n = 1..10."""
    del quick
    return {
        "verification_table_1_to_10": verify_wear_table(10),
        "detailed_n5": simulate_battery_wear(5),
    }
