"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Flame } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { BarComparisonChart } from "@/components/charts/MiniSvgChart";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { getTaskCatalog } from "@/data/catalog";
import type { BayId } from "@/engine/case3/task3_1";
import {
  generateTask32Trace,
  type Task32Algorithm,
  type Task32State,
} from "@/engine/case3/task3_2";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const ALGORITHMS: AlgorithmOption[] = [
  { id: "wear_simulation", label: "Inductive Wear Cost Simulator" },
];

function thermalClasses(ratio: number, isActive: boolean): string {
  if (isActive) {
    return "border-[#BE5450] bg-[#FAECEB] text-[#7C2D2A] shadow-xs";
  }
  if (ratio >= 0.7) {
    return "border-[#E6BCBA] bg-[#FDF5F4] text-[#7C2D2A]";
  }
  if (ratio >= 0.35) {
    return "border-[#E5C79B] bg-[#F9F0E1] text-[#78490E]";
  }
  return "border-[#B7D7CD] bg-[#E7F2EE] text-[#1F5143]";
}

function ThermalWearStage({ state }: { state: Task32State }) {
  const bays: BayId[] = ["A", "B", "C"];
  const rowMap = new Map(state.perModule.map((r) => [r.module, r]));

  return (
    <div className="flex flex-col gap-3">
      {/* Closed-Form Cost Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-2 text-xs font-mono tabular-nums">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#78490E]">
          <Flame className="h-3.5 w-3.5 text-[#BE5450]" aria-hidden="true" />
          Wear Total: {state.totalWear} / {state.closedFormWear} credits
        </span>
        <span className="text-[#5A626A]">
          Peak Wear:{" "}
          <strong className="text-[#7C2D2A]">
            {state.peakModules.length > 0 ? state.peakModules.map((m) => `M${m}`).join(" & ") : "-"}
          </strong>
        </span>
      </div>

      {/* Thermal Charging Bays */}
      <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        {bays.map((bay) => (
          <div
            key={bay}
            className="flex min-h-[155px] flex-col justify-between rounded-xl border border-[#DEDAD0] bg-white p-2"
          >
            <div className="flex flex-1 flex-col-reverse items-center justify-start gap-1 pb-2">
              {state.bays[bay].map((mod) => {
                const stats = rowMap.get(mod);
                const ratio = stats?.thermalRatio ?? 0;
                const widthPct = 42 + (mod / Math.max(1, state.n)) * 54;
                const isActive = state.activeModule === mod;
                return (
                  <motion.div
                    key={mod}
                    layout="position"
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    style={{ width: `${widthPct}%` }}
                    className={`relative flex h-6 items-center justify-between rounded border px-1.5 font-mono text-[10px] font-bold tabular-nums transition-colors ${thermalClasses(
                      ratio,
                      isActive
                    )}`}
                  >
                    <span
                      className="absolute -top-1 left-2 h-1 w-2 rounded-t-[2px] bg-current opacity-35"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute -top-1 right-2 h-1 w-2 rounded-t-[2px] bg-current opacity-35"
                      aria-hidden="true"
                    />
                    <span>M{mod}</span>
                    <span>{stats?.wearCost ?? 0}cr</span>
                  </motion.div>
                );
              })}
            </div>
            <div className="border-t border-[#E4E1D8] pt-1 text-center font-mono text-[11px] font-bold text-[#5A626A]">
              BAY {bay}
            </div>
          </div>
        ))}
      </div>

      {/* Live Per-Module Wear Bar Chart */}
      <BarComparisonChart
        title="Wear Per Module (i · 2^(n-i))"
        subtitle="M1 and M2 always tie at the highest cost"
        yLabel="Credits"
        primaryLabel="Wear"
        primaryColor="#6F5891"
        height={165}
        bars={state.perModule.map((row) => {
          const isPeak = state.peakModules.includes(row.module) && row.wearCost > 0;
          return {
            label: `M${row.module} (${row.moves}x)`,
            value: row.wearCost,
            highlight: isPeak,
            tag: isPeak ? `${row.wearCost} TIE` : `${row.wearCost}`,
          };
        })}
      />
    </div>
  );
}

export function Task32Arena() {
  const task = getTaskCatalog(3, "3-2")!;
  const { data: benchmarks } = useBenchmarkData();

  const [nModules, setNModules] = useState<number>(4);
  const [primaryAlg, setPrimaryAlg] = useState<Task32Algorithm>("wear_simulation");

  const primaryRun = useMemo(
    () => generateTask32Trace(nModules, primaryAlg),
    [nModules, primaryAlg]
  );

  const playback = useTimeTravel(primaryRun, null);
  const table = benchmarks?.case_3.task_3_2.verification_table_1_to_10 ?? [];

  const presetsBar = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono text-[11px] text-[#5A626A]">Stack Size n:</span>
      <SegmentedControl
        layoutId="t32-stack-size"
        ariaLabel="Battery stack size n"
        size="sm"
        value={String(nModules)}
        onChange={(v) => {
          setNModules(Number(v));
          playback.reset();
        }}
        items={[2, 3, 4, 5].map((nVal) => ({
          id: String(nVal),
          label: `n = ${nVal} (C=${Math.pow(2, nVal + 1) - nVal - 2})`,
        }))}
      />
    </div>
  );

  const proofExtra =
    table.length > 0 ? (
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <p className="mb-2 text-xs font-semibold text-[#1C2024]">
          Verified Closed-Form Induction Table (n = 1..10, Python --full)
        </p>
        <div className="max-h-[210px] overflow-y-auto">
          <table className="w-full text-left font-mono text-[10.5px] tabular-nums">
            <thead>
              <tr className="border-b border-[#E4E1D8] text-[#5A626A]">
                <th className="py-1 pr-2">n</th>
                <th className="py-1 pr-2">Sim = Closed</th>
                <th className="py-1 text-right">Peak Mods</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE5]">
              {table.map((row) => (
                <tr key={row.n} className="text-[#1C2024]">
                  <td className="py-1 pr-2 font-medium text-[#463464]">{row.n}</td>
                  <td className="py-1 pr-2 text-[#1F5143]">
                    {row.closed_form_cost.toLocaleString()}
                  </td>
                  <td className="py-1 text-right text-[#78490E]">
                    M{row.max_wear_modules.join(" & M")} ({row.max_wear_cost})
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
        onChangePrimaryAlg: (id) => setPrimaryAlg(id as Task32Algorithm),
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
          labels: { swaps: "Moves", workOps: "Total Wear" },
        },
        presetsBar,
        proofExtra,
      }}
    >
      <Arena.TopBar />
      <Arena.Workspace
        renderStage={({ frame }) => <ThermalWearStage state={frame.state as Task32State} />}
      />
      <Arena.TimeTravelConsole />
    </Arena.Provider>
  );
}
