import type { SoundCue, StepAction, StepCounters, TraceRun, TraceStep } from "../types";

export interface StackFrameSnap {
  depth: number;
  low: number;
  high: number;
  mid: number | null;
  status: "active" | "found" | "base_case_minus_1";
}

export interface Task13State {
  items: number[];
  target: number;
  low: number;
  high: number;
  mid: number | null;
  checkedIndex: number | null;
  foundIndex: number | null;
  callStack: StackFrameSnap[];
  eliminatedMask: boolean[];
}

export type Task13Algorithm = "linear" | "binary_iterative" | "binary_recursive";

const CODE_BY_ALG: Record<Task13Algorithm, { name: string; complexity: string; lines: string[] }> = {
  linear: {
    name: "Linear Search",
    complexity: "Worst/Avg Θ(N)",
    lines: [
      "def linear_search(ids, target):",
      "  for idx, val in enumerate(ids):",
      "    if val == target:",
      "      return idx",
      "  return -1",
    ],
  },
  binary_iterative: {
    name: "Iterative Binary Search",
    complexity: "Worst Θ(log N) | Space O(1)",
    lines: [
      "def binary_search_iterative(sorted_ids, target):",
      "  low, high = 0, len(sorted_ids) - 1",
      "  while low <= high:",
      "    mid = (low + high) // 2",
      "    if sorted_ids[mid] == target: return mid",
      "    if target < sorted_ids[mid]: high = mid - 1",
      "    else: low = mid + 1",
      "  return -1",
    ],
  },
  binary_recursive: {
    name: "Recursive Binary Search (Base-Case Counted)",
    complexity: "Time Θ(log N) | Stack Θ(log N)",
    lines: [
      "def _recurse(sorted_ids, target, low, high):",
      "  calls += 1  # Counts every frame including -1 base case",
      "  if low > high: return -1",
      "  mid = (low + high) // 2",
      "  if sorted_ids[mid] == target: return mid",
      "  if target < sorted_ids[mid]: return _recurse(low, mid - 1)",
      "  return _recurse(mid + 1, high)",
    ],
  },
};

