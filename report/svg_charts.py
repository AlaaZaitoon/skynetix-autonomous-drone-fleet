"""Pure Python Stdlib vector SVG plot generator for SkyNetix Technical Report."""

from __future__ import annotations

import html
import math
from pathlib import Path
from typing import Any, Callable


def _default_fmt(val: float) -> str:
    if val >= 1_000_000:
        return f"{val / 1_000_000:.1f}M"
    if val >= 1_000:
        return f"{val / 1_000:.1f}k"
    if 0 < val < 1:
        return f"{val:.3f}".rstrip("0").rstrip(".")
    if abs(val - round(val)) < 1e-6:
        return str(int(round(val)))
    return f"{val:.2f}"


def render_line_chart(
    chart_id: str,
    title: str,
    subtitle: str,
    x_label: str,
    y_label: str,
    series: list[dict[str, Any]],
    marker: dict[str, Any] | None = None,
    width: int = 660,
    height: int = 260,
    y_fmt: Callable[[float], str] = _default_fmt,
) -> str:
    """Render an offline, print-crisp SVG line plot with unique element IDs."""
    pad_l, pad_r, pad_t, pad_b = 68, 24, 64, 38
    plot_w = width - pad_l - pad_r
    plot_h = height - pad_t - pad_b

    all_pts = [p for s in series for p in s["points"]]
    x_vals = sorted({p["x"] for p in all_pts})
    max_y = max([1e-9] + [p["y"] for p in all_pts]) * 1.12

    idx_map = {xv: idx for idx, xv in enumerate(x_vals)}

    def map_x(xv: float) -> float:
        if len(x_vals) <= 1:
            return pad_l + plot_w / 2
        idx = idx_map.get(xv)
        if idx is not None:
            return pad_l + (idx / (len(x_vals) - 1)) * plot_w
        lo, hi = x_vals[0], x_vals[-1]
        return pad_l + ((xv - lo) / max(1e-9, hi - lo)) * plot_w

    def map_y(yv: float) -> float:
        ratio = max(0.0, min(1.0, yv / max_y))
        return pad_t + plot_h - ratio * plot_h

    lines: list[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'width="100%" style="max-width:{width}px;height:auto;background:#FFFFFF;border:1px solid #CBD5E1;border-radius:8px;font-family:Segoe UI,Arial,sans-serif" '
        f'role="img" aria-label="{html.escape(title)}">',
        "<defs>",
    ]
    for s_idx, s in enumerate(series):
        gid = f"{chart_id}-grad-{s_idx}"
        col = s["color"]
        lines.append(
            f'<linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1">'
            f'<stop offset="0%" stop-color="{col}" stop-opacity="0.16"/>'
            f'<stop offset="100%" stop-color="{col}" stop-opacity="0.01"/>'
            f"</linearGradient>"
        )
    lines.append("</defs>")

    # Header & Dedicated Legend Strip (zero collision with long titles)
    lines.append(
        f'<text x="16" y="20" font-size="12" font-weight="700" fill="#0F172A">{html.escape(title)}</text>'
    )
    lines.append(
        f'<text x="16" y="34" font-size="9.8" fill="#475569">{html.escape(subtitle)}</text>'
    )

    lx = 18.0
    for s in series:
        lbl = html.escape(s["label"])
        lines.append(
            f'<circle cx="{lx + 4:.1f}" cy="49" r="4" fill="{s["color"]}"/>'
            f'<text x="{lx + 12:.1f}" y="52.5" font-size="9.8" font-weight="600" fill="#334155">{lbl}</text>'
        )
        lx += len(lbl) * 6.0 + 26.0

    # Horizontal gridlines
    for frac in (0.0, 0.25, 0.5, 0.75, 1.0):
        tv = frac * max_y
        y = map_y(tv)
        dash = "" if frac == 0.0 else ' stroke-dasharray="3 3"'
        stroke = "#94A3B8" if frac == 0.0 else "#E2E8F0"
        lines.append(
            f'<line x1="{pad_l}" y1="{y:.1f}" x2="{width - pad_r}" y2="{y:.1f}" stroke="{stroke}" stroke-width="1"{dash}/>'
        )
        lines.append(
            f'<text x="{pad_l - 8}" y="{y + 3:.1f}" text-anchor="end" font-size="9.5" fill="#475569">{html.escape(y_fmt(tv))}</text>'
        )

    # X axis ticks
    step = 1 if len(x_vals) <= 9 else 2
    for i, xv in enumerate(x_vals):
        x = map_x(xv)
        lines.append(
            f'<line x1="{x:.1f}" y1="{pad_t + plot_h}" x2="{x:.1f}" y2="{pad_t + plot_h + 4}" stroke="#94A3B8"/>'
        )
        if i % step == 0 or i == len(x_vals) - 1:
            custom_lbl = next((p.get("xLabel") for p in all_pts if p["x"] == xv and p.get("xLabel")), None)
            txt = custom_lbl or str(int(xv) if abs(xv - round(xv)) < 1e-6 else xv)
            lines.append(
                f'<text x="{x:.1f}" y="{height - 16}" text-anchor="middle" font-size="9.5" fill="#334155">{html.escape(str(txt))}</text>'
            )

    # Vertical threshold marker
    if marker is not None:
        mx = map_x(marker["xValue"])
        mcol = marker.get("color", "#059669")
        mlbl = html.escape(marker["label"])
        box_w = max(84, len(mlbl) * 6.0 + 12)
        bx = max(float(pad_l), min(float(width - pad_r - box_w), mx - box_w / 2))
        lines.append(
            f'<line x1="{mx:.1f}" y1="{pad_t}" x2="{mx:.1f}" y2="{pad_t + plot_h}" stroke="{mcol}" stroke-width="1.6" stroke-dasharray="5 3"/>'
        )
        lines.append(
            f'<rect x="{bx:.1f}" y="{pad_t + 2}" width="{box_w:.1f}" height="17" rx="4" fill="#ECFDF5" stroke="{mcol}" stroke-width="1"/>'
        )
        lines.append(
            f'<text x="{bx + box_w / 2:.1f}" y="{pad_t + 13.5}" text-anchor="middle" font-size="9.5" font-weight="700" fill="{mcol}">{mlbl}</text>'
        )

    # Polylines & data dots
    for s_idx, s in enumerate(series):
        pts = sorted(s["points"], key=lambda p: p["x"])
        coords = [(map_x(p["x"]), map_y(p["y"])) for p in pts]
        path_d = " ".join(
            f"{'M' if i == 0 else 'L'}{x:.1f},{y:.1f}" for i, (x, y) in enumerate(coords)
        )
        area_d = (
            f"{path_d} L{coords[-1][0]:.1f},{pad_t + plot_h:.1f} L{coords[0][0]:.1f},{pad_t + plot_h:.1f} Z"
            if len(coords) >= 2
            else ""
        )
        col = s["color"]
        gid = f"{chart_id}-grad-{s_idx}"
        if area_d and not s.get("dashed"):
            lines.append(f'<path d="{area_d}" fill="url(#{gid})"/>')
        dash_attr = ' stroke-dasharray="6 4"' if s.get("dashed") else ""
        lines.append(
            f'<path d="{path_d}" fill="none" stroke="{col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"{dash_attr}/>'
        )
        for p, (px, py) in zip(pts, coords):
            lines.append(
                f'<circle cx="{px:.1f}" cy="{py:.1f}" r="3.4" fill="#FFFFFF" stroke="{col}" stroke-width="1.8">'
                f"<title>{html.escape(s['label'])} ({x_label}={p['x']}): {html.escape(y_fmt(p['y']))} {html.escape(y_label)}</title>"
                f"</circle>"
            )

    lines.append(
        f'<text x="{pad_l + 6}" y="{pad_t + 11}" font-size="9" font-weight="700" fill="#64748B">{html.escape(y_label.upper())}</text>'
    )
    lines.append(
        f'<text x="{pad_l + plot_w / 2:.1f}" y="{height - 3}" text-anchor="middle" font-size="9" font-weight="600" fill="#64748B">{html.escape(x_label)}</text>'
    )
    lines.append("</svg>")
    return "\n".join(lines)


