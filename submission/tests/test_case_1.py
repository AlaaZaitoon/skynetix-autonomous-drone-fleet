"""TDD test suite for Case 1: Telemetry & Flight Log Pipeline."""

import random
import unittest

from Case_1.task1_1_prioritize import (
    DeliveryOrder,
    adaptive_hybrid_sort,
    estimate_1e6_ops,
    insertion_sort,
    merge_regional_hubs,
    merge_sort,
    quick_sort_median3,
    selection_sort,
)
from harness.metrics import Metrics


class TestTask11Prioritize(unittest.TestCase):
    def test_invalid_distance_raises_value_error(self) -> None:
        with self.assertRaises(ValueError):
            DeliveryOrder("ORD-0", priority=10.0, distance=0.0)
        with self.assertRaises(ValueError):
            DeliveryOrder("ORD-1", priority=10.0, distance=-5.0)

    def test_all_sorts_sort_descending_without_mutating_input(self) -> None:
        orders = [
            DeliveryOrder("A", 10, 5),   # 2.0
            DeliveryOrder("B", 30, 5),   # 6.0
            DeliveryOrder("C", 15, 5),   # 3.0
            DeliveryOrder("D", 10, 10),  # 1.0
            DeliveryOrder("E", 25, 5),   # 5.0
            DeliveryOrder("F", 15, 5),   # 3.0 duplicate ratio
        ]
        snapshot = list(orders)
        expected_ratios = [6.0, 5.0, 3.0, 3.0, 2.0, 1.0]

        for fn in (
            insertion_sort,
            selection_sort,
            merge_sort,
            quick_sort_median3,
            adaptive_hybrid_sort,
        ):
            m = Metrics()
            out = fn(orders, m)
            self.assertEqual([o.ratio for o in out], expected_ratios, msg=fn.__name__)
            self.assertEqual(orders, snapshot, msg=f"{fn.__name__} mutated input")
            self.assertGreater(m.comparisons, 0, msg=fn.__name__)

    def test_empty_single_and_small_lengths_for_all_sorts(self) -> None:
        for size in (0, 1, 2, 3):
            rng = random.Random(42 + size)
            items = [
                DeliveryOrder(f"O{i}", rng.randint(1, 50), rng.randint(1, 10))
                for i in range(size)
            ]
            expected = sorted([o.ratio for o in items], reverse=True)
            for fn in (
                insertion_sort,
                selection_sort,
                merge_sort,
                quick_sort_median3,
                adaptive_hybrid_sort,
            ):
                out = fn(items, Metrics())
                self.assertEqual([o.ratio for o in out], expected, msg=f"{fn.__name__} size={size}")

    def test_exact_comparisons_on_sorted_and_reversed_small_inputs(self) -> None:
        # 5 already descending orders -> Insertion sort makes n - 1 = 4 comparisons and 0 shifts
        sorted_desc = [DeliveryOrder(f"S{i}", float(10 - i), 1.0) for i in range(5)]
        m_ins_best = Metrics()
        insertion_sort(sorted_desc, m_ins_best)
        self.assertEqual(m_ins_best.comparisons, 4)
        self.assertEqual(m_ins_best.shifts, 0)

        # 5 strictly ascending orders -> Insertion sort makes n*(n-1)/2 = 10 comparisons & 10 shifts
        reversed_asc = [DeliveryOrder(f"R{i}", float(i + 1), 1.0) for i in range(5)]
        m_ins_worst = Metrics()
        insertion_sort(reversed_asc, m_ins_worst)
        self.assertEqual(m_ins_worst.comparisons, 10)
        self.assertEqual(m_ins_worst.shifts, 10)

        # Selection sort always makes n*(n-1)/2 = 10 comparisons regardless of order
        m_sel = Metrics()
        selection_sort(sorted_desc, m_sel)
        self.assertEqual(m_sel.comparisons, 10)

    def test_adaptive_hybrid_uses_insertion_on_nearly_sorted_and_fallback_on_adversarial(self) -> None:
        desc = [DeliveryOrder(f"O{i}", float(100 - i), 1.0) for i in range(60)]
        nearly = list(desc)
        nearly[10], nearly[11] = nearly[11], nearly[10]  # 1 local inversion

        m_nearly = Metrics()
        out_nearly = adaptive_hybrid_sort(nearly, m_nearly)
        self.assertEqual([o.ratio for o in out_nearly], [o.ratio for o in desc])
        self.assertEqual(m_nearly.extra.get("strategy_chosen"), "insertion_adaptive")

        rng = random.Random(99)
        shuffled = list(desc)
        rng.shuffle(shuffled)
        m_rand = Metrics()
        out_rand = adaptive_hybrid_sort(shuffled, m_rand)
        self.assertEqual([o.ratio for o in out_rand], [o.ratio for o in desc])
        self.assertEqual(m_rand.extra.get("strategy_chosen"), "hybrid_merge_insertion")

        # Adversarial rotated halves: only 1 adjacent inversion, yet 900 total inversions
        adversarial = desc[30:] + desc[:30]
        m_adv = Metrics()
        out_adv = adaptive_hybrid_sort(adversarial, m_adv)
        self.assertEqual([o.ratio for o in out_adv], [o.ratio for o in desc])
        self.assertEqual(m_adv.extra.get("strategy_chosen"), "hybrid_merge_insertion_fallback")

    def test_merge_regional_hubs_and_1e6_estimate(self) -> None:
        left = [DeliveryOrder("L1", 10, 1), DeliveryOrder("L2", 4, 1)]
        right = [DeliveryOrder("R1", 8, 1), DeliveryOrder("R2", 2, 1)]
        m = Metrics()
        merged = merge_regional_hubs(left, right, m)
        self.assertEqual([o.ratio for o in merged], [10.0, 8.0, 4.0, 2.0])
        self.assertEqual(m.comparisons, 3)

        est = estimate_1e6_ops()
        self.assertIn("insertion_worst", est)
        self.assertIn("merge_sort", est)
        self.assertGreater(est["insertion_worst"]["seconds"], est["merge_sort"]["seconds"])


