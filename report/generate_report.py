"""Generate printable offline HTML + vector SVG Technical Report from benchmarks.json."""

from __future__ import annotations

import html
import json
import sys
from pathlib import Path
from typing import Any

REPORT_DIR = Path(__file__).resolve().parent
ROOT_DIR = REPORT_DIR.parent
if str(REPORT_DIR) not in sys.path:
    sys.path.insert(0, str(REPORT_DIR))

from svg_charts import generate_all_svgs  # noqa: E402

BENCHMARKS_PATH = ROOT_DIR / "submission" / "output" / "benchmarks.json"
ASSETS_DIR = REPORT_DIR / "assets"
OUTPUT_HTML = REPORT_DIR / "SkyNetix_Technical_Report.html"
WEB_REPORT_HTML = (
    ROOT_DIR / "mission-control" / "public" / "report" / "SkyNetix_Technical_Report.html"
)


def _esc(val: Any) -> str:
    return html.escape(str(val))


def _figure(svg_markup: str, caption: str) -> str:
    return f"""
    <figure class="chart-card">
      <div class="svg-wrap">{svg_markup}</div>
      <figcaption>{_esc(caption)}</figcaption>
    </figure>
    """


def _render_logo_svg(size: int = 64) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" '
        f'viewBox="0 0 64 64" fill="none" role="img" aria-label="SkyNetix Drone Emblem">'
        '<rect x="2" y="2" width="60" height="60" rx="15" fill="#FAF9F5" stroke="#DEDAD0" stroke-width="2" />'
        '<circle cx="32" cy="32" r="23" stroke="#E4E1D8" stroke-width="1.2" stroke-dasharray="3 3" />'
        '<line x1="32" y1="6" x2="32" y2="10" stroke="#CFCBBE" stroke-width="1.5" stroke-linecap="round" />'
        '<line x1="32" y1="54" x2="32" y2="58" stroke="#CFCBBE" stroke-width="1.5" stroke-linecap="round" />'
        '<line x1="6" y1="32" x2="10" y2="32" stroke="#CFCBBE" stroke-width="1.5" stroke-linecap="round" />'
        '<line x1="54" y1="32" x2="58" y2="32" stroke="#CFCBBE" stroke-width="1.5" stroke-linecap="round" />'
        '<line x1="17" y1="17" x2="47" y2="47" stroke="#1C2024" stroke-width="3.2" stroke-linecap="round" />'
        '<line x1="47" y1="17" x2="17" y2="47" stroke="#1C2024" stroke-width="3.2" stroke-linecap="round" />'
        '<circle cx="16.5" cy="16.5" r="8.5" fill="#E7F2EE" fill-opacity="0.92" stroke="#3A7D6B" stroke-width="1.5" stroke-dasharray="14 5" />'
        '<circle cx="16.5" cy="16.5" r="3.4" fill="#3A7D6B" />'
        '<circle cx="16.5" cy="16.5" r="1.2" fill="#FFFFFF" />'
        '<circle cx="47.5" cy="16.5" r="8.5" fill="#F9F0E1" fill-opacity="0.92" stroke="#C07D28" stroke-width="1.5" stroke-dasharray="14 5" />'
        '<circle cx="47.5" cy="16.5" r="3.4" fill="#C07D28" />'
        '<circle cx="47.5" cy="16.5" r="1.2" fill="#FFFFFF" />'
        '<circle cx="16.5" cy="47.5" r="8.5" fill="#F0ECF6" fill-opacity="0.92" stroke="#6F5891" stroke-width="1.5" stroke-dasharray="14 5" />'
        '<circle cx="16.5" cy="47.5" r="3.4" fill="#6F5891" />'
        '<circle cx="16.5" cy="47.5" r="1.2" fill="#FFFFFF" />'
        '<circle cx="47.5" cy="47.5" r="8.5" fill="#FAECEB" fill-opacity="0.92" stroke="#BE5450" stroke-width="1.5" stroke-dasharray="14 5" />'
        '<circle cx="47.5" cy="47.5" r="3.4" fill="#BE5450" />'
        '<circle cx="47.5" cy="47.5" r="1.2" fill="#FFFFFF" />'
        '<path d="M32 18.5 L40 26.5 L40 37.5 L32 45.5 L24 37.5 L24 26.5 Z" fill="#1C2024" stroke="#FFFFFF" stroke-width="1.4" />'
        '<path d="M28.2 32 L32 26.2 L35.8 32" stroke="#FAF9F5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />'
        '<circle cx="32" cy="36.8" r="2.1" fill="#3A7D6B" />'
        '</svg>'
    )


def _render_brand_banner_svg() -> str:
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="76" '
        'viewBox="0 0 320 76" fill="none" role="img" aria-label="SkyNetix Autonomous Drone Fleet Logo">\n'
        '  <rect x="1" y="1" width="318" height="74" rx="14" fill="#FFFFFF" stroke="#E4E1D8" stroke-width="1.5" />\n'
        '  <g transform="translate(8, 6)">\n'
        '    <rect x="2" y="2" width="60" height="60" rx="15" fill="#FAF9F5" stroke="#DEDAD0" stroke-width="2" />\n'
        '    <circle cx="32" cy="32" r="23" stroke="#E4E1D8" stroke-width="1.2" stroke-dasharray="3 3" />\n'
        '    <line x1="17" y1="17" x2="47" y2="47" stroke="#1C2024" stroke-width="3.2" stroke-linecap="round" />\n'
        '    <line x1="47" y1="17" x2="17" y2="47" stroke="#1C2024" stroke-width="3.2" stroke-linecap="round" />\n'
        '    <circle cx="16.5" cy="16.5" r="8.5" fill="#E7F2EE" stroke="#3A7D6B" stroke-width="1.5" stroke-dasharray="14 5" />\n'
        '    <circle cx="16.5" cy="16.5" r="3.4" fill="#3A7D6B" />\n'
        '    <circle cx="47.5" cy="16.5" r="8.5" fill="#F9F0E1" stroke="#C07D28" stroke-width="1.5" stroke-dasharray="14 5" />\n'
        '    <circle cx="47.5" cy="16.5" r="3.4" fill="#C07D28" />\n'
        '    <circle cx="16.5" cy="47.5" r="8.5" fill="#F0ECF6" stroke="#6F5891" stroke-width="1.5" stroke-dasharray="14 5" />\n'
        '    <circle cx="16.5" cy="47.5" r="3.4" fill="#6F5891" />\n'
        '    <circle cx="47.5" cy="47.5" r="8.5" fill="#FAECEB" stroke="#BE5450" stroke-width="1.5" stroke-dasharray="14 5" />\n'
        '    <circle cx="47.5" cy="47.5" r="3.4" fill="#BE5450" />\n'
        '    <path d="M32 18.5 L40 26.5 L40 37.5 L32 45.5 L24 37.5 L24 26.5 Z" fill="#1C2024" stroke="#FFFFFF" stroke-width="1.4" />\n'
        '    <path d="M28.2 32 L32 26.2 L35.8 32" stroke="#FAF9F5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />\n'
        '    <circle cx="32" cy="36.8" r="2.1" fill="#3A7D6B" />\n'
        '  </g>\n'
        '  <text x="86" y="34" fill="#1C2024" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="800" letter-spacing="1.2">SKYNETIX</text>\n'
        '  <text x="87" y="51" fill="#5A626A" font-family="Consolas, monospace" font-size="10.2" font-weight="700" letter-spacing="0.8">AUTONOMOUS DRONE FLEET</text>\n'
        '  <rect x="87" y="59" width="44" height="3" rx="1.5" fill="#3A7D6B" />\n'
        '  <rect x="135" y="59" width="44" height="3" rx="1.5" fill="#C07D28" />\n'
        '  <rect x="183" y="59" width="44" height="3" rx="1.5" fill="#6F5891" />\n'
        '  <rect x="231" y="59" width="44" height="3" rx="1.5" fill="#BE5450" />\n'
        '</svg>\n'
    )


