import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  HIGHEST_VALUE_COUNTEREXAMPLE,
  LOWEST_WEIGHT_COUNTEREXAMPLE,
  OFFICIAL_HAND_TRACE_ITEMS,
  generateTask21Trace,
} from "../task2_1";
import { generateTask22Trace } from "../task2_2";
import {
  TASK23_COUNTEREXAMPLE_ITEMS,
  generateTask23Trace,
} from "../task2_3";
import {
  TASK24_FAILING_ITEMS,
  generateTask24Trace,
} from "../task2_4";

describe("Case 2 TypeScript Trace Engines", () => {
  it("Task 2.1 enforces Official Hand-Trace gaps (250 / 280 / 292) and greedy counterexamples", () => {
    const hvRatio = generateTask21Trace(
      HIGHEST_VALUE_COUNTEREXAMPLE.items,
      HIGHEST_VALUE_COUNTEREXAMPLE.capacity,
      "highest_ratio"
    );
    const hvFail = generateTask21Trace(
      HIGHEST_VALUE_COUNTEREXAMPLE.items,
      HIGHEST_VALUE_COUNTEREXAMPLE.capacity,
      "highest_value"
    );
    assert.equal(hvRatio.steps[hvRatio.steps.length - 1].state.totalValue, 180);
    assert.equal(hvFail.steps[hvFail.steps.length - 1].state.totalValue, 100);

    const lwRatio = generateTask21Trace(
      LOWEST_WEIGHT_COUNTEREXAMPLE.items,
      LOWEST_WEIGHT_COUNTEREXAMPLE.capacity,
      "highest_ratio"
    );
    const lwFail = generateTask21Trace(
      LOWEST_WEIGHT_COUNTEREXAMPLE.items,
      LOWEST_WEIGHT_COUNTEREXAMPLE.capacity,
      "lowest_weight"
    );
    assert.equal(lwRatio.steps[lwRatio.steps.length - 1].state.totalValue, 200);
    assert.equal(lwFail.steps[lwFail.steps.length - 1].state.totalValue, 170);

    const htGreedy = generateTask21Trace(OFFICIAL_HAND_TRACE_ITEMS, 100, "hand_trace_greedy");
    const htHybrid = generateTask21Trace(OFFICIAL_HAND_TRACE_ITEMS, 100, "hand_trace_hybrid");
    const htFrac = generateTask21Trace(OFFICIAL_HAND_TRACE_ITEMS, 100, "hand_trace_fractional");

    assert.equal(htGreedy.steps[htGreedy.steps.length - 1].state.totalValue, 250);
    assert.equal(htHybrid.steps[htHybrid.steps.length - 1].state.totalValue, 280);
    assert.equal(htFrac.steps[htFrac.steps.length - 1].state.totalValue, 292);
  });

  it("Task 2.2 Version 1 and Version 2 return identical hybrid optima with fewer Version 2 workOps", () => {
    const indivisible = OFFICIAL_HAND_TRACE_ITEMS.filter((i) => !i.divisible);
    const divisible = OFFICIAL_HAND_TRACE_ITEMS.filter((i) => i.divisible);
    const naive = generateTask22Trace(
      { indivisible, divisible, capacity: 100 },
      "naive_subset_scan"
    );
    const opt = generateTask22Trace(
      { indivisible, divisible, capacity: 100 },
      "optimized_prefix_bs"
    );
    const naiveLast = naive.steps[naive.steps.length - 1];
    const optLast = opt.steps[opt.steps.length - 1];
    assert.equal(naiveLast.state.bestValue, 280);
    assert.equal(optLast.state.bestValue, 280);
    assert.ok(optLast.counters.workOps <= naiveLast.counters.workOps);
  });

  it("Task 2.3 DP and Exhaustive both beat Ratio-Greedy on W=50 counterexample (220 vs 160)", () => {
    const greedy = generateTask23Trace(TASK23_COUNTEREXAMPLE_ITEMS, 50, "ratio_greedy");
    const dp = generateTask23Trace(TASK23_COUNTEREXAMPLE_ITEMS, 50, "dp_table");
    const ex = generateTask23Trace(TASK23_COUNTEREXAMPLE_ITEMS, 50, "exhaustive_2n");

    assert.equal(greedy.steps[greedy.steps.length - 1].state.totalValue, 160);
    assert.equal(dp.steps[dp.steps.length - 1].state.totalValue, 220);
    assert.equal(ex.steps[ex.steps.length - 1].state.totalValue, 220);
  });

  it("Task 2.4 reproduces Sequential Greedy 30 < Exhaustive 3^n 33 <= Upper Bound 36.5", () => {
    const seq = generateTask24Trace(TASK24_FAILING_ITEMS, 10, 8, "sequential_greedy");
    const exact = generateTask24Trace(TASK24_FAILING_ITEMS, 10, 8, "exact_3n");
    const ub = generateTask24Trace(TASK24_FAILING_ITEMS, 10, 8, "upper_bound");

    assert.equal(seq.steps[seq.steps.length - 1].state.totalValue, 30);
    assert.equal(exact.steps[exact.steps.length - 1].state.totalValue, 33);
    assert.equal(ub.steps[ub.steps.length - 1].state.totalValue, 36.5);
  });
});
