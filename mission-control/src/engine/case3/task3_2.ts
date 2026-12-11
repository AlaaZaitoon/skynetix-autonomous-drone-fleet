import type { SoundCue, StepAction, StepCounters, TraceRun, TraceStep } from "../types";
import type { BayId } from "./task3_1";

export interface ModuleWearRow {
  module: number;
  moves: number;
  expectedMoves: number;
  wearCost: number;
  thermalRatio: number;
}

export interface Task32State {
  n: number;
  bays: Record<BayId, number[]>;
  activeModule: number | null;
  fromBay: BayId | null;
  toBay: BayId | null;
  perModule: ModuleWearRow[];
  totalWear: number;
  closedFormWear: number;
  peakModules: number[];
}

export type Task32Algorithm = "wear_simulation";

const CODE_LINES = [
  "def simulate_battery_wear(n):",
  "  # Module i moves 2^(n-i) times, incurring cost i per move",
  "  for move_of(module_i from src -> dst):",
  "    moves[module_i] += 1; wear[module_i] += module_i",
  "  return sum(wear)  # Closed form: 2^(n+1) - n - 2",
];

export function generateTask32Trace(
  nInput: number,
  algorithm: Task32Algorithm = "wear_simulation"
): TraceRun<Task32State> {
  const n = Math.max(1, Math.min(5, Math.round(nInput)));
  const closedFormWear = Math.pow(2, n + 1) - n - 2;
  const peakCredit = Math.pow(2, n - 1);

  const bays: Record<BayId, number[]> = {
    A: Array.from({ length: n }, (_, i) => n - i),
    B: [],
    C: [],
  };

  const perModule: ModuleWearRow[] = Array.from({ length: n }, (_, i) => {
    const modId = i + 1;
    return {
      module: modId,
      moves: 0,
      expectedMoves: Math.pow(2, n - modId),
      wearCost: 0,
      thermalRatio: 0,
    };
  });

  const steps: TraceStep<Task32State>[] = [];
  const counters: StepCounters = {
    comparisons: 0,
    swaps: 0,
    shifts: 0,
    recursiveCalls: 0,
    workOps: 0,
  };

  let totalWear = 0;

  const computePeaks = (): number[] => {
    const maxW = Math.max(0, ...perModule.map((r) => r.wearCost));
    if (maxW === 0) return [];
    return perModule.filter((r) => r.wearCost === maxW).map((r) => r.module);
  };

  const push = (
    action: StepAction,
    activeLine: number,
    narrator: string,
    soundCue: SoundCue,
    activeModule: number | null,
    fromBay: BayId | null,
    toBay: BayId | null
  ) => {
    steps.push({
      stepIndex: steps.length,
      action,
      activeLine,
      narrator,
      counters: { ...counters },
      soundCue,
      intensity: activeModule ? perModule[activeModule - 1].thermalRatio : 0.4,
      state: {
        n,
        bays: { A: [...bays.A], B: [...bays.B], C: [...bays.C] },
        activeModule,
        fromBay,
        toBay,
        perModule: perModule.map((r) => ({ ...r })),
        totalWear,
        closedFormWear,
        peakModules: computePeaks(),
      },
    });
  };

  push(
    "init",
    1,
    `Moving ${n} battery modules (target C(${n}) = ${closedFormWear}).`,
    "none",
    null,
    null,
    null
  );

  const hanoi = (k: number, src: BayId, aux: BayId, dst: BayId) => {
    counters.recursiveCalls += 1;
    if (k === 0) return;
    hanoi(k - 1, src, dst, aux);
    const mod = bays[src].pop()!;
    bays[dst].push(mod);

    const row = perModule[mod - 1];
    row.moves += 1;
    row.wearCost += mod;
    row.thermalRatio = Math.min(1, Number((row.wearCost / Math.max(1, peakCredit)).toFixed(3)));
    totalWear += mod;
    counters.swaps += 1;
    counters.workOps += mod;

    push(
      "swap",
      4,
      `Moved Module #${mod} (${src} -> ${dst}): +${mod} wear (module ${row.wearCost}, total ${totalWear}).`,
      "latch",
      mod,
      src,
      dst
    );

    hanoi(k - 1, aux, src, dst);
  };

  hanoi(n, "A", "B", "C");

  const peaks = computePeaks();
  push(
    "done",
    CODE_LINES.length,
    `Done: C(${n}) = ${totalWear} = 2^(${n}+1) - ${n} - 2. Highest wear: Module ${peaks.join(" & ")} (${peakCredit}).`,
    "success",
    null,
    null,
    null
  );

  return {
    algorithmId: algorithm,
    algorithmName: "Per-Module Thermal Wear Accumulation",
    complexityLabel: "C(n) = 2^(n+1) - n - 2 | Θ(2^n)",
    codeLines: CODE_LINES,
    steps,
    summary: {
      totalWear,
      closedFormWear,
      moves: counters.swaps,
      workOps: counters.workOps,
    },
  };
}