def _build_css() -> str:
    return """
    :root {
      --paper: #FFFFFF;
      --surface: #F8FAFC;
      --surface-blue: #EFF6FF;
      --surface-amber: #FFFBEB;
      --surface-rose: #FFF1F2;
      --surface-emerald: #ECFDF5;
      --ink: #0F172A;
      --ink-muted: #475569;
      --border: #CBD5E1;
      --accent-cyan: #0284C7;
      --accent-amber: #B45309;
      --accent-rose: #BE123C;
      --accent-emerald: #047857;
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      padding: 0;
      background: #E2E8F0;
      color: var(--ink);
      font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif;
      font-size: 10.2pt;
      line-height: 1.52;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .toolbar {
      position: sticky;
      top: 0;
      z-index: 50;
      background: #0F172A;
      color: #F8FAFC;
      padding: 10px 20px;
      border-bottom: 2px solid #0284C7;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
    }
    .toolbar nav {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .toolbar a {
      color: #7DD3FC;
      text-decoration: none;
      font-weight: 600;
      font-size: 12px;
      padding: 3px 8px;
      border: 1px solid #1E293B;
      border-radius: 4px;
    }
    .toolbar a:hover { background: #1E293B; }
    .print-btn {
      background: #0284C7;
      color: #FFFFFF;
      border: none;
      border-radius: 6px;
      padding: 7px 14px;
      font-weight: 700;
      font-size: 12.5px;
      cursor: pointer;
    }
    .print-btn:hover { background: #0369A1; }

    .document {
      max-width: 210mm;
      margin: 18px auto 40px auto;
      background: var(--paper);
      padding: 16mm 15mm 18mm 15mm;
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.14);
    }

    .cover-page {
      border: 1.5px solid var(--border);
      border-top: 6px solid #3A7D6B;
      background: linear-gradient(180deg, #FAF9F5 0%, #FFFFFF 42%);
      border-radius: 10px;
      padding: 24px 26px;
      margin-bottom: 24px;
    }
    .cover-brand {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 8px;
    }
    .cover-brand svg {
      flex-shrink: 0;
    }
    .brand-bars {
      display: flex;
      gap: 6px;
      margin-top: 8px;
    }
    .brand-bars span {
      height: 3.5px;
      width: 42px;
      border-radius: 2px;
    }
    .toolbar-brand {
      display: flex;
      align-items: center;
      gap: 9px;
    }
    .eyebrow {
      font-family: Consolas, "Courier New", monospace;
      font-size: 9pt;
      font-weight: 700;
      color: var(--accent-cyan);
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    h1 {
      font-size: 23pt;
      line-height: 1.18;
      margin: 6px 0 8px 0;
      color: #0F172A;
    }
    h2.section-title {
      font-size: 15.5pt;
      border-bottom: 2px solid var(--accent-cyan);
      padding-bottom: 4px;
      margin: 22px 0 10px 0;
      color: #0F172A;
      break-after: avoid;
      page-break-after: avoid;
    }
    h3.task-title {
      font-size: 12pt;
      color: #0C4A6E;
      margin: 16px 0 6px 0;
      border-left: 4px solid var(--accent-cyan);
      padding-left: 9px;
      break-after: avoid;
      page-break-after: avoid;
    }
    h4 {
      font-size: 10.2pt;
      margin: 10px 0 4px 0;
      color: #1E293B;
      break-after: avoid;
      page-break-after: avoid;
    }
    p { margin: 6px 0 8px 0; }
    ul, ol { margin: 5px 0 8px 0; padding-left: 20px; }
    li { margin-bottom: 3px; }

    code {
      font-family: Consolas, "Courier New", monospace;
      font-size: 8.8pt;
      background: #F1F5F9;
      padding: 1px 4px;
      border-radius: 3px;
      color: #0F172A;
      overflow-wrap: anywhere;
    }
    pre.code-block {
      font-family: Consolas, "Courier New", monospace;
      font-size: 8.2pt;
      line-height: 1.42;
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-left: 3.5px solid #334155;
      border-radius: 6px;
      padding: 9px 11px;
      margin: 7px 0 10px 0;
      white-space: pre-wrap;
      word-break: break-word;
      overflow-wrap: anywhere;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin: 8px 0 12px 0;
      font-size: 8.5pt;
      font-variant-numeric: tabular-nums;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    th, td {
      border: 1px solid #CBD5E1;
      padding: 4.5px 6px;
      text-align: left;
      vertical-align: top;
      overflow-wrap: break-word;
      word-break: normal;
    }
    th {
      background: #F1F5F9;
      font-weight: 700;
      color: #0F172A;
    }
    td.num, th.num {
      text-align: right;
      font-family: Consolas, "Courier New", monospace;
      white-space: nowrap;
    }
    td.nowrap, th.nowrap {
      white-space: nowrap;
    }
    tr.highlight-row { background: #ECFDF5; font-weight: 600; }
    tr.warn-row { background: #FFF1F2; }

    .proof-box, .callout-info, .callout-warn, .callout-pass {
      border-radius: 6px;
      padding: 9px 12px;
      margin: 8px 0 10px 0;
      border: 1px solid #CBD5E1;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .proof-box { background: var(--surface-blue); border-left: 4px solid var(--accent-cyan); }
    .callout-info { background: var(--surface); border-left: 4px solid #64748B; }
    .callout-warn { background: var(--surface-amber); border-left: 4px solid var(--accent-amber); }
    .callout-defect {
      background: var(--surface-rose);
      border: 1px solid #FECDD3;
      border-left: 4px solid var(--accent-rose);
      border-radius: 6px;
      padding: 9px 12px;
      margin: 8px 0 10px 0;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .callout-pass { background: var(--surface-emerald); border-left: 4px solid var(--accent-emerald); }

    .math-line {
      font-family: "Cambria Math", "Times New Roman", Georgia, serif;
      font-size: 10.5pt;
      background: rgba(255, 255, 255, 0.72);
      padding: 5px 9px;
      border-radius: 4px;
      margin: 4px 0;
      border: 1px solid #E2E8F0;
    }
    .frac {
      display: inline-flex;
      flex-direction: column;
      vertical-align: middle;
      text-align: center;
      font-size: 0.85em;
      line-height: 1.05;
      margin: 0 2px;
    }
    .frac > span:first-child {
      border-bottom: 1px solid #0F172A;
      padding: 0 3px 1px 3px;
    }
    .frac > span:last-child { padding: 1px 3px 0 3px; }

    .chart-card {
      margin: 10px 0 12px 0;
      text-align: center;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .chart-card figcaption {
      margin-top: 4px;
      font-size: 8.5pt;
      color: var(--ink-muted);
      font-style: italic;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .page-break {
      break-before: page;
      page-break-before: always;
    }
    .badge {
      display: inline-block;
      font-family: Consolas, "Courier New", monospace;
      font-size: 7.6pt;
      font-weight: 700;
      padding: 1.5px 5px;
      border-radius: 4px;
      border: 1px solid currentColor;
      white-space: nowrap;
    }
    table .badge {
      white-space: normal;
      font-size: 7.3pt;
    }
    .badge-ok { color: var(--accent-emerald); background: var(--surface-emerald); }
    .badge-warn { color: var(--accent-amber); background: var(--surface-amber); }
    .badge-err { color: var(--accent-rose); background: var(--surface-rose); }

    @page {
      size: A4 portrait;
      margin: 15mm 14mm 16mm 14mm;
    }
    @page :first {
      margin: 12mm;
    }

    @media print {
      body { background: #FFFFFF; }
      .no-print { display: none !important; }
      .document {
        margin: 0;
        padding: 0;
        max-width: none;
        box-shadow: none;
      }
      pre.code-block {
        white-space: pre-wrap;
        word-break: break-word;
      }
    }

    body.embedded-view {
      background: #FAF9F5;
    }
    body.embedded-view .toolbar {
      display: none !important;
    }
    body.embedded-view .document {
      margin: 14px auto;
      box-shadow: 0 2px 12px rgba(15, 23, 42, 0.06);
      border: 1px solid #DEDAD0;
    }
    """


