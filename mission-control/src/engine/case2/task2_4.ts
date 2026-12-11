import type { SoundCue, StepAction, StepCounters, TraceRun, TraceStep } from "../types";
import type { CargoItemInput } from "./task2_1";

export interface DualDroneParcel {
  id: string;
  name: string;
  weight: number;
  value: number;
  ratio: number;
  assignedTo: "unassigned" | "drone1" | "drone2" | "partial_ub";
}

export interface Task24State {
  w1: number;
  w2: number;
  parcels: DualDroneParcel[];
  drone1Weight: number;
  drone1Value: number;
  drone2Weight: number;
  drone2Value: number;
  totalValue: number;
  upperBoundValue: number;
  currentStateIndex: number;
  totalStates: number;
  bestStateIndex: number;
  bestValue: number;
}

export type Task24Algorithm = "sequential_greedy" | "exact_3n" | "upper_bound";

export const TASK24_FAILING_ITEMS: CargoItemInput[] = [
  { id: "DD-1", name: "Telemetry Hub A", weight: 6, value: 13, divisible: false },
  { id: "DD-2", name: "Cryo Cell B", weight: 5, value: 10, divisible: false },
  { id: "DD-3", name: "Cryo Cell C", weight: 5, value: 10, divisible: false },
  { id: "DD-4", name: "Optical Pod D", weight: 4, value: 7, divisible: false },
];

export const TASK24_BALANCED_ITEMS: CargoItemInput[] = [
  { id: "BD-1", name: "Radar Beacon", weight: 7, value: 16, divisible: false },
  { id: "BD-2", name: "Relay Cell X", weight: 5, value: 11, divisible: false },
  { id: "BD-3", name: "Relay Cell Y", weight: 5, value: 11, divisible: false },
  { id: "BD-4", name: "Aux Sensor", weight: 4, value: 8, divisible: false },
  { id: "BD-5", name: "Reserve Fuel", weight: 3, value: 5, divisible: false },
];

const CODE_BY_ALG: Record<Task24Algorithm, { name: string; complexity: string; lines: string[] }> = {
  sequential_greedy: {
    name: "Sequential Ratio-Greedy (Drone 1 then 2)",
    complexity: "Θ(n log n) | Suboptimal Blocking",
    lines: [
      "def dual_sequential_greedy(items, W1, W2):",
      "  d1_load = knapsack_01_greedy(items, W1)",
      "  remaining = [x for x in items if x not in d1_load]",
      "  d2_load = knapsack_01_greedy(remaining, W2)",
      "  return d1_load.value + d2_load.value",
    ],
  },
  exact_3n: {
    name: "Exhaustive 3^n Fleet Assignment",
    complexity: "Θ(3^n) | Global Optimum",
    lines: [
      "def dual_exhaustive_3n(items, W1, W2):",
      "  for assign in ternary_assignments(3 ** len(items)):",
      "    if wt(D1) <= W1 and wt(D2) <= W2:",
      "      best = max(best, val(D1) + val(D2))",
      "  return best",
    ],
  },
  upper_bound: {
    name: "Combined (W1 + W2) Fractional Upper Bound",
    complexity: "Θ(n log n) | Relaxation Ceiling",
    lines: [
      "def dual_fractional_upper_bound(items, W1, W2):",
      "  # Relax both bin boundary (W1|W2) AND integrality (split OK)",
      "  return fractional_knapsack_by_ratio(items, W1 + W2)",
    ],
  },
};

function computeUpperBound(items: CargoItemInput[], combinedW: number): number {
  const sorted = [...items].sort((a, b) => b.value / b.weight - a.value / a.weight);
  let rem = combinedW;
  let total = 0;
  for (const it of sorted) {
    if (rem <= 0) break;
    if (it.weight <= rem) {
      total += it.value;
      rem -= it.weight;
    } else {
      total += (rem / it.weight) * it.value;
      rem = 0;
    }
  }
  return Number(total.toFixed(4));
}

