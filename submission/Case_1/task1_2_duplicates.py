"""Task 1.2: Detect Duplicate Telemetry Packets (Brute Force vs. Sort-Then-Scan)."""

from __future__ import annotations

import random
import time
from dataclasses import dataclass
from typing import Any

from harness.metrics import Metrics


@dataclass(frozen=True)
class TelemetryPacket:
    """Represents a drone telemetry packet record."""

    packet_id: int
    timestamp: float = 0.0
    drone_id: str = ""


def _merge_sort_ids(ids: list[int], metrics: Metrics) -> list[int]:
    """Pure-Python counted Merge Sort on integer Packet IDs."""
    metrics.recursive_calls += 1
    n = len(ids)
    if n <= 1:
        return list(ids)
    mid = n // 2
    left = _merge_sort_ids(ids[:mid], metrics)
    right = _merge_sort_ids(ids[mid:], metrics)

    merged: list[int] = []
    i = 0
    j = 0
    while i < len(left) and j < len(right):
        metrics.comparisons += 1
        if left[i] <= right[j]:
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


def detect_duplicates_bruteforce(
    packets: list[TelemetryPacket], metrics: Metrics | None = None
) -> list[int]:
    """Find duplicate Packet_IDs via O(N^2) pairwise comparison."""
    m = metrics if metrics is not None else Metrics()
    n = len(packets)
    duplicates: set[int] = set()
    for i in range(n - 1):
        pid_i = packets[i].packet_id
        for j in range(i + 1, n):
            m.comparisons += 1
            if pid_i == packets[j].packet_id:
                duplicates.add(pid_i)
    return sorted(duplicates)


def detect_duplicates_sort_scan(
    packets: list[TelemetryPacket], metrics: Metrics | None = None
) -> list[int]:
    """Find duplicate Packet_IDs via O(N log N) Merge Sort followed by linear scan."""
    m = metrics if metrics is not None else Metrics()
    if len(packets) <= 1:
        return []
    sorted_ids = _merge_sort_ids([p.packet_id for p in packets], m)
    duplicates: list[int] = []
    for i in range(len(sorted_ids) - 1):
        m.comparisons += 1
        if sorted_ids[i] == sorted_ids[i + 1]:
            if not duplicates or duplicates[-1] != sorted_ids[i]:
                duplicates.append(sorted_ids[i])
    return duplicates


def find_crossover_threshold(
    sizes: list[int] | None = None, trials: int = 5, seed: int = 201
) -> dict[str, Any]:
    """Sweep input sizes to pinpoint hardware crossover N0 where sort-scan wins."""
    test_sizes = sizes or [4, 8, 16, 32, 48, 64, 96, 128, 192, 256, 384, 512, 768, 1024]
    rng = random.Random(seed)
    rows: list[dict[str, Any]] = []

    for n in test_sizes:
        # Repeat tiny batches so perf_counter clears OS timer resolution noise.
        repeats = max(1, 200 // max(1, n))
        bf_total_ms = 0.0
        ss_total_ms = 0.0
        bf_comps = 0
        ss_comps_total = 0

        for _ in range(trials):
            base_ids = list(range(n))
            rng.shuffle(base_ids)
            packets = [TelemetryPacket(packet_id=pid) for pid in base_ids]

            m_bf = Metrics()
            t0 = time.perf_counter()
            for _ in range(repeats):
                m_bf.reset()
                detect_duplicates_bruteforce(packets, m_bf)
            bf_total_ms += ((time.perf_counter() - t0) * 1000.0) / repeats
            bf_comps = m_bf.comparisons

            m_ss = Metrics()
            t1 = time.perf_counter()
            for _ in range(repeats):
                m_ss.reset()
                detect_duplicates_sort_scan(packets, m_ss)
            ss_total_ms += ((time.perf_counter() - t1) * 1000.0) / repeats
            ss_comps_total += m_ss.comparisons

        ss_comps = round(ss_comps_total / trials)
        rows.append(
            {
                "n": n,
                "bruteforce_ms": round(bf_total_ms / trials, 5),
                "sort_scan_ms": round(ss_total_ms / trials, 5),
                "bruteforce_comparisons": bf_comps,
                "sort_scan_comparisons": ss_comps,
                "sort_scan_faster_time": (ss_total_ms / trials) < (bf_total_ms / trials),
                "sort_scan_fewer_comparisons": ss_comps < bf_comps,
            }
        )

    # First N from which sort-then-scan stays consistently faster for all larger sizes.
    crossover_n0 = None
    for idx in range(len(rows)):
        if all(r["sort_scan_faster_time"] for r in rows[idx:]):
            crossover_n0 = rows[idx]["n"]
            break

    crossover_n0_comps = None
    for idx in range(len(rows)):
        if all(r["sort_scan_fewer_comparisons"] for r in rows[idx:]):
            crossover_n0_comps = rows[idx]["n"]
            break

    return {
        "crossover_n0": crossover_n0,
        "crossover_n0_comparisons": crossover_n0_comps,
        "rows": rows,
    }


def run_case1_2_benchmarks(quick: bool = True) -> dict[str, Any]:
    """Run Task 1.2 crossover sweep and micro-batch comparison summary."""
    sizes = (
        [4, 8, 16, 32, 48, 64, 96, 128, 192, 256, 384, 512, 768, 1024]
        if quick
        else [4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384, 512, 768, 1024, 1536]
    )
    return find_crossover_threshold(sizes=sizes, trials=3 if quick else 5)
