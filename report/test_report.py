"""Validation suite for the printable SkyNetix Technical Report."""

from __future__ import annotations

import json
import re
import unittest
from pathlib import Path

REPORT_DIR = Path(__file__).resolve().parent
ROOT_DIR = REPORT_DIR.parent
BENCHMARKS_PATH = ROOT_DIR / "submission" / "output" / "benchmarks.json"
HTML_PATH = REPORT_DIR / "SkyNetix_Technical_Report.html"
ASSETS_DIR = REPORT_DIR / "assets"

EXPECTED_SVGS = (
    "fig1_1_ksweep.svg",
    "fig1_2_crossover.svg",
    "fig1_3_breakeven.svg",
    "fig2_2_hybrid_scaling.svg",
    "fig2_3_knapsack_gap.svg",
    "fig3_2_module_wear.svg",
    "fig3_3_recursion_tree.svg",
    "fig3_3_hops_speedup.svg",
    "fig4_3_optimization_collapse.svg",
)


class TechnicalReportValidationTests(unittest.TestCase):
    """Ensure offline print readiness, SVG validity, and benchmarks.json parity."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.benchmarks = json.loads(BENCHMARKS_PATH.read_text(encoding="utf-8"))

    def test_report_html_and_svg_assets_exist(self) -> None:
        self.assertTrue(HTML_PATH.is_file(), f"Missing generated HTML: {HTML_PATH}")
        html = HTML_PATH.read_text(encoding="utf-8")
        self.assertGreater(len(html), 25_000, "Generated HTML report appears truncated")

        for name in EXPECTED_SVGS:
            svg_path = ASSETS_DIR / name
            self.assertTrue(svg_path.is_file(), f"Missing standalone SVG asset: {svg_path}")
            svg_text = svg_path.read_text(encoding="utf-8")
            self.assertIn("<svg", svg_text)
            self.assertIn("</svg>", svg_text)

    def test_offline_self_contained_and_print_safe(self) -> None:
        html = HTML_PATH.read_text(encoding="utf-8")
        # Zero external CDN runtime dependencies
        self.assertIsNone(re.search(r'<script[^>]+src=["\']https?://', html, re.I))
        self.assertIsNone(re.search(r'<link[^>]+href=["\']https?://', html, re.I))
        self.assertIsNone(re.search(r"@import\s+url\(", html, re.I))
        self.assertNotIn("{{", html)
        self.assertIn("@media print", html)
        self.assertIn("white-space: pre-wrap", html)
        self.assertIn("<!-- EDIT TEAM METADATA", html)

    def test_unique_inline_svg_ids_and_chart_count(self) -> None:
        html = HTML_PATH.read_text(encoding="utf-8")
        svg_count = len(re.findall(r"<svg\b", html))
        self.assertGreaterEqual(svg_count, 9, f"Expected >= 9 inline SVGs, got {svg_count}")
        ids = re.findall(r'\bid="([^"]+)"', html)
        self.assertEqual(
            len(ids),
            len(set(ids)),
            "Duplicate HTML/SVG element IDs detected; inline SVG <defs> IDs must be unique",
        )

    def test_verbatim_parity_with_benchmarks_json(self) -> None:
        html = HTML_PATH.read_text(encoding="utf-8")
        c1 = self.benchmarks["case_1"]
        c2 = self.benchmarks["case_2"]
        c3 = self.benchmarks["case_3"]
        c4 = self.benchmarks["case_4"]

        expected_tokens = [
            str(c1["task_1_2"]["crossover_n0"]),  # 48
            str(c1["task_1_3"]["theoretical_1e6"]["worst_case_calls_with_base_case"]),  # 21
            str(c1["task_1_3"]["theoretical_1e6"]["worst_case_calls_without_base_case"]),  # 20
            "250.0",
            "280.0",
            "292.0",
            f"{c2['task_2_3']['stress_test_n12']['greedy_exact_optimal_pct']}%",  # 52.5%
            "47.5%",
            f"{c3['task_3_1']['transfer_time_45s'][-1]['days']:.2f}",  # 546.13
            "204,668,309",
            f"{c4['task_4_3']['f5_comparison'][-1]['extrapolated_naive_hours']}",  # 54.21
            "331,160,281",
            "Exact Comparison Counts (Small Inputs N = 5 and N = 10)",
            "[[1, 1], [1, 0]]^n",
            "F1",
            "F7",
            "F8",
            "F9",
        ]
        for token in expected_tokens:
            self.assertIn(token, html, f"Expected verified benchmark token '{token}' in report")


if __name__ == "__main__":
    unittest.main()