export function generateTask24Trace(
  itemsInput: CargoItemInput[],
  w1: number,
  w2: number,
  algorithm: Task24Algorithm
): TraceRun<Task24State> {
  const baseParcels = itemsInput.slice(0, 5);
  const n = baseParcels.length;
  const totalStates = Math.pow(3, n);
  const upperBoundValue = computeUpperBound(baseParcels, w1 + w2);
  const meta = CODE_BY_ALG[algorithm];

  const steps: TraceStep<Task24State>[] = [];
  const counters: StepCounters = {
    comparisons: 0,
    swaps: 0,
    shifts: 0,
    recursiveCalls: 0,
    workOps: 0,
  };

  let parcels: DualDroneParcel[] = baseParcels.map((p) => ({
    id: p.id,
    name: p.name,
    weight: p.weight,
    value: p.value,
    ratio: Number((p.value / p.weight).toFixed(2)),
    assignedTo: "unassigned",
  }));

  let bestStateIndex = 0;
  let bestValue = 0;

  const push = (
    action: StepAction,
    activeLine: number,
    narrator: string,
    soundCue: SoundCue,
    d1W: number,
    d1V: number,
    d2W: number,
    d2V: number,
    stateIdx = 0
  ) => {
    const tot = Number((d1V + d2V).toFixed(2));
    steps.push({
      stepIndex: steps.length,
      action,
      activeLine,
      narrator,
      counters: { ...counters },
      soundCue,
      state: {
        w1,
        w2,
        parcels: parcels.map((p) => ({ ...p })),
        drone1Weight: Number(d1W.toFixed(2)),
        drone1Value: Number(d1V.toFixed(2)),
        drone2Weight: Number(d2W.toFixed(2)),
        drone2Value: Number(d2V.toFixed(2)),
        totalValue: tot,
        upperBoundValue,
        currentStateIndex: stateIdx,
        totalStates,
        bestStateIndex,
        bestValue: Number(bestValue.toFixed(2)),
      },
    });
  };

  push(
    "init",
    1,
    `Dispatch pool ready: ${n} crates | Drone 1 cap W1=${w1}kg, Drone 2 cap W2=${w2}kg (UB=${upperBoundValue}).`,
    "none",
    0,
    0,
    0,
    0
  );

  if (algorithm === "sequential_greedy") {
    const byRatio = [...parcels].sort((a, b) => b.ratio - a.ratio);
    counters.comparisons += n > 1 ? Math.ceil(n * Math.log2(n)) : 0;
    let d1W = 0;
    let d1V = 0;
    let d2W = 0;
    let d2V = 0;

    for (const p of byRatio) {
      counters.workOps += 1;
      if (d1W + p.weight <= w1) {
        p.assignedTo = "drone1";
        d1W += p.weight;
        d1V += p.value;
        parcels = parcels.map((orig) => (orig.id === p.id ? { ...p } : orig));
        push("accept", 2, `Drone 1 took ${p.name} (${p.weight}kg, +${p.value}).`, "latch", d1W, d1V, d2W, d2V);
      }
    }
    for (const p of byRatio) {
      const live = parcels.find((x) => x.id === p.id)!;
      if (live.assignedTo !== "unassigned") continue;
      counters.workOps += 1;
      if (d2W + live.weight <= w2) {
        live.assignedTo = "drone2";
        d2W += live.weight;
        d2V += live.value;
        push("accept", 4, `Drone 2 took remaining ${live.name} (${live.weight}kg, +${live.value}).`, "latch", d1W, d1V, d2W, d2V);
      } else {
        push("reject", 4, `Drone 2 cannot fit ${live.name} (${live.weight}kg > rem ${w2 - d2W}kg).`, "alarm", d1W, d1V, d2W, d2V);
      }
    }
    bestValue = d1V + d2V;
    push("done", 5, `Sequential Greedy dispatched total value = ${bestValue}.`, "success", d1W, d1V, d2W, d2V);
  } else if (algorithm === "exact_3n") {
    let bestAssign = new Array<number>(n).fill(0);
    let bestD1W = 0;
    let bestD1V = 0;
    let bestD2W = 0;
    let bestD2V = 0;

    for (let stateIdx = 0; stateIdx < totalStates; stateIdx++) {
      counters.workOps += 1;
      let tmp = stateIdx;
      let d1W = 0;
      let d1V = 0;
      let d2W = 0;
      let d2V = 0;
      const assign: number[] = [];
      for (let i = 0; i < n; i++) {
        const dest = tmp % 3;
        tmp = Math.floor(tmp / 3);
        assign.push(dest);
        if (dest === 1) {
          d1W += baseParcels[i].weight;
          d1V += baseParcels[i].value;
        } else if (dest === 2) {
          d2W += baseParcels[i].weight;
          d2V += baseParcels[i].value;
        }
      }

      if (d1W <= w1 && d2W <= w2 && d1V + d2V > bestValue) {
        bestValue = d1V + d2V;
        bestStateIndex = stateIdx;
        bestAssign = assign;
        bestD1W = d1W;
        bestD1V = d1V;
        bestD2W = d2W;
        bestD2V = d2V;
        parcels = baseParcels.map((p, i) => ({
          id: p.id,
          name: p.name,
          weight: p.weight,
          value: p.value,
          ratio: Number((p.value / p.weight).toFixed(2)),
          assignedTo: assign[i] === 1 ? "drone1" : assign[i] === 2 ? "drone2" : "unassigned",
        }));
        push(
          "found",
          4,
          `State #${stateIdx}/${totalStates}: D1=${d1W}/${w1}kg, D2=${d2W}/${w2}kg -> NEW OPTIMUM ${bestValue}!`,
          "latch",
          d1W,
          d1V,
          d2W,
          d2V,
          stateIdx
        );
      }
    }

    parcels = baseParcels.map((p, i) => ({
      id: p.id,
      name: p.name,
      weight: p.weight,
      value: p.value,
      ratio: Number((p.value / p.weight).toFixed(2)),
      assignedTo: bestAssign[i] === 1 ? "drone1" : bestAssign[i] === 2 ? "drone2" : "unassigned",
    }));
    push(
      "done",
      5,
      `3^${n} exact search evaluated all ${totalStates} states -> Global Optimum = ${bestValue}.`,
      "success",
      bestD1W,
      bestD1V,
      bestD2W,
      bestD2V,
      bestStateIndex
    );
  } else {
    // Combined W1 + W2 Upper Bound trace
    const byRatio = [...parcels].sort((a, b) => b.ratio - a.ratio);
    let rem = w1 + w2;
    let combinedW = 0;
    let combinedV = 0;
    for (const p of byRatio) {
      counters.workOps += 1;
      if (rem <= 0) break;
      const live = parcels.find((x) => x.id === p.id)!;
      if (live.weight <= rem) {
        live.assignedTo = "partial_ub";
        rem -= live.weight;
        combinedW += live.weight;
        combinedV += live.value;
        push("accept", 3, `UB packed full ${live.name} (+${live.value}), rem pooled cap=${rem}kg.`, "latch", combinedW, combinedV, 0, 0);
      } else {
        const frac = rem / live.weight;
        const val = frac * live.value;
        live.assignedTo = "partial_ub";
        combinedW += rem;
        combinedV += val;
        rem = 0;
        push("accept", 3, `UB fractional split ${(frac * 100).toFixed(0)}% of ${live.name} (+${val.toFixed(1)}).`, "fill", combinedW, combinedV, 0, 0);
      }
    }
    bestValue = Number(combinedV.toFixed(4));
    push("done", 3, `Theoretical (W1 + W2 = ${w1 + w2}kg) Upper Bound = ${bestValue}.`, "success", combinedW, bestValue, 0, 0);
  }

  return {
    algorithmId: algorithm,
    algorithmName: meta.name,
    complexityLabel: meta.complexity,
    codeLines: meta.lines,
    steps,
    summary: {
      totalValue: Number(bestValue.toFixed(4)),
      upperBoundValue,
      workOps: counters.workOps,
      comparisons: counters.comparisons,
    },
  };
}