def _render_cover_and_exec(b: dict[str, Any]) -> str:
    meta = b["meta"]
    return f"""
    <section class="cover-page" id="sec-cover">
      <div class="cover-brand">
        {_render_logo_svg(66)}
        <div>
          <div class="eyebrow">SkyNetix Autonomous Drone Fleet — Technical Report</div>
          <h1 style="margin: 3px 0 0 0;">SkyNetix Autonomous Drone Fleet</h1>
          <div class="brand-bars" aria-hidden="true">
            <span style="background:#3A7D6B"></span>
            <span style="background:#C07D28"></span>
            <span style="background:#6F5891"></span>
            <span style="background:#BE5450"></span>
          </div>
        </div>
      </div>
      <p style="font-size:11pt;color:#334155;margin:10px 0 14px 0;">
        Algorithm Complexity, Proofs, Benchmarks, and Optimization Results (All 15 Tasks)
      </p>

      <div class="callout-info">
        <strong>Test Environment:</strong>
        Python <code>{_esc(meta['python_version'])}</code> (Standard Library Only) | Benchmark Mode: <code>{_esc(meta['mode'].upper())}</code>
      </div>

      <!-- EDIT TEAM METADATA START -->
      <h4>Team Details</h4>
      <table>
        <thead>
          <tr>
            <th>Student Name</th>
            <th>Member ID</th>
            <th>Assigned Case &amp; Modules</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Alaa Abdelmagid</td>
            <td class="nowrap">8241626</td>
            <td>Case 1 (Tasks 1.1–1.4) &amp; Interactive UI Architecture</td>
          </tr>
          <tr>
            <td>Abdullah Elbadry</td>
            <td class="nowrap">8241629</td>
            <td>Case 2 (Tasks 2.1–2.3) &amp; W=100 kg Hand-Trace</td>
          </tr>
          <tr>
            <td>Abdulsalam Salim</td>
            <td class="nowrap">8241597</td>
            <td>Case 3 (Tasks 3.1–3.4) &amp; Recurrence Proofs</td>
          </tr>
          <tr>
            <td>Karim Amr</td>
            <td class="nowrap">8241368</td>
            <td>Case 4 (Tasks 4.1–4.3: F1–F9 Audit &amp; Optimization)</td>
          </tr>
          <tr>
            <td>Omar Abdelghany</td>
            <td class="nowrap">8241592</td>
            <td>Case 2 (Task 2.4), Test Harness, Benchmarks &amp; Report</td>
          </tr>
        </tbody>
      </table>
      <!-- EDIT TEAM METADATA END -->

      <h4>Project Structure</h4>
      <ul>
        <li><strong>Grading Code (<code>submission/</code>):</strong> Pure Python 3 stdlib across <code>Case_1/</code>–<code>Case_4/</code>, <code>harness/metrics.py</code>, and 32 unit tests.</li>
        <li><strong>Interactive Visualizer (<code>mission-control/</code>):</strong> Next.js app that steps through each algorithm synced to <code>benchmarks.json</code>.</li>
        <li><strong>Printable Report (<code>report/</code>):</strong> Offline HTML5 + SVG report built directly from <code>submission/output/benchmarks.json</code>.</li>
      </ul>
    </section>

    <section class="page-break" id="sec-exec">
      <h2 class="section-title">Summary of Results</h2>
      <p>
        Summary of all four cases (15 tasks, code fragments <code>F1–F9</code>, and the
        <code>W = 100 kg</code> hand-trace example) backed by pure-Python benchmark counts and runtimes.
      </p>

      <table>
        <thead>
          <tr>
            <th class="nowrap">Task</th>
            <th>Core Problem</th>
            <th>Paradigms Compared</th>
            <th>Optimal Tight Bound</th>
            <th>Key Theoretical / Empirical Finding</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>1.1</td><td>Priority-Ratio Sort</td><td>Insertion, Selection, Merge, Quick-Med3, Adaptive</td><td>&Theta;(N log N) / &Theta;(N+inv)</td><td>Quick/Merge save ~83 min vs Selection @ N=10^6; Adaptive skips excess shifts</td></tr>
          <tr><td>1.2</td><td>Duplicate Packet ID</td><td>Brute Force vs Sort-then-Scan</td><td>&Theta;(N log N)</td><td>Hardware crossover at N0 = {b['case_1']['task_1_2']['crossover_n0']} (time), N0 = {b['case_1']['task_1_2']['crossover_n0_comparisons']} (comps)</td></tr>
          <tr><td>1.3</td><td>NFZ Lookups</td><td>Linear vs Iterative/Recursive Binary Search</td><td>&Theta;(log N)</td><td>{b['case_1']['task_1_3']['theoretical_1e6']['worst_case_calls_with_base_case']} calls (-1 incl.) / {b['case_1']['task_1_3']['theoretical_1e6']['worst_case_calls_without_base_case']} (excl.) @ 10^6; break-even q* = {b['case_1']['task_1_3']['theoretical_1e6']['breakeven_q_avg_case']}</td></tr>
          <tr><td>1.4</td><td>Live Update Merge</td><td>Append+Sort (A), Two-Pointer (B), Binary Insert+Shift (C)</td><td>&Theta;(n + m) (B)</td><td>B hits 2.50ms vs C 2742.10ms (50.4M shifts) at n=m=10,000</td></tr>
          <tr><td>2.1</td><td>Fractional Cargo</td><td>Greedy Ratio vs Value vs Weight + Hand-Trace</td><td>&Theta;(n log n)</td><td>Ratio proves optimal by exchange; Hand-Trace: 250 &lt; 280 &lt; 292</td></tr>
          <tr><td>2.2</td><td>Hybrid Cargo</td><td>Subset+Rescan V1 vs Prefix+Binary Search V2</td><td>O(m log m + 2^k log m)</td><td>5,467.76x fewer scan ops at k=20, m=10^5; heuristic fallback at k=35</td></tr>
          <tr><td>2.3</td><td>0/1 Stress Test</td><td>Ratio Greedy vs Exhaustive 2^n vs DP O(nW)</td><td>&Theta;(nW) pseudo-poly</td><td>Greedy misses exact optimum on 47.5% of 200 trials (max gap 10.89%)</td></tr>
          <tr><td>2.4</td><td>Dual-Drone Squadron</td><td>Seq Greedy vs Exact 3^n vs W1+W2 UB</td><td>O(3^n) exact</td><td>Failing instance 30 &lt; 33 &lt;= 36.5; 23/25 trials greedy suboptimal</td></tr>
          <tr><td>3.1</td><td>Battery Hanoi</td><td>Recursive Stack Re-indexing</td><td>&Theta;(2^n)</td><td>2^n - 1 moves; n=20 = 546.13 days @ 45s/move; limit n &le; 8</td></tr>
          <tr><td>3.2</td><td>Mechanical Wear</td><td>Cumulative Cost C(n) by Weight Index</td><td>2^(n+1) - n - 2</td><td>Induction + closed form verified 1..10; Modules 1 &amp; 2 tie at 2^(n-1)</td></tr>
          <tr><td>3.3</td><td>Waypoint Hops</td><td>Naive Recursion vs Iterative DP</td><td>&Theta;(n), O(1) space</td><td>n=6 builds 15 calls; n=40 DP 0.0084ms vs Naive 204.7M calls (12.52s)</td></tr>
          <tr><td>3.4</td><td>Min-Max Sensors</td><td>Sequential (2n-2) vs Tournament D&amp;C (1.5n-2)</td><td>&Theta;(n) (25% smaller c)</td><td>Same &Theta;(n) order; saves 512 comparisons at n=1024</td></tr>
          <tr><td>4.1</td><td>F1–F9 Audit</td><td>Summation, Master Theorem &amp; Termination Check</td><td>See Table 4.1</td><td>F4 (Case 2) &amp; F6 (Case 3) fit MT; F5 &amp; F8 violate MT</td></tr>
          <tr><td>4.2</td><td>Defect Repair</td><td>Patch Infinite Loops in F7, F8 &amp; Harden F5</td><td>F7: n log n | F8: &phi;^n</td><td>Fixes integer truncation 1//2=0 (F7) &amp; missing n&le;0 base (F8)</td></tr>
          <tr><td>4.3</td><td>Slowest Collapse</td><td>F5 &Theta;(2^n) -&gt; &Theta;(1); F8 &Theta;(&phi;^n) -&gt; O(n) / O(log n)</td><td>&Theta;(1) &amp; &Theta;(log n)</td><td>F5(40) ~54.21h extrapolated -&gt; 0.0019ms; F8(40) 20.56s -&gt; 0.0078ms</td></tr>
        </tbody>
      </table>
    </section>
    """


