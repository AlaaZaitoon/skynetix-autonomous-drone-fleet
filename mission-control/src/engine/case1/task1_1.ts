import type { StepAction, SoundCue, StepCounters, TraceRun, TraceStep } from "../types";

export interface DroneOrderInput {
  id: string;
  priority: number;
  distance: number;
}

export interface DroneOrder extends DroneOrderInput {
  ratio: number;
}

export interface Task11State {
  orders: DroneOrder[];
  comparePair: [number, number] | null;
  swapPair: [number, number] | null;
  sortedIndices: number[];
  activeRange: [number, number] | null;
  pivotTriple: [number, number, number] | null;
  pivotIdx: number | null;
  adaptiveDecision: string | null;
}

export type Task11Algorithm =
  | "insertion"
  | "selection"
  | "merge"
  | "quick_median3"
  | "adaptive";

const CODE_BY_ALG: Record<Task11Algorithm, { name: string; complexity: string; lines: string[] }> = {
  insertion: {
    name: "Insertion Sort (Descending)",
    complexity: "Best Θ(n) | Avg/Worst Θ(n²)",
    lines: [
      "def insertion_sort(arr):",
      "  for i in range(1, len(arr)):",
      "    key = arr[i]; j = i - 1",
      "    while j >= 0 and arr[j].ratio < key.ratio:",
      "      arr[j + 1] = arr[j]; j -= 1",
      "    arr[j + 1] = key",
    ],
  },
  selection: {
    name: "Selection Sort (Descending)",
    complexity: "All Cases Θ(n²)",
    lines: [
      "def selection_sort(arr):",
      "  for i in range(len(arr) - 1):",
      "    best = i",
      "    for j in range(i + 1, len(arr)):",
      "      if arr[j].ratio > arr[best].ratio: best = j",
      "    swap(arr[i], arr[best])",
    ],
  },
  merge: {
    name: "Merge Sort (Descending)",
    complexity: "All Cases Θ(n log n)",
    lines: [
      "def merge_sort(arr, low, high):",
      "  if low >= high: return",
      "  mid = (low + high) // 2",
      "  merge_sort(arr, low, mid); merge_sort(arr, mid + 1, high)",
      "  merge_descending(arr, low, mid, high)",
    ],
  },
  quick_median3: {
    name: "Quick Sort (Median-of-Three)",
    complexity: "Avg Θ(n log n) | Worst Θ(n²)",
    lines: [
      "def quicksort_median3(arr, low, high):",
      "  if high - low < 2: sort_small(arr, low, high); return",
      "  pivot = median_of_three(arr, low, (low + high) // 2, high)",
      "  i, j = partition_descending(arr, low, high, pivot)",
      "  quicksort_median3(arr, low, i - 1)",
      "  quicksort_median3(arr, i + 1, high)",
    ],
  },
  adaptive: {
    name: "Adaptive Hybrid Sort",
    complexity: "Nearly-Sorted Θ(n) | Worst Θ(n log n)",
    lines: [
      "def adaptive_hybrid_sort(arr):",
      "  inversions = count_adjacent_inversions(arr)",
      "  if inversions == 0: return arr",
      "  if inversions <= threshold:",
      "    if insertion_with_shift_budget(arr): return arr",
      "  return merge_sort_with_cutoff(arr, cutoff=4)",
    ],
  },
};

function toOrders(input: DroneOrderInput[]): DroneOrder[] {
  return input.map((item) => {
    if (item.distance <= 0) {
      throw new Error(`Order ${item.id} distance must be positive`);
    }
    return {
      ...item,
      ratio: Number((item.priority / item.distance).toFixed(4)),
    };
  });
}

function makeRecorder(
  algorithmId: Task11Algorithm,
  initialOrders: DroneOrder[]
) {
  const meta = CODE_BY_ALG[algorithmId];
  const steps: TraceStep<Task11State>[] = [];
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
    arr: DroneOrder[],
    extra: Partial<Omit<Task11State, "orders">> = {},
    intensity?: number
  ) => {
    steps.push({
      stepIndex: steps.length,
      action,
      activeLine,
      narrator,
      counters: { ...counters },
      soundCue,
      intensity,
      state: {
        orders: arr.map((o) => ({ ...o })),
        comparePair: extra.comparePair ?? null,
        swapPair: extra.swapPair ?? null,
        sortedIndices: extra.sortedIndices ? [...extra.sortedIndices] : [],
        activeRange: extra.activeRange ?? null,
        pivotTriple: extra.pivotTriple ?? null,
        pivotIdx: extra.pivotIdx ?? null,
        adaptiveDecision: extra.adaptiveDecision ?? null,
      },
    });
  };

  push(
    "init",
    1,
    `Loaded ${initialOrders.length} orders (${meta.name}).`,
    "none",
    initialOrders
  );

  return { meta, steps, counters, push };
}

