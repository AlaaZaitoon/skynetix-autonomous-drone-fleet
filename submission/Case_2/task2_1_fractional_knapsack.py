"""Task 2.1: Fractional Knapsack & Greedy Selection Heuristics."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

from harness.metrics import Metrics, measure_call


@dataclass(frozen=True)
class CargoItem:
    """Represents a divisible bulk supply or indivisible medical crate."""

    name: str
    weight: float
    value: float
    divisible: bool = True

    def __post_init__(self) -> None:
        if self.weight <= 0:
            raise ValueError(f"weight must be positive, got {self.weight}")
        if self.value < 0:
            raise ValueError(f"value must be non-negative, got {self.value}")

    @property
    def ratio(self) -> float:
        """Value-to-weight density ratio."""
        return self.value / self.weight


@dataclass(frozen=True)
class SelectionEntry:
    """Records how much of a CargoItem was loaded into the drone."""

    name: str
    taken_weight: float
    taken_value: float
    fraction: float
    divisible: bool


@dataclass(frozen=True)
class KnapsackResult:
    """Final loaded value, weight, and item-by-item manifest."""

    total_value: float
    total_weight: float
    selections: tuple[SelectionEntry, ...]


def _merge_sort_items(
    items: list[CargoItem],
    key_fn: Callable[[CargoItem], float],
    descending: bool,
    metrics: Metrics,
) -> list[CargoItem]:
    """Counted pure-Python Merge Sort parameterized by key and sort direction."""
    metrics.recursive_calls += 1
    n = len(items)
    if n <= 1:
        return list(items)
    mid = n // 2
    left = _merge_sort_items(items[:mid], key_fn, descending, metrics)
    right = _merge_sort_items(items[mid:], key_fn, descending, metrics)

    merged: list[CargoItem] = []
    i = 0
    j = 0
    while i < len(left) and j < len(right):
        metrics.comparisons += 1
        kl = key_fn(left[i])
        kr = key_fn(right[j])
        take_left = (kl >= kr) if descending else (kl <= kr)
        if take_left:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
    if i < len(left):
        merged.extend(left[i:])
    if j < len(right):
        merged.extend(right[j:])
    return merged


def _greedy_knapsack(
    items: list[CargoItem],
    capacity: float,
    key_fn: Callable[[CargoItem], float],
    descending: bool,
    metrics: Metrics | None,
    respect_divisibility: bool,
) -> KnapsackResult:
    """Shared greedy loader supporting pure fractional, 0/1, and mixed cargo."""
    if capacity < 0:
        raise ValueError(f"capacity must be non-negative, got {capacity}")
    m = metrics if metrics is not None else Metrics()
    if capacity == 0 or not items:
        return KnapsackResult(0.0, 0.0, ())

    ordered = _merge_sort_items(list(items), key_fn, descending, m)
    remaining = float(capacity)
    total_val = 0.0
    total_wt = 0.0
    chosen: list[SelectionEntry] = []

    for item in ordered:
        if remaining <= 1e-12:
            break
        m.work_ops += 1
        if item.weight <= remaining + 1e-12:
            chosen.append(
                SelectionEntry(item.name, item.weight, item.value, 1.0, item.divisible)
            )
            total_val += item.value
            total_wt += item.weight
            remaining = max(0.0, remaining - item.weight)
        elif not respect_divisibility or item.divisible:
            frac = remaining / item.weight
            taken_val = item.value * frac
            chosen.append(
                SelectionEntry(item.name, remaining, taken_val, frac, item.divisible)
            )
            total_val += taken_val
            total_wt += remaining
            remaining = 0.0
            break

    return KnapsackResult(total_val, total_wt, tuple(chosen))


def fractional_knapsack_by_ratio(
    items: list[CargoItem],
    capacity: float,
    metrics: Metrics | None = None,
    respect_divisibility: bool = True,
) -> KnapsackResult:
    """Optimal greedy loading by descending value-to-weight ratio (O(n log n))."""
    return _greedy_knapsack(
        items, capacity, lambda x: x.ratio, True, metrics, respect_divisibility
    )


def fractional_knapsack_by_value(
    items: list[CargoItem],
    capacity: float,
    metrics: Metrics | None = None,
    respect_divisibility: bool = True,
) -> KnapsackResult:
    """Suboptimal greedy heuristic picking highest total-value items first."""
    return _greedy_knapsack(
        items, capacity, lambda x: x.value, True, metrics, respect_divisibility
    )


def fractional_knapsack_by_lowest_weight(
    items: list[CargoItem],
    capacity: float,
    metrics: Metrics | None = None,
    respect_divisibility: bool = True,
) -> KnapsackResult:
    """Suboptimal greedy heuristic picking lightest items first."""
    return _greedy_knapsack(
        items, capacity, lambda x: x.weight, False, metrics, respect_divisibility
    )


def counterexamples_task2_1() -> dict[str, Any]:
    """Explicit counterexamples showing where non-ratio heuristics fail."""
    return {
        "highest_value_fails": {
            "capacity": 50.0,
            "items": [
                {"name": "Heavy Generator", "weight": 50.0, "value": 100.0, "divisible": True},
                {"name": "Med-Kit Alpha", "weight": 25.0, "value": 90.0, "divisible": True},
                {"name": "Med-Kit Beta", "weight": 25.0, "value": 90.0, "divisible": True},
            ],
            "expected_optimal_ratio": 180.0,
            "expected_highest_value": 100.0,
        },
        "lowest_weight_fails": {
            "capacity": 50.0,
            "items": [
                {"name": "Bulk Grain", "weight": 10.0, "value": 10.0, "divisible": True},
                {"name": "Plasma Fuel", "weight": 50.0, "value": 200.0, "divisible": True},
            ],
            "expected_optimal_ratio": 200.0,
            "expected_lowest_weight": 170.0,
        },
    }


def run_case2_1_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Execute Task 2.1 counterexamples and scaling benchmarks."""
    ce = counterexamples_task2_1()
    ce_summary: dict[str, Any] = {}
    for key, spec in ce.items():
        items = [CargoItem(**d) for d in spec["items"]]
        cap = spec["capacity"]
        r_ratio, m_ratio = measure_call(fractional_knapsack_by_ratio, items, cap)
        r_val, m_val = measure_call(fractional_knapsack_by_value, items, cap)
        r_low, m_low = measure_call(fractional_knapsack_by_lowest_weight, items, cap)
        ce_summary[key] = {
            "capacity": cap,
            "ratio_value": round(r_ratio.total_value, 4),
            "highest_value_result": round(r_val.total_value, 4),
            "lowest_weight_result": round(r_low.total_value, 4),
            "ratio_comparisons": m_ratio.comparisons,
            "highest_value_comparisons": m_val.comparisons,
            "lowest_weight_comparisons": m_low.comparisons,
        }

    sizes = [100, 500, 1000] if quick else [100, 500, 1000, 5000]
    scaling: list[dict[str, Any]] = []
    for n in sizes:
        bulk = [
            CargoItem(f"Supply-{i}", float(5 + (i % 25)), float(20 + (i * 7) % 90), True)
            for i in range(n)
        ]
        res, m = measure_call(fractional_knapsack_by_ratio, bulk, capacity=n * 8.0)
        scaling.append(
            {
                "n": n,
                "comparisons": m.comparisons,
                "elapsed_ms": round(m.elapsed_ms, 4),
                "total_value": round(res.total_value, 2),
            }
        )

    return {"counterexamples": ce_summary, "scaling": scaling}