def _render_case1(c1: dict[str, Any], svgs: dict[str, str]) -> str:
    t11 = c1["task_1_1"]
    t12 = c1["task_1_2"]
    t13 = c1["task_1_3"]
    t14 = c1["task_1_4"]

    n5_10_rows = [
        r for r in t11["small_inputs"]
        if r["n"] in (5, 10) and r["distribution"] in ("sorted_desc", "random", "reversed_asc")
    ]
    n5_10_by_key = {(r["n"], r["distribution"], r["algorithm"]): r["comparisons"] for r in n5_10_rows}
    n5_10_summary_html = "".join(
        f"<tr><td class='num'>{nv}</td><td><code>{_esc(alg)}</code></td>"
        f"<td class='num'>{n5_10_by_key.get((nv, 'sorted_desc', alg), '-')}</td>"
        f"<td class='num'>{n5_10_by_key.get((nv, 'random', alg), '-')}</td>"
        f"<td class='num'>{n5_10_by_key.get((nv, 'reversed_asc', alg), '-')}</td></tr>"
        for nv in (5, 10)
        for alg in ("insertion_sort", "selection_sort", "merge_sort", "quick_sort_median3", "adaptive_hybrid_sort")
    )

    n20_rows = [r for r in t11["small_inputs"] if r["n"] == 20]
    n20_html = "".join(
        f"<tr><td>{_esc(r['distribution'])}</td><td><code>{_esc(r['algorithm'])}</code></td>"
        f"<td class='num'>{r['comparisons']}</td><td class='num'>{r['swaps']}</td>"
        f"<td class='num'>{r['shifts']}</td><td class='num'>{r['elapsed_ms']:.4f}</td></tr>"
        for r in n20_rows
    )

    est = t11["estimates_1e6_at_1e8_ops"]
    hub = t11["two_hub_merge"]
    t12_sample_ns = {4, 8, 16, 32, 48, 64, 128, 256, 512, 1024}
    t12_rows_html = "".join(
        f"<tr class='{'highlight-row' if r['n'] == t12['crossover_n0'] else ''}'>"
        f"<td class='num'>{r['n']}</td><td class='num'>{r['bruteforce_comparisons']:,}</td>"
        f"<td class='num'>{r['sort_scan_comparisons']:,}</td><td class='num'>{r['bruteforce_ms']:.4f}</td>"
        f"<td class='num'>{r['sort_scan_ms']:.4f}</td><td>{'Sort+Scan' if r['sort_scan_faster_time'] else 'Brute-Force'}</td></tr>"
        for r in t12["rows"]
        if r["n"] in t12_sample_ns
    )

    t13_theo = t13["theoretical_1e6"]
    t13_1e6 = t13["single_lookup_1e6"]
    t13_emp_html = "".join(
        f"<tr class='{'highlight-row' if r['sort_plus_binary_wins'] else ''}'>"
        f"<td class='num'>{r['q']}</td><td class='num'>{r['linear_comparisons']:,}</td>"
        f"<td class='num'>{r['sort_plus_binary_total_comparisons']:,}</td>"
        f"<td class='num'>{r['linear_total_ms']:.2f}</td><td class='num'>{r['sort_plus_binary_ms']:.2f}</td>"
        f"<td>{'Sort + Binary' if r['sort_plus_binary_wins'] else 'Linear'}</td></tr>"
        for r in t13["empirical_breakeven"]
    )

    t14_html = "".join(
        f"<tr class='{'warn-row' if r['shifts'] > 1_000_000 else ''}'>"
        f"<td>{_esc(r['regime'])}</td><td>{_esc(r['strategy'])}</td>"
        f"<td class='num'>{r['comparisons']:,}</td><td class='num'>{r['shifts']:,}</td>"
        f"<td class='num'>{r['elapsed_ms']:.4f}</td></tr>"
        for r in t14["regimes"]
    )

    return f"""
    <section class="page-break" id="sec-case1">
      <h2 class="section-title">Case 1: Telemetry &amp; Flight Log Pipeline</h2>

      <h3 class="task-title">Task 1.1 — Prioritize Delivery Orders (Ratio Descending)</h3>
      <p>
        Delivery manifests carry <code>ratio = priority / distance</code> ordered strictly from highest to lowest.
        We compare Insertion Sort, Selection Sort, Merge Sort, Quick Sort with Median-of-Three pivot, and our
        shift-budgeted Adaptive Hybrid algorithm.
      </p>

      <div>
        <h4>Exact Comparison Counts (Small Inputs N = 5 and N = 10)</h4>
        <table>
          <thead>
            <tr><th class="num">N</th><th>Algorithm</th><th class="num">Sorted Desc</th><th class="num">Random</th><th class="num">Reversed</th></tr>
          </thead>
          <tbody>{n5_10_summary_html}</tbody>
        </table>
      </div>

      <div>
        <h4>Measured Small-Input Operations (N = 20 Sample Across 4 Distributions)</h4>
        <table>
          <thead>
            <tr><th class="nowrap">Dist.</th><th>Algorithm</th><th class="num">Comps</th><th class="num">Swaps</th><th class="num">Shifts</th><th class="num">ms</th></tr>
          </thead>
          <tbody>{n20_html}</tbody>
        </table>
      </div>

      <div>
        <h4>Hardware Time Projections @ N = 10^6, 10^8 ops/sec &amp; Asymptotic Complexities</h4>
        <table>
          <thead><tr><th>Algorithm &amp; Case</th><th>Asymptotic Best / Avg / Worst</th><th class="num">Est. Key Ops</th><th class="num">Projected Time</th></tr></thead>
          <tbody>
            <tr><td>Insertion Best (&Theta;(N))</td><td>&Theta;(N) / &Theta;(N²) / &Theta;(N²)</td><td class="num">{int(est['insertion_best']['operations']):,}</td><td class="num">{est['insertion_best']['seconds']:.4f} s</td></tr>
            <tr><td>Insertion Average (N²/4)</td><td>&Theta;(N) / &Theta;(N²) / &Theta;(N²)</td><td class="num">{int(est['insertion_avg']['operations']):,}</td><td class="num">{est['insertion_avg']['seconds']:,.2f} s</td></tr>
            <tr class="warn-row"><td>Insertion Worst / Selection / QS Worst</td><td>Selection All: &Theta;(N²); QS Worst: &Theta;(N²)</td><td class="num">{int(est['insertion_worst']['operations']):,}</td><td class="num">{est['insertion_worst']['seconds']:,.2f} s (~83.3m)</td></tr>
            <tr class="highlight-row"><td>Merge Sort All Cases (&Theta;(N log N))</td><td>&Theta;(N log N) / &Theta;(N log N) / &Theta;(N log N)</td><td class="num">{round(est['merge_sort']['operations']):,}</td><td class="num">{est['merge_sort']['seconds']:.4f} s</td></tr>
            <tr><td>Quick Sort Avg (1.39 N log₂ N)</td><td>&Theta;(N log N) / &Theta;(N log N) / &Theta;(N²)</td><td class="num">{round(est['quicksort_avg']['operations']):,}</td><td class="num">{est['quicksort_avg']['seconds']:.4f} s</td></tr>
          </tbody>
        </table>
      </div>

      <div class="proof-box">
        <strong>Two-Hub Split Merge Recurrence Proof:</strong> Two regional hubs sort halves of size <em>N/2</em> and merge linearly:
        <div class="math-line">T(N) = 2T(N/2) + cN, &nbsp; T(1) = &Theta;(1)</div>
        <ul>
          <li><strong>Master Theorem:</strong> <em>a = 2, b = 2 &rArr; N<sup>log<sub>2</sub> 2</sup> = N</em>. Since <em>f(N) = cN = &Theta;(N)</em>, <strong>Case 2</strong> applies directly: <strong>T(N) = &Theta;(N log N)</strong>.</li>
          <li><strong>Backward Substitution (<em>N = 2<sup>k</sup></em>):</strong> Expanding <em>i</em> levels gives <em>T(N) = 2<sup>i</sup>T(N/2<sup>i</sup>) + i&middot;cN</em>. At <em>i = log<sub>2</sub> N</em> we hit <em>T(1)</em>: <strong>T(N) = N&middot;T(1) + cN log<sub>2</sub> N = &Theta;(N log N)</strong>. Measured at <em>N = {hub['total_n']}</em>: left {hub['left_sort_comparisons']:,} + right {hub['right_sort_comparisons']:,} + merge {hub['final_merge_comparisons']:,} comparisons ({hub['total_ms']:.2f} ms).</li>
        </ul>
      </div>

      <h4>Adaptive Hybrid Sort (With Shift Budget)</h4>
      <pre class="code-block">def adaptive_hybrid_sort(items):
  inversions = count_adjacent_inversions(items)              # O(N) single pass
  if inversions == 0: return items                            # Exact best case: N - 1 comps
  if inversions <= max(2, len(items) // 10):
    if insertion_with_shift_budget(items, budget=N*max(4, bit_length(N))):
      return items                                            # O(N + inv) nearly-sorted fast path
  return merge_sort_with_insertion_cutoff(items, cutoff=16)   # Guaranteed O(N log N) worst case</pre>
      <p>
        Counting adjacent inversions alone is easy to trick: two reversed sorted halves glued together have only <code>1</code> adjacent inversion but require <em>(N/2)²</em> shifts. The shift budget switches to Merge Sort when swaps grow too large, keeping worst-case time at <strong>&Theta;(N log N)</strong>.
      </p>
      {_figure(svgs["fig1_1_ksweep.svg"], "Comparisons on N=100 lists as out-of-place count k grows (Task 1.1).")}

      <h3 class="task-title">Task 1.2 — Detect Duplicate Telemetry Packets</h3>
      <div class="grid-2">
        <pre class="code-block"># Method A: Brute-Force Pairwise
def detect_duplicates_bruteforce(packets):
  dups = set()
  for i in range(len(packets) - 1):
    for j in range(i + 1, len(packets)):
      if packets[i].id == packets[j].id:
        dups.add(packets[i].id)
  return sorted(dups)</pre>
        <pre class="code-block"># Method B: Sort-Then-Scan
def detect_duplicates_sort_scan(packets):
  ids = merge_sort([p.id for p in packets])
  dups = []
  for i in range(len(ids) - 1):
    if ids[i] == ids[i + 1]:
      if not dups or dups[-1] != ids[i]:
        dups.append(ids[i])
  return dups</pre>
      </div>
      <div class="proof-box">
        <strong>Worst-Case Brute-Force Summation:</strong> Every distinct pair <code>(i, j)</code> with <code>0 &le; i &lt; j &le; N - 1</code> is checked once:
        <div class="math-line">C(N) = &sum;<sub>i=0..N-2</sub> (N &minus; 1 &minus; i) = (N &minus; 1) + (N &minus; 2) + &hellip; + 1 = <span class="frac"><span>N(N &minus; 1)</span><span>2</span></span> &isin; &Theta;(N<sup>2</sup>)</div>
        Sort-then-Scan drops asymptotic cost to <strong>&Theta;(N log N)</strong>. In our test runs, comparisons cross at <strong>N0 = {t12['crossover_n0_comparisons']}</strong> and runtime crosses at <strong>N0 = {t12['crossover_n0']}</strong>. Below <em>N = {t12['crossover_n0']}</em>, Brute-Force is faster because it avoids extra array copies and recursion overhead.
      </div>
      <table>
        <thead><tr><th class="num">N</th><th class="num">Brute-Force Comps</th><th class="num">Sort+Scan Comps</th><th class="num">Brute-Force (ms)</th><th class="num">Sort+Scan (ms)</th><th>Faster Winner</th></tr></thead>
        <tbody>{t12_rows_html}</tbody>
      </table>
      {_figure(svgs["fig1_2_crossover.svg"], f"Measured runtime crossover at N0 = {t12['crossover_n0']} packets (Task 1.2).")}

      <h3 class="task-title">Task 1.3 — Query No-Fly Zone (NFZ) Coordinates</h3>
      <div class="callout-warn">
        <strong>Counting Convention (Base Case Included):</strong> Every call to <code>binary_search_recursive(...)</code> increments <code>calls += 1</code> on entry, including the failed base call (<code>low &gt; high</code> returning <code>-1</code>). At <em>N = 10<sup>6</sup></em>: <strong>{t13_theo['worst_case_calls_with_base_case']} calls</strong> (with <code>-1</code> call: &lfloor;log<sub>2</sub> N&rfloor; + 2) vs <strong>{t13_theo['worst_case_calls_without_base_case']} calls</strong> (without: &lfloor;log<sub>2</sub> N&rfloor; + 1).
      </div>
      <div class="proof-box">
        <strong>Recurrence &amp; Break-Even Query Count Q* (at <em>N = 10<sup>6</sup></em>, &lceil;log<sub>2</sub> N&rceil; = 20):</strong>
        <ul>
          <li><strong>Master Theorem (Case 2):</strong> <em>T(N) = T(N/2) + c &rArr; a = 1, b = 2, N<sup>log<sub>2</sub> 1</sup> = 1, f(N) = &Theta;(1) &rArr; &Theta;(log N)</em>. Backward substitution unrolls <em>k = log<sub>2</sub> N</em> levels to <em>c&middot;log<sub>2</sub> N + T(1) = &Theta;(log N)</em>.</li>
          <li><strong>Measured N = 10<sup>6</sup> Single Miss:</strong> Linear Scan = {t13_1e6['linear_miss']['comparisons']:,} comps ({t13_1e6['linear_miss']['elapsed_ms']:.2f} ms) vs Recursive Binary = {t13_1e6['binary_recursive_miss']['comparisons']} comps, {t13_1e6['binary_recursive_miss']['recursive_calls']} calls ({t13_1e6['binary_recursive_miss']['elapsed_ms']:.4f} ms).</li>
          <li><strong>Break-Even Solving:</strong> Unsorted linear scan costs <em>q&middot;(N/2)</em> avg (or <em>q&middot;N</em> worst) vs sorting once + <em>q</em> binary queries: <em>N log<sub>2</sub> N + q log<sub>2</sub> N</em>. Solving <em>q(N/2 &minus; log<sub>2</sub> N) &gt; N log<sub>2</sub> N</em> gives <strong>q* &ge; {t13_theo['breakeven_q_avg_case']} (avg)</strong> and <strong>q* &ge; {t13_theo['breakeven_q_worst_case']} (worst)</strong>.</li>
        </ul>
      </div>
      <table>
        <thead><tr><th class="num">Queries Q (N=50k)</th><th class="num">Linear Comps</th><th class="num">Sort+Bin Comps</th><th class="num">Linear (ms)</th><th class="num">Sort+Bin (ms)</th><th>Time Winner</th></tr></thead>
        <tbody>{t13_emp_html}</tbody>
      </table>
      {_figure(svgs["fig1_3_breakeven.svg"], f"Experimental break-even on unsorted N = {t13['theoretical_empirical_n']['n']:,} airspace IDs (Task 1.3).")}

      <h3 class="task-title">Task 1.4 — Merge Live Flight Updates (n = 10,000 Master)</h3>
      <div class="proof-box">
        <strong>Strategy B Two-Pointer Exact Comparison Bounds:</strong>
        <ul>
          <li><strong>Exact Minimum = <code>min(n, m)</code>:</strong> Occurs when arrays are disjoint (e.g., all <em>m</em> batch items precede <code>master[0]</code>, or all <em>n</em> master items precede <code>batch[0]</code>), emptying one pointer after <code>min(n, m)</code> comparisons and copying remaining elements with zero comparisons.</li>
          <li><strong>Exact Maximum = <code>n + m &minus; 1</code>:</strong> Occurs when elements alternate down to the final element (each step emits 1 element until 1 element remains uncompared in one array, requiring <code>(n + m) - 1</code> comparisons).</li>
        </ul>
      </div>
      <table>
        <thead><tr><th>Strategy</th><th>Comparisons / Time Complexity</th><th>Shifts Complexity</th><th>Extra Space</th><th>Recommended Regime</th></tr></thead>
        <tbody>
          <tr><td><strong>A: Append + Re-sort</strong></td><td>&Theta;((n + m) log(n + m))</td><td>&Theta;((n + m) log(n + m))</td><td>O(n + m)</td><td>None (loses linear structure)</td></tr>
          <tr><td><strong>B: Two-Pointer Merge</strong></td><td>min(n, m) .. n + m &minus; 1 &isin; <strong>&Theta;(n + m)</strong></td><td>n + m</td><td>O(n + m)</td><td><strong>m = &radic;n</strong> and <strong>m = n</strong> (optimal scaling)</td></tr>
          <tr><td><strong>C: Binary Insert + Shift</strong></td><td>&Theta;(m log n) comps; <strong>&Theta;(mn)</strong> total</td><td>O(mn) worst / avg</td><td>O(1) auxiliary</td><td><strong>m = 5</strong> micro-batches only</td></tr>
        </tbody>
      </table>
      <table>
        <thead><tr><th>Regime</th><th>Strategy</th><th class="num">Comparisons</th><th class="num">Array Shifts</th><th class="num">Time (ms)</th></tr></thead>
        <tbody>{t14_html}</tbody>
      </table>
      <div class="callout-pass">
        <strong>Which Method to Use:</strong>
        For tiny batches (<code>m = 5</code>), Strategy C uses the fewest comparisons (67) and runs slightly faster (1.01 ms vs 1.52 ms).
        For <code>m = &radic;n (100)</code> and <code>m = n (10,000)</code>, <strong>Strategy B</strong> (&Theta;(n + m), 1.50–2.50 ms) is clearly best because Strategy C grows quadratically to <strong>50,398,725 shifts (2,742.10 ms)</strong> at <em>m = n</em>.
      </div>
    </section>
    """


