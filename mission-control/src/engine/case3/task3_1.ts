import type { SoundCue, StepAction, StepCounters, TraceRun, TraceStep } from "../types";

export type BayId = "A" | "B" | "C";

export interface Task31State {
  n: number;
  bays: Record<BayId, number[]>; // bottom-to-top, largest at index 0
  movingModule: number | null;
  fromBay: BayId | null;
  toBay: BayId | null;
  craneBay: BayId;
  moveCount: number;
  expectedMoves: number;
  elapsedTransferSec: number;
  stackDepth: number;
}

export type Task31Algorithm = "recursive_hanoi";

const CODE_LINES = [
  "def move_battery_stack(n, src, aux, dst):",
  "  if n == 0: return",
  "  move_battery_stack(n - 1, src, dst, aux)",
  "  transfer_single_module(src, dst)  # +45s robotic transfer",
  "  move_battery_stack(n - 1, aux, src, dst)",
];

export function generateTask31Trace(
  nInput: number,
  algorithm: Task31Algorithm = "recursive_hanoi"
): TraceRun<Task31State> {
  const n = Math.max(1, Math.min(5, Math.round(nInput)));
  const expectedMoves = Math.pow(2, n) - 1;
  const bays: Record<BayId, number[]> = {
    A: Array.from({ length: n }, (_, i) => n - i),
    B: [],
    C: [],
  };

  const steps: TraceStep<Task31State>[] = [];
  const counters: StepCounters = {
    comparisons: 0,
    swaps: 0,
    shifts: 0,
    recursiveCalls: 0,
    workOps: 0,
  };

  let moveCount = 0;

  const push = (
    action: StepAction,
    activeLine: number,
    narrator: string,
    soundCue: SoundCue,
    movingModule: number | null,
    fromBay: BayId | null,
    toBay: BayId | null,
    craneBay: BayId,
    stackDepth: number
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
        bays: { A: [...bays.A], B: [...bays.B], C: [...bays.C] },
        movingModule,
        fromBay,
        toBay,
        craneBay,
        moveCount,
        expectedMoves,
        elapsedTransferSec: moveCount * 45,
        stackDepth,
      },
    });
  };

  push(
    "init",
    1,
    `Starting with n = ${n} modules (${expectedMoves} total moves)`,
    "none",
    null,
    null,
    null,
    "A",
    0
  );

  const solve = (k: number, src: BayId, aux: BayId, dst: BayId, depth: number) => {
    counters.recursiveCalls += 1;
    if (k === 0) return;
    solve(k - 1, src, dst, aux, depth + 1);

    const disk = bays[src].pop()!;
    bays[dst].push(disk);
    moveCount += 1;
    counters.swaps += 1;
    counters.workOps += 1;

    push(
      "swap",
      4,
      `Move #${moveCount}/${expectedMoves}: Module #${disk} lifted Bay ${src} -> Bay ${dst} (+45s).`,
      "latch",
      disk,
      src,
      dst,
      dst,
      depth
    );

    solve(k - 1, aux, src, dst, depth + 1);
  };

  solve(n, "A", "B", "C", 1);

  push(
    "done",
    CODE_LINES.length,
    `Bay C stacked [${bays.C.join(", ")}] in ${moveCount} moves (${(moveCount * 45 / 60).toFixed(2)} min total shift).`,
    "success",
    null,
    null,
    null,
    "C",
    0
  );

  return {
    algorithmId: algorithm,
    algorithmName: "Recursive Hanoi Crane M(n) = 2^n - 1",
    complexityLabel: "Θ(2^n) | Master Theorem N/A",
    codeLines: CODE_LINES,
    steps,
    summary: {
      moves: moveCount,
      expectedMoves,
      elapsedTransferSec: moveCount * 45,
      recursiveCalls: counters.recursiveCalls,
      workOps: counters.workOps,
    },
  };
}
