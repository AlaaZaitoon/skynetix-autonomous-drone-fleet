import type { SoundCue, StepAction, StepCounters, TraceRun, TraceStep } from "../types";

export interface BracketNode {
  id: string;
  low: number;
  high: number;
  minVal: number | null;
  maxVal: number | null;
  level: number;
  state: "pending" | "active" | "resolved";
  leftChildId: string | null;
  rightChildId: string | null;
}

export interface Task34State {
  readings: number[];
  activeIndices: number[];
  activePair: [number, number] | null;
  runningMin: number | null;
  runningMax: number | null;
  bracketNodes: BracketNode[];
  phase: string;
}

export type Task34Algorithm = "sequential_scan" | "divide_conquer";

const CODE_BY_ALG: Record<Task34Algorithm, { name: string; complexity: string; lines: string[] }> = {
  sequential_scan: {
    name: "Method A: Two Sequential Scans (2n - 2)",
    complexity: "Θ(n) | 2n - 2 Comparisons",
    lines: [
      "def minmax_sequential(readings):",
      "  min_v = readings[0]",
      "  for v in readings[1:]: min_v = min(min_v, v)  # n-1 comps",
      "  max_v = readings[0]",
      "  for v in readings[1:]: max_v = max(max_v, v)  # n-1 comps",
      "  return min_v, max_v",
    ],
  },
  divide_conquer: {
    name: "Method B: Divide & Conquer Tournament (3n/2 - 2)",
    complexity: "Θ(n) | 25% Fewer Comparisons",
    lines: [
      "def minmax_dc(arr, low, high):",
      "  if low == high: return arr[low], arr[low]",
      "  if high == low + 1: return min(a, b), max(a, b)  # 1 comp",
      "  l_min, l_max = minmax_dc(arr, low, mid)",
      "  r_min, r_max = minmax_dc(arr, mid + 1, high)",
      "  return min(l_min, r_min), max(l_max, r_max)  # 2 comps",
    ],
  },
};