def _render_case2(c2: dict[str, Any], svgs: dict[str, str]) -> str:
    ht = c2["hand_trace"]
    t21 = c2["task_2_1"]
    t22 = c2["task_2_2"]
    t23 = c2["task_2_3"]
    t24 = c2["task_2_4"]

    ht_rows = "".join(
        f"<tr><td>{_esc(it['name'])}</td><td>{_esc(it['type'])}</td>"
        f"<td class='num'>{it['weight_kg']} kg</td><td class='num'>{it['value']}</td>"
        f"<td class='num'><strong>{it['ratio']:.2f}</strong></td></tr>"
        for it in ht["items"]
    )
    est22 = t22["estimates_k20_m1e5"]
    st23 = t23["stress_test_n12"]
    fi24 = t24["failing_instance"]
    sum24 = t24["summary"]

    return f"""
    <section class="page-break" id="sec-case2">
      <h2 class="section-title">Case 2: Payload &amp; Battery Allocation + Official Hand-Trace</h2>

      <div class="callout-warn">
        <h4 style="margin-top:0;color:#92400E;">Hand-Trace Example (W = {ht['capacity_kg']} kg)</h4>
        <table>
          <thead><tr><th>Cargo Item</th><th>Type</th><th class="num">Weight</th><th class="num">Value</th><th class="num">Value / Weight Ratio</th></tr></thead>
          <tbody>{ht_rows}</tbody>
        </table>
        <ol>
          <li><strong>Greedy Rule:</strong> Picks <em>Defibrillator</em> (60 kg, 180; 40 kg left) &rarr; skips <em>Vaccine Cooler A</em> (50 &gt; 40) and <em>Vaccine Cooler B</em> (50 &gt; 40) &rarr; picks <em>Saline Solution</em> (30 kg, 60; 10 kg left) &rarr; takes 10/40 kg (25%) of <em>Nutrient Gel</em> (+10). <strong>Total = {ht['greedy_value']}</strong>.</li>
          <li><strong>Hybrid Exact Optimum (Task 2.2):</strong> Picks indivisible pair <code>{{{', '.join(ht['hybrid_chosen_indivisible'])}}}</code> (50 + 50 = 100 kg, 0 kg left). <strong>Total = {ht['hybrid_optimal_value']}</strong>.</li>
          <li><strong>Fractional Upper Bound (If All Divisible):</strong> Takes <em>Defibrillator</em> (60 kg, 180) + 40/50 (80%) of <em>Vaccine Cooler A</em> (+112). <strong>Total UB = {ht['fractional_upper_bound_value']}</strong>.</li>
          <li><strong>Why the Results Differ:</strong> Greedy fills 60 kg early and misses the two 50 kg coolers, losing <strong>{ht['gap_hybrid_minus_greedy']} points (10.71%)</strong>. The <strong>{ht['gap_fractional_minus_hybrid']}-point (4.11%)</strong> gap below UB is the integrality gap from whole-item limits.</li>
        </ol>
      </div>

      <h3 class="task-title">Task 2.1 — Granular Payload (Fractional Knapsack &amp; Exchange Argument)</h3>
      <pre class="code-block">def fractional_knapsack_by_ratio(items, W):
  rem, total_val = W, 0.0
  for item in sort_descending(items, key=lambda x: x.value / x.weight):  # O(n log n)
    take = min(item.weight, rem)
    total_val += take * (item.value / item.weight)
    rem -= take
    if rem <= 1e-12: break
  return total_val</pre>
      <div class="proof-box">
        <strong>Exchange-Argument Optimality Proof:</strong> Sort items by ratio <em>r<sub>1</sub> &ge; r<sub>2</sub> &ge; &hellip; &ge; r<sub>n</sub></em> and suppose greedy picks weight vector <em>(g<sub>1</sub>, &hellip;, g<sub>n</sub>)</em> while some optimal load <em>O = (o<sub>1</sub>, &hellip;, o<sub>n</sub>)</em> differs. At the first index <em>k</em> where <em>o<sub>k</sub> &lt; g<sub>k</sub></em>, capacity conservation forces total weight taken after <em>k</em> in <em>O</em> to be strictly at least <em>&delta; = g<sub>k</sub> &minus; o<sub>k</sub></em>. Replacing <em>&delta;</em> kg from items <em>j &gt; k</em> with <em>&delta;</em> kg of item <em>k</em> keeps capacity invariant while changing value by <em>&delta;(r<sub>k</sub> &minus; r<sub>j</sub>) &ge; 0</em>. Repeating converges <em>O &rarr; G</em> with no value loss. Total time: <strong>&Theta;(n log n)</strong> (dominated by sorting) + <em>&Theta;(n)</em> linear fill.
      </div>
      <table>
        <thead><tr><th>Counterexample Case (W = 50 kg)</th><th class="num">Ratio Greedy</th><th class="num">Highest-Value</th><th class="num">Lowest-Weight</th><th>Why Alternative Fails</th></tr></thead>
        <tbody>
          <tr><td><code>highest_value_fails</code> [(50,100), (25,90), (25,90)]</td><td class="num"><strong>{t21['counterexamples']['highest_value_fails']['ratio_value']}</strong></td><td class="num warn-row">{t21['counterexamples']['highest_value_fails']['highest_value_result']}</td><td class="num">{t21['counterexamples']['highest_value_fails']['lowest_weight_result']}</td><td>Saturates W=50 with low-density heavy item (r=2.0 vs 3.6)</td></tr>
          <tr><td><code>lowest_weight_fails</code> [(10,10), (50,200)]</td><td class="num"><strong>{t21['counterexamples']['lowest_weight_fails']['ratio_value']}</strong></td><td class="num">{t21['counterexamples']['lowest_weight_fails']['highest_value_result']}</td><td class="num warn-row">{t21['counterexamples']['lowest_weight_fails']['lowest_weight_result']}</td><td>Wastes 10 kg on cheap Bulk Grain (r=1.0 vs r=4.0 fuel)</td></tr>
        </tbody>
      </table>

      <h3 class="task-title">Task 2.2 — Load Hybrid Cargo (Prefix Binary Search Optimization)</h3>
      <div class="grid-2">
        <pre class="code-block"># Version 1 (Naive Re-Sort/Scan)
for mask in range(1 << k):
  if wt(mask) <= W:
    div_val = fractional_sort_scan(bulk, W - wt(mask))
    best = max(best, val(mask) + div_val)</pre>
        <pre class="code-block"># Version 2 (Prefix Sum + O(log m) Binary Search)
pref_w, pref_v = build_sorted_prefix(bulk) # O(m log m) once
for mask in range(1 << k):
  if wt(mask) <= W:
    idx = bisect_right(pref_w, W - wt(mask))
    best = max(best, val(mask) + fill(idx))</pre>
      </div>
      <div class="proof-box">
        <strong>Cost &amp; Estimate for k = 20, m = 10<sup>5</sup>:</strong>
        Version 1 takes <strong>O(2<sup>k</sup> &middot; m log m)</strong> (~<strong>{est22['naive_resort_ops']:,} ops</strong> re-sorting, or <strong>{est22['naive_scan_ops']:,} ops</strong> scanning), while Version 2 sorts once in <em>O(m log m)</em> and uses <em>O(log m)</em> binary search per subset = <strong>O(m log m + 2<sup>k</sup> log m)</strong> = <strong>{est22['optimized_ops']:,} ops</strong> ({est22['speedup_vs_scan']:,.2f}&times; fewer ops than scanning, {est22['speedup_vs_resort']:,.2f}&times; fewer than re-sorting).
        <br />
        <strong>k = 35 Intractability &amp; Sacrificed Guarantees:</strong> Enumerating <em>2<sup>35</sup> = {est22['k35_subsets']:,}</em> crate subsets exceeds practical compute budgets (minutes to hours even in low-level code). Our polynomial fallback (ratio-sorted beam search over the top <em>B</em> candidate states plus O(log m) prefix fill) finishes in <strong>{t22['k35_fallback_demo']['elapsed_ms']:.2f} ms</strong> (value {t22['k35_fallback_demo']['heuristic_value']} across {t22['k35_fallback_demo']['candidates_evaluated']} evaluated states), but <strong>sacrifices global optimality guarantees</strong>: pruning lower-density crate combinations can discard a subset of slightly lower ratio items that packs total weight <em>W</em> more tightly.
      </div>
      {_figure(svgs["fig2_2_hybrid_scaling.svg"], "Version 1 vs Version 2 runtime as bulk item count m increases (Task 2.2).")}

      <h3 class="task-title">Task 2.3 — Stress-Test Greedy on 0/1 Indivisible Crates</h3>
      <p>
        <strong>3-Item Counterexample (W = 50):</strong> Items <code>(10, 60)</code> [r=6], <code>(20, 100)</code> [r=5], <code>(30, 120)</code> [r=4].
        Fractional optimal is {t23['counterexample_3_item']['fractional_opt']}, 0/1 Greedy picks <code>10 + 20 = {t23['counterexample_3_item']['greedy_01']}</code> (leaving 20 kg empty), while 0/1 DP and Exhaustive pick <code>20 + 30 = {t23['counterexample_3_item']['exact_01_dp']}</code>.
        Over <strong>{st23['num_instances']} random trials (n = {st23['n']})</strong>, greedy matched the exact optimum <strong>{st23['greedy_exact_optimal_pct']}%</strong> of the time (<strong>fails 47.5%</strong>, avg gap <strong>{st23['avg_optimality_gap_pct']}%</strong>, max gap <strong>{st23['max_optimality_gap_pct']}%</strong>), while <strong>O(nW) DP</strong> matched Exhaustive on all {st23['num_instances']}/{st23['num_instances']} trials in {st23['total_dp_ms']:.2f} ms vs {st23['total_exhaustive_ms']:.2f} ms.
      </p>
      <div class="proof-box">
        <strong>Why O(nW) DP Beats Exhaustive O(2<sup>n</sup>) When W Is Moderately Bounded:</strong>
        Exhaustive subset search checks every combination of <em>n</em> crates independently (2<sup>n</sup> states), exploding once <em>n &gt; 25</em> regardless of weight capacity. Bottom-up DP is <strong>pseudo-polynomial</strong> in numeric integer capacity <em>W</em>: it collapses all item subsets sharing the same prefix count <em>i</em> and integer weight <em>w</em> into a single optimal state <code>dp[i][w]</code>, trading exponential growth in <em>n</em> for linear dependence on <em>W</em> (ideal when weights are moderate integers, whereas <em>2<sup>n</sup></em> beats DP only when <em>n</em> is tiny or <em>W</em> is fractional/huge like 10<sup>9</sup>).
      </div>
      {_figure(svgs["fig2_3_knapsack_gap.svg"], "200-trial 0/1 Knapsack optimality-gap distribution (Task 2.3).")}

      <h3 class="task-title">Task 2.4 — Dispatch Dual-Drone Squadron (Sequential vs 3^n vs W1+W2 UB)</h3>
      <p>
        <strong>Concrete Failing Instance (W1 = {fi24['w1']} kg, W2 = {fi24['w2']} kg):</strong>
        Pool = <code>Telemetry Hub A (6, 13)</code>, <code>Cryo Cell B (5, 10)</code>, <code>Cryo Cell C (5, 10)</code>, <code>Optical Pod D (4, 7)</code>.
      </p>
      <table>
        <thead><tr><th>Dispatch Strategy</th><th>Complexity</th><th class="num">Concrete Failing Case</th><th class="num">25 Random Trials (n = 10) Summary</th></tr></thead>
        <tbody>
          <tr class="warn-row"><td><strong>Sequential Ratio-Greedy</strong></td><td>O(n log n)</td><td class="num"><strong>{fi24['greedy_value']}</strong> (D1: A+D, D2: B)</td><td class="num">Suboptimal on {sum24['greedy_suboptimal_count']}/{sum24['trials']} (avg gap {sum24['avg_greedy_gap_pct']}%)</td></tr>
          <tr class="best-row"><td><strong>Exhaustive 3<sup>n</sup> Search</strong></td><td>&Theta;(3<sup>n</sup>)</td><td class="num"><strong>{fi24['exact_3n_value']}</strong> (D1: B+C, D2: A)</td><td class="num">Exact optimum reference (100% optimal)</td></tr>
          <tr><td><strong>Fractional (W1 + W2) Upper Bound</strong></td><td>O(n log n)</td><td class="num"><strong>{fi24['upper_bound_value']}</strong> (18 kg pooled)</td><td class="num">Average +{sum24['avg_ub_gap_pct']}% ceiling above exact 3<sup>n</sup></td></tr>
        </tbody>
      </table>
      <p>
        <strong>Upper Bound Tightness:</strong> The <em>W1 + W2</em> fractional bound is strictly a ceiling because it relaxes <em>both</em> discrete bin boundaries (splitting a crate between Drone 1 and Drone 2) and item indivisibility, leaving an average <strong>{sum24['avg_ub_gap_pct']}%</strong> gap above the true 3<sup>n</sup> optimum.
      </p>
    </section>
    """


