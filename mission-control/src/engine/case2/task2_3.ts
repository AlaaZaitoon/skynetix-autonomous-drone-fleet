import type { SoundCue, StepAction, StepCounters, TraceRun, TraceStep } from "../types";
import type { CargoItemInput } from "./task2_1";

export interface Task23Item {
  id: string;
  name: string;
  weight: number;
  value: number;
  ratio: number;
}

export interface Task23State {
  capacity: number;
  wCols: number[];
  items: Task23Item[];
  activeItemIdx: number | null;
  dpRows: number[][];
  activeCell: [number, number] | null;
  dependencyCells: Array<[number, number]>;
  selectedIndices: number[];
  totalWeight: number;
  totalValue: number;
}

export type Task23Algorithm = "ratio_greedy" | "dp_table" | "exhaustive_2n";

export const TASK23_COUNTEREXAMPLE_ITEMS: CargoItemInput[] = [
  { id: "CE-1", name: "Relay Beacon A", weight: 10, value: 60, divisible: false },
  { id: "CE-2", name: "Battery Pack B", weight: 20, value: 100, divisible: false },
  { id: "CE-3", name: "Med-Stabilizer C", weight: 30, value: 120, divisible: false },
];

export const TASK23_BALANCED_PRESET: CargoItemInput[] = [
  { id: "BP-1", name: "Thermal Core", weight: 3, value: 14, divisible: false },
  { id: "BP-2", name: "Optics Module", weight: 4, value: 18, divisible: false },
  { id: "BP-3", name: "Cell Array", weight: 5, value: 23, divisible: false },
  { id: "BP-4", name: "Beacon Pod", weight: 2, value: 8, divisible: false },
];

const CODE_BY_ALG: Record<Task23Algorithm, { name: string; complexity: string; lines: string[] }> = {
  ratio_greedy: {
    name: "0/1 Ratio-Greedy Heuristic",
    complexity: "Θ(n log n) | Non-Optimal",
    lines: [
      "def knapsack_01_greedy(crates, W):",
      "  for item in sort_by_ratio_desc(crates):",
      "    if item.wt <= rem:",
      "      take(item); rem -= item.wt",
      "  return total_value  # Traps leftover gap!",
    ],
  },
  dp_table: {
    name: "0/1 Dynamic Programming O(nW)",
    complexity: "Θ(nW) Pseudo-Polynomial | Exact",
    lines: [
      "def knapsack_01_dp(crates, W):",
      "  dp = [[0] * (W + 1) for _ in range(n + 1)]",
      "  for i in range(1, n + 1):",
      "    for w in range(W + 1):",
      "      skip = dp[i-1][w]",
      "      take = crates[i].val + dp[i-1][w - crates[i].wt] if wt <= w else -1",
      "      dp[i][w] = max(skip, take)",
    ],
  },
  exhaustive_2n: {
    name: "Exhaustive Subset Search O(2^n)",
    complexity: "Θ(2^n) | Exact Reference",
    lines: [
      "def knapsack_01_exhaustive(crates, W):",
      "  for mask in range(1 << n):",
      "    if sum_wt(mask) <= W:",
      "      best = max(best, sum_val(mask))",
      "  return best",
    ],
  },
};

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return Math.max(1, x);
}

