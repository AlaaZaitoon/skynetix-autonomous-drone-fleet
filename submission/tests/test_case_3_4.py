"""TDD test suite for Case 3 (Hangar Combinatorics) and Case 4 (Code Audit)."""

import unittest

from Case_3.task3_1_battery_hanoi import hanoi_battery_moves, transfer_time_table
from Case_3.task3_2_wear_cost import (
    closed_form_wear_cost,
    simulate_battery_wear,
    verify_wear_table,
)
from harness.metrics import Metrics


class TestTask31And32HanoiWear(unittest.TestCase):
    def test_hanoi_validation_and_exact_move_count_and_transfer_times(self) -> None:
        with self.assertRaises(ValueError):
            hanoi_battery_moves(-1)
        with self.assertRaises(ValueError):
            hanoi_battery_moves(21)
        self.assertEqual(hanoi_battery_moves(0, metrics=Metrics()), [])

        m = Metrics()
        moves = hanoi_battery_moves(4, metrics=m)
        self.assertEqual(len(moves), 15)
        self.assertEqual(m.work_ops, 15)
        self.assertEqual(m.recursive_calls, 15)

        # Verify no heavier module is ever placed atop a lighter module.
        bays = {"A": [4, 3, 2, 1], "B": [], "C": []}
        for mod_id, src, dst in moves:
            moved = bays[src].pop()
            self.assertEqual(moved, mod_id)
            if bays[dst]:
                self.assertLess(moved, bays[dst][-1])
            bays[dst].append(moved)
        self.assertEqual(bays["C"], [4, 3, 2, 1])

        table = transfer_time_table((5, 10, 20), seconds_per_move=45.0)
        self.assertEqual([r["moves"] for r in table], [31, 1023, 1_048_575])
        self.assertAlmostEqual(table[0]["minutes"], 23.25)

    def test_wear_cost_matches_closed_form_1_to_10_and_identifies_max_tie(self) -> None:
        rows = verify_wear_table(10)
        self.assertEqual(len(rows), 10)
        for row in rows:
            self.assertEqual(row["simulated_cost"], row["closed_form_cost"])
            self.assertEqual(row["simulated_cost"], closed_form_wear_cost(row["n"]))

        sim_1 = simulate_battery_wear(1)
        self.assertEqual(sim_1["max_wear_modules"], [1])
        sim_5 = simulate_battery_wear(5)
        self.assertEqual(sim_5["max_wear_modules"], [1, 2])
        self.assertEqual(sim_5["max_wear_cost"], 16)


class TestTask33And34Combinatorics(unittest.TestCase):
    def test_waypoint_hops_n6_tree_bounds_and_dp_parity(self) -> None:
        from Case_3.task3_3_waypoint_hops import (
            build_recursion_tree,
            waypoint_hops_dp,
            waypoint_hops_recursive,
        )

        with self.assertRaises(ValueError):
            waypoint_hops_recursive(0)
        with self.assertRaises(ValueError):
            waypoint_hops_dp(0)

        m_rec = Metrics()
        val_rec = waypoint_hops_recursive(6, m_rec)
        m_dp = Metrics()
        val_dp = waypoint_hops_dp(6, m_dp)
        self.assertEqual(val_rec, 13)
        self.assertEqual(val_dp, 13)
        self.assertEqual(m_rec.recursive_calls, 15)

        tree = build_recursion_tree(6)
        self.assertEqual(tree["total_calls"], 15)
        self.assertEqual(tree["subproblem_counts"], {6: 1, 5: 1, 4: 2, 3: 3, 2: 5, 1: 3})

        for k in range(1, 16):
            self.assertEqual(waypoint_hops_recursive(k), waypoint_hops_dp(k))

        for k in range(3, 16):
            m_b = Metrics()
            waypoint_hops_recursive(k, m_b)
            self.assertGreaterEqual(m_b.recursive_calls, 2 ** (k / 2.0))
            self.assertLessEqual(m_b.recursive_calls, 2 ** k)

    def test_minmax_exact_comparison_counts_and_non_power_of_two(self) -> None:
        from Case_3.task3_4_minmax_sensors import minmax_divide_conquer, minmax_sequential

        with self.assertRaises(ValueError):
            minmax_sequential([])
        with self.assertRaises(ValueError):
            minmax_divide_conquer([])

        m_one_a, m_one_b = Metrics(), Metrics()
        self.assertEqual(minmax_sequential([42.0], m_one_a), (42.0, 42.0))
        self.assertEqual(minmax_divide_conquer([42.0], m_one_b), (42.0, 42.0))
        self.assertEqual(m_one_a.comparisons, 0)
        self.assertEqual(m_one_b.comparisons, 0)

        for odd_n in (2, 3, 5, 7, 13):
            arr = [float((i * 19) % 41 - 15) for i in range(odd_n)]
            self.assertEqual(minmax_sequential(arr, Metrics()), (min(arr), max(arr)))
            self.assertEqual(minmax_divide_conquer(arr, Metrics()), (min(arr), max(arr)))

        for n, exp_seq, exp_dc in ((8, 14, 10), (16, 30, 22), (1024, 2046, 1534)):
            data = [float((i * 37) % 500 - 200) for i in range(n)]
            m_a, m_b = Metrics(), Metrics()
            res_a = minmax_sequential(data, m_a)
            res_b = minmax_divide_conquer(data, m_b)
            self.assertEqual(res_a, (min(data), max(data)))
            self.assertEqual(res_b, (min(data), max(data)))
            self.assertEqual(m_a.comparisons, exp_seq)
            self.assertEqual(m_b.comparisons, exp_dc)


