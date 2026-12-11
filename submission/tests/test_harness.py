import unittest

from harness.metrics import Metrics, measure_call


class TestHarnessMetrics(unittest.TestCase):
    def test_metrics_defaults_and_reset(self) -> None:
        m = Metrics(
            comparisons=5,
            swaps=2,
            shifts=3,
            recursive_calls=4,
            work_ops=6,
            extra={"k": 1},
        )
        as_dict = m.to_dict()
        self.assertEqual(as_dict["comparisons"], 5)
        self.assertEqual(as_dict["swaps"], 2)
        self.assertEqual(as_dict["shifts"], 3)
        self.assertEqual(as_dict["recursive_calls"], 4)
        self.assertEqual(as_dict["work_ops"], 6)
        self.assertEqual(as_dict["extra"]["k"], 1)

        m.reset()
        self.assertEqual(m.comparisons, 0)
        self.assertEqual(m.swaps, 0)
        self.assertEqual(m.shifts, 0)
        self.assertEqual(m.recursive_calls, 0)
        self.assertEqual(m.work_ops, 0)
        self.assertEqual(m.elapsed_ms, 0.0)
        self.assertEqual(m.extra, {})

    def test_measure_call_populates_elapsed_ms_and_preserves_result(self) -> None:
        def sample(x: int, metrics: Metrics | None = None) -> int:
            m = metrics if metrics is not None else Metrics()
            m.comparisons += 3
            return x * 2

        result, m = measure_call(sample, 21)
        self.assertEqual(result, 42)
        self.assertEqual(m.comparisons, 3)
        self.assertGreaterEqual(m.elapsed_ms, 0.0)

    def test_runner_cli_exports_valid_all_cases_json(self) -> None:
        import json
        import tempfile
        from pathlib import Path
        from harness.runner import main

        with tempfile.TemporaryDirectory() as tmpdir:
            out_path = Path(tmpdir) / "benchmarks.json"
            exit_code = main(["--quick", "--out", str(out_path)])
            self.assertEqual(exit_code, 0)
            data = json.loads(out_path.read_text(encoding="utf-8"))
            for key in ("case_1", "case_2", "case_3", "case_4"):
                self.assertIn(key, data)
            self.assertIn("nearly_sorted_k_sweep", data["case_1"]["task_1_1"])
            self.assertAlmostEqual(data["case_2"]["hand_trace"]["hybrid_optimal_value"], 280.0)
            self.assertEqual(data["case_3"]["task_3_3"]["recursion_tree_n6"]["total_calls"], 15)
            self.assertIn("F9", data["case_4"]["task_4_1"]["specs"])


if __name__ == "__main__":
    unittest.main()