export function generateTask23Trace(
  itemsInput: CargoItemInput[],
  capacityInput: number,
  algorithm: Task23Algorithm
): TraceRun<Task23State> {
  const items: Task23Item[] = itemsInput.slice(0, 6).map((it) => ({
    id: it.id,
    name: it.name,
    weight: Math.max(1, Math.round(it.weight)),
    value: Number(it.value),
    ratio: Number((it.value / Math.max(1, Math.round(it.weight))).toFixed(2)),
  }));
  const capacity = Math.max(1, Math.round(capacityInput));
  const rawGcd = [capacity, ...items.map((it) => it.weight)].reduce((g, v) => gcd(g, v));
  const stepUnit = capacity / rawGcd <= 16 ? rawGcd : Math.max(1, Math.ceil(capacity / 12));
  const wCols: number[] = [];
  for (let w = 0; w <= capacity; w += stepUnit) {
    wCols.push(w);
  }
  if (wCols[wCols.length - 1] !== capacity) {
    wCols.push(capacity);
  }

  const meta = CODE_BY_ALG[algorithm];
  const steps: TraceStep<Task23State>[] = [];
  const counters: StepCounters = {
    comparisons: 0,
    swaps: 0,
    shifts: 0,
    recursiveCalls: 0,
    workOps: 0,
  };

  const n = items.length;
  const dpRows: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(wCols.length).fill(0)
  );
  let selectedIndices: number[] = [];
  let totalWeight = 0;
  let totalValue = 0;

  const push = (
    action: StepAction,
    activeLine: number,
    narrator: string,
    soundCue: SoundCue,
    activeItemIdx: number | null = null,
    activeCell: [number, number] | null = null,
    dependencyCells: Array<[number, number]> = []
  ) => {
    steps.push({
      stepIndex: steps.length,
      action,
      activeLine,
      narrator,
      counters: { ...counters },
      soundCue,
      state: {
        capacity,
        wCols,
        items,
        activeItemIdx,
        dpRows: dpRows.map((row) => [...row]),
        activeCell,
        dependencyCells,
        selectedIndices: [...selectedIndices],
        totalWeight,
        totalValue: Number(totalValue.toFixed(2)),
      },
    });
  };

  push("init", 1, `Initialized 0/1 cargo bay: ${n} indivisible crates, capacity W = ${capacity} kg.`, "none");

  if (algorithm === "ratio_greedy") {
    const ordered = items
      .map((item, origIdx) => ({ item, origIdx }))
      .sort((a, b) => b.item.ratio - a.item.ratio);
    counters.comparisons += items.length > 1 ? Math.ceil(items.length * Math.log2(items.length)) : 0;

    let rem = capacity;
    for (const { item, origIdx } of ordered) {
      counters.workOps += 1;
      counters.comparisons += 1;
      if (item.weight <= rem) {
        selectedIndices.push(origIdx);
        rem -= item.weight;
        totalWeight += item.weight;
        totalValue += item.value;
        push(
          "accept",
          4,
          `Greedy took ${item.name} (ratio ${item.ratio}, ${item.weight}kg, +${item.value}). Remaining: ${rem}kg.`,
          "latch",
          origIdx
        );
      } else {
        push(
          "reject",
          3,
          `Greedy skipped ${item.name} (${item.weight}kg > ${rem}kg remaining) — gap wasted.`,
          "alarm",
          origIdx
        );
      }
    }
  } else if (algorithm === "dp_table") {
    for (let i = 1; i <= n; i++) {
      const it = items[i - 1];
      for (let cIdx = 0; cIdx < wCols.length; cIdx++) {
        const w = wCols[cIdx];
        counters.workOps += 1;
        counters.comparisons += 1;
        const skipVal = dpRows[i - 1][cIdx];
        const deps: Array<[number, number]> = [[i - 1, cIdx]];
        let best = skipVal;

        if (it.weight <= w) {
          const prevW = w - it.weight;
          const prevColIdx = wCols.reduce(
            (bestC, colW, idx) => (colW <= prevW ? idx : bestC),
            0
          );
          deps.push([i - 1, prevColIdx]);
          const takeVal = it.value + dpRows[i - 1][prevColIdx];
          if (takeVal > best) {
            best = takeVal;
          }
        }
        dpRows[i][cIdx] = best;
        push(
          best > skipVal ? "accept" : "compare",
          best > skipVal ? 7 : 5,
          `DP[${i}][${w}kg] (${it.name}): max(skip=${skipVal}, take=${best}) -> ${best}.`,
          best > skipVal ? "latch" : "compare",
          i - 1,
          [i, cIdx],
          deps
        );
      }
    }

    // Backtrack chosen crates cleanly
    let curW = capacity;
    for (let i = n; i >= 1; i--) {
      const curCol = wCols.reduce((b, cw, idx) => (cw <= curW ? idx : b), 0);
      if (dpRows[i][curCol] !== dpRows[i - 1][curCol]) {
        selectedIndices.push(i - 1);
        totalWeight += items[i - 1].weight;
        curW -= items[i - 1].weight;
      }
    }
    selectedIndices.reverse();
    totalValue = dpRows[n][wCols.length - 1];
  } else {
    const totalMasks = 1 << n;
    let bestMask = 0;
    for (let mask = 0; mask < totalMasks; mask++) {
      counters.workOps += 1;
      let wSum = 0;
      let vSum = 0;
      const chosen: number[] = [];
      for (let b = 0; b < n; b++) {
        if (mask & (1 << b)) {
          wSum += items[b].weight;
          vSum += items[b].value;
          chosen.push(b);
        }
      }
      if (wSum <= capacity && vSum > totalValue) {
        bestMask = mask;
        totalValue = vSum;
        totalWeight = wSum;
        selectedIndices = chosen;
        push(
          "found",
          4,
          `Subset 0b${mask.toString(2).padStart(n, "0")} fits (${wSum}kg) -> New Best = ${vSum}.`,
          "latch"
        );
      } else {
        push(
          wSum > capacity ? "reject" : "compare",
          3,
          `Subset 0b${mask.toString(2).padStart(n, "0")}: ${wSum}kg, val ${vSum}${wSum > capacity ? " (OVERLOAD)" : ""}.`,
          wSum > capacity ? "alarm" : "compare"
        );
      }
    }
    void bestMask;
  }

  push(
    "done",
    meta.lines.length,
    `0/1 Pack settled: [${selectedIndices.map((idx) => items[idx].name).join(", ") || "None"}] = ${totalWeight}/${capacity}kg (Val ${totalValue}).`,
    "success"
  );

  return {
    algorithmId: algorithm,
    algorithmName: meta.name,
    complexityLabel: meta.complexity,
    codeLines: meta.lines,
    steps,
    summary: {
      totalWeight,
      totalValue: Number(totalValue.toFixed(2)),
      workOps: counters.workOps,
      comparisons: counters.comparisons,
    },
  };
}