class TestTask12Duplicates(unittest.TestCase):
    def test_worst_case_pairwise_comparisons_exact_summation(self) -> None:
        from Case_1.task1_2_duplicates import (
            TelemetryPacket,
            detect_duplicates_bruteforce,
            detect_duplicates_sort_scan,
        )

        for n in (0, 1, 2, 5, 10, 20):
            pkts = [TelemetryPacket(packet_id=1000 - i) for i in range(n)]
            m_bf = Metrics()
            dups_bf = detect_duplicates_bruteforce(pkts, m_bf)
            m_ss = Metrics()
            dups_ss = detect_duplicates_sort_scan(pkts, m_ss)
            self.assertEqual(dups_bf, [])
            self.assertEqual(dups_ss, [])
            self.assertEqual(m_bf.comparisons, n * (n - 1) // 2)

    def test_detects_exact_duplicate_ids_with_echoes(self) -> None:
        from Case_1.task1_2_duplicates import (
            TelemetryPacket,
            detect_duplicates_bruteforce,
            detect_duplicates_sort_scan,
        )

        pkts = [TelemetryPacket(p) for p in (14, 7, 14, 3, 9, 7, 7, 22)]
        self.assertEqual(detect_duplicates_bruteforce(pkts, Metrics()), [7, 14])
        self.assertEqual(detect_duplicates_sort_scan(pkts, Metrics()), [7, 14])

    def test_crossover_threshold_identifies_n0(self) -> None:
        from Case_1.task1_2_duplicates import find_crossover_threshold

        res = find_crossover_threshold(
            sizes=[4, 8, 16, 32, 64, 128, 256, 512, 1024], trials=3
        )
        self.assertIn("crossover_n0", res)
        self.assertIn("crossover_n0_comparisons", res)
        self.assertIsNotNone(res["crossover_n0"])
        self.assertIsNotNone(res["crossover_n0_comparisons"])
        self.assertGreater(
            res["rows"][-1]["bruteforce_comparisons"],
            res["rows"][-1]["sort_scan_comparisons"],
        )


class TestTask13NFZSearch(unittest.TestCase):
    def test_empty_and_found_searches_agree(self) -> None:
        from Case_1.task1_3_nfz_search import (
            binary_search_iterative,
            binary_search_recursive,
            linear_search,
        )

        for fn in (linear_search, binary_search_iterative, binary_search_recursive):
            self.assertEqual(fn([], 99, Metrics()), -1, msg=fn.__name__)

        arr = [10, 20, 30, 40, 50, 60, 70]
        for idx, val in enumerate(arr):
            for fn in (linear_search, binary_search_iterative, binary_search_recursive):
                m = Metrics()
                self.assertEqual(fn(arr, val, m), idx, msg=f"{fn.__name__} val={val}")
                self.assertGreater(m.comparisons, 0)

        m_rec_empty = Metrics()
        self.assertEqual(binary_search_recursive([], 5, m_rec_empty), -1)
        self.assertEqual(m_rec_empty.recursive_calls, 1)
        self.assertEqual(m_rec_empty.extra["calls_without_base_case"], 0)
        self.assertTrue(m_rec_empty.extra["include_base_case_in_calls"])

    def test_worst_case_recursive_calls_and_breakeven_for_one_million(self) -> None:
        from Case_1.task1_3_nfz_search import (
            binary_search_iterative,
            binary_search_recursive,
            calculate_breakeven_queries,
        )

        arr = list(range(1_000_000))
        m_miss = Metrics()
        m_iter = Metrics()
        idx_rec = binary_search_recursive(arr, 1_000_001, m_miss)
        idx_iter = binary_search_iterative(arr, 1_000_001, m_iter)
        self.assertEqual(idx_rec, -1)
        self.assertEqual(idx_iter, -1)
        self.assertEqual(m_miss.recursive_calls, 21)
        self.assertEqual(m_miss.extra["calls_without_base_case"], 20)
        self.assertTrue(m_miss.extra["include_base_case_in_calls"])
        self.assertEqual(m_miss.comparisons, 20)
        self.assertEqual(m_iter.comparisons, 20)

        be = calculate_breakeven_queries(1_000_000)
        self.assertEqual(be["worst_case_calls_with_base_case"], 21)
        self.assertEqual(be["worst_case_calls_without_base_case"], 20)
        self.assertEqual(be["breakeven_q_avg_case"], 40)
        self.assertEqual(be["breakeven_q_worst_case"], 20)


class TestTask14MergeUpdates(unittest.TestCase):
    def test_all_strategies_agree_on_empty_and_normal_inputs(self) -> None:
        from Case_1.task1_4_merge_updates import (
            merge_append_resort,
            merge_binary_insert_shift,
            merge_two_pointer,
        )

        cases = [
            ([], []),
            ([], [1, 5, 9]),
            ([2, 4, 6], []),
            ([1, 4, 7, 10], [2, 4, 8, 12]),
        ]
        for master, batch in cases:
            expected = sorted(master + batch)
            for fn in (
                merge_append_resort,
                merge_two_pointer,
                merge_binary_insert_shift,
            ):
                self.assertEqual(fn(master, batch, Metrics()), expected, msg=fn.__name__)

    def test_two_pointer_hits_exact_min_and_max_comparison_bounds(self) -> None:
        from Case_1.task1_4_merge_updates import merge_two_pointer

        # Disjoint: all elements of master precede batch -> exact min = min(n, m) = 4
        m_min = Metrics()
        out_min = merge_two_pointer([1, 2, 3, 4], [10, 20, 30, 40, 50, 60], m_min)
        self.assertEqual(out_min, [1, 2, 3, 4, 10, 20, 30, 40, 50, 60])
        self.assertEqual(m_min.comparisons, 4)

        # Maximally interleaved up to final element -> exact max = n + m - 1 = 9
        m_max = Metrics()
        out_max = merge_two_pointer([1, 3, 5, 7, 9], [2, 4, 6, 8, 10], m_max)
        self.assertEqual(out_max, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
        self.assertEqual(m_max.comparisons, 9)

    def test_binary_insert_shift_counts_exact_element_shifts(self) -> None:
        from Case_1.task1_4_merge_updates import merge_binary_insert_shift

        m_shift = Metrics()
        out = merge_binary_insert_shift([10, 20, 30, 40], [1, 2], m_shift)
        self.assertEqual(out, [1, 2, 10, 20, 30, 40])
        self.assertEqual(m_shift.shifts, 8)
        self.assertGreater(m_shift.comparisons, 0)


if __name__ == "__main__":
    unittest.main()
