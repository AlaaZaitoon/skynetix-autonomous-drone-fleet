export type StepAction =
  | "init"
  | "compare"
  | "swap"
  | "shift"
  | "pivot"
  | "recurse"
  | "accept"
  | "reject"
  | "found"
  | "miss"
  | "alarm"
  | "done";

export type SoundCue =
  | "none"
  | "compare"
  | "swap"
  | "latch"
  | "fill"
  | "success"
  | "alarm"
  | "tick";

export interface StepCounters {
  comparisons: number;
  swaps: number;
  shifts: number;
  recursiveCalls: number;
  workOps: number;
}

export interface TraceStep<TState> {
  stepIndex: number;
  action: StepAction;
  activeLine: number; // 1-based line highlight in codeLines
  narrator: string;
  counters: StepCounters;
  soundCue: SoundCue;
  intensity?: number; // 0..1 optional pitch scaling for compare/fill audio
  state: TState;
}

export interface TraceRun<TState> {
  algorithmId: string;
  algorithmName: string;
  complexityLabel: string;
  codeLines: string[];
  steps: TraceStep<TState>[];
  summary: Record<string, number | string>;
}
