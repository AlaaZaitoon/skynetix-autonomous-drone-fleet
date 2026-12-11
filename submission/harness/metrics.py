"""Shared basic-operation counters and timing utilities for SkyNetix."""

from __future__ import annotations

import time
from dataclasses import asdict, dataclass, field
from typing import Any, Callable, TypeVar

T = TypeVar("T")


@dataclass
class Metrics:
    """Tracks basic operations and wall-clock execution time for an algorithm run."""

    comparisons: int = 0
    swaps: int = 0
    shifts: int = 0
    recursive_calls: int = 0
    work_ops: int = 0
    elapsed_ms: float = 0.0
    extra: dict[str, Any] = field(default_factory=dict)

    def reset(self) -> None:
        """Reset all counters and metadata to zero/empty defaults."""
        self.comparisons = 0
        self.swaps = 0
        self.shifts = 0
        self.recursive_calls = 0
        self.work_ops = 0
        self.elapsed_ms = 0.0
        self.extra.clear()

    def total_basic_ops(self) -> int:
        """Return sum of all tracked discrete basic operations."""
        return (
            self.comparisons
            + self.swaps
            + self.shifts
            + self.recursive_calls
            + self.work_ops
        )

    def to_dict(self) -> dict[str, Any]:
        """Serialize metrics into a JSON-compatible dictionary."""
        return asdict(self)


def measure_call(
    fn: Callable[..., T],
    *args: Any,
    metrics: Metrics | None = None,
    **kwargs: Any,
) -> tuple[T, Metrics]:
    """Execute ``fn`` with an injected ``Metrics`` instance and record elapsed ms."""
    active_metrics = metrics if metrics is not None else Metrics()
    start = time.perf_counter()
    result = fn(*args, metrics=active_metrics, **kwargs)
    active_metrics.elapsed_ms = (time.perf_counter() - start) * 1000.0
    return result, active_metrics


def format_table(headers: list[str], rows: list[list[Any]]) -> str:
    """Render a clean aligned plain-text table using only standard library tools."""
    str_rows = [[str(cell) for cell in row] for row in rows]
    widths = [len(h) for h in headers]
    for row in str_rows:
        for idx, cell in enumerate(row):
            if idx < len(widths):
                widths[idx] = max(widths[idx], len(cell))
    sep = " | ".join("-" * w for w in widths)
    head_line = " | ".join(h.ljust(widths[i]) for i, h in enumerate(headers))
    body_lines = [
        " | ".join(cell.ljust(widths[i]) for i, cell in enumerate(row))
        for row in str_rows
    ]
    return "\n".join([head_line, sep, *body_lines])