def _render_case3(c3: dict[str, Any], svgs: dict[str, str]) -> str:
    t31 = c3["task_3_1"]
    t32 = c3["task_3_2"]
    t33 = c3["task_3_3"]
    t34 = c3["task_3_4"]

    t31_rows = "".join(
        f"<tr class='{'warn-row' if r['n'] == 20 else ''}'>"
        f"<td class='num'>{r['n']}</td><td class='num'>{r['moves']:,}</td>"
        f"<td class='num'>{r['seconds']:,.0f} s</td><td class='num'>{r['minutes']:,.2f} m</td>"
        f"<td class='num'>{r['hours']:,.2f} h</td><td class='num'>{r['days']:,.2f} days</td></tr>"
        for r in t31["transfer_time_45s"]
    )

    t32_rows = "".join(
        f"<tr><td class='num'>{r['n']}</td><td class='num'>{r['total_moves']:,}</td>"
        f"<td class='num'>{r['simulated_cost']:,}</td><td class='num'>{r['closed_form_cost']:,}</td>"
        f"<td>{'PASS' if r['matches_formula'] else 'FAIL'}</td>"
        f"<td>Modules {r['max_wear_modules']} ({r['max_wear_cost']:,} cr)</td></tr>"
        for r in t32["verification_table_1_to_10"]
    )

    t33_rows = "".join(
        f"<tr><td class='num'>{r['n']}</td><td class='num'>{r['result']:,}</td>"
        f"<td class='num'>{r['naive_calls']:,}</td><td class='num'>{r['naive_ms']:.3f}</td>"
        f"<td class='num'>{r['dp_ops']}</td><td class='num highlight-row'>{r['dp_ms']:.4f}</td></tr>"
        for r in t33["benchmarks"]
    )

    t34_rows = "".join(
        f"<tr><td class='num'>{r['n']:,}</td><td class='num'>{r['sequential_comparisons']:,}</td>"
        f"<td class='num highlight-row'>{r['divide_conquer_comparisons']:,}</td>"
        f"<td class='num'>{r['reduction_pct']:.2f}%</td><td>{'Exact Match' if r['results_match'] else 'Mismatch'}</td></tr>"
        for r in t34["comparisons_table"]
    )

    return f"""
    <section class="page-break" id="sec-case3">
      <h2 class="section-title">Case 3: Hangar Automation &amp; Flight Path Combinatorics</h2>

      <h3 class="task-title">Task 3.1 — Automated Battery Stack Re-indexing (Tower of Hanoi)</h3>
      <pre class="code-block">def transfer_stack(n, bay_A, bay_B, bay_C):
  if n == 0: return                      # Base case: zero modules remaining
  transfer_stack(n - 1, bay_A, bay_C, bay_B)
  move_single_module(bay_A -&gt; bay_C)      # +45 seconds robotic actuation
  transfer_stack(n - 1, bay_B, bay_A, bay_C)</pre>
      <div class="proof-box">
        <strong>Recurrence &amp; Master Theorem Exclusion:</strong> Let <em>M(n)</em> be move count: <code>M(n) = 2M(n &minus; 1) + 1</code> with <code>M(0) = 0, M(1) = 1</code>. Backward substitution:
        <div class="math-line">M(n) = 2[2M(n&minus;2) + 1] + 1 = 2<sup>2</sup>M(n&minus;2) + 2 + 1 = &hellip; = 2<sup>k</sup>M(n&minus;k) + &sum;<sub>j=0..k-1</sub> 2<sup>j</sup> &rArr; <strong>M(n) = 2<sup>n</sup> &minus; 1 &isin; &Theta;(2<sup>n</sup>)</strong></div>
        Master Theorem requires divide-and-conquer reduction <em>T(n/b)</em> (subproblem shrinks multiplicatively); here size reduces subtractively (<em>n &minus; 1</em>), causing exponential branching. For safety, cap hangar stacks at <strong>n &le; {t31['recommended_max_stack_height']} modules</strong> (&le; 3.19 hours).
      </div>
      <table>
        <thead><tr><th class="num">Stack n</th><th class="num">Moves (2^n - 1)</th><th class="num">Seconds</th><th class="num">Minutes</th><th class="num">Hours</th><th class="num">Days</th></tr></thead>
        <tbody>{t31_rows}</tbody>
      </table>

      <h3 class="task-title">Task 3.2 — Battery Wear &amp; Closed-Form Cost Induction</h3>
      <div class="proof-box">
        <strong>Proof by Induction (Moves per Module &amp; Total Cost C(n)):</strong>
        <ol>
          <li><strong>Moves of Module <em>i</em>:</strong> Base <em>n = 1</em> moves Module 1 exactly <code>2^(1-1) = 1</code> time. Assume true for <em>n - 1</em>: to shift an <em>n</em>-stack, step 1 moves modules <code>1..n-1</code> once, step 2 moves bottom heavy module <em>n</em> <code>1 = 2^(n-n)</code> time, step 3 moves <code>1..n-1</code> again. Thus each <code>i &lt; n</code> moves <code>2 &middot; 2^(n-1-i) = 2^(n-i)</code> times, and total moves equal <code>&sum;<sub>i=1..n</sub> 2^(n-i) = 2^n - 1</code>.</li>
          <li><strong>Closed Form for C(n) = &sum;<sub>i=1..n</sub> i &middot; 2<sup>n&minus;i</sup>:</strong> Let <em>S = C(n) = 1&middot;2<sup>n&minus;1</sup> + 2&middot;2<sup>n&minus;2</sup> + &hellip; + n&middot;2<sup>0</sup></em>. Multiply by 2: <em>2S = 1&middot;2<sup>n</sup> + 2&middot;2<sup>n&minus;1</sup> + &hellip; + n&middot;2<sup>1</sup></em>. Subtracting gives <em>C(n) = 2<sup>n</sup> + 2<sup>n&minus;1</sup> + &hellip; + 2<sup>1</sup> &minus; n = (2<sup>n+1</sup> &minus; 2) &minus; n</em> &rArr; <strong>C(n) = 2<sup>n+1</sup> &minus; n &minus; 2</strong>.</li>
          <li><strong>Peak Wear Tie:</strong> Comparing Module 1 (<code>1 &middot; 2^(n-1)</code>) and Module 2 (<code>2 &middot; 2^(n-2) = 2^(n-1)</code>) shows both tie at the maximum <strong>2<sup>n&minus;1</sup> for all n &ge; 2</strong>.</li>
        </ol>
      </div>
      <table>
        <thead><tr><th class="num">n</th><th class="num">Total Moves</th><th class="num">Simulated Cost</th><th class="num">Closed-Form 2^(n+1)-n-2</th><th>Match</th><th>Peak Wear Tie</th></tr></thead>
        <tbody>{t32_rows}</tbody>
      </table>
      {_figure(svgs["fig3_2_module_wear.svg"], "Wear cost across modules 1..5 showing Modules 1 and 2 tied at 16 (Task 3.2).")}

      <h3 class="task-title">Task 3.3 — Waypoint Hop Sequences (Recursion Tree &amp; DP Speedup)</h3>
      <div class="proof-box">
        <strong>Exponential Bounds Proof (<code>T(n) = T(n&minus;1) + T(n&minus;2) + 1</code>, <code>T(1)=T(2)=1</code>):</strong>
        <ul>
          <li><strong>Upper Bound <em>T(n) &le; 2<sup>n</sup></em>:</strong> Base <code>n=1 (1 &le; 2), n=2 (1 &le; 4)</code>. Induction: <code>T(n) &le; 2^(n-1) + 2^(n-2) + 1 &lt; 2^(n-1) + 2^(n-1) = 2^n</code>.</li>
          <li><strong>Lower Bound <em>T(n) &ge; 2<sup>n/2</sup></em> (<em>n &ge; 3</em>):</strong> Base <code>n=3: T(3) = 3 &ge; 2^1.5 &approx; 2.83</code>, <code>n=4: T(4) = 5 &ge; 2^2 = 4</code>. Induction: <code>T(n) &gt; 2T(n &minus; 2) &ge; 2 &middot; 2^((n-2)/2) = 2^(n/2)</code>. So naive recursion grows exponentially because the same subproblems are recomputed repeatedly (for example, <em>R(3)</em> is computed <strong>3 times</strong> at <em>n=6</em>).</li>
        </ul>
      </div>
      {_figure(svgs["fig3_3_recursion_tree.svg"], "Full call tree for R(6)=13 showing 15 calls and overlapping subproblem clusters (Task 3.3).")}
      <table>
        <thead><tr><th class="num">Altitude n</th><th class="num">R(n) Sequences</th><th class="num">Naive Calls</th><th class="num">Naive (ms)</th><th class="num">DP Loop Ops</th><th class="num">DP (ms)</th></tr></thead>
        <tbody>{t33_rows}</tbody>
      </table>
      {_figure(svgs["fig3_3_hops_speedup.svg"], "Empirical explosion of recursive calls through n=40 vs O(n) iterative DP (Task 3.3).")}

      <h3 class="task-title">Task 3.4 — Min-Max Sensor Calibration (Constant-Factor Tournament)</h3>
      <div class="grid-2">
        <pre class="code-block"># Method A: Two Sequential Scans (2n - 2 comps)
def minmax_sequential(a):
  lo = hi = a[0]
  for x in a[1:]:
    if x < lo: lo = x        # n - 1 comparisons
  for x in a[1:]:
    if x > hi: hi = x        # n - 1 comparisons
  return lo, hi</pre>
        <pre class="code-block"># Method B: Divide & Conquer Tournament (3n/2 - 2)
def minmax_dc(a, lo, hi):
  if lo == hi: return a[lo], a[lo]
  if lo + 1 == hi: return (min(a[lo],a[hi]), max(a[lo],a[hi]))
  mid = (lo + hi) // 2
  lmin, lmax = minmax_dc(a, lo, mid)
  rmin, rmax = minmax_dc(a, mid + 1, hi)
  return (lmin if lmin <= rmin else rmin), (lmax if lmax >= rmax else rmax)</pre>
      </div>
      <div class="proof-box">
        <strong>Tournament Recurrence Derivation (<em>n = 2<sup>k</sup></em>):</strong> Method A scans twice for <code>(n &minus; 1) + (n &minus; 1) = 2n &minus; 2</code> comparisons. Method B pairs leaves (<code>C(2) = 1</code>) and combines two halves using 2 comparisons (<code>min</code> + <code>max</code>):
        <div class="math-line">C(n) = 2C(n/2) + 2, &nbsp; C(2) = 1</div>
        <ul>
          <li><strong>Master Theorem (Case 1):</strong> <em>a = 2, b = 2 &rArr; n<sup>log<sub>2</sub> 2</sup> = n</em>, while <em>f(n) = 2 = O(n<sup>1&minus;&epsilon;</sup>)</em> &rArr; <strong>C(n) = &Theta;(n)</strong>.</li>
          <li><strong>Backward Substitution (<em>n = 2<sup>k</sup></em>):</strong> Expanding <em>k &minus; 1</em> levels to <em>C(2) = 1</em>: <em>C(n) = 2<sup>k&minus;1</sup>C(2) + &sum;<sub>j=0..k-2</sub> 2<sup>j</sup>&middot;2 = (n/2)&middot;1 + 2(n/2 &minus; 1)</em> &rArr; <strong>C(n) = <span class="frac"><span>3</span><span>2</span></span>n &minus; 2</strong>. Same <strong>&Theta;(n)</strong> order, with a <strong>25%</strong> smaller constant factor.</li>
        </ul>
      </div>
      <table>
        <thead><tr><th class="num">Sensors n</th><th class="num">Method A (2n-2)</th><th class="num">Method B (1.5n-2)</th><th class="num">Savings (%)</th><th>Verification</th></tr></thead>
        <tbody>{t34_rows}</tbody>
      </table>
    </section>
    """


