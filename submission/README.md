# SkyNetix Autonomous Drone Fleet — Algorithm Submission

Pure **Python 3 Standard Library** implementation of all 4 Cases and 15 Tasks (`Case_1/` through `Case_4/`), backed by a unified operation-counting test harness (`harness/`) and automated `unittest` suite (`tests/`).

**Zero external dependencies required** (`pip install` is NOT needed).

## Team Members

| Student Name | Member ID | Assigned Scope |
| --- | --- | --- |
| Alaa Abdelmagid | `8241626` | Case 1 (`Tasks 1.1–1.4`) & Interactive UI Architecture |
| Abdullah Elbadry | `8241629` | Case 2 (`Tasks 2.1–2.3`) & `W=100` Hand-Trace |
| Abdulsalam Salim | `8241597` | Case 3 (`Tasks 3.1–3.4`) & Recurrence Proofs |
| Karim Amr | `8241368` | Case 4 (`Tasks 4.1–4.3`: `F1–F9` Audit & Optimization) |
| Omar Abdelghany | `8241592` | Case 2 (`Task 2.4`), Test Harness, Benchmarks & Report |

---

## Directory Structure

```text
submission/
├── Case_1/
│   ├── task1_1_prioritize.py         # Insertion, Selection, Merge, Quick (median-of-3), Adaptive Hybrid
│   ├── task1_2_duplicates.py         # Brute Force O(N^2) vs Sort-then-Scan + N0 crossover finder
│   ├── task1_3_nfz_search.py         # Linear vs Iterative/Recursive Binary Search + break-even q
│   └── task1_4_merge_updates.py      # Append+Re-sort, Two-Pointer Merge, Binary Insert+Shift
├── Case_2/
│   ├── task2_1_fractional_knapsack.py # Ratio, Value, Lowest-Weight heuristics + counterexamples
│   ├── task2_2_hybrid_cargo.py        # Naive O(2^k*m log m) vs Prefix+BinarySearch O(m log m + 2^k log m) + k=35 fallback
│   ├── task2_3_01_stress_test.py      # 3-item counterexample, 100x n=12 stress test, 2^n vs O(nW) DP
│   ├── task2_4_dual_drone.py          # Sequential Greedy vs 3^n Exhaustive vs (W1+W2) Upper Bound
│   └── hand_trace_instance.py         # Official MD 5-item Hand-Trace (W=100 kg: 250 / 280 / 292)
├── Case_3/
│   ├── task3_1_battery_hanoi.py       # Recursive Tower of Hanoi + 45s/move transfer table
│   ├── task3_2_wear_cost.py           # Inductive wear simulation vs 2^(n+1)-n-2 (n=1..10)
│   ├── task3_3_waypoint_hops.py       # Naive recursion (n=6 tree) vs O(n) DP (n=10..40)
│   └── task3_4_minmax_sensors.py      # Sequential (2n-2) vs Divide & Conquer (3n/2 - 2)
├── Case_4/
│   ├── task4_1_audit.py               # Safe guarded F1-F9 runners + complexity/Master Theorem metadata
│   ├── task4_2_patched.py             # Defect patches for F7 (j*=2), F8 (n<=1), F5 (n<=0)
│   └── task4_3_optimized.py           # F5 -> O(1)/O(log n) and F8 -> O(n) DP / O(log n) Matrix Exp
├── harness/
│   ├── metrics.py                     # Metrics dataclass, measure_call, plain-text table formatter
│   └── runner.py                      # Unified CLI runner exporting output/benchmarks.json
├── tests/
│   ├── test_harness.py
│   ├── test_case_1.py
│   ├── test_case_2.py
│   └── test_case_3_4.py
└── output/
    └── benchmarks.json                # Generated empirical hardware measurements
```

---

## How to Run

### 1. Run Full Verification Suite (`unittest`)
From the `SKYNETIX/` project root:
```bash
python -m unittest discover -s submission/tests -t submission -v
```
Or from inside `submission/`:
```bash
python -m unittest discover -s tests -v
```

### 2. Run Quick Benchmarks (All 4 Cases in ~1-2 seconds)
From inside `submission/`:
```bash
python -m harness.runner --quick
```
Or run a single case (`1`, `2`, `3`, or `4`):
```bash
python -m harness.runner --case 2 --quick
```

### 3. Run Full Benchmarks (Includes `n = 40` Timing)
From inside `submission/`:
```bash
python -m harness.runner --full
```

---

## Timing & Counting Notes

1. **Task 1.3 Base-Case Convention:** `binary_search_recursive` increments `metrics.recursive_calls += 1` at the start of `_recurse(low, high)`, so the terminal `low > high` call returning `-1` is included (`21` calls at $N = 10^6$). Both counts (`With Base Case = 21` and `Without Base Case = 20`) are saved in `metrics.extra` and `benchmarks.json`.
2. **Task 4.3 `n = 40` Timeout Safety:**
   - `F8` (patched Fibonacci recursion, $\Theta(\phi^n)$) executes up to `n = 40` in `--full` mode (`331,160,281` calls).
   - `F5` (`g(n) = g(n-1) + g(n-1)`, $\Theta(2^n)$) requires $2^{41} - 1 \approx 2.20 \times 10^{12}$ calls at `n = 40`. Rather than hanging for hours, `task4_3_optimized.py` measures `n = 10, 15, 20` (and `24` in `--full`), stops `n = 30` and `n = 40` with `TIMEOUT`, and estimates runtime using `(2^(n+1)-1) * t_call` alongside the $\Theta(1)$ version.
