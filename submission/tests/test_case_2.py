"""TDD test suite for Case 2: Payload & Battery Allocation."""

import unittest

from Case_2.task2_1_fractional_knapsack import (
    CargoItem,
    counterexamples_task2_1,
    fractional_knapsack_by_lowest_weight,
    fractional_knapsack_by_ratio,
    fractional_knapsack_by_value,
)
from harness.metrics import Metrics


class TestTask21FractionalKnapsack(unittest.TestCase):
    def test_validation_and_empty_or_zero_capacity(self) -> None:
        with self.assertRaises(ValueError):
            CargoItem("BadWeight", weight=0.0, value=10.0)
        with self.assertRaises(ValueError):
            CargoItem("BadValue", weight=5.0, value=-1.0)
        with self.assertRaises(ValueError):
            fractional_knapsack_by_ratio([CargoItem("A", 10, 20)], capacity=-1.0)

        res_empty = fractional_knapsack_by_ratio([], capacity=50.0, metrics=Metrics())
        self.assertEqual(res_empty.total_value, 0.0)
        self.assertEqual(res_empty.total_weight, 0.0)

        res_zero = fractional_knapsack_by_ratio(
            [CargoItem("A", 10, 20)], capacity=0.0, metrics=Metrics()
        )
        self.assertEqual(res_zero.total_value, 0.0)

    def test_excess_capacity_takes_all_items_without_division(self) -> None:
        items = [CargoItem("Fuel", 15.0, 45.0), CargoItem("Grain", 20.0, 40.0)]
        res = fractional_knapsack_by_ratio(items, capacity=100.0, metrics=Metrics())
        self.assertAlmostEqual(res.total_weight, 35.0)
        self.assertAlmostEqual(res.total_value, 85.0)
        self.assertTrue(all(entry.fraction == 1.0 for entry in res.selections))

    def test_counterexamples_prove_by_value_and_lowest_weight_fail(self) -> None:
        ce = counterexamples_task2_1()
        by_val_ce = ce["highest_value_fails"]
        items_v = [CargoItem(**d) for d in by_val_ce["items"]]
        opt_v = fractional_knapsack_by_ratio(items_v, by_val_ce["capacity"]).total_value
        bad_v = fractional_knapsack_by_value(items_v, by_val_ce["capacity"]).total_value
        self.assertAlmostEqual(opt_v, 180.0)
        self.assertAlmostEqual(bad_v, 100.0)

        low_w_ce = ce["lowest_weight_fails"]
        items_w = [CargoItem(**d) for d in low_w_ce["items"]]
        opt_w = fractional_knapsack_by_ratio(items_w, low_w_ce["capacity"]).total_value
        bad_w = fractional_knapsack_by_lowest_weight(items_w, low_w_ce["capacity"]).total_value
        self.assertAlmostEqual(opt_w, 200.0)
        self.assertAlmostEqual(bad_w, 170.0)


class TestTask22HybridCargo(unittest.TestCase):
    def test_naive_and_optimized_match_across_edge_and_mixed_cases(self) -> None:
        from Case_2.task2_2_hybrid_cargo import solve_hybrid_naive, solve_hybrid_optimized

        indiv = [
            CargoItem("Defib", 60, 180, divisible=False),
            CargoItem("VacA", 50, 140, divisible=False),
            CargoItem("VacB", 50, 140, divisible=False),
        ]
        divis = [
            CargoItem("Saline", 30, 60, divisible=True),
            CargoItem("Gel", 40, 40, divisible=True),
        ]

        cases = [
            ([], divis, 50.0),
            (indiv, [], 100.0),
            (indiv, divis, 500.0),
            (indiv, divis, 100.0),
            (indiv, divis, 0.0),
        ]
        for cr, dv, cap in cases:
            m1, m2 = Metrics(), Metrics()
            r1 = solve_hybrid_naive(cr, dv, cap, m1)
            r2 = solve_hybrid_optimized(cr, dv, cap, m2)
            self.assertAlmostEqual(r1.total_value, r2.total_value, places=6)
            self.assertAlmostEqual(r1.total_weight, r2.total_weight, places=6)

        big_div = [CargoItem(f"D{i}", 5.0, float(10 + (i % 15)), True) for i in range(120)]
        m_n, m_o = Metrics(), Metrics()
        res_n = solve_hybrid_naive(indiv, big_div, 100.0, m_n)
        res_o = solve_hybrid_optimized(indiv, big_div, 100.0, m_o)
        self.assertAlmostEqual(res_n.total_value, res_o.total_value, places=6)
        self.assertLess(m_o.work_ops + m_o.comparisons, m_n.work_ops + m_n.comparisons)

    def test_k35_fallback_runs_fast_and_k20_m1e5_estimate_shows_speedup(self) -> None:
        from Case_2.task2_2_hybrid_cargo import (
            estimate_hybrid_k20_m1e5,
            solve_hybrid_heuristic_fallback,
        )

        crates_35 = [
            CargoItem(f"C{i}", float(10 + (i % 9)), float(20 + i), False) for i in range(35)
        ]
        divis = [CargoItem("Bulk", 50.0, 75.0, True)]
        m = Metrics()
        res = solve_hybrid_heuristic_fallback(crates_35, divis, capacity=120.0, metrics=m)
        self.assertLessEqual(res.total_weight, 120.0 + 1e-9)
        self.assertGreater(res.total_value, 0.0)

        est = estimate_hybrid_k20_m1e5()
        self.assertGreater(est["naive_scan_ops"], est["optimized_ops"] * 1000)
        self.assertGreater(est["naive_resort_ops"], est["naive_scan_ops"])


