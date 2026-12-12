import type { SoundCue, StepAction, StepCounters, TraceRun, TraceStep } from "../types";

export interface CargoItemInput {
  id: string;
  name: string;
  weight: number;
  value: number;
  divisible: boolean;
}

export interface CargoQueueItem extends CargoItemInput {
  ratio: number;
  status: "queued" | "checking" | "loaded" | "partial" | "skipped_overload" | "unused";
  takenWeight: number;
  takenValue: number;
  fraction: number;
}

export interface Task21State {
  capacity: number;
  remainingCap: number;
  totalWeight: number;
  totalValue: number;
  items: CargoQueueItem[];
  activeItemId: string | null;
  overloadAlert: boolean;
  tankFillPct: number;
}

export type Task21Algorithm =
  | "highest_ratio"
  | "highest_value"
  | "lowest_weight"
  | "hand_trace_greedy"
  | "hand_trace_hybrid"
  | "hand_trace_fractional";

export const OFFICIAL_HAND_TRACE_ITEMS: CargoItemInput[] = [
  { id: "HT-1", name: "Defibrillator Unit", weight: 60, value: 180, divisible: false },
  { id: "HT-2", name: "Vaccine Cooler A", weight: 50, value: 140, divisible: false },
  { id: "HT-3", name: "Vaccine Cooler B", weight: 50, value: 140, divisible: false },
  { id: "HT-4", name: "Saline Solution", weight: 30, value: 60, divisible: true },
  { id: "HT-5", name: "Nutrient Gel", weight: 40, value: 40, divisible: true },
];

export const HIGHEST_VALUE_COUNTEREXAMPLE = {
  capacity: 50,
  items: [
    { id: "HV-1", name: "Heavy Generator", weight: 50, value: 100, divisible: true },
    { id: "HV-2", name: "Med-Kit Alpha", weight: 25, value: 90, divisible: true },
    { id: "HV-3", name: "Med-Kit Beta", weight: 25, value: 90, divisible: true },
  ] as CargoItemInput[],
};

export const LOWEST_WEIGHT_COUNTEREXAMPLE = {
  capacity: 50,
  items: [
    { id: "LW-1", name: "Bulk Grain", weight: 10, value: 10, divisible: true },
    { id: "LW-2", name: "Plasma Fuel", weight: 50, value: 200, divisible: true },
  ] as CargoItemInput[],
};

const CODE_BY_ALG: Record<Task21Algorithm, { name: string; complexity: string; lines: string[] }> = {
  highest_ratio: {
    name: "Fractional Greedy (Value/Weight Ratio)",
    complexity: "Θ(n log n) | Strictly Optimal",
    lines: [
      "def fractional_by_ratio(items, W):",
      "  sorted_items = merge_sort(items, key=lambda x: x.val/x.wt, desc=True)",
      "  for item in sorted_items:",
      "    if item.wt <= rem: load_full(item); rem -= item.wt",
      "    else: frac = rem / item.wt; load_partial(item, frac); break",
    ],
  },
  highest_value: {
    name: "Heuristic: Highest Total Value",
    complexity: "Θ(n log n) | Non-Optimal",
    lines: [
      "def greedy_highest_value(items, W):",
      "  sorted_items = merge_sort(items, key=lambda x: x.val, desc=True)",
      "  for item in sorted_items:",
      "    if item.wt <= rem: load_full(item); rem -= item.wt",
      "    else: load_partial(item, rem / item.wt); break",
    ],
  },
  lowest_weight: {
    name: "Heuristic: Lowest Total Weight",
    complexity: "Θ(n log n) | Non-Optimal",
    lines: [
      "def greedy_lowest_weight(items, W):",
      "  sorted_items = merge_sort(items, key=lambda x: x.wt, asc=True)",
      "  for item in sorted_items:",
      "    if item.wt <= rem: load_full(item); rem -= item.wt",
      "    else: load_partial(item, rem / item.wt); break",
    ],
  },
  hand_trace_greedy: {
    name: "Mixed Greedy Rule (Skip Excess Indivisible)",
    complexity: "Θ(n log n) | Suboptimal (250)",
    lines: [
      "def mixed_greedy_trace(items, W):",
      "  for item in sort_by_ratio_desc(items):",
      "    if not item.divisible and item.wt > rem:",
      "      skip(item)  # OVERLOAD risk — cannot split crate",
      "    elif item.divisible: load_up_to(item, rem)",
      "    else: load_full(item); rem -= item.wt",
    ],
  },
  hand_trace_hybrid: {
    name: "Task 2.2 Hybrid Exact Optimum",
    complexity: "O(m log m + 2^k log m) | Optimal (280)",
    lines: [
      "def hybrid_exact_search(indivisible, divisible, W):",
      "  for subset in all_feasible_subsets(indivisible, W):",
      "    rem = W - weight(subset)",
      "    val = value(subset) + binary_search_prefix(divisible, rem)",
      "  return best_combination  # {Cooler A, Cooler B} -> 280",
    ],
  },
  hand_trace_fractional: {
    name: "Relaxed All-Divisible Upper Bound",
    complexity: "Θ(n log n) | Ceiling Bound (292)",
    lines: [
      "def relaxed_fractional_bound(items, W):",
      "  for item in sort_by_ratio_desc(items):  # Ignore crate splits",
      "    if item.wt <= rem: load_full(item)",
      "    else: load_partial(item, rem / item.wt); break  # +112 from 0.8 Cooler A",
    ],
  },
};

