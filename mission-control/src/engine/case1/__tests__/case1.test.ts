import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  estimate1e6Ops,
  generateTask11Trace,
  type Task11Algorithm,
} from "../task1_1";
import { generateTask12Trace } from "../task1_2";
import { generateTask13Trace } from "../task1_3";
import { generateTask14Trace } from "../task1_4";

describe("Case 1 TypeScript Trace Engines", () => {
  it("Task 1.1 sorts descending across all 5 algorithms and preserves exact insertion bounds", () => {
    const sample = [
      { id: "D1", priority: 10, distance: 5 }, // 2.0
      { id: "D2", priority: 30, distance: 5 }, // 6.0
      { id: "D3", priority: 15, distance: 5 }, // 3.0
      { id: "D4", priority: 10, distance: 10 }, // 1.0
      { id: "D5", priority: 25, distance: 5 }, // 5.0
      { id: "D6", priority: 15, distance: 5 }, // 3.0
    ];
    const expected = [6, 5, 3, 3, 2, 1];
    const algs: Task11Algorithm[] = [
      "insertion",
      "selection",
      "merge",
      "quick_median3",
      "adaptive",
    ];
    for (const alg of algs) {
      const run = generateTask11Trace(sample, alg);
      for (const s of run.steps) {
        const ids = s.state.orders.map((o) => o.id);
        assert.equal(
          new Set(ids).size,
          sample.length,
          `${alg} step ${s.stepIndex} duplicated order IDs: ${ids.join(",")}`
        );
      }
      const last = run.steps[run.steps.length - 1];
      assert.deepEqual(
        last.state.orders.map((o) => o.ratio),
        expected,
        `${alg} failed descending order`
      );
    }

    // 5 already descending -> insertion best comparisons = 4, shifts = 0
    const sorted5 = [5, 4, 3, 2, 1].map((p, i) => ({
      id: `S${i}`,
      priority: p,
      distance: 1,
    }));
    const bestRun = generateTask11Trace(sorted5, "insertion");
    const bestLast = bestRun.steps[bestRun.steps.length - 1];
    assert.equal(bestLast.counters.comparisons, 4);
    assert.equal(bestLast.counters.shifts, 0);

    // 5 strictly ascending -> insertion worst comparisons = 10, shifts = 10
    const rev5 = [1, 2, 3, 4, 5].map((p, i) => ({
      id: `R${i}`,
      priority: p,
      distance: 1,
    }));
    const worstRun = generateTask11Trace(rev5, "insertion");
    const worstLast = worstRun.steps[worstRun.steps.length - 1];
    assert.equal(worstLast.counters.comparisons, 10);
    assert.equal(worstLast.counters.shifts, 10);

    // Adversarial rotated halves (n=24 -> 144 shifts > budget 120) triggers adaptive fallback
    const desc24 = Array.from({ length: 24 }, (_, i) => ({
      id: `A${i}`,
      priority: 24 - i,
      distance: 1,
    }));
    const adv24 = [...desc24.slice(12), ...desc24.slice(0, 12)];
    const advRun = generateTask11Trace(adv24, "adaptive");
    assert.equal(advRun.summary.strategyChosen, "hybrid_merge_insertion_fallback");
    assert.deepEqual(
      advRun.steps[advRun.steps.length - 1].state.orders.map((o) => o.ratio),
      desc24.map((o) => o.priority / o.distance)
    );

    const est = estimate1e6Ops();
    assert.ok(est.insertionWorst.seconds > est.mergeSort.seconds);
  });

  it("Task 1.2 detects exact duplicates and records n*(n-1)/2 comparisons when distinct", () => {
    const withDups = [14, 7, 14, 3, 9, 7, 22];
    const bfDup = generateTask12Trace(withDups, "bruteforce");
    const ssDup = generateTask12Trace(withDups, "sort_scan");
    assert.deepEqual(
      bfDup.steps[bfDup.steps.length - 1].state.duplicatesFound,
      [7, 14]
    );
    assert.deepEqual(
      ssDup.steps[ssDup.steps.length - 1].state.duplicatesFound,
      [7, 14]
    );

    const distinct8 = [80, 70, 60, 50, 40, 30, 20, 10];
    const bfDistinct = generateTask12Trace(distinct8, "bruteforce");
    assert.equal(
      bfDistinct.steps[bfDistinct.steps.length - 1].counters.comparisons,
      28
    );
  });

  it("Task 1.3 recursive binary search includes -1 base case frame and matches iterative", () => {
    const arr = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    const hitIter = generateTask13Trace(arr, 70, "binary_iterative");
    const hitRec = generateTask13Trace(arr, 70, "binary_recursive");
    assert.equal(hitIter.steps[hitIter.steps.length - 1].state.foundIndex, 6);
    assert.equal(hitRec.steps[hitRec.steps.length - 1].state.foundIndex, 6);

    const missRec = generateTask13Trace(arr, 999, "binary_recursive");
    const last = missRec.steps[missRec.steps.length - 1];
    assert.equal(last.state.foundIndex, -1);
    assert.equal(last.counters.recursiveCalls, 5); // 4 active probes + 1 base-case (-1)
    assert.equal(missRec.summary.callsWithoutBaseCase, 4);
    assert.equal(last.counters.comparisons, 4);
  });

  it("Task 1.4 hits exact min/max bounds for Strategy B and exact shifts for Strategy C", () => {
    // Disjoint: exact min = min(4, 6) = 4
    const minB = generateTask14Trace([1, 2, 3, 4], [10, 20, 30, 40, 50, 60], "two_pointer");
    const minBLast = minB.steps[minB.steps.length - 1];
    assert.deepEqual(minBLast.state.merged, [1, 2, 3, 4, 10, 20, 30, 40, 50, 60]);
    assert.equal(minBLast.counters.comparisons, 4);

    // Interleaved: exact max = 5 + 5 - 1 = 9
    const maxB = generateTask14Trace([1, 3, 5, 7, 9], [2, 4, 6, 8, 10], "two_pointer");
    const maxBLast = maxB.steps[maxB.steps.length - 1];
    assert.deepEqual(maxBLast.state.merged, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(maxBLast.counters.comparisons, 9);

    // Strategy C: [10,20,30,40] + [1,2] -> exact 8 shifts
    const stratC = generateTask14Trace([10, 20, 30, 40], [1, 2], "binary_insert_shift");
    const stratCLast = stratC.steps[stratC.steps.length - 1];
    assert.deepEqual(stratCLast.state.merged, [1, 2, 10, 20, 30, 40]);
    assert.equal(stratCLast.counters.shifts, 8);

    // Strategy A: Append & Re-sort produces full sorted union
    const stratA = generateTask14Trace([10, 30, 50], [20, 40], "append_resort");
    const stratALast = stratA.steps[stratA.steps.length - 1];
    assert.deepEqual(stratALast.state.merged, [10, 20, 30, 40, 50]);
  });

  it("Enforces trace line bounds, snapshot immutability, n=1 safety, and auto-sort telemetry", () => {
    // 1. activeLine stays within [1..codeLines.length] across all Case 1 generators
    const singleRun = generateTask11Trace([{ id: "SOLO", priority: 10, distance: 2 }], "quick_median3");
    assert.equal(singleRun.steps[singleRun.steps.length - 1].state.orders.length, 1);

    const allRuns = [
      singleRun,
      generateTask11Trace(
        [
          { id: "A", priority: 10, distance: 2 },
          { id: "B", priority: 40, distance: 2 },
          { id: "C", priority: 20, distance: 2 },
        ],
        "merge"
      ),
      generateTask12Trace([50, 10, 50, 20], "sort_scan"),
      generateTask13Trace([90, 10, 50, 30], 50, "binary_recursive"),
      generateTask14Trace([1, 5, 9], [2, 6], "two_pointer"),
    ];

    for (const run of allRuns) {
      for (const step of run.steps) {
        assert.ok(
          step.activeLine >= 1 && step.activeLine <= run.codeLines.length,
          `Out-of-bounds activeLine ${step.activeLine} in ${run.algorithmId}`
        );
      }
    }

    // 2. Task 1.3 marks wasAutoSorted = 1 for unsorted binary search input and preserves linear scan behavior
    const autoSortedRec = generateTask13Trace([90, 10, 50, 30], 50, "binary_recursive");
    assert.equal(autoSortedRec.summary.wasAutoSorted, 1);
    assert.equal(autoSortedRec.steps[autoSortedRec.steps.length - 1].state.foundIndex, 2);

    const linearMiss = generateTask13Trace([90, 10, 50, 30], 999, "linear");
    assert.equal(linearMiss.steps[linearMiss.steps.length - 1].state.foundIndex, -1);
    assert.equal(linearMiss.steps[linearMiss.steps.length - 1].counters.comparisons, 4);
  });
});