def _render_case4(c4: dict[str, Any], svgs: dict[str, str]) -> str:
    t41 = c4["task_4_1"]
    t42 = c4["task_4_2"]
    t43 = c4["task_4_3"]

    f1_9_order = ("F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9")
    spec_rows: list[str] = []
    for fid in f1_9_order:
        sp = t41["specs"][fid]
        run = t41["audit_runs"][fid]
        if "status" in run:
            audit_str = f"<span class='badge badge-err'>DEFECT (n={run['n']}, abort@{run['steps_before_abort']})</span>"
            row_cls = "warn-row"
        else:
            audit_str = f"n={run['n']}: ops={run['work_ops']:,}, calls={run['recursive_calls']:,}"
            row_cls = ""
        spec_rows.append(
            f"<tr class='{row_cls}'><td class='nowrap'><strong>{fid}</strong></td><td>{_esc(sp['basic_operation'])}</td>"
            f"<td><code>{_esc(sp['recurrence'])}</code></td><td>{_esc(sp['master_theorem'])}</td>"
            f"<td><strong>{_esc(sp['tight_theta'])}</strong></td><td>{audit_str}</td></tr>"
        )

    defect_cards = "".join(
        f"<div class='callout-defect'>"
        f"<strong>{ _esc(rep['fragment']) }</strong> — <span class='badge badge-err'>Min Fail: {_esc(rep['minimal_failing_input'])}</span> "
        f"<span class='badge badge-ok'>Patched: {_esc(rep['revised_complexity'])}</span>"
        f"<p style='margin-top:4px'>{_esc(rep['bug_explanation'])}</p>"
        f"<pre class='code-block'>{_esc(rep['patched_code'])}</pre>"
        f"</div>"
        for rep in t42["defect_report"]
    )

    def _fmt_f5_naive(r: dict[str, Any]) -> str:
        if r["naive_status"] == "TIMEOUT":
            return f"{r['extrapolated_naive_hours']} hrs (est)"
        return f"{r['naive_ms']:.3f} ms"

    f5_rows = "".join(
        f"<tr class='{'warn-row' if r['naive_status'] == 'TIMEOUT' else ''}'>"
        f"<td class='num'>{r['n']}</td>"
        f"<td>{'TIMEOUT (&gt;' + str(r.get('timeout_cap_sec', 2)) + 's)' if r['naive_status'] == 'TIMEOUT' else 'MEASURED'}</td>"
        f"<td class='num'>{r['theoretical_calls']:,}</td>"
        f"<td class='num'>{_fmt_f5_naive(r)}</td>"
        f"<td class='num highlight-row'>{r['optimized_o1_ms']:.4f} ms</td>"
        f"<td class='num'>{r['general_ologn_ms']:.4f} ms</td></tr>"
        for r in t43["f5_comparison"]
    )

    f8_rows = "".join(
        f"<tr><td class='num'>{r['n']}</td><td class='num'>{r['value']:,}</td>"
        f"<td class='num'>{r['naive_calls']:,}</td><td class='num'>{r['naive_ms']:.3f} ms</td>"
        f"<td class='num highlight-row'>{r['dp_ops']} ops / {r['dp_ms']:.4f} ms</td>"
        f"<td class='num highlight-row'>{r['matrix_ops']} ops / {r['matrix_ms']:.4f} ms</td></tr>"
        for r in t43["f8_comparison"]
    )

    pv = t42["patched_verification"]
    return f"""
    <section class="page-break" id="sec-case4">
      <h2 class="section-title">Case 4: Flight Controller Code Audit (Fragments F1–F9)</h2>

      <h3 class="task-title">Task 4.1 — Asymptotic Analysis, Summations &amp; Master Theorem Audit</h3>
      <table>
        <thead>
          <tr><th class="nowrap">Frag</th><th>Basic Op</th><th>Summation / Recurrence</th><th>Master Theorem Check</th><th>Tight &Theta;</th><th>Hardware Audit</th></tr>
        </thead>
        <tbody>{''.join(spec_rows)}</tbody>
      </table>

      <div class="proof-box">
        <strong>Step-by-Step Mathematical Derivations:</strong>
        <ul>
          <li><strong>F1:</strong> &sum;<sub>i=1..n</sub> i = n(n+1)/2 = <strong>&Theta;(n<sup>2</sup>)</strong>. &nbsp;|&nbsp; <strong>F2:</strong> Inner sum halves geometrically: &sum;<sub>k=0..&lfloor;log<sub>2</sub> n&rfloor;</sub> &lfloor;n/2<sup>k</sup>&rfloor; &lt; 2n = <strong>&Theta;(n)</strong>. &nbsp;|&nbsp; <strong>F3:</strong> Outer loop doubles (&lfloor;log<sub>2</sub> n&rfloor; + 1 iterations), inner loops <em>n</em> &rArr; <strong>&Theta;(n log n)</strong>.</li>
          <li><strong>F4:</strong> <code>T(n) = 2T(n/2) + &Theta;(n)</code> &rArr; <strong>Master Theorem Case 2</strong> (<em>a=2, b=2, f(n)=n=&Theta;(n<sup>log<sub>2</sub> 2</sup>)</em>) &rArr; <strong>&Theta;(n log n)</strong>.</li>
          <li><strong>F6:</strong> <code>T(n) = T(n/3) + &Theta;(n<sup>2</sup>)</code> &rArr; <strong>Master Theorem Case 3</strong> (<em>a=1, b=3, n<sup>0</sup>=1, f(n)=n<sup>2</sup>=&Omega;(n<sup>0+&epsilon;</sup>)</em>, regularity: <em>(n/3)<sup>2</sup> = n<sup>2</sup>/9 &le; c&middot;n<sup>2</sup></em> with <em>c=1/9&lt;1</em>) &rArr; <strong>&Theta;(n<sup>2</sup>)</strong>.</li>
          <li><strong>F9:</strong> Sequential dominance: <em>&Theta;(n) + &Theta;(n<sup>2</sup>) = <strong>&Theta;(n<sup>2</sup>)</strong></em>.</li>
          <li><strong>Master Theorem Violations (F5 &amp; F8):</strong> Master Theorem strictly governs divide-and-conquer recurrences <code>T(n) = aT(n/b) + f(n)</code>. <strong>F5</strong> (<code>2T(n&minus;1)</code>) and <strong>F8</strong> (<code>T(n&minus;1) + T(n&minus;2)</code>) shrink input sizes <em>subtractively</em> rather than multiplicatively, yielding exponential complexity (&Theta;(2<sup>n</sup>) and &Theta;(&phi;<sup>n</sup>) respectively after repair).</li>
        </ul>
      </div>

      <h3 class="task-title">Task 4.2 — Structured Defect &amp; Infinite-Loop Audit Report</h3>
      {defect_cards}
      <div class="callout-pass">
        <strong>Verified Patched Runs:</strong> <code>F7(1) = {pv['F7_n1_ops']} op</code>, <code>F7(16) = {pv['F7_n16_ops']} ops</code> |
        <code>F8(0) = {pv['F8_n0']['value']} ({pv['F8_n0']['calls']} call)</code>,
        <code>F8(2) = {pv['F8_n2']['value']} ({pv['F8_n2']['calls']} calls)</code>,
        <code>F8(10) = {pv['F8_n10']['value']} ({pv['F8_n10']['calls']} calls)</code>.
      </div>

      <h3 class="task-title">Task 4.3 — Speeding Up the Slowest Fragments (F5 &amp; F8)</h3>
      <div class="callout-warn">
        <strong>Measuring F5 and F8 at n = 40 (Timeout + Estimate):</strong>
        After patching, the slowest fragments are <strong>F5</strong> (&Theta;(2<sup>n</sup>)) and <strong>F8</strong> (&Theta;(&phi;<sup>n</sup>)). At <em>n = 40</em>, F8 makes ~<code>3.31 &times; 10<sup>8</sup></code> calls and runs in ~20.6s in Python. F5 would need <code>2<sup>41</sup> &minus; 1 = 2,199,023,255,551</code> calls, so we measure F5 up to <em>n = 24</em>, get the time per call <em>t<sub>call</sub></em>, stop <em>n = 30, 40</em> at a 2s timeout, and estimate F5(40) (~<strong>54.21 hours</strong>) next to our <strong>&Theta;(1)</strong> version (<code>0.0019 ms</code>).
      </div>
      <div class="grid-2">
        <pre class="code-block">// F5 Optimized: Theta(1) zero invariant
int g_optimized(int n) {{
  if (n <= 0) return 0;
  // 2^n * g(0) == 0 algebraically!
  return 0;
}}</pre>
        <pre class="code-block">// F8 Optimized: DP O(n) & Matrix O(log n)
int k_dp(int n) {{
  if (n <= 1) return 1;
  int a = 1, b = 1;
  for (int i = 2; i <= n; i++) {{
    int c = a + b; a = b; b = c;
  }}
  return b;
}}
// Matrix: [[F(n+1),F(n)],[F(n),F(n-1)]] = [[1, 1], [1, 0]]^n
// Binary exponentiation takes O(log n).</pre>
      </div>

      <h4>Fragment F5 Benchmark Table (n = 10..40, Naive vs Optimized)</h4>
      <table>
        <thead><tr><th class="num">n</th><th>Naive Status</th><th class="num">2^(n+1)-1 Calls</th><th class="num">Naive Measured / Est.</th><th class="num">Opt &Theta;(1)</th><th class="num">General 2^n &Theta;(log n)</th></tr></thead>
        <tbody>{f5_rows}</tbody>
      </table>

      <h4>Fragment F8 Benchmark Table (n = 10..40, Naive &Theta;(&phi;^n) vs DP &Theta;(n) vs Matrix &Theta;(log n))</h4>
      <table>
        <thead><tr><th class="num">n</th><th class="num">F8(n) Value</th><th class="num">Naive Calls</th><th class="num">Naive Measured</th><th class="num">Iterative DP &Theta;(n)</th><th class="num">2&times;2 Matrix &Theta;(log n)</th></tr></thead>
        <tbody>{f8_rows}</tbody>
      </table>
      {_figure(svgs["fig4_3_optimization_collapse.svg"], "Measured and estimated runtimes for F5 and F8 across n=10..40 (Task 4.3).")}
    </section>
    """


