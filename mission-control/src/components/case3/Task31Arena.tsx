"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { AlertTriangle, Clock, Cpu } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { getTaskCatalog } from "@/data/catalog";
import {
  generateTask31Trace,
  type BayId,
  type Task31Algorithm,
  type Task31State,
} from "@/engine/case3/task3_1";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const ALGORITHMS: AlgorithmOption[] = [
  { id: "recursive_hanoi", label: "Recursive Hanoi Crane M(n) = 2^n - 1" },
];

const BAY_X_PCT: Record<BayId, string> = {
  A: "16.66%",
  B: "50%",
  C: "83.33%",
};

function MagneticCraneStage({ state }: { state: Task31State }) {
  const bays: BayId[] = ["A", "B", "C"];
  const mins = (state.elapsedTransferSec / 60).toFixed(2);

  return (
    <div className="flex flex-col gap-3">
      {/* Operational 45s/move Clock Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-2 text-xs font-mono tabular-nums">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F5143]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Transfer Time (45s/move): {state.elapsedTransferSec.toLocaleString()}s ({mins} min)
        </span>
        <div className="flex items-center gap-3">
          {state.fromBay && state.toBay && state.movingModule && (
            <span className="rounded border border-[#CCC0E0] bg-[#F0ECF6] px-2 py-0.5 text-[#463464]">
              Mod #{state.movingModule}: {state.fromBay} -&gt; {state.toBay}
            </span>
          )}
          <span className="text-[#1C2024]">
            Moves: <strong>{state.moveCount}</strong> / {state.expectedMoves}
          </span>
        </div>
      </div>

      {/* Overhead Gantry Crane Rail + Charging Bays A, B, C */}
      <div className="relative rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-4 pt-12">
        {/* Horizontal Rail */}
        <div className="absolute top-5 right-6 left-6 h-1 rounded-full bg-[#DCD8CE]" />
        {/* Moving Electromagnet Carriage */}
        <motion.div
          initial={false}
          animate={{ left: BAY_X_PCT[state.craneBay] }}
          transition={{ type: "spring", stiffness: 300, damping: 26 }}
          className="absolute top-1.5 -translate-x-1/2 flex min-h-[44px] flex-col items-center"
        >
          <svg
            width="28"
            height="14"
            viewBox="0 0 28 14"
            fill="none"
            aria-hidden="true"
            className="text-[#6F5891]"
          >
            <rect x="4" y="1" width="20" height="5" rx="2" fill="currentColor" opacity="0.25" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="9" cy="3.5" r="1.3" fill="currentColor" />
            <circle cx="19" cy="3.5" r="1.3" fill="currentColor" />
            <line x1="14" y1="6" x2="14" y2="14" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <div className="rounded-md border border-[#6F5891] bg-[#F0ECF6] px-2 py-0.5 font-mono text-[10px] font-bold text-[#463464] shadow-xs">
            {state.movingModule ? `Crane [M${state.movingModule}]` : `Crane [${state.craneBay}]`}
          </div>
          <svg width="20" height="8" viewBox="0 0 20 8" fill="none" aria-hidden="true" className="text-[#6F5891]">
            <path d="M4 0 L16 0 L18 5 L2 5 Z" fill="currentColor" opacity="0.22" stroke="currentColor" strokeWidth="1.2" />
            <line x1="5" y1="5" x2="5" y2="7.5" stroke="currentColor" strokeWidth="1.5" />
            <line x1="15" y1="5" x2="15" y2="7.5" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </motion.div>

        <div className="grid grid-cols-3 gap-3 pt-2">
          {bays.map((bay) => {
            const stack = state.bays[bay];
            const isSrc = state.fromBay === bay;
            const isDst = state.toBay === bay;

            return (
              <div
                key={bay}
                className={`flex min-h-[195px] flex-col justify-between rounded-xl border p-2.5 transition-colors ${
                  isDst
                    ? "border-[#B7D7CD] bg-[#F2F8F5]"
                    : isSrc
                      ? "border-[#E5C79B] bg-[#FCF7EE]"
                      : "border-[#DEDAD0] bg-white"
                }`}
              >
                <div className="flex flex-1 flex-col-reverse items-center justify-start gap-1.5 pb-2">
                  {stack.map((mod) => {
                    const widthPct = 36 + (mod / Math.max(1, state.n)) * 60;
                    const justMoved = state.movingModule === mod && isDst;
                    return (
                      <motion.div
                        key={mod}
                        layout="position"
                        transition={{ type: "spring", stiffness: 360, damping: 28 }}
                        style={{ width: `${widthPct}%` }}
                        className={`relative flex h-7 items-center justify-center rounded-md border font-mono text-[11px] font-bold tabular-nums ${
                          justMoved
                            ? "border-[#3A7D6B] bg-[#E7F2EE] text-[#1F5143] shadow-xs"
                            : "border-[#CCC0E0] bg-[#F0ECF6] text-[#463464]"
                        }`}
                      >
                        <span
                          className="absolute -top-1 left-2.5 h-1 w-2 rounded-t-[2px] bg-current opacity-35"
                          aria-hidden="true"
                        />
                        <span
                          className="absolute -top-1 right-2.5 h-1 w-2 rounded-t-[2px] bg-current opacity-35"
                          aria-hidden="true"
                        />
                        M{mod}
                      </motion.div>
                    );
                  })}
                </div>

                {/* Bay Pedestal */}
                <div className="border-t-2 border-[#E4E1D8] pt-1.5 text-center font-mono text-xs font-bold text-[#5A626A]">
                  BAY {bay} {bay === "A" ? "(SRC)" : bay === "B" ? "(AUX)" : "(DST)"}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function Task31Arena() {
  const task = getTaskCatalog(3, "3-1")!;
  const { data: benchmarks } = useBenchmarkData();

  const [nModules, setNModules] = useState<number>(4);
  const [primaryAlg, setPrimaryAlg] = useState<Task31Algorithm>("recursive_hanoi");

  const primaryRun = useMemo(
    () => generateTask31Trace(nModules, primaryAlg),
    [nModules, primaryAlg]
  );

  const playback = useTimeTravel(primaryRun, null);
  const t31 = benchmarks?.case_3.task_3_1;

  const presetsBar = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono text-[11px] text-[#5A626A]">Battery Stack Height n:</span>
      <SegmentedControl
        layoutId="t31-stack-height"
        ariaLabel="Battery Stack Height n"
        size="sm"
        value={String(nModules)}
        onChange={(v) => {
          setNModules(Number(v));
          playback.reset();
        }}
        items={[3, 4, 5].map((nVal) => ({
          id: String(nVal),
          label: `n = ${nVal} (${Math.pow(2, nVal) - 1} moves)`,
        }))}
      />
    </div>
  );

  const proofExtra = t31 ? (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E5C79B] bg-[#FCF7EE] p-3 text-xs">
        <div className="flex items-center gap-1.5 font-semibold text-[#78490E]">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          Recommended stack limit: n &le; {t31.recommended_max_stack_height}
        </div>
        <p className="mt-1 text-[11px] text-[#5A626A]">
          Why Master Theorem fails: T(n) = 2T(n - 1) + 1 subtracts 1 per call rather than dividing size n/b.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#1C2024]">
          <Cpu className="h-3.5 w-3.5 text-[#6F5891]" aria-hidden="true" />
          45s/Move Industrial Transfer Schedule
        </div>
        <table className="w-full text-left font-mono text-[11px] tabular-nums">
          <thead>
            <tr className="border-b border-[#E4E1D8] text-[#5A626A]">
              <th className="py-1 pr-2">n</th>
              <th className="py-1 pr-2">Moves (2^n - 1)</th>
              <th className="py-1 text-right">Duration</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE5]">
            {t31.transfer_time_45s.map((row) => (
              <tr key={row.n} className="text-[#1C2024]">
                <td className="py-1 pr-2 font-medium text-[#463464]">n = {row.n}</td>
                <td className="py-1 pr-2">{row.moves.toLocaleString()}</td>
                <td className="py-1 text-right text-[#78490E]">
                  {row.days >= 1
                    ? `${row.days.toFixed(2)} days`
                    : row.hours >= 1
                      ? `${row.hours.toFixed(2)} hrs`
                      : `${row.minutes.toFixed(2)} min`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  ) : null;

  return (
    <Arena.Provider
      value={{
        task,
        algorithms: ALGORITHMS,
        primaryAlg,
        onChangePrimaryAlg: (id) => setPrimaryAlg(id as Task31Algorithm),
        vsMode: false,
        onToggleVsMode: () => {},
        secondaryAlg: primaryAlg,
        onChangeSecondaryAlg: () => {},
        primaryRun,
        secondaryRun: null,
        primaryFrame: playback.primaryFrame,
        secondaryFrame: null,
        primaryFinished: playback.primaryFinished,
        secondaryFinished: false,
        stepIndex: playback.stepIndex,
        maxSteps: playback.maxSteps,
        isPlaying: playback.isPlaying,
        speed: playback.speed,
        onSetSpeed: playback.setSpeed,
        onReset: playback.reset,
        onStepBack: playback.stepBack,
        onStepForward: playback.stepForward,
        onTogglePlay: playback.togglePlay,
        onScrub: playback.scrubTo,
        counterConfig: {
          showWorkOps: true,
          labels: { swaps: "Moves", workOps: "45s Moves" },
        },
        presetsBar,
        proofExtra,
      }}
    >
      <Arena.TopBar />
      <Arena.Workspace
        renderStage={({ frame }) => <MagneticCraneStage state={frame.state as Task31State} />}
      />
      <Arena.TimeTravelConsole />
    </Arena.Provider>
  );
}