class TestCase4CodeAudit(unittest.TestCase):
    def test_f1_to_f9_work_counts_and_defects(self) -> None:
        from Case_4.task4_1_audit import (
            FRAGMENT_SPECS,
            DefectTriggeredError,
            run_f1,
            run_f2,
            run_f3,
            run_f4,
            run_f5,
            run_f6,
            run_f7,
            run_f8,
            run_f9,
        )

        self.assertEqual(sorted(FRAGMENT_SPECS.keys()), [f"F{i}" for i in range(1, 10)])
        m1 = Metrics(); run_f1(10, m1); self.assertEqual(m1.work_ops, 55)
        m2 = Metrics(); run_f2(16, m2); self.assertEqual(m2.work_ops, 31)
        m3 = Metrics(); run_f3(8, m3); self.assertEqual(m3.work_ops, 32)
        m4 = Metrics(); run_f4(8, m4); self.assertEqual(m4.work_ops, 24)
        m5 = Metrics(); self.assertEqual(run_f5(5, m5), 0); self.assertEqual(m5.recursive_calls, 63)
        m6 = Metrics(); run_f6(9, m6); self.assertEqual(m6.work_ops, 90)
        m9 = Metrics(); run_f9(10, m9); self.assertEqual(m9.work_ops, 110)

        with self.assertRaises(DefectTriggeredError):
            run_f7(1, Metrics())
        with self.assertRaises(DefectTriggeredError):
            run_f8(0, Metrics())
        with self.assertRaises(DefectTriggeredError):
            run_f8(2, Metrics())
        with self.assertRaises(DefectTriggeredError):
            run_f5(-1, Metrics())

        for fn in (run_f1, run_f2, run_f3, run_f4, run_f5, run_f6, run_f7, run_f9):
            fn(0, Metrics())

    def test_patches_and_optimizations_agree_and_respect_timeout(self) -> None:
        from Case_4.task4_2_patched import f5_hardened, f7_patched, f8_patched
        from Case_4.task4_3_optimized import (
            f5_general_power2_log,
            f5_optimized_o1,
            f8_optimized_dp,
            f8_optimized_matrix,
            run_case4_3_benchmarks,
        )

        m7 = Metrics()
        self.assertGreater(f7_patched(8, m7), 0)
        self.assertEqual(m7.work_ops, 32)

        for n in range(0, 15):
            self.assertEqual(f5_optimized_o1(n), f5_hardened(n))
            self.assertEqual(f5_general_power2_log(n, base=1), 1 << n)
            expected_k = f8_patched(n)
            self.assertEqual(f8_optimized_dp(n), expected_k)
            self.assertEqual(f8_optimized_matrix(n), expected_k)

        bench_4_3 = run_case4_3_benchmarks(quick=True)
        f5_n40 = [r for r in bench_4_3["f5_comparison"] if r["n"] == 40][0]
        self.assertEqual(f5_n40["naive_status"], "TIMEOUT")
        self.assertGreater(f5_n40["extrapolated_naive_seconds"], 100.0)


if __name__ == "__main__":
    unittest.main()