export function generateTask13Trace(
  inputArr: number[],
  target: number,
  algorithm: Task13Algorithm
): TraceRun<Task13State> {
  const meta = CODE_BY_ALG[algorithm];
  const wasUnsorted = inputArr.some((v, idx) => idx > 0 && inputArr[idx - 1] > v);
  const items =
    algorithm === "linear"
      ? [...inputArr]
      : [...inputArr].sort((a, b) => a - b);

  const steps: TraceStep<Task13State>[] = [];
  const counters: StepCounters = {
    comparisons: 0,
    swaps: 0,
    shifts: 0,
    recursiveCalls: 0,
    workOps: 0,
  };
  const eliminatedMask = new Array<boolean>(items.length).fill(false);

  const push = (
    action: StepAction,
    activeLine: number,
    narrator: string,
    soundCue: SoundCue,
    snap: Omit<Task13State, "items" | "target" | "eliminatedMask">
  ) => {
    steps.push({
      stepIndex: steps.length,
      action,
      activeLine,
      narrator,
      counters: { ...counters },
      soundCue,
      state: {
        items,
        target,
        low: snap.low,
        high: snap.high,
        mid: snap.mid,
        checkedIndex: snap.checkedIndex,
        foundIndex: snap.foundIndex,
        callStack: snap.callStack.map((f) => ({ ...f })),
        eliminatedMask: [...eliminatedMask],
      },
    });
  };

  push(
    "init",
    1,
    `Searching ${items.length} airspace IDs for ${target}.`,
    "none",
    {
      low: 0,
      high: items.length - 1,
      mid: null,
      checkedIndex: null,
      foundIndex: null,
      callStack: [],
    }
  );

  let foundIndex = -1;

  if (algorithm === "linear") {
    for (let idx = 0; idx < items.length; idx++) {
      counters.comparisons += 1;
      const val = items[idx];
      if (val === target) {
        foundIndex = idx;
        push(
          "found",
          4,
          `Found ${target} at index ${idx}.`,
          "success",
          { low: idx, high: items.length - 1, mid: null, checkedIndex: idx, foundIndex: idx, callStack: [] }
        );
        break;
      } else {
        push(
          "compare",
          3,
          `Probe slot [${idx}]: ${val} != ${target}. Advancing sequentially.`,
          "compare",
          { low: idx, high: items.length - 1, mid: null, checkedIndex: idx, foundIndex: null, callStack: [] }
        );
        eliminatedMask[idx] = true;
      }
    }
    if (foundIndex === -1) {
      push(
        "miss",
        5,
        `Linear scan exhausted all ${items.length} NFZ records -> returning -1.`,
        "alarm",
        { low: items.length, high: items.length - 1, mid: null, checkedIndex: null, foundIndex: -1, callStack: [] }
      );
    }
  } else if (algorithm === "binary_iterative") {
    let low = 0;
    let high = items.length - 1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const val = items[mid];
      counters.comparisons += 1;
      if (val === target) {
        foundIndex = mid;
        push(
          "found",
          5,
          `TARGET LOCKED at midpoint [${mid}]: ${val} == ${target}.`,
          "success",
          { low, high, mid, checkedIndex: mid, foundIndex: mid, callStack: [] }
        );
        break;
      }
      push(
        "compare",
        target < val ? 6 : 7,
        `Midpoint [${mid}] = ${val} ${target < val ? ">" : "<"} ${target} -> slicing search tunnel.`,
        "compare",
        { low, high, mid, checkedIndex: mid, foundIndex: null, callStack: [] }
      );
      if (target < val) {
        for (let k = mid; k <= high; k++) eliminatedMask[k] = true;
        high = mid - 1;
      } else {
        for (let k = low; k <= mid; k++) eliminatedMask[k] = true;
        low = mid + 1;
      }
    }
    if (foundIndex === -1) {
      push(
        "miss",
        8,
        `Bounds crossed (low=${low} > high=${high}) -> NFZ target not found (-1).`,
        "alarm",
        { low, high, mid: null, checkedIndex: null, foundIndex: -1, callStack: [] }
      );
    }
  } else {
    const stack: StackFrameSnap[] = [];
    const recurse = (low: number, high: number, depth: number): number => {
      counters.recursiveCalls += 1;
      if (low > high) {
        stack.push({ depth, low, high, mid: null, status: "base_case_minus_1" });
        push(
          "miss",
          3,
          `Base-case stack frame #${counters.recursiveCalls} (low=${low} > high=${high}) returning -1 (counted).`,
          "alarm",
          { low, high, mid: null, checkedIndex: null, foundIndex: -1, callStack: stack }
        );
        return -1;
      }
      const mid = Math.floor((low + high) / 2);
      stack.push({ depth, low, high, mid, status: "active" });
      const val = items[mid];
      counters.comparisons += 1;

      if (val === target) {
        stack[stack.length - 1].status = "found";
        push(
          "found",
          5,
          `Frame #${depth} hit target at mid=[${mid}] (${val} == ${target})!`,
          "success",
          { low, high, mid, checkedIndex: mid, foundIndex: mid, callStack: stack }
        );
        return mid;
      }

      push(
        "recurse",
        target < val ? 6 : 7,
        `Frame #${depth} [${low}..${high}] mid=[${mid}]=${val} -> recursing ${target < val ? "left" : "right"}.`,
        "compare",
        { low, high, mid, checkedIndex: mid, foundIndex: null, callStack: stack }
      );

      if (target < val) {
        for (let k = mid; k <= high; k++) eliminatedMask[k] = true;
        return recurse(low, mid - 1, depth + 1);
      }
      for (let k = low; k <= mid; k++) eliminatedMask[k] = true;
      return recurse(mid + 1, high, depth + 1);
    };

    foundIndex = recurse(0, items.length - 1, 1);
  }

  const callsWithoutBase =
    algorithm === "binary_recursive"
      ? counters.recursiveCalls - (foundIndex === -1 ? 1 : 0)
      : 0;

  return {
    algorithmId: algorithm,
    algorithmName: meta.name,
    complexityLabel: meta.complexity,
    codeLines: meta.lines,
    steps,
    summary: {
      foundIndex,
      comparisons: counters.comparisons,
      recursiveCalls: counters.recursiveCalls,
      callsWithoutBaseCase: callsWithoutBase,
      wasAutoSorted: algorithm !== "linear" && wasUnsorted ? 1 : 0,
    },
  };
}