export function generateTask34Trace(
  readingsInput: number[],
  algorithm: Task34Algorithm
): TraceRun<Task34State> {
  const readings = readingsInput.slice(0, 16);
  const meta = CODE_BY_ALG[algorithm];
  const steps: TraceStep<Task34State>[] = [];
  const counters: StepCounters = {
    comparisons: 0,
    swaps: 0,
    shifts: 0,
    recursiveCalls: 0,
    workOps: 0,
  };

  // Pre-build static bracket structure cleanly when running divide_conquer
  const bracketNodes: BracketNode[] = [];
  const buildStaticBracket = (low: number, high: number, level: number): string => {
    const id = `${low}-${high}`;
    const size = high - low + 1;
    if (size <= 2) {
      bracketNodes.push({
        id,
        low,
        high,
        minVal: null,
        maxVal: null,
        level,
        state: "pending",
        leftChildId: null,
        rightChildId: null,
      });
      return id;
    }
    const mid = Math.floor((low + high) / 2);
    const leftChildId = buildStaticBracket(low, mid, level + 1);
    const rightChildId = buildStaticBracket(mid + 1, high, level + 1);
    bracketNodes.push({
      id,
      low,
      high,
      minVal: null,
      maxVal: null,
      level,
      state: "pending",
      leftChildId,
      rightChildId,
    });
    return id;
  };

  if (algorithm === "divide_conquer" && readings.length > 0) {
    buildStaticBracket(0, readings.length - 1, 0);
  }

  let runningMin: number | null = readings[0] ?? null;
  let runningMax: number | null = readings[0] ?? null;

  const push = (
    action: StepAction,
    activeLine: number,
    narrator: string,
    soundCue: SoundCue,
    activeIndices: number[],
    activePair: [number, number] | null,
    phase: string
  ) => {
    steps.push({
      stepIndex: steps.length,
      action,
      activeLine,
      narrator,
      counters: { ...counters },
      soundCue,
      state: {
        readings: [...readings],
        activeIndices,
        activePair,
        runningMin,
        runningMax,
        bracketNodes: bracketNodes.map((b) => ({ ...b })),
        phase,
      },
    });
  };

  push(
    "init",
    1,
    `Checking ${readings.length} sensor values.`,
    "none",
    [],
    null,
    "standby"
  );

  if (readings.length > 0 && algorithm === "sequential_scan") {
    let minV = readings[0];
    runningMin = minV;
    runningMax = null;
    for (let i = 1; i < readings.length; i++) {
      counters.comparisons += 1;
      counters.workOps += 1;
      const v = readings[i];
      const prevMin = minV;
      if (v < minV) minV = v;
      runningMin = minV;
      push(
        "compare",
        3,
        `Pass 1 (Min): reading[${i}]=${v} vs prev min=${prevMin} -> min=${minV}.`,
        "compare",
        [i],
        [0, i],
        "pass1_min"
      );
    }

    let maxV = readings[0];
    runningMax = maxV;
    for (let i = 1; i < readings.length; i++) {
      counters.comparisons += 1;
      counters.workOps += 1;
      const v = readings[i];
      const prevMax = maxV;
      if (v > maxV) maxV = v;
      runningMax = maxV;
      push(
        "compare",
        5,
        `Pass 2 (Max): reading[${i}]=${v} vs prev max=${prevMax} -> max=${maxV}.`,
        "compare",
        [i],
        [0, i],
        "pass2_max"
      );
    }
  } else if (readings.length > 0) {
    runningMin = null;
    runningMax = null;

    const solve = (low: number, high: number): [number, number] => {
      counters.recursiveCalls += 1;
      const node = bracketNodes.find((b) => b.id === `${low}-${high}`);
      if (node) node.state = "active";
      const size = high - low + 1;

      if (size === 1) {
        const val = readings[low];
        if (node) {
          node.minVal = val;
          node.maxVal = val;
          node.state = "resolved";
        }
        push(
          "found",
          2,
          `Base node [${low}]: singleton (${val}, ${val}), 0 comparisons.`,
          "tick",
          [low],
          null,
          "leaf"
        );
        return [val, val];
      }

      if (size === 2) {
        counters.comparisons += 1;
        counters.workOps += 1;
        const a = readings[low];
        const b = readings[high];
        const res: [number, number] = a <= b ? [a, b] : [b, a];
        if (node) {
          node.minVal = res[0];
          node.maxVal = res[1];
          node.state = "resolved";
        }
        push(
          "compare",
          3,
          `Leaf match [${low}, ${high}]: (${a}, ${b}) -> (min=${res[0]}, max=${res[1]}) [1 comp].`,
          "compare",
          [low, high],
          [low, high],
          "leaf_pair"
        );
        return res;
      }

      const mid = Math.floor((low + high) / 2);
      const [lMin, lMax] = solve(low, mid);
      const [rMin, rMax] = solve(mid + 1, high);
      counters.comparisons += 2;
      counters.workOps += 2;
      const mMin = lMin <= rMin ? lMin : rMin;
      const mMax = lMax >= rMax ? lMax : rMax;

      if (node) {
        node.minVal = mMin;
        node.maxVal = mMax;
        node.state = "resolved";
      }
      push(
        "accept",
        6,
        `Merge [${low}..${high}]: min(${lMin}, ${rMin})=${mMin}, max(${lMax}, ${rMax})=${mMax} [2 comps].`,
        "latch",
        [low, high],
        [low, high],
        "combine"
      );
      return [mMin, mMax];
    };

    const [finalMin, finalMax] = solve(0, readings.length - 1);
    runningMin = finalMin;
    runningMax = finalMax;
  }

  push(
    "done",
    meta.lines.length,
    `Done: min = ${runningMin}, max = ${runningMax} (${counters.comparisons} comparisons).`,
    "success",
    [],
    null,
    "complete"
  );

  return {
    algorithmId: algorithm,
    algorithmName: meta.name,
    complexityLabel: meta.complexity,
    codeLines: meta.lines,
    steps,
    summary: {
      minVal: runningMin ?? 0,
      maxVal: runningMax ?? 0,
      comparisons: counters.comparisons,
      recursiveCalls: counters.recursiveCalls,
    },
  };
}
