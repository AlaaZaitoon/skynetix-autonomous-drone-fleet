import type { SoundCue, StepAction, StepCounters, TraceRun, TraceStep } from "../types";
import type { CargoItemInput } from "./task2_1";

export interface HybridCargoInput {
  indivisible: CargoItemInput[];
  divisible: CargoItemInput[];
  capacity: number;
}

export interface PrefixEntry {
  id: string;
  name: string;
  weight: number;
  value: number;
  ratio: number;
  cumWeight: number;
  cumValue: number;
}

export interface Task22State {
  capacity: number;
  indivisibleNames: string[];
  indivisibleWeights: number[];
  indivisibleValues: number[];
  mask: number;
  totalSubsets: number;
  maskBits: boolean[];
  cratesWeight: number;
  cratesValue: number;
  remainingCap: number;
  prefixArray: PrefixEntry[];
  activePrefixIdx: number | null;
  bsLow: number | null;
  bsMid: number | null;
  bsHigh: number | null;
  divisibleFillValue: number;
  currentTotalValue: number;
  bestMask: number;
  bestValue: number;
  bestMaskBits: boolean[];
  feasible: boolean;
}

export type Task22Algorithm = "naive_subset_scan" | "optimized_prefix_bs";

const CODE_BY_ALG: Record<Task22Algorithm, { name: string; complexity: string; lines: string[] }> = {
  naive_subset_scan: {
    name: "Version 1: Naive Subset + Full Bulk Scan",
    complexity: "O(2^k · m log m) / O(2^k · m)",
    lines: [
      "def hybrid_naive(crates, bulk, W):",
      "  for mask in range(1 << len(crates)):",
      "    if crate_weight(mask) > W: continue",
      "    rem = W - crate_weight(mask)",
      "    div_val = sort_and_scan_all(bulk, rem)",
      "    best = max(best, crate_value(mask) + div_val)",
    ],
  },
  optimized_prefix_bs: {
    name: "Version 2: Pre-Sorted Prefix Sums + Binary Search",
    complexity: "O(m log m + 2^k · log m)",
    lines: [
      "def hybrid_optimized(crates, bulk, W):",
      "  pref_w, pref_v = build_sorted_prefix(bulk)  # Once O(m log m)",
      "  for mask in range(1 << len(crates)):",
      "    if crate_weight(mask) <= W:",
      "      idx = bisect_right(pref_w, W - crate_weight(mask))",
      "      best = max(best, crate_value(mask) + fill_at(idx))",
    ],
  },
};