def render_bar_chart(
    chart_id: str,
    title: str,
    subtitle: str,
    y_label: str,
    bars: list[dict[str, Any]],
    primary_label: str = "Primary",
    secondary_label: str | None = None,
    primary_color: str = "#0284C7",
    secondary_color: str = "#059669",
    highlight_color: str = "#D97706",
    width: int = 660,
    height: int = 245,
    y_fmt: Callable[[float], str] = _default_fmt,
) -> str:
    """Render an editorial single or grouped bar chart for print."""
    del chart_id
    pad_l, pad_r, pad_t, pad_b = 72, 22, 64, 36
    plot_w = width - pad_l - pad_r
    plot_h = height - pad_t - pad_b
    has_sec = secondary_label is not None and any("secondary" in b for b in bars)

    max_y = max(
        [1e-6]
        + [b["value"] for b in bars]
        + ([b.get("secondary", 0.0) for b in bars] if has_sec else [])
    ) * 1.15
    group_w = plot_w / max(1, len(bars))

    lines: list[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'width="100%" style="max-width:{width}px;height:auto;background:#FFFFFF;border:1px solid #CBD5E1;border-radius:8px;font-family:Segoe UI,Arial,sans-serif" '
        f'role="img" aria-label="{html.escape(title)}">',
        f'<text x="16" y="20" font-size="12" font-weight="700" fill="#0F172A">{html.escape(title)}</text>',
        f'<text x="16" y="34" font-size="9.8" fill="#475569">{html.escape(subtitle)}</text>',
    ]

    if has_sec and secondary_label:
        bx1 = 16.0
        bx2 = bx1 + len(primary_label) * 6.0 + 28.0
        lines.append(
            f'<rect x="{bx1:.1f}" y="44" width="9" height="9" rx="2" fill="{primary_color}"/>'
            f'<text x="{bx1 + 13:.1f}" y="52" font-size="9.8" font-weight="600" fill="#334155">{html.escape(primary_label)}</text>'
            f'<rect x="{bx2:.1f}" y="44" width="9" height="9" rx="2" fill="{secondary_color}"/>'
            f'<text x="{bx2 + 13:.1f}" y="52" font-size="9.8" font-weight="600" fill="#334155">{html.escape(secondary_label)}</text>'
        )

    for frac in (0.0, 0.5, 1.0):
        tv = frac * max_y
        y = pad_t + plot_h - frac * plot_h
        dash = "" if frac == 0.0 else ' stroke-dasharray="3 3"'
        stroke = "#94A3B8" if frac == 0.0 else "#E2E8F0"
        lines.append(
            f'<line x1="{pad_l}" y1="{y:.1f}" x2="{width - pad_r}" y2="{y:.1f}" stroke="{stroke}"{dash}/>'
        )
        lines.append(
            f'<text x="{pad_l - 8}" y="{y + 3:.1f}" text-anchor="end" font-size="9.5" fill="#475569">{html.escape(y_fmt(tv))}</text>'
        )

    for idx, b in enumerate(bars):
        gx = pad_l + idx * group_w
        bw = max(16.0, min(42.0, group_w * (0.34 if has_sec else 0.52)))
        gap = 4.0 if has_sec else 0.0
        total_bw = bw * (2 if has_sec else 1) + gap
        sx = gx + (group_w - total_bw) / 2

        h1 = max(2.0, (b["value"] / max_y) * plot_h)
        y1 = pad_t + plot_h - h1
        fill1 = highlight_color if b.get("highlight") else primary_color
        lines.append(
            f'<rect x="{sx:.1f}" y="{y1:.1f}" width="{bw:.1f}" height="{h1:.1f}" rx="3" fill="{fill1}" fill-opacity="0.9"/>'
        )
        tag1 = b.get("tag") or y_fmt(b["value"])
        lines.append(
            f'<text x="{sx + bw / 2:.1f}" y="{y1 - 4:.1f}" text-anchor="middle" font-size="9" font-weight="700" fill="{fill1}">{html.escape(str(tag1))}</text>'
        )

        if has_sec and "secondary" in b:
            sv = b["secondary"]
            h2 = max(2.0, (sv / max_y) * plot_h)
            y2 = pad_t + plot_h - h2
            lines.append(
                f'<rect x="{sx + bw + gap:.1f}" y="{y2:.1f}" width="{bw:.1f}" height="{h2:.1f}" rx="3" fill="{secondary_color}" fill-opacity="0.9"/>'
            )
            tag2 = b.get("secondary_tag") or y_fmt(sv)
            lines.append(
                f'<text x="{sx + bw + gap + bw / 2:.1f}" y="{y2 - 4:.1f}" text-anchor="middle" font-size="9" font-weight="700" fill="{secondary_color}">{html.escape(str(tag2))}</text>'
            )

        lines.append(
            f'<text x="{gx + group_w / 2:.1f}" y="{height - 12}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#334155">{html.escape(b["label"])}</text>'
        )

    lines.append(
        f'<text x="12" y="{pad_t + plot_h / 2:.1f}" font-size="9" font-weight="700" fill="#64748B" transform="rotate(-90 12 {pad_t + plot_h / 2:.1f})" text-anchor="middle">{html.escape(y_label)}</text>'
    )
    lines.append("</svg>")
    return "\n".join(lines)


