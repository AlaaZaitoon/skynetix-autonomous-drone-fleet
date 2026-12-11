"""Official Small Hand-Trace Instance (Tasks 2.1 - 2.3), W = 100 kg."""

from __future__ import annotations

from typing import Any

from Case_2.task2_1_fractional_knapsack import CargoItem, fractional_knapsack_by_ratio
from Case_2.task2_2_hybrid_cargo import solve_hybrid_optimized


def official_hand_trace_items() -> list[CargoItem]:
    """Return the exact 5 items specified in the SkyNetix project specification."""
    return [
        CargoItem("Defibrillator Unit", weight=60.0, value=180.0, divisible=False),
        CargoItem("Vaccine Cooler A", weight=50.0, value=140.0, divisible=False),
        CargoItem("Vaccine Cooler B", weight=50.0, value=140.0, divisible=False),
        CargoItem("Saline Solution", weight=30.0, value=60.0, divisible=True),
        CargoItem("Nutrient Gel", weight=40.0, value=40.0, divisible=True),
    ]


def solve_official_hand_trace() -> dict[str, Any]:
    """Compute exact ratios, greedy trace, hybrid optimum, and fractional upper bound."""
    capacity = 100.0
    items = official_hand_trace_items()
    indiv = [it for it in items if not it.divisible]
    divis = [it for it in items if it.divisible]

    # Mixed greedy: skips indivisible items exceeding remaining capacity, splits divisible ones.
    greedy_res = fractional_knapsack_by_ratio(
        items, capacity, respect_divisibility=True
    )
    hybrid_res = solve_hybrid_optimized(indiv, divis, capacity)
    # Fractional upper bound: treat all 5 items as divisible.
    ub_res = fractional_knapsack_by_ratio(
        items, capacity, respect_divisibility=False
    )

    return {
        "capacity_kg": capacity,
        "items": [
            {
                "name": it.name,
                "type": "Divisible" if it.divisible else "Indivisible",
                "weight_kg": it.weight,
                "value": it.value,
                "ratio": round(it.ratio, 4),
            }
            for it in items
        ],
        "greedy_value": round(greedy_res.total_value, 4),
        "greedy_weight": round(greedy_res.total_weight, 4),
        "greedy_selections": [
            {
                "name": s.name,
                "taken_weight": s.taken_weight,
                "taken_value": s.taken_value,
                "fraction": round(s.fraction, 4),
            }
            for s in greedy_res.selections
        ],
        "hybrid_optimal_value": round(hybrid_res.total_value, 4),
        "hybrid_optimal_weight": round(hybrid_res.total_weight, 4),
        "hybrid_chosen_indivisible": list(hybrid_res.chosen_indivisible),
        "hybrid_divisible_value": round(hybrid_res.divisible_value, 4),
        "fractional_upper_bound_value": round(ub_res.total_value, 4),
        "fractional_selections": [
            {
                "name": s.name,
                "taken_weight": s.taken_weight,
                "taken_value": s.taken_value,
                "fraction": round(s.fraction, 4),
            }
            for s in ub_res.selections
        ],
        "gap_hybrid_minus_greedy": round(hybrid_res.total_value - greedy_res.total_value, 4),
        "gap_fractional_minus_hybrid": round(ub_res.total_value - hybrid_res.total_value, 4),
    }
