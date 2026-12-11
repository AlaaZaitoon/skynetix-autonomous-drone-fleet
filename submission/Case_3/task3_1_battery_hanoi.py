"""Task 3.1: Automated Battery Stack Re-indexing (Recursive Tower of Hanoi)."""

from __future__ import annotations

from typing import Any

from harness.metrics import Metrics, measure_call


def hanoi_battery_moves(
    n: int,
    source: str = "A",
    aux: str = "B",
    target: str = "C",
    metrics: Metrics | None = None,
) -> list[tuple[int, str, str]]:
    """Move n battery modules from ``source`` to ``target`` via ``aux`` without placing heavier atop lighter."""
    if n < 0:
        raise ValueError(f"stack height n must be non-negative, got {n}")
    if n > 20:
        raise ValueError(
            f"hanoi_battery_moves materializes 2^n - 1 tuples (capped at n <= 20; use hanoi_move_count({n}))"
        )
    m = metrics if metrics is not None else Metrics()
    if n == 0:
        return []

    moves: list[tuple[int, str, str]] = []

    def _move(k: int, src: str, tmp: str, dst: str) -> None:
        m.recursive_calls += 1
        if k == 1:
            moves.append((1, src, dst))
            m.work_ops += 1
            return
        _move(k - 1, src, dst, tmp)
        moves.append((k, src, dst))
        m.work_ops += 1
        _move(k - 1, tmp, src, dst)

    _move(n, source, aux, target)
    return moves


def hanoi_move_count(n: int) -> int:
    """Closed-form move count M(n) = 2^n - 1."""
    if n < 0:
        raise ValueError(f"stack height n must be non-negative, got {n}")
    return (1 << n) - 1


def transfer_time_table(
    ns: tuple[int, ...] = (5, 10, 20), seconds_per_move: float = 45.0
) -> list[dict[str, Any]]:
    """Compute exact transfer durations for stack sizes n assuming 45s per move."""
    rows: list[dict[str, Any]] = []
    for n in ns:
        moves = hanoi_move_count(n)
        total_sec = moves * seconds_per_move
        rows.append(
            {
                "n": n,
                "moves": moves,
                "seconds": round(total_sec, 2),
                "minutes": round(total_sec / 60.0, 2),
                "hours": round(total_sec / 3600.0, 4),
                "days": round(total_sec / 86400.0, 4),
            }
        )
    return rows


def run_case3_1_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Run Task 3.1 empirical Hanoi verification and 45s/move operational table."""
    heights = [3, 5, 8, 10] if quick else [3, 5, 8, 10, 12, 14]
    empirical: list[dict[str, Any]] = []
    for n in heights:
        moves, m = measure_call(hanoi_battery_moves, n)
        empirical.append(
            {
                "n": n,
                "moves": len(moves),
                "expected_2n_minus_1": hanoi_move_count(n),
                "recursive_calls": m.recursive_calls,
                "elapsed_ms": round(m.elapsed_ms, 4),
            }
        )
    return {
        "empirical_heights": empirical,
        "transfer_time_45s": transfer_time_table((5, 10, 20), 45.0),
        "recommended_max_stack_height": 8,
    }
