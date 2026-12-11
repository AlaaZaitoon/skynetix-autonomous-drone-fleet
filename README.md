<p align="center">
  <img src="./report/assets/skynetix_logo.svg" alt="SkyNetix Autonomous Drone Fleet" width="360" />
</p>

# SkyNetix Autonomous Drone Fleet

Algorithm design, mathematical analysis, pure-Python benchmark harness, printable technical report, and an interactive Next.js step-by-step visualizer covering **4 operational cases and 15 tasks**.

- **Live Web App:** https://skynetix-hue.vercel.app
- **Presentation Slides:** https://www.canva.com/d/yUx0z8q9uraZMhE
- **Printable Report:** [SkyNetix_Technical_Report.pdf](report/SkyNetix_Technical_Report.pdf) | [SkyNetix_Technical_Report.html](report/SkyNetix_Technical_Report.html)

---

## Team Members

| Student Name | Member ID | Assigned Scope |
| --- | --- | --- |
| Alaa Abdelmagid | `8241626` | Case 1 (`Tasks 1.1–1.4`) & Interactive UI Architecture |
| Abdullah Elbadry | `8241629` | Case 2 (`Tasks 2.1–2.3`) & `W = 100 kg` Hand-Trace |
| Abdulsalam Salim | `8241597` | Case 3 (`Tasks 3.1–3.4`) & Recurrence Proofs |
| Karim Amr | `8241368` | Case 4 (`Tasks 4.1–4.3`: `F1–F9` Audit & Optimization) |
| Omar Abdelghany | `8241592` | Case 2 (`Task 2.4`), Test Harness, Benchmarks & Report |

---

## Project Architecture

```text
SKYNETIX/
├── submission/           # Pure Python 3 Standard Library grading package (zero external deps)
│   ├── Case_1/           # Priority sorting, duplicate detection, NFZ search, log merge
│   ├── Case_2/           # Fractional, hybrid, 0/1 stress test, dual-drone, W=100 hand-trace
│   ├── Case_3/           # Battery Hanoi, wear induction, canyon waypoint hops, min-max sensors
│   ├── Case_4/           # F1–F9 complexity audit, defect patches, F5/F8 speedups
│   ├── harness/          # Operation counters (Metrics) & CLI benchmark runner
│   ├── output/           # Generated benchmarks.json (--full hardware run)
│   └── tests/            # 32 Python unittest verification tests
├── report/               # Printable A4 Technical Report (HTML5 + PDF + 9 vector SVG figures)
│   ├── generate_report.py
│   ├── svg_charts.py
│   ├── test_report.py
│   ├── assets/           # Brand logo SVG + 9 empirical SVG charts
│   ├── SkyNetix_Technical_Report.html
│   └── SkyNetix_Technical_Report.pdf
└── mission-control/      # Interactive Next.js 16 + TypeScript step-by-step UI & Compare Mode
    ├── src/engine/       # Deterministic TypeScript trace engines matching Python outputs (17 tests)
    ├── src/components/   # Airspace radar hub, 15 task arenas, telemetry, audio, /report viewer
    └── public/           # Synced benchmarks.json, brand icon, and downloadable report assets
```

---

## Cases & Tasks Overview

| Case | Tasks | Key Algorithms & Verified Results |
| --- | --- | --- |
| **Case 1** — Telemetry & Logs | `1.1–1.4` | 5 sorting strategies + two-hub merge (`Θ(N log N)`), duplicate crossover (`N₀ = 48` time / `8` comps), recursive binary search (`21` calls incl. `-1` @ `10⁶`, `q* = 40` avg), 3 update-merge regimes (`10,000` master). |
| **Case 2** — Cargo & Squadron | `2.1–2.4` + Hand-Trace | Exchange-argument proof + 2 counterexamples, Hybrid V1 vs V2 prefix binary search (`5,468×`–`90,818×` ops speedup at `k=20, m=10⁵`) + `k=35` beam fallback, 200-trial `0/1` test (`47.5%` greedy fail rate vs `O(nW)` DP), dual-drone `3ⁿ` & `W₁+W₂` bound (`30 < 33 ≤ 36.5`), `W=100 kg` (`250 / 280 / 292`). |
| **Case 3** — Hangar & Paths | `3.1–3.4` | Hanoi `2ⁿ − 1` moves (`546.13` days @ `n=20, 45s/move`), wear induction `C(n) = 2ⁿ⁺¹ − n − 2` (Modules 1 & 2 tie), canyon hops `R(6)=13` tree (`15` calls) vs `O(n)` DP (`204.7M` calls vs `38` ops @ `n=40`), min-max tournament (`1.5n − 2` vs `2n − 2`, `25%` reduction). |
| **Case 4** — Code Audit | `4.1–4.3` | Complete `F1–F9` summation/recurrence/Master Theorem audit, infinite-loop patches (`F7`: `j *= 2`, `F8`: `n <= 1`, `F5`: `n <= 0`), and optimization collapse (`F5(40)` `~54.21h` est. → `Θ(1)`; `F8(40)` `20.56s` → `O(n)` DP / `O(log n)` 2×2 Matrix). |

---

## How to Run

### 1. Python Grading Code (`submission/`)

Runs on **Python 3 Standard Library only** (`pip install` is not required).

```bash
# Run all 32 unit tests from repository root
python -m unittest discover -s submission/tests -t submission -v

# Run fast benchmarks across all 4 cases
cd submission
python -m harness.runner --quick

# Run full hardware benchmarks (includes n = 40 runs with F5 timeout guard)
python -m harness.runner --full
```

### 2. Technical Report (`report/`)

Pre-built offline outputs are included at [SkyNetix_Technical_Report.pdf](report/SkyNetix_Technical_Report.pdf) and [SkyNetix_Technical_Report.html](report/SkyNetix_Technical_Report.html).

```bash
# Regenerate HTML + 9 SVG charts + synced UI report copy, then validate
python report/generate_report.py
python -m unittest report/test_report.py -v
```

### 3. Interactive Mission Control UI (`mission-control/`)

```bash
cd mission-control
npm install
npm run dev
```

Open **`http://localhost:3000`** to access:
- **Airspace Fleet Map (`/`)** — interactive quad-sector navigation hub
- **Task Arenas (`/sector/[caseId]/[taskId]`)** — live code tracing, play/pause/step-back controls, custom inputs, and split-screen **Compare Mode**
- **Report Viewer (`/report`)** — embedded printable technical report with one-click PDF download and print trigger

Run TypeScript engine verification & production checks:

```bash
cd mission-control
npx tsx --test src/engine/case1/__tests__/case1.test.ts src/engine/case2/__tests__/case2.test.ts src/engine/case3/__tests__/case3.test.ts src/engine/case4/__tests__/case4.test.ts
npx tsc --noEmit
npm run lint
npm run build
```