def render_recursion_tree_n6(tree_root: dict[str, Any], width: int = 660, height: int = 285) -> str:
    """Render the complete n=6 recursion tree (15 nodes) highlighting overlapping subproblems."""
    nodes: list[dict[str, Any]] = []
    edges: list[tuple[dict[str, Any], dict[str, Any]]] = []
    arg_counts: dict[int, int] = {}

    def walk(node: dict[str, Any], depth: int, x_min: float, x_max: float, parent: dict[str, Any] | None) -> None:
        arg_n = int(node["n"])
        arg_counts[arg_n] = arg_counts.get(arg_n, 0) + 1
        cx = ((x_min + x_max) / 2) * width
        cy = 58 + depth * 46
        rec = {"n": arg_n, "value": node["value"], "cx": cx, "cy": cy, "count": arg_counts[arg_n]}
        nodes.append(rec)
        if parent is not None:
            edges.append((parent, rec))
        children = node.get("children", [])
        if len(children) == 2:
            split = x_min + (x_max - x_min) * 0.60
            walk(children[0], depth + 1, x_min, split, rec)
            walk(children[1], depth + 1, split, x_max, rec)

    walk(tree_root, 0, 0.04, 0.96, None)

    lines: list[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'width="100%" style="max-width:{width}px;height:auto;background:#FFFFFF;border:1px solid #CBD5E1;border-radius:8px;font-family:Segoe UI,Arial,sans-serif" '
        f'role="img" aria-label="Task 3.3 Full Recursion Tree for n=6">',
        '<text x="16" y="21" font-size="12.5" font-weight="700" fill="#0F172A">Figure 3.3A: Recursion Call Tree for R(6) = 13 (15 Total Calls)</text>',
        '<text x="16" y="36" font-size="10" fill="#475569">Amber nodes show repeated subproblems: R(3) called 3x, R(2) 5x, R(4) 2x.</text>',
        '<circle cx="485" cy="18" r="5" fill="#EFF6FF" stroke="#0284C7" stroke-width="1.5"/>',
        '<text x="495" y="21.5" font-size="9.5" fill="#334155">1st Call</text>',
        '<circle cx="560" cy="18" r="5" fill="#FEF3C7" stroke="#D97706" stroke-width="1.5"/>',
        '<text x="570" y="21.5" font-size="9.5" fill="#334155">Recomputed</text>',
    ]

    for p, c in edges:
        col = "#D97706" if c["count"] > 1 else "#94A3B8"
        lines.append(
            f'<line x1="{p["cx"]:.1f}" y1="{p["cy"]:.1f}" x2="{c["cx"]:.1f}" y2="{c["cy"]:.1f}" stroke="{col}" stroke-width="1.5"/>'
        )

    for nd in nodes:
        repeat = nd["count"] > 1
        fill = "#FEF3C7" if repeat else "#EFF6FF"
        stroke = "#D97706" if repeat else "#0284C7"
        txt_col = "#92400E" if repeat else "#0C4A6E"
        lines.append(
            f'<circle cx="{nd["cx"]:.1f}" cy="{nd["cy"]:.1f}" r="15.5" fill="{fill}" stroke="{stroke}" stroke-width="1.7"/>'
        )
        lines.append(
            f'<text x="{nd["cx"]:.1f}" y="{nd["cy"] + 3.5:.1f}" text-anchor="middle" font-size="9.5" font-weight="700" fill="{txt_col}">R({nd["n"]})</text>'
        )

    lines.append("</svg>")
    return "\n".join(lines)