class TestTask23AndHandTrace(unittest.TestCase):
    def test_3_item_counterexample_and_dp_matches_exhaustive(self) -> None:
        from Case_2.task2_3_01_stress_test import (
            counterexample_3_item_01,
            knapsack_01_dp,
            knapsack_01_exhaustive,
            knapsack_01_ratio_greedy,
            run_01_stress_test,
        )

        ce = counterexample_3_item_01()
        items = [CargoItem(**d) for d in ce["items"]]
        cap = ce["capacity"]
        greedy = knapsack_01_ratio_greedy(items, cap)
        exh = knapsack_01_exhaustive(items, cap)
        dp = knapsack_01_dp(items, int(cap))
        self.assertAlmostEqual(greedy.total_value, 160.0)
        self.assertAlmostEqual(exh.total_value, 220.0)
        self.assertAlmostEqual(dp.total_value, 220.0)

        stats = run_01_stress_test(num_instances=100, n=12, seed=201)
        self.assertEqual(stats["num_instances"], 100)
        self.assertTrue(stats["dp_matches_exhaustive_all"])
        self.assertGreater(stats["max_optimality_gap_pct"], 0.0)
        self.assertLessEqual(stats["greedy_exact_optimal_pct"], 100.0)

        with self.assertRaises(ValueError):
            knapsack_01_dp([CargoItem("FloatItem", 2.5, 10.0, False)], 10)
        self.assertEqual(knapsack_01_dp(items, 0).total_value, 0.0)
        self.assertEqual(knapsack_01_dp([], 50).total_value, 0.0)

    def test_official_md_hand_trace_exact_numbers(self) -> None:
        from Case_2.hand_trace_instance import solve_official_hand_trace

        res = solve_official_hand_trace()
        self.assertEqual(res["capacity_kg"], 100.0)
        self.assertAlmostEqual(res["greedy_value"], 250.0)
        self.assertAlmostEqual(res["hybrid_optimal_value"], 280.0)
        self.assertAlmostEqual(res["fractional_upper_bound_value"], 292.0)
        self.assertAlmostEqual(res["gap_hybrid_minus_greedy"], 30.0)
        self.assertAlmostEqual(res["gap_fractional_minus_hybrid"], 12.0)


class TestTask24DualDrone(unittest.TestCase):
    def test_failing_instance_and_upper_bound_invariant(self) -> None:
        from Case_2.task2_4_dual_drone import (
            dual_drone_exhaustive,
            dual_drone_failing_instance,
            dual_drone_sequential_greedy,
            dual_drone_upper_bound,
        )

        inst = dual_drone_failing_instance()
        items = [CargoItem(**d) for d in inst["items"]]
        w1, w2 = inst["w1"], inst["w2"]

        greedy = dual_drone_sequential_greedy(items, w1, w2, Metrics())
        m_exh = Metrics()
        exact = dual_drone_exhaustive(items, w1, w2, m_exh)
        ub = dual_drone_upper_bound(items, w1, w2, Metrics())

        self.assertAlmostEqual(greedy.total_value, 30.0)
        self.assertAlmostEqual(exact.total_value, 33.0)
        self.assertAlmostEqual(ub, 36.5)
        self.assertGreater(exact.total_value, greedy.total_value)
        self.assertLessEqual(exact.total_value, ub + 1e-9)
        self.assertEqual(m_exh.work_ops, 3 ** len(items))

    def test_empty_and_random_instances_respect_bounds(self) -> None:
        from Case_2.task2_4_dual_drone import (
            dual_drone_exhaustive,
            dual_drone_sequential_greedy,
            run_case2_4_benchmarks,
        )

        self.assertEqual(dual_drone_sequential_greedy([], 10, 10).total_value, 0.0)
        self.assertEqual(dual_drone_exhaustive([], 10, 10).total_value, 0.0)

        bench = run_case2_4_benchmarks(quick=True)
        for row in bench["random_trials"]:
            self.assertLessEqual(row["greedy_value"], row["exact_3n_value"] + 1e-9)
            self.assertLessEqual(row["exact_3n_value"], row["upper_bound_value"] + 1e-9)


if __name__ == "__main__":
    unittest.main()
