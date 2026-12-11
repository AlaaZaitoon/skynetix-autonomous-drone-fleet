import type { SoundCue, StepAction, StepCounters, TraceRun, TraceStep } from "../types";

export interface Task14State {
  master: number[];
  batch: number[];
  merged: number[];
  workingInsertArr: number[];
  ptrMaster: number;
  ptrBatch: number;
  activeMasterIdx: number | null;
  activeBatchIdx: number | null;
  shiftedIndices: number[];
  strategy: string;
}

export type Task14Algorithm =
  | "append_resort"
  | "two_pointer"
  | "binary_insert_shift";

const CODE_BY_ALG: Record<Task14Algorithm, { name: string; complexity: string; lines: string[] }> = {
  append_resort: {
    name: "Strategy A: Append & Re-sort",
    complexity: "Θ((n + m) log(n + m))",
    lines: [
      "def merge_append_resort(master, batch):",
      "  combined = list(master) + list(batch)",
      "  return merge_sort_ascending(combined)",
    ],
  },
  two_pointer: {
    name: "Strategy B: Two-Pointer Linear Merge",
    complexity: "Θ(n + m) | Min min(n,m), Max n+m-1",
    lines: [
      "def merge_two_pointer(master, batch):",
      "  i, j, merged = 0, 0, []",
      "  while i < len(master) and j < len(batch):",
      "    if master[i] <= batch[j]: merged.append(master[i]); i += 1",
      "    else: merged.append(batch[j]); j += 1",
      "  return merged + master[i:] + batch[j:]",
    ],
  },
  binary_insert_shift: {
    name: "Strategy C: Binary Insert & Shift",
    complexity: "Θ(m log n + m·n) worst-case shifts",
    lines: [
      "def merge_binary_insert_shift(master, batch):",
      "  arr = list(master)",
      "  for item in batch:",
      "    pos = binary_search_upper_bound(arr, item)",
      "    shift_right_from(arr, pos); arr[pos] = item",
      "  return arr",
    ],
  },
};

