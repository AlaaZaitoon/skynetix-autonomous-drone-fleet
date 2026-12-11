import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { generateFragmentTrace } from "../task4_1_4_3";

describe("Case 4 TypeScript Trace Engine (F1-F9)", () => {
  it("Executes F1, F2, F3, F4, F6, F9 nominal counts cleanly in original mode", () => {
    const f1 = generateFragmentTrace("F1", 6, "original");
    assert.equal(f1.steps[f1.steps.length - 1].counters.workOps, 21);

    const f2 = generateFragmentTrace("F2", 6, "original");
    assert.equal(f2.steps[f2.steps.length - 1].counters.workOps, 10); // 6+3+1

    const f3 = generateFragmentTrace("F3", 6, "original");
    assert.equal(f3.steps[f3.steps.length - 1].counters.workOps, 18); // 3 * 6

    const f4 = generateFragmentTrace("F4", 16, "original");
    assert.equal(f4.steps[f4.steps.length - 1].counters.workOps, 64);
    assert.equal(f4.steps[f4.steps.length - 1].counters.recursiveCalls, 31);

    const f6 = generateFragmentTrace("F6", 16, "original");
    assert.equal(f6.steps[f6.steps.length - 1].counters.workOps, 281);

    const f9 = generateFragmentTrace("F9", 6, "original");
    assert.equal(f9.steps[f9.steps.length - 1].counters.workOps, 42);
  });

  it("Catches F7 (n=1) and F8 (n=0, n=2) infinite defects safely without hanging", () => {
    const f7 = generateFragmentTrace("F7", 1, "original");
    const f7Last = f7.steps[f7.steps.length - 1];
    assert.equal(f7Last.state.reactorStatus, "infinite_loop");
    assert.ok(f7.steps.length <= 40);

    const f8zero = generateFragmentTrace("F8", 0, "original");
    assert.equal(f8zero.steps[f8zero.steps.length - 1].state.reactorStatus, "infinite_loop");

    const f8two = generateFragmentTrace("F8", 2, "original");
    assert.equal(f8two.steps[f8two.steps.length - 1].state.reactorStatus, "infinite_loop");
  });

  it("Restores valid termination and exact counts after Task 4.2 patches", () => {
    const f7_1 = generateFragmentTrace("F7", 1, "patched");
    assert.equal(f7_1.steps[f7_1.steps.length - 1].counters.workOps, 1);
    assert.equal(f7_1.steps[f7_1.steps.length - 1].state.reactorStatus, "nominal");

    const f7_16 = generateFragmentTrace("F7", 16, "patched");
    assert.equal(f7_16.steps[f7_16.steps.length - 1].counters.workOps, 80);

    const f8_0 = generateFragmentTrace("F8", 0, "patched");
    assert.equal(f8_0.steps[f8_0.steps.length - 1].state.returnValue, 1);
    assert.equal(f8_0.steps[f8_0.steps.length - 1].counters.recursiveCalls, 1);

    const f8_10 = generateFragmentTrace("F8", 10, "patched");
    assert.equal(f8_10.steps[f8_10.steps.length - 1].state.returnValue, 89);
    assert.equal(f8_10.steps[f8_10.steps.length - 1].counters.recursiveCalls, 177);
  });

  it("Runs Task 4.3 F5 O(1) and F8 O(n) DP / O(log n) Matrix through n = 40 with exact output", () => {
    const f5opt = generateFragmentTrace("F5", 40, "optimized_o1");
    assert.equal(f5opt.steps[f5opt.steps.length - 1].state.returnValue, 0);
    assert.equal(f5opt.steps[f5opt.steps.length - 1].state.reactorStatus, "optimized");

    const f8dp = generateFragmentTrace("F8", 40, "optimized_dp");
    assert.equal(f8dp.steps[f8dp.steps.length - 1].state.returnValue, 165580141);
    assert.equal(f8dp.steps[f8dp.steps.length - 1].counters.workOps, 39);

    const f8mat = generateFragmentTrace("F8", 40, "optimized_matrix");
    assert.equal(f8mat.steps[f8mat.steps.length - 1].state.returnValue, 165580141);
    assert.ok(f8mat.steps.length < 15);

    // Guardrail 1: n=40 unoptimized F5/F8 safely cap in-browser trace with warning flag
    const f5_40_cap = generateFragmentTrace("F5", 40, "patched");
    const f5CapLast = f5_40_cap.steps[f5_40_cap.steps.length - 1].state;
    assert.equal(f5CapLast.stepCapReached, true);
    assert.equal(f5CapLast.reactorStatus, "warning");
  });
});