export function generateTask21Trace(
  itemsInput: CargoItemInput[],
  capacity: number,
  algorithm: Task21Algorithm
): TraceRun<Task21State> {
  const meta = CODE_BY_ALG[algorithm];
  const steps: TraceStep<Task21State>[] = [];
  const counters: StepCounters = {
    comparisons: 0,
    swaps: 0,
    shifts: 0,
    recursiveCalls: 0,
    workOps: 0,
  };

  let remainingCap = capacity;
  let totalWeight = 0;
  let totalValue = 0;

  let queue: CargoQueueItem[] = itemsInput.map((item) => ({
    ...item,
    ratio: Number((item.value / Math.max(0.0001, item.weight)).toFixed(4)),
    status: "queued",
    takenWeight: 0,
    takenValue: 0,
    fraction: 0,
  }));

  const push = (
    action: StepAction,
    activeLine: number,
    narrator: string,
    soundCue: SoundCue,
    activeItemId: string | null = null,
    overloadAlert = false,
    tankFillPct = 0,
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
        capacity,
        remainingCap: Number(remainingCap.toFixed(4)),
        totalWeight: Number(totalWeight.toFixed(4)),
        totalValue: Number(totalValue.toFixed(4)),
        items: queue.map((q) => ({ ...q })),
        activeItemId,
        overloadAlert,
        tankFillPct,
      },
    });
  };

  push("init", 1, `Capacity W = ${capacity} kg across ${queue.length} cargo items.`, "none");

  const countedMergeSort = (arr: CargoQueueItem[], keyFn: (it: CargoQueueItem) => number, desc: boolean): CargoQueueItem[] => {
    counters.recursiveCalls += 1;
    if (arr.length <= 1) return [...arr];
    const mid = Math.floor(arr.length / 2);
    const left = countedMergeSort(arr.slice(0, mid), keyFn, desc);
    const right = countedMergeSort(arr.slice(mid), keyFn, desc);
    const out: CargoQueueItem[] = [];
    let i = 0;
    let j = 0;
    while (i < left.length && j < right.length) {
      counters.comparisons += 1;
      const takeL = desc ? keyFn(left[i]) >= keyFn(right[j]) : keyFn(left[i]) <= keyFn(right[j]);
      out.push(takeL ? left[i++] : right[j++]);
    }
    return [...out, ...left.slice(i), ...right.slice(j)];
  };

  if (algorithm === "hand_trace_hybrid") {
    const indiv = queue.filter((q) => !q.divisible);
    const div = countedMergeSort(queue.filter((q) => q.divisible), (x) => x.ratio, true);
    let bestVal = -1;
    let bestMask = 0;
    let bestDivLoad: Array<{ id: string; w: number; v: number; frac: number }> = [];

    const indivCount = Math.min(5, indiv.length);
    const totalSubsets = 1 << indivCount;
    for (let mask = 0; mask < totalSubsets; mask++) {
      counters.workOps += 1;
      let wSum = 0;
      let vSum = 0;
      const chosenIds: string[] = [];
      let firstChosenId: string | null = null;
      for (let b = 0; b < indivCount; b++) {
        if (mask & (1 << b)) {
          wSum += indiv[b].weight;
          vSum += indiv[b].value;
          chosenIds.push(indiv[b].name);
          if (!firstChosenId) firstChosenId = indiv[b].id;
        }
      }
      if (wSum > capacity) {
        push(
          "reject",
          2,
          `Subset [${chosenIds.join(" + ")}] weighs ${wSum} kg > ${capacity} kg -> OVERLOAD.`,
          "alarm",
          firstChosenId,
          true
        );
        continue;
      }
      let rem = capacity - wSum;
      let dVal = 0;
      const fillPlan: typeof bestDivLoad = [];
      for (const d of div) {
        if (rem <= 0) break;
        const takeW = Math.min(d.weight, rem);
        const frac = takeW / d.weight;
        const gain = d.value * frac;
        fillPlan.push({ id: d.id, w: takeW, v: gain, frac });
        dVal += gain;
        rem -= takeW;
      }
      if (vSum + dVal > bestVal) {
        bestVal = vSum + dVal;
        bestMask = mask;
        bestDivLoad = fillPlan;
      }
    }

    // Apply winning subset to state
    queue.forEach((q) => {
      q.status = "unused";
    });
    for (let b = 0; b < indivCount; b++) {
      const target = queue.find((q) => q.id === indiv[b].id)!;
      if (bestMask & (1 << b)) {
        target.status = "loaded";
        target.takenWeight = target.weight;
        target.takenValue = target.value;
        target.fraction = 1;
        totalWeight += target.weight;
        totalValue += target.value;
        remainingCap -= target.weight;
        counters.workOps += 1;
        push(
          "accept",
          5,
          `Locked indivisible ${target.name} (${target.weight} kg, +${target.value}).`,
          "latch",
          target.id
        );
      }
    }
    for (const dFill of bestDivLoad) {
      if (dFill.w <= 0) continue;
      const target = queue.find((q) => q.id === dFill.id)!;
      target.status = dFill.frac < 1 ? "partial" : "loaded";
      target.takenWeight = dFill.w;
      target.takenValue = dFill.v;
      target.fraction = dFill.frac;
      totalWeight += dFill.w;
      totalValue += dFill.v;
      remainingCap -= dFill.w;
      push(
        "accept",
        4,
        `Filled ${(dFill.frac * 100).toFixed(0)}% of ${target.name} (+${dFill.v.toFixed(1)}).`,
        "fill",
        target.id,
        false,
        Math.round(dFill.frac * 100),
        dFill.frac
      );
    }
  } else {
    if (algorithm === "highest_value") {
      queue = countedMergeSort(queue, (x) => x.value, true);
    } else if (algorithm === "lowest_weight") {
      queue = countedMergeSort(queue, (x) => x.weight, false);
    } else {
      queue = countedMergeSort(queue, (x) => x.ratio, true);
    }

    push(
      "compare",
      2,
      `Sorted payload manifest cleanly (${counters.comparisons} key comparisons).`,
      "compare"
    );

    const ignoreIndivisible = algorithm !== "hand_trace_greedy";
    for (const item of queue) {
      counters.workOps += 1;
      if (remainingCap <= 1e-9) {
        item.status = "unused";
        continue;
      }

      item.status = "checking";
      if (!ignoreIndivisible && !item.divisible && item.weight > remainingCap) {
        item.status = "skipped_overload";
        push(
          "reject",
          4,
          `Skipped ${item.name} (${item.weight} kg > ${remainingCap.toFixed(1)} kg left)`,
          "alarm",
          item.id,
          true
        );
        continue;
      }

      if (item.weight <= remainingCap) {
        item.status = "loaded";
        item.takenWeight = item.weight;
        item.takenValue = item.value;
        item.fraction = 1;
        remainingCap -= item.weight;
        totalWeight += item.weight;
        totalValue += item.value;
        push(
          "accept",
          algorithm === "hand_trace_greedy" ? 6 : 4,
          `Loaded full ${item.name} (${item.weight} kg, val ${item.value}). Remaining: ${remainingCap.toFixed(1)} kg.`,
          item.divisible ? "fill" : "latch",
          item.id,
          false,
          100,
          1
        );
      } else {
        const frac = remainingCap / item.weight;
        const gainedVal = Number((item.value * frac).toFixed(4));
        const takenW = Number(remainingCap.toFixed(4));
        item.status = "partial";
        item.takenWeight = takenW;
        item.takenValue = gainedVal;
        item.fraction = frac;
        totalWeight += takenW;
        totalValue += gainedVal;
        remainingCap = 0;
        push(
          "accept",
          algorithm === "hand_trace_greedy" ? 5 : 5,
          `Hose fill: pumped ${(frac * 100).toFixed(1)}% of ${item.name} (${takenW} kg, +${gainedVal.toFixed(1)}). Bay full!`,
          "fill",
          item.id,
          false,
          Math.round(frac * 100),
          frac
        );
      }
    }
  }

  push(
    "done",
    meta.lines.length,
    `Manifest locked: ${totalWeight.toFixed(1)}/${capacity} kg | Total Value = ${totalValue.toFixed(2)}.`,
    "success"
  );

  return {
    algorithmId: algorithm,
    algorithmName: meta.name,
    complexityLabel: meta.complexity,
    codeLines: meta.lines,
    steps,
    summary: {
      totalWeight: Number(totalWeight.toFixed(4)),
      totalValue: Number(totalValue.toFixed(4)),
      comparisons: counters.comparisons,
      workOps: counters.workOps,
    },
  };
}
