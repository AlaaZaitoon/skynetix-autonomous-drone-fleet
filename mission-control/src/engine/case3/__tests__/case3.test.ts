import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { generateTask31Trace } from "../task3_1";
import { generateTask32Trace } from "../task3_2";
import { generateTask33Trace } from "../task3_3";
import { generateTask34Trace } from "../task3_4";

describe("Case 3 TypeScript Trace Engines", () => {
  it("Task 3.1 generates exact 2^n - 1 Hanoi moves with 45s/move timing and lands Bay C descending", () => {
    const h4 = generateTask31Trace(4);
    const last4 = h4.steps[h4.steps.length - 1];
    assert.equal(last4.state.moveCount, 15);
    assert.equal(last4.state.elapsedTransferSec, 675);
    assert.deepEqual(last4.state.bays.C, [4, 3, 2, 1]);
    assert.deepEqual(last4.state.bays.A, []);

    const h5 = generateTask31Trace(5);
    const last5 = h5.steps[h5.steps.length - 1];
    assert.equal(last5.state.moveCount, 31);
    assert.equal(last5.state.elapsedTransferSec, 1395);
  });

  it("Task 3.2 verifies C(n) = 2^(n+1) - n - 2 and Module 1 === Module 2 peak wear tie for n >= 2", () => {
    for (let n = 1; n <= 5; n++) {
      const run = generateTask32Trace(n);
      const last = run.steps[run.steps.length - 1].state;
      const expected = Math.pow(2, n + 1) - n - 2;
      assert.equal(last.totalWear, expected);
      assert.equal(last.closedFormWear, expected);
      if (n >= 2) {
        assert.deepEqual(last.peakModules, [1, 2]);
        assert.equal(last.perModule[0].wearCost, Math.pow(2, n - 1));
        assert.equal(last.perModule[1].wearCost, Math.pow(2, n - 1));
      } else {
        assert.deepEqual(last.peakModules, [1]);
      }
    }
  });

  it("Task 3.3 matches n=6 recursion tree (15 calls, R(6)=13, 3x R(3)) and iterative DP", () => {
    const rec6 = generateTask33Trace(6, "naive_recursion");
    const recLast = rec6.steps[rec6.steps.length - 1];
    assert.equal(recLast.state.result, 13);
    assert.equal(recLast.counters.recursiveCalls, 15);
    assert.equal(recLast.state.subproblemCounts[3], 3);

    const dp6 = generateTask33Trace(6, "iterative_dp");
    const dpLast = dp6.steps[dp6.steps.length - 1];
    assert.equal(dpLast.state.result, 13);
    assert.equal(dpLast.counters.workOps, 4);
  });

  it("Task 3.4 matches exact comparisons (14 vs 10 at n=8; 30 vs 22 at n=16) and identical min/max", () => {
    const data8 = [42, -5, 19, 88, 3, 71, 0, 56];
    const seq8 = generateTask34Trace(data8, "sequential_scan");
    const dc8 = generateTask34Trace(data8, "divide_conquer");

    assert.equal(seq8.steps[seq8.steps.length - 1].counters.comparisons, 14);
    assert.equal(dc8.steps[dc8.steps.length - 1].counters.comparisons, 10);
    assert.equal(dc8.steps[dc8.steps.length - 1].state.runningMin, -5);
    assert.equal(dc8.steps[dc8.steps.length - 1].state.runningMax, 88);

    const data16 = Array.from({ length: 16 }, (_, i) => (i * 17) % 53);
    const seq16 = generateTask34Trace(data16, "sequential_scan");
    const dc16 = generateTask34Trace(data16, "divide_conquer");
    assert.equal(seq16.steps[seq16.steps.length - 1].counters.comparisons, 30);
    assert.equal(dc16.steps[dc16.steps.length - 1].counters.comparisons, 22);
    assert.equal(
      seq16.steps[seq16.steps.length - 1].state.runningMax,
      dc16.steps[dc16.steps.length - 1].state.runningMax
    );
  });
});