def build_report() -> None:
    benchmarks = json.loads(BENCHMARKS_PATH.read_text(encoding="utf-8"))
    svgs = generate_all_svgs(benchmarks, ASSETS_DIR)
    (ASSETS_DIR / "skynetix_logo.svg").write_text(_render_brand_banner_svg(), encoding="utf-8")

    toolbar = f"""
    <header class="toolbar no-print">
      <div class="toolbar-brand">
        {_render_logo_svg(28)}
        <div><strong>SkyNetix Technical Report</strong> &middot; Printable A4 Edition (from <code>benchmarks.json</code>)</div>
      </div>
      <nav aria-label="Report Sections">
        <a href="#sec-exec">Summary</a>
        <a href="#sec-case1">Case 1</a>
        <a href="#sec-case2">Case 2</a>
        <a href="#sec-case3">Case 3</a>
        <a href="#sec-case4">Case 4</a>
      </nav>
      <button type="button" class="print-btn" onclick="window.print()">Print / Export PDF</button>
    </header>
    """

    full_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SkyNetix Autonomous Drone Fleet — Technical Report</title>
  <style>{_build_css()}</style>
</head>
<body>
  {toolbar}
  <main class="document">
    {_render_cover_and_exec(benchmarks)}
    {_render_case1(benchmarks['case_1'], svgs)}
    {_render_case2(benchmarks['case_2'], svgs)}
    {_render_case3(benchmarks['case_3'], svgs)}
    {_render_case4(benchmarks['case_4'], svgs)}
  </main>
  <script>
    if (window.location.search.indexOf("embed=1") !== -1) {{
      document.body.classList.add("embedded-view");
    }}
  </script>
</body>
</html>
"""
    OUTPUT_HTML.write_text(full_html, encoding="utf-8")
    WEB_REPORT_HTML.parent.mkdir(parents=True, exist_ok=True)
    WEB_REPORT_HTML.write_text(full_html, encoding="utf-8")
    print(f"Generated {OUTPUT_HTML} ({len(full_html):,} bytes) + {len(svgs)} SVGs in {ASSETS_DIR}")


if __name__ == "__main__":
    build_report()