export function generateTask22Trace(
  input: HybridCargoInput,
  algorithm: Task22Algorithm
): TraceRun<Task22State> {
  const crates = input.indivisible.slice(0, 5);
  const bulk = [...input.divisible.slice(0, 6)].sort(
    (a, b) => b.value / b.weight - a.value / a.weight
  );
  const capacity = input.capacity;
  const k = crates.length;
  const m = bulk.length;
  const totalSubsets = 1 << k;
  const meta = CODE_BY_ALG[algorithm];

  let cw = 0;
  let cv = 0;
  const prefixArray: PrefixEntry[] = bulk.map((d) => {
    cw += d.weight;
    cv += d.value;
    return {
      id: d.id,
      name: d.name,
      weight: d.weight,
      value: d.value,
      ratio: Number((d.value / d.weight).toFixed(2)),
      cumWeight: Number(cw.toFixed(2)),
      cumValue: Number(cv.toFixed(2)),
    };
  });

  const steps: TraceStep<Task22State>[] = [];
  const counters: StepCounters = {
    comparisons: 0,
    swaps: 0,
    shifts: 0,
    recursiveCalls: 0,
    workOps: 0,
  };

  const toBits = (mask: number) =>
    Array.from({ length: k }, (_, b) => (mask & (1 << b)) !== 0);

  let bestMask = 0;
  let bestValue = 0;

  const push = (
    action: StepAction,
    activeLine: number,
    narrator: string,
    soundCue: SoundCue,
    snap: {
      mask: number;
      cratesWeight: number;
      cratesValue: number;
      remainingCap: number;
      activePrefixIdx?: number | null;
      bsLow?: number | null;
      bsMid?: number | null;
      bsHigh?: number | null;
      divisibleFillValue: number;
      feasible: boolean;
    }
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
        indivisibleNames: crates.map((c) => c.name),
        indivisibleWeights: crates.map((c) => c.weight),
        indivisibleValues: crates.map((c) => c.value),
        mask: snap.mask,
        totalSubsets,
        maskBits: toBits(snap.mask),
        cratesWeight: snap.cratesWeight,
        cratesValue: snap.cratesValue,
        remainingCap: snap.remainingCap,
        prefixArray,
        activePrefixIdx: snap.activePrefixIdx ?? null,
        bsLow: snap.bsLow ?? null,
        bsMid: snap.bsMid ?? null,
        bsHigh: snap.bsHigh ?? null,
        divisibleFillValue: snap.divisibleFillValue,
        currentTotalValue: Number((snap.cratesValue + snap.divisibleFillValue).toFixed(2)),
        bestMask,
        bestValue: Number(bestValue.toFixed(2)),
        bestMaskBits: toBits(bestMask),
        feasible: snap.feasible,
      },
    });
  };

  if (algorithm === "optimized_prefix_bs") {
    counters.comparisons += m > 1 ? Math.ceil(m * Math.log2(m)) : 0;
    counters.workOps += m;
    push(
      "init",
      2,
      `Sorted ${m} divisible bulk tanks once & built prefix-weight / prefix-value table.`,
      "latch",
      {
        mask: 0,
        cratesWeight: 0,
        cratesValue: 0,
        remainingCap: capacity,
        divisibleFillValue: 0,
        feasible: true,
      }
    );
  } else {
    push(
      "init",
      1,
      `Enumerating 2^${k} = ${totalSubsets} crate subsets; re-scanning ${m} bulk containers each time.`,
      "none",
      {
        mask: 0,
        cratesWeight: 0,
        cratesValue: 0,
        remainingCap: capacity,
        divisibleFillValue: 0,
        feasible: true,
      }
    );
  }

  for (let mask = 0; mask < totalSubsets; mask++) {
    let wCrates = 0;
    let vCrates = 0;
    for (let b = 0; b < k; b++) {
      if (mask & (1 << b)) {
        wCrates += crates[b].weight;
        vCrates += crates[b].value;
      }
    }

    const maskStr = mask.toString(2).padStart(k, "0");
    if (wCrates > capacity) {
      counters.workOps += 1;
      push(
        "reject",
        algorithm === "naive_subset_scan" ? 3 : 4,
        `Mask ${maskStr}: crate weight ${wCrates} kg > W (${capacity} kg) -> skipped.`,
        "alarm",
        {
          mask,
          cratesWeight: wCrates,
          cratesValue: vCrates,
          remainingCap: capacity - wCrates,
          divisibleFillValue: 0,
          feasible: false,
        }
      );
      continue;
    }

    const rem = capacity - wCrates;
    let divVal = 0;

    if (algorithm === "naive_subset_scan") {
      // Simulate re-sorting & scanning m bulk items for every valid subset: O(m log m)
      const sortComps = m > 1 ? Math.ceil(m * Math.log2(m)) : 0;
      counters.comparisons += sortComps;
      counters.workOps += sortComps + m;
      let remScan = rem;
      for (let i = 0; i < prefixArray.length; i++) {
        if (remScan <= 0) continue;
        const p = prefixArray[i];
        const take = Math.min(p.weight, remScan);
        divVal += (take / p.weight) * p.value;
        remScan -= take;
      }
      if (vCrates + divVal > bestValue) {
        bestValue = vCrates + divVal;
        bestMask = mask;
      }
      push(
        "accept",
        5,
        `Mask ${maskStr} (${wCrates}kg crates): scanned all ${m} bulk items -> Total ${(vCrates + divVal).toFixed(1)}.`,
        "compare",
        {
          mask,
          cratesWeight: wCrates,
          cratesValue: vCrates,
          remainingCap: rem,
          activePrefixIdx: m - 1,
          divisibleFillValue: Number(divVal.toFixed(2)),
          feasible: true,
        }
      );
    } else {
      // Binary search over cumulative weight array in O(log m)
      let low = 0;
      let high = prefixArray.length;
      let lastMid: number | null = null;
      if (prefixArray.length > 0 && rem >= prefixArray[prefixArray.length - 1].cumWeight) {
        low = prefixArray.length;
        counters.comparisons += 1;
        counters.workOps += 1;
      } else {
        while (low < high) {
          const mid = Math.floor((low + high) / 2);
          lastMid = mid;
          counters.comparisons += 1;
          counters.workOps += 1;
          if (prefixArray[mid].cumWeight <= rem) {
            low = mid + 1;
          } else {
            high = mid;
          }
        }
      }
      const fullCount = low;
      const baseW = fullCount > 0 ? prefixArray[fullCount - 1].cumWeight : 0;
      const baseV = fullCount > 0 ? prefixArray[fullCount - 1].cumValue : 0;
      let fracV = 0;
      if (fullCount < prefixArray.length && rem > baseW) {
        const partial = prefixArray[fullCount];
        fracV = ((rem - baseW) / partial.weight) * partial.value;
      }
      divVal = baseV + fracV;

      const updated = vCrates + divVal > bestValue;
      if (updated) {
        bestValue = vCrates + divVal;
        bestMask = mask;
      }
      push(
        updated ? "found" : "accept",
        updated ? 6 : 5,
        `Mask ${maskStr} (rem ${rem}kg): binary search probed idx=${fullCount} -> Total ${(vCrates + divVal).toFixed(1)}${updated ? " [NEW BEST]" : ""}.`,
        updated ? "latch" : "fill",
        {
          mask,
          cratesWeight: wCrates,
          cratesValue: vCrates,
          remainingCap: rem,
          activePrefixIdx: fullCount < prefixArray.length ? fullCount : Math.max(0, prefixArray.length - 1),
          bsLow: 0,
          bsMid: lastMid,
          bsHigh: prefixArray.length,
          divisibleFillValue: Number(divVal.toFixed(2)),
          feasible: true,
        }
      );
    }
  }

  push(
    "done",
    meta.lines.length,
    `Hybrid allocation complete: optimal mask ${bestMask.toString(2).padStart(k, "0")} yields Value = ${bestValue.toFixed(2)}.`,
    "success",
    {
      mask: bestMask,
      cratesWeight: crates.reduce((s, c, i) => (bestMask & (1 << i) ? s + c.weight : s), 0),
      cratesValue: crates.reduce((s, c, i) => (bestMask & (1 << i) ? s + c.value : s), 0),
      remainingCap:
        capacity - crates.reduce((s, c, i) => (bestMask & (1 << i) ? s + c.weight : s), 0),
      divisibleFillValue:
        bestValue - crates.reduce((s, c, i) => (bestMask & (1 << i) ? s + c.value : s), 0),
      feasible: true,
    }
  );

  return {
    algorithmId: algorithm,
    algorithmName: meta.name,
    complexityLabel: meta.complexity,
    codeLines: meta.lines,
    steps,
    summary: {
      bestValue: Number(bestValue.toFixed(2)),
      bestMask,
      workOps: counters.workOps,
      comparisons: counters.comparisons,
    },
  };
}