def generate_all_svgs(benchmarks: dict[str, Any], assets_dir: Path) -> dict[str, str]:
    """Generate and persist all 9 SVG figures, returning filename -> SVG string."""
    assets_dir.mkdir(parents=True, exist_ok=True)
    c1 = benchmarks["case_1"]
    c2 = benchmarks["case_2"]
    c3 = benchmarks["case_3"]
    c4 = benchmarks["case_4"]

    # 1. Task 1.1 k-sweep
    ksweep = c1["task_1_1"]["nearly_sorted_k_sweep"]
    by_alg: dict[str, list[dict[str, Any]]] = {}
    for row in ksweep:
        by_alg.setdefault(row["algorithm"], []).append(
            {"x": row["k_displaced"], "xLabel": f"k={row['k_displaced']}", "y": row["comparisons"]}
        )
    fig1_1 = render_line_chart(
        "fig1_1",
        "Figure 1.1: Nearly-Sorted Input Sweep (n = 100)",
        "Adaptive Hybrid matches Insertion at low k and switches to Merge when unsorted",
        "Displaced Elements (k)",
        "Comparisons",
        [
            {"label": "Insertion", "color": "#D97706", "points": by_alg.get("insertion_sort", [])},
            {"label": "Merge", "color": "#0284C7", "points": by_alg.get("merge_sort", [])},
            {"label": "Adaptive", "color": "#059669", "points": by_alg.get("adaptive_hybrid_sort", []), "dashed": True},
        ],
    )

    # 2. Task 1.2 crossover
    t12 = c1["task_1_2"]
    fig1_2 = render_line_chart(
        "fig1_2",
        f"Figure 1.2: Duplicate Check Crossover (N0 = {t12['crossover_n0']})",
        f"Brute-Force is faster below N0 = {t12['crossover_n0']}; Sort+Scan wins from N >= {t12['crossover_n0']}",
        "Packet Batch Size (N)",
        "Runtime (ms)",
        [
            {
                "label": "Brute Force O(N^2)",
                "color": "#E11D48",
                "points": [{"x": r["n"], "y": r["bruteforce_ms"]} for r in t12["rows"]],
            },
            {
                "label": "Sort + Scan O(N log N)",
                "color": "#0284C7",
                "points": [{"x": r["n"], "y": r["sort_scan_ms"]} for r in t12["rows"]],
            },
        ],
        marker={"xValue": t12["crossover_n0"], "label": f"N0 = {t12['crossover_n0']}", "color": "#059669"},
    )

    # 3. Task 1.3 break-even
    t13_emp = c1["task_1_3"]["empirical_breakeven"]
    n_emp = c1["task_1_3"]["theoretical_empirical_n"]["n"]
    fig1_3 = render_line_chart(
        "fig1_3",
        f"Figure 1.3: Search Query Break-Even (Unsorted N = {n_emp:,})",
        "Sorting once + Q Binary Searches beats Q Linear Scans near Q = 70-100",
        "Number of Queries (Q)",
        "Total Runtime (ms)",
        [
            {
                "label": "Q Linear Scans",
                "color": "#E11D48",
                "points": [{"x": r["q"], "y": r["linear_total_ms"]} for r in t13_emp],
            },
            {
                "label": "Sort + Q Binary",
                "color": "#0284C7",
                "points": [{"x": r["q"], "y": r["sort_plus_binary_ms"]} for r in t13_emp],
            },
        ],
        marker={"xValue": 100, "label": "Sort+Bin Wins (Q>=100)", "color": "#059669"},
    )

    # 4. Task 2.2 V1 vs V2 scaling
    t22_rows = c2["task_2_2"]["empirical_naive_vs_optimized"]
    fig2_2 = render_line_chart(
        "fig2_2",
        "Figure 2.2: Hybrid Cargo Runtime (k = 8 Whole Crates, Varying Bulk m)",
        "Pre-sorted prefix sums + binary search avoid re-scanning each subset",
        "Divisible Bulk Containers (m)",
        "Runtime (ms)",
        [
            {
                "label": "V1 Naive O(2^k m)",
                "color": "#E11D48",
                "points": [{"x": r["m"], "y": r["naive_ms"]} for r in t22_rows],
            },
            {
                "label": "V2 Prefix + BS",
                "color": "#059669",
                "points": [{"x": r["m"], "y": r["optimized_ms"]} for r in t22_rows],
            },
        ],
    )

    # 5. Task 2.3 optimality gap histogram
    dist = c2["task_2_3"]["stress_test_n12"]["gap_distribution_pct"]
    bins = [
        {"label": "0% (Exact)", "value": sum(1 for g in dist if g <= 1e-6)},
        {"label": "(0, 2%]", "value": sum(1 for g in dist if 1e-6 < g <= 2), "highlight": True},
        {"label": "(2, 5%]", "value": sum(1 for g in dist if 2 < g <= 5), "highlight": True},
        {"label": "(5, 8%]", "value": sum(1 for g in dist if 5 < g <= 8), "highlight": True},
        {"label": "> 8%", "value": sum(1 for g in dist if g > 8), "highlight": True},
    ]
    fig2_3 = render_bar_chart(
        "fig2_3",
        "Figure 2.3: 0/1 Knapsack Greedy Error Histogram (200 Trials, n = 12)",
        f"Greedy hits exact DP optimum on {c2['task_2_3']['stress_test_n12']['greedy_exact_optimal_pct']}% of trials (misses 47.5%, max gap {c2['task_2_3']['stress_test_n12']['max_optimality_gap_pct']}%)",
        "Instances Count",
        bins,
        primary_label="Count",
        primary_color="#0284C7",
        highlight_color="#D97706",
    )

    # 6. Task 3.2 per-module wear (n=5)
    t32_n5 = c3["task_3_2"]["detailed_n5"]
    fig3_2 = render_bar_chart(
        "fig3_2",
        "Figure 3.2: Per-Module Battery Wear for n = 5 (2^(n-i) Moves * i)",
        "Modules 1 and 2 tie at max wear 2^(n-1) = 16 despite different weights",
        "Wear Credits",
        [
            {
                "label": f"M{pm['module']} ({pm['moves']}x)",
                "value": pm["wear_cost"],
                "highlight": pm["module"] in t32_n5["max_wear_modules"],
                "tag": f"{pm['wear_cost']} PEAK" if pm["module"] in t32_n5["max_wear_modules"] else str(pm["wear_cost"]),
            }
            for pm in t32_n5["per_module"]
        ],
    )

    # 7. Task 3.3 recursion tree n=6
    fig3_3_tree = render_recursion_tree_n6(c3["task_3_3"]["recursion_tree_n6"]["tree"])

    # 8. Task 3.3 log10 speedup
    t33_rows = c3["task_3_3"]["benchmarks"]
    fig3_3_speedup = render_bar_chart(
        "fig3_3_speed",
        "Figure 3.3B: Waypoint Hops log10(Ops) — Recursion vs Iterative DP",
        "At n = 40: Recursion runs 204,668,309 calls (12,520 ms) vs DP 38 ops (0.0084 ms)",
        "log10(Ops / Calls)",
        [
            {
                "label": f"n = {r['n']}",
                "value": round(math.log10(max(1, r["naive_calls"])), 2),
                "secondary": round(math.log10(max(1, r["dp_ops"])), 2),
                "tag": f"{r['naive_calls'] / 1e6:.1f}M" if r["naive_calls"] >= 1e6 else f"{r['naive_calls']:,}",
                "secondary_tag": f"{r['dp_ops']} ops",
            }
            for r in t33_rows
        ],
        primary_label="log10 Naive",
        secondary_label="log10 DP",
        primary_color="#E11D48",
        secondary_color="#059669",
        y_fmt=lambda v: f"10^{v:.1f}",
    )

    # 9. Task 4.3 F5 & F8 optimization collapse at n=10..40
    f5_rows = c4["task_4_3"]["f5_comparison"]
    f8_rows = c4["task_4_3"]["f8_comparison"]
    common_ns = (10, 20, 30, 40)
    f5_map = {r["n"]: r for r in f5_rows}
    f8_map = {r["n"]: r for r in f8_rows}
    fig4_3 = render_bar_chart(
        "fig4_3",
        "Figure 4.3: Slowest Fragments — Calls (Measured/Est.) vs Matrix Opt",
        "F5(40) ~ 2.20T calls (~54.21h est.); F8(40) = 331.2M calls vs 56 Matrix ops",
        "log10(Calls / Ops)",
        [
            {
                "label": f"n={nv} (F5 vs F8)",
                "value": round(math.log10(max(1, f5_map[nv]["theoretical_calls"])), 2),
                "secondary": round(math.log10(max(1, f8_map[nv]["matrix_ops"])), 2),
                "tag": (
                    f"{f5_map[nv]['theoretical_calls'] / 1e12:.2f}T"
                    if f5_map[nv]["theoretical_calls"] >= 1e12
                    else f"{f5_map[nv]['theoretical_calls'] / 1e6:.1f}M"
                    if f5_map[nv]["theoretical_calls"] >= 1e6
                    else f"{f5_map[nv]['theoretical_calls']:,}"
                ),
                "secondary_tag": f"{f8_map[nv]['matrix_ops']} ops",
            }
            for nv in common_ns
        ],
        primary_label="F5 Unopt (2^n)",
        secondary_label="F8 Matrix O(log n)",
        primary_color="#E11D48",
        secondary_color="#0284C7",
        y_fmt=lambda v: f"10^{v:.1f}",
    )

    svgs = {
        "fig1_1_ksweep.svg": fig1_1,
        "fig1_2_crossover.svg": fig1_2,
        "fig1_3_breakeven.svg": fig1_3,
        "fig2_2_hybrid_scaling.svg": fig2_2,
        "fig2_3_knapsack_gap.svg": fig2_3,
        "fig3_2_module_wear.svg": fig3_2,
        "fig3_3_recursion_tree.svg": fig3_3_tree,
        "fig3_3_hops_speedup.svg": fig3_3_speedup,
        "fig4_3_optimization_collapse.svg": fig4_3,
    }
    for filename, content in svgs.items():
        (assets_dir / filename).write_text(content, encoding="utf-8")
    return svgs
