import type { SoundCue, StepAction, StepCounters, TraceRun, TraceStep } from "../types";

export interface WaypointTreeNode {
  id: string;
  parentId: string | null;
  argN: number;
  value: number | null;
  status: "active" | "resolved";
  isDuplicateSubproblem: boolean;
  depth: number;
  xFrac: number;
}

export interface Task33State {
  n: number;
  canyonAltitude: number;
  treeNodes: WaypointTreeNode[];
  dpTable: Array<number | null>;
  activeDpIndex: number | null;
  activeCallId: string | null;
  subproblemCounts: Record<number, number>;
  result: number | null;
}

export type Task33Algorithm = "naive_recursion" | "iterative_dp";

const CODE_BY_ALG: Record<Task33Algorithm, { name: string; complexity: string; lines: string[] }> = {
  naive_recursion: {
    name: "Naive Recursion R(n) = R(n-1) + R(n-2)",
    complexity: "T(n) ∈ [2^(n/2), 2^n] Exponential",
    lines: [
      "def hop_sequences_recursive(n):",
      "  calls += 1",
      "  if n <= 1: return 1",
      "  if n == 2: return 2",
      "  return hop_sequences_recursive(n - 1) + hop_sequences_recursive(n - 2)",
    ],
  },
  iterative_dp: {
    name: "Bottom-Up Iterative DP",
    complexity: "Θ(n) Time | Θ(1) Space",
    lines: [
      "def hop_sequences_dp(n):",
      "  if n <= 1: return 1",
      "  dp[1], dp[2] = 1, 2",
      "  for k in range(3, n + 1):",
      "    dp[k] = dp[k - 1] + dp[k - 2]",
      "  return dp[n]",
    ],
  },
};

export function generateTask33Trace(
  nInput: number,
  algorithm: Task33Algorithm
): TraceRun<Task33State> {
  const n = Math.max(3, Math.min(6, Math.round(nInput)));
  const meta = CODE_BY_ALG[algorithm];
  const steps: TraceStep<Task33State>[] = [];
  const counters: StepCounters = {
    comparisons: 0,
    swaps: 0,
    shifts: 0,
    recursiveCalls: 0,
    workOps: 0,
  };

  const treeNodes: WaypointTreeNode[] = [];
  const dpTable: Array<number | null> = new Array<number | null>(n + 1).fill(null);
  const subproblemCounts: Record<number, number> = {};
  let result: number | null = null;

  const push = (
    action: StepAction,
    activeLine: number,
    narrator: string,
    soundCue: SoundCue,
    canyonAltitude: number,
    activeCallId: string | null = null,
    activeDpIndex: number | null = null
  ) => {
    steps.push({
      stepIndex: steps.length,
      action,
      activeLine,
      narrator,
      counters: { ...counters },
      soundCue,
      state: {
        n,
        canyonAltitude,
        treeNodes: treeNodes.map((tn) => ({ ...tn })),
        dpTable: [...dpTable],
        activeDpIndex,
        activeCallId,
        subproblemCounts: { ...subproblemCounts },
        result,
      },
    });
  };

  push("init", 1, `Start at 0/${n} (+1 or +2 steps per hop).`, "none", 0);

  if (algorithm === "naive_recursion") {
    let seqId = 0;

    const recurse = (
      argN: number,
      parentId: string | null,
      depth: number,
      xMin: number,
      xMax: number
    ): number => {
      const nodeId = `N-${++seqId}`;
      counters.recursiveCalls += 1;
      subproblemCounts[argN] = (subproblemCounts[argN] ?? 0) + 1;
      const isRepeat = subproblemCounts[argN] > 1;

      const xFrac = (xMin + xMax) / 2;
      treeNodes.push({
        id: nodeId,
        parentId,
        argN,
        value: null,
        status: "active",
        isDuplicateSubproblem: isRepeat,
        depth,
        xFrac,
      });

      if (argN <= 1) {
        const node = treeNodes.find((t) => t.id === nodeId)!;
        node.value = 1;
        node.status = "resolved";
        push(
          "found",
          3,
          `Base R(${argN}) = 1${isRepeat ? ` (repeat #${subproblemCounts[argN]})` : ""}.`,
          isRepeat ? "alarm" : "compare",
          n - argN,
          nodeId
        );
        return 1;
      }
      if (argN === 2) {
        const node = treeNodes.find((t) => t.id === nodeId)!;
        node.value = 2;
        node.status = "resolved";
        push(
          "found",
          4,
          `Base R(2) = 2${isRepeat ? ` (repeat #${subproblemCounts[argN]})` : ""}.`,
          isRepeat ? "alarm" : "compare",
          n - argN,
          nodeId
        );
        return 2;
      }

      push(
        "recurse",
        5,
        `Call R(${argN}) -> R(${argN - 1}) + R(${argN - 2})${isRepeat ? ` (recomputing x${subproblemCounts[argN]})` : ""}.`,
        isRepeat ? "alarm" : "tick",
        n - argN,
        nodeId
      );

      const split = xMin + (xMax - xMin) * 0.6;
      const v1 = recurse(argN - 1, nodeId, depth + 1, xMin, split);
      const v2 = recurse(argN - 2, nodeId, depth + 1, split, xMax);
      const sum = v1 + v2;
      counters.workOps += 1;

      const node = treeNodes.find((t) => t.id === nodeId)!;
      node.value = sum;
      node.status = "resolved";
      push(
        "accept",
        5,
        `R(${argN}) = ${v1} + ${v2} = ${sum}.`,
        "latch",
        argN,
        nodeId
      );
      return sum;
    };

    result = recurse(n, null, 0, 0.04, 0.96);
  } else {
    dpTable[1] = 1;
    dpTable[2] = 2;
    push("accept", 3, "Base DP[1] = 1, DP[2] = 2.", "latch", 2, null, 2);

    for (let k = 3; k <= n; k++) {
      counters.workOps += 1;
      dpTable[k] = (dpTable[k - 1] ?? 0) + (dpTable[k - 2] ?? 0);
      push(
        "accept",
        5,
        `DP[${k}] = DP[${k - 1}] (${dpTable[k - 1]}) + DP[${k - 2}] (${dpTable[k - 2]}) = ${dpTable[k]}.`,
        "latch",
        k,
        null,
        k
      );
    }
    result = dpTable[n];
  }

  push(
    "done",
    meta.lines.length,
    `Done: R(${n}) = ${result} paths.`,
    "success",
    n,
    null,
    n
  );

  return {
    algorithmId: algorithm,
    algorithmName: meta.name,
    complexityLabel: meta.complexity,
    codeLines: meta.lines,
    steps,
    summary: {
      result: result ?? 0,
      recursiveCalls: counters.recursiveCalls,
      workOps: counters.workOps,
    },
  };
}