export function generateTask14Trace(
  masterInput: number[],
  batchInput: number[],
  algorithm: Task14Algorithm
): TraceRun<Task14State> {
  const master = [...masterInput].sort((a, b) => a - b);
  const batch = [...batchInput].sort((a, b) => a - b);
  const meta = CODE_BY_ALG[algorithm];
  const steps: TraceStep<Task14State>[] = [];
  const counters: StepCounters = {
    comparisons: 0,
    swaps: 0,
    shifts: 0,
    recursiveCalls: 0,
    workOps: 0,
  };

  const push = (
    action: StepAction,
    activeLine: number,
    narrator: string,
    soundCue: SoundCue,
    snap: Omit<Task14State, "master" | "batch" | "strategy">
  ) => {
    steps.push({
      stepIndex: steps.length,
      action,
      activeLine,
      narrator,
      counters: { ...counters },
      soundCue,
      state: {
        master,
        batch,
        merged: [...snap.merged],
        workingInsertArr: [...snap.workingInsertArr],
        ptrMaster: snap.ptrMaster,
        ptrBatch: snap.ptrBatch,
        activeMasterIdx: snap.activeMasterIdx,
        activeBatchIdx: snap.activeBatchIdx,
        shiftedIndices: [...snap.shiftedIndices],
        strategy: algorithm,
      },
    });
  };

  push(
    "init",
    1,
    `Ready to merge m=${batch.length} flight logs into master archive n=${master.length}.`,
    "none",
    {
      merged: [],
      workingInsertArr: [...master],
      ptrMaster: 0,
      ptrBatch: 0,
      activeMasterIdx: null,
      activeBatchIdx: null,
      shiftedIndices: [],
    }
  );

  if (algorithm === "two_pointer") {
    const merged: number[] = [];
    let i = 0;
    let j = 0;
    while (i < master.length && j < batch.length) {
      counters.comparisons += 1;
      const takeMaster = master[i] <= batch[j];
      push(
        "compare",
        takeMaster ? 4 : 5,
        `Compare master[${i}]=${master[i]} vs batch[${j}]=${batch[j]} -> pick ${
          takeMaster ? `master[${i}]` : `batch[${j}]`
        }`,
        "compare",
        {
          merged,
          workingInsertArr: [],
          ptrMaster: i,
          ptrBatch: j,
          activeMasterIdx: i,
          activeBatchIdx: j,
          shiftedIndices: [],
        }
      );
      if (takeMaster) {
        merged.push(master[i++]);
      } else {
        merged.push(batch[j++]);
      }
      counters.shifts += 1;
    }
    while (i < master.length) {
      merged.push(master[i++]);
      counters.shifts += 1;
    }
    while (j < batch.length) {
      merged.push(batch[j++]);
      counters.shifts += 1;
    }
    push(
      "done",
      6,
      `Two-pointer merge finished in ${counters.comparisons} comparisons and ${counters.shifts} writes.`,
      "success",
      {
        merged,
        workingInsertArr: [],
        ptrMaster: i,
        ptrBatch: j,
        activeMasterIdx: null,
        activeBatchIdx: null,
        shiftedIndices: [],
      }
    );
  } else if (algorithm === "append_resort") {
    const combined = [...master, ...batch];
    counters.shifts += batch.length;
    push(
      "shift",
      2,
      `Appended ${batch.length} new records to end of master array (now ${combined.length} total).`,
      "latch",
      {
        merged: combined,
        workingInsertArr: combined,
        ptrMaster: master.length,
        ptrBatch: batch.length,
        activeMasterIdx: null,
        activeBatchIdx: null,
        shiftedIndices: [],
      }
    );

    const mergeSortRange = (low: number, high: number) => {
      counters.recursiveCalls += 1;
      if (low >= high) return;
      const mid = Math.floor((low + high) / 2);
      mergeSortRange(low, mid);
      mergeSortRange(mid + 1, high);
      const left = combined.slice(low, mid + 1);
      const right = combined.slice(mid + 1, high + 1);
      let i = 0;
      let j = 0;
      let k = low;
      while (i < left.length && j < right.length) {
        counters.comparisons += 1;
        if (left[i] <= right[j]) combined[k++] = left[i++];
        else combined[k++] = right[j++];
        counters.shifts += 1;
      }
      while (i < left.length) {
        combined[k++] = left[i++];
        counters.shifts += 1;
      }
      while (j < right.length) {
        combined[k++] = right[j++];
        counters.shifts += 1;
      }
      push(
        "shift",
        3,
        `Re-sorted window [${low}..${high}] during full array Merge Sort.`,
        "swap",
        {
          merged: combined,
          workingInsertArr: combined,
          ptrMaster: master.length,
          ptrBatch: batch.length,
          activeMasterIdx: null,
          activeBatchIdx: null,
          shiftedIndices: [],
        }
      );
    };
    if (combined.length > 1) mergeSortRange(0, combined.length - 1);
    push(
      "done",
      3,
      `Full re-sort complete: ${counters.comparisons} comparisons across ${combined.length} records.`,
      "success",
      {
        merged: combined,
        workingInsertArr: combined,
        ptrMaster: master.length,
        ptrBatch: batch.length,
        activeMasterIdx: null,
        activeBatchIdx: null,
        shiftedIndices: [],
      }
    );
  } else {
    const arr = [...master];
    for (let bIdx = 0; bIdx < batch.length; bIdx++) {
      const item = batch[bIdx];
      let low = 0;
      let high = arr.length;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        counters.comparisons += 1;
        if (arr[mid] <= item) low = mid + 1;
        else high = mid;
      }
      const pos = low;
      push(
        "compare",
        4,
        `Binary search placed batch[${bIdx}]=${item} at index ${pos} (requires shifting ${arr.length - pos} slots right).`,
        "compare",
        {
          merged: arr,
          workingInsertArr: arr,
          ptrMaster: pos,
          ptrBatch: bIdx,
          activeMasterIdx: pos < arr.length ? pos : null,
          activeBatchIdx: bIdx,
          shiftedIndices: [],
        }
      );

      arr.push(item);
      const shifted: number[] = [];
      for (let idx = arr.length - 1; idx > pos; idx--) {
        arr[idx] = arr[idx - 1];
        counters.shifts += 1;
        shifted.push(idx);
      }
      arr[pos] = item;
      push(
        "shift",
        5,
        `Shifted ${shifted.length} elements right and inserted ${item} at slot [${pos}].`,
        shifted.length > 0 ? "swap" : "latch",
        {
          merged: arr,
          workingInsertArr: arr,
          ptrMaster: pos,
          ptrBatch: bIdx + 1,
          activeMasterIdx: pos,
          activeBatchIdx: bIdx,
          shiftedIndices: shifted,
        }
      );
    }
    push(
      "done",
      6,
      `Binary insert + shift finished: ${counters.comparisons} comparisons, ${counters.shifts} array shifts.`,
      "success",
      {
        merged: arr,
        workingInsertArr: arr,
        ptrMaster: arr.length,
        ptrBatch: batch.length,
        activeMasterIdx: null,
        activeBatchIdx: null,
        shiftedIndices: [],
      }
    );
  }

  return {
    algorithmId: algorithm,
    algorithmName: meta.name,
    complexityLabel: meta.complexity,
    codeLines: meta.lines,
    steps,
    summary: {
      comparisons: counters.comparisons,
      shifts: counters.shifts,
      recursiveCalls: counters.recursiveCalls,
    },
  };
}