export function generateTask11Trace(
  ordersInput: DroneOrderInput[],
  algorithm: Task11Algorithm
): TraceRun<Task11State> {
  const arr = toOrders(ordersInput);
  const { meta, steps, counters, push } = makeRecorder(algorithm, arr);
  const n = arr.length;
  const maxRatio = Math.max(1, ...arr.map((o) => o.ratio));

  const runInsertionRange = (
    low: number,
    high: number,
    shiftBudget: number | null = null,
    decisionTag: string | null = null
  ): boolean => {
    for (let i = low + 1; i <= high; i++) {
      const key = arr[i];
      let j = i - 1;
      push(
        "compare",
        3,
        `Selecting ${key.id} (ratio ${key.ratio.toFixed(2)}) for insertion.`,
        "none",
        arr,
        { activeRange: [low, high], adaptiveDecision: decisionTag }
      );
      while (j >= low) {
        counters.comparisons += 1;
        const left = arr[j];
        push(
          "compare",
          4,
          `Comparing ${left.id} (${left.ratio.toFixed(2)}) vs ${key.id} (${key.ratio.toFixed(2)})`,
          "compare",
          arr,
          {
            comparePair: [j, j + 1],
            activeRange: [low, high],
            adaptiveDecision: decisionTag,
          },
          left.ratio / maxRatio
        );
        if (left.ratio < key.ratio) {
          arr[j + 1] = arr[j];
          arr[j] = key;
          counters.shifts += 1;
          push(
            "shift",
            5,
            `Shifted ${left.id} right; advancing ${key.id} toward higher priority slot.`,
            "swap",
            arr,
            {
              swapPair: [j, j + 1],
              activeRange: [low, high],
              adaptiveDecision: decisionTag,
            }
          );
          j -= 1;
          if (shiftBudget !== null && counters.shifts > shiftBudget) {
            return false;
          }
        } else {
          break;
        }
      }
      arr[j + 1] = key;
    }
    return true;
  };

  const runMergeRange = (low: number, high: number, cutoff = 1, decisionTag: string | null = null) => {
    counters.recursiveCalls += 1;
    const size = high - low + 1;
    if (size <= 1) return;
    if (cutoff > 1 && size <= cutoff) {
      runInsertionRange(low, high, null, decisionTag);
      return;
    }
    const mid = Math.floor((low + high) / 2);
    push(
      "recurse",
      3,
      `Splitting range [${low}..${high}] at midpoint ${mid}.`,
      "tick",
      arr,
      { activeRange: [low, high], adaptiveDecision: decisionTag }
    );
    runMergeRange(low, mid, cutoff, decisionTag);
    runMergeRange(mid + 1, high, cutoff, decisionTag);

    const left = arr.slice(low, mid + 1);
    const right = arr.slice(mid + 1, high + 1);
    let i = 0;
    let j = 0;
    let k = low;
    while (i < left.length && j < right.length) {
      counters.comparisons += 1;
      const leftPos = k;
      const rightPos = k + (left.length - i);
      push(
        "compare",
        5,
        `Merging [${low}..${high}]: ${left[i].id} (${left[i].ratio.toFixed(2)}) vs ${right[j].id} (${right[j].ratio.toFixed(2)})`,
        "compare",
        arr,
        {
          comparePair: [leftPos, rightPos],
          activeRange: [low, high],
          adaptiveDecision: decisionTag,
        },
        left[i].ratio / maxRatio
      );
      if (left[i].ratio >= right[j].ratio) {
        i++;
        k++;
      } else {
        // Move right[j] from rightPos into k while shifting unmerged left[i..] right,
        // keeping arr a strict permutation with zero duplicate IDs at every step.
        const [picked] = arr.splice(rightPos, 1);
        arr.splice(k, 0, picked);
        j++;
        k++;
      }
      counters.shifts += 1;
    }
    while (i < left.length) {
      i++;
      k++;
      counters.shifts += 1;
    }
    while (j < right.length) {
      j++;
      k++;
      counters.shifts += 1;
    }
    push(
      "shift",
      5,
      `Merged segment [${low}..${high}] in descending ratio order.`,
      "swap",
      arr,
      { activeRange: [low, high], adaptiveDecision: decisionTag }
    );
  };

  let strategyChosen: string = algorithm;

  if (algorithm === "insertion") {
    if (n > 1) runInsertionRange(0, n - 1);
  } else if (algorithm === "selection") {
    const sortedIdx: number[] = [];
    for (let i = 0; i < n - 1; i++) {
      let bestIdx = i;
      for (let j = i + 1; j < n; j++) {
        counters.comparisons += 1;
        push(
          "compare",
          5,
          `Scanning [${i}..${n - 1}]: comparing ${arr[j].id} (${arr[j].ratio.toFixed(2)}) against best ${arr[bestIdx].id} (${arr[bestIdx].ratio.toFixed(2)})`,
          "compare",
          arr,
          { comparePair: [bestIdx, j], sortedIndices: sortedIdx },
          arr[j].ratio / maxRatio
        );
        if (arr[j].ratio > arr[bestIdx].ratio) {
          bestIdx = j;
        }
      }
      if (bestIdx !== i) {
        [arr[i], arr[bestIdx]] = [arr[bestIdx], arr[i]];
        counters.swaps += 1;
        push(
          "swap",
          6,
          `Swapped highest remaining drone ${arr[i].id} into flight slot #${i + 1}.`,
          "swap",
          arr,
          { swapPair: [i, bestIdx], sortedIndices: sortedIdx }
        );
      }
      sortedIdx.push(i);
    }
  } else if (algorithm === "merge") {
    if (n > 0) runMergeRange(0, n - 1);
  } else if (algorithm === "quick_median3") {
    const swapIdx = (a: number, b: number) => {
      if (a !== b) {
        [arr[a], arr[b]] = [arr[b], arr[a]];
        counters.swaps += 1;
      }
    };
    const qs = (low: number, high: number) => {
      counters.recursiveCalls += 1;
      const size = high - low + 1;
      if (size <= 1) return;
      if (size === 2) {
        counters.comparisons += 1;
        push(
          "compare",
          2,
          `2-drone base pair [${low}, ${high}]: comparing ${arr[low].id} vs ${arr[high].id}`,
          "compare",
          arr,
          { comparePair: [low, high], activeRange: [low, high] }
        );
        if (arr[low].ratio < arr[high].ratio) {
          swapIdx(low, high);
          push(
            "swap",
            2,
            `Swapped base pair [${low}, ${high}] descending.`,
            "swap",
            arr,
            { swapPair: [low, high], activeRange: [low, high] }
          );
        }
        return;
      }

      const mid = Math.floor((low + high) / 2);
      push(
        "pivot",
        3,
        `Median-of-Three reticle locked on indices [${low}, ${mid}, ${high}].`,
        "latch",
        arr,
        { activeRange: [low, high], pivotTriple: [low, mid, high], pivotIdx: mid }
      );
      counters.comparisons += 1;
      if (arr[low].ratio < arr[mid].ratio) swapIdx(low, mid);
      counters.comparisons += 1;
      if (arr[low].ratio < arr[high].ratio) swapIdx(low, high);
      counters.comparisons += 1;
      if (arr[mid].ratio < arr[high].ratio) swapIdx(mid, high);

      if (size === 3) {
        push(
          "swap",
          3,
          `Ordered 3-drone slice [${low}, ${mid}, ${high}] directly via median-of-three.`,
          "swap",
          arr,
          { activeRange: [low, high], pivotTriple: [low, mid, high], pivotIdx: mid }
        );
        return;
      }

      const pivotPos = high - 1;
      swapIdx(mid, pivotPos);
      const pivotVal = arr[pivotPos].ratio;
      push(
        "pivot",
        3,
        `Pivot ${arr[pivotPos].id} (ratio ${pivotVal.toFixed(2)}) staged at index ${pivotPos}.`,
        "latch",
        arr,
        { activeRange: [low, high], pivotIdx: pivotPos, pivotTriple: [low, mid, high] }
      );

      let i = low;
      let j = pivotPos;
      while (true) {
        do {
          i += 1;
          counters.comparisons += 1;
        } while (arr[i].ratio > pivotVal);
        do {
          j -= 1;
          counters.comparisons += 1;
        } while (arr[j].ratio < pivotVal);
        if (i >= j) break;
        swapIdx(i, j);
        push(
          "swap",
          4,
          `Partition swap around pivot ${arr[pivotPos].id}: indices ${i} <-> ${j}.`,
          "swap",
          arr,
          { swapPair: [i, j], activeRange: [low, high], pivotIdx: pivotPos }
        );
      }
      swapIdx(i, pivotPos);
      push(
        "pivot",
        4,
        `Pivot ${arr[i].id} settled at final rank #${i + 1}.`,
        "latch",
        arr,
        { swapPair: [i, pivotPos], activeRange: [low, high], pivotIdx: i }
      );
      qs(low, i - 1);
      qs(i + 1, high);
    };
    if (n > 1) qs(0, n - 1);
  } else {
    // Adaptive Hybrid Sort matching submission/Case_1/task1_1_prioritize.py
    let adjInversions = 0;
    for (let i = 0; i < n - 1; i++) {
      counters.comparisons += 1;
      if (arr[i].ratio < arr[i + 1].ratio) adjInversions += 1;
    }
    const threshold = Math.max(2, Math.floor(n / 10));
    push(
      "compare",
      2,
      `Disorder Radar detected ${adjInversions} adjacent inversion(s) (threshold=${threshold}).`,
      "compare",
      arr,
      { adaptiveDecision: `inversions=${adjInversions} / threshold=${threshold}` }
    );

    if (adjInversions === 0) {
      strategyChosen = "already_sorted";
    } else if (adjInversions <= threshold) {
      const bitLen = n.toString(2).length;
      const shiftBudget = n * Math.max(4, bitLen);
      const snapshot = arr.map((o) => ({ ...o }));
      const ok = runInsertionRange(0, n - 1, shiftBudget, "insertion_adaptive");
      if (ok) {
        strategyChosen = "insertion_adaptive";
      } else {
        // Restore pre-attempt array and fall back to Merge Sort with Insertion cutoff
        for (let idx = 0; idx < n; idx++) arr[idx] = snapshot[idx];
        strategyChosen = "hybrid_merge_insertion_fallback";
        push(
          "alarm",
          5,
          `Shift budget (${shiftBudget}) exceeded! Aborting insertion and engaging Merge Sort fallback.`,
          "alarm",
          arr,
          { adaptiveDecision: strategyChosen }
        );
        runMergeRange(0, n - 1, 4, strategyChosen);
      }
    } else {
      strategyChosen = "hybrid_merge_insertion";
      push(
        "recurse",
        6,
        `High disorder (${adjInversions} > ${threshold}) -> dispatching Hybrid Merge-Insertion Sort.`,
        "latch",
        arr,
        { adaptiveDecision: strategyChosen }
      );
      runMergeRange(0, n - 1, 4, strategyChosen);
    }
  }

  push(
    "done",
    meta.lines.length,
    `Flight priority queue locked (${counters.comparisons} comparisons, ${counters.swaps} swaps, ${counters.shifts} shifts).`,
    "success",
    arr,
    {
      sortedIndices: arr.map((_, idx) => idx),
      adaptiveDecision: algorithm === "adaptive" ? strategyChosen : null,
    }
  );

  return {
    algorithmId: algorithm,
    algorithmName: meta.name,
    complexityLabel: meta.complexity,
    codeLines: meta.lines,
    steps,
    summary: {
      comparisons: counters.comparisons,
      swaps: counters.swaps,
      shifts: counters.shifts,
      recursiveCalls: counters.recursiveCalls,
      strategyChosen,
    },
  };
}

export function estimate1e6Ops(n = 1_000_000, opsPerSec = 1e8) {
  const nLogN = n * Math.log2(Math.max(2, n));
  const nSqHalf = (n * (n - 1)) / 2;
  const nSqQuarter = (n * (n - 1)) / 4;
  const toEntry = (ops: number) => ({
    operations: Math.round(ops),
    seconds: Number((ops / opsPerSec).toFixed(6)),
  });
  return {
    insertionBest: toEntry(Math.max(0, n - 1)),
    insertionAvg: toEntry(nSqQuarter),
    insertionWorst: toEntry(nSqHalf),
    selectionAll: toEntry(nSqHalf),
    mergeSort: toEntry(nLogN),
    quickSortAvg: toEntry(1.39 * nLogN),
    quickSortWorst: toEntry(nSqHalf),
  };
}
