"use client";

import { useMemo, useState } from "react";
import { Boxes } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { BarComparisonChart } from "@/components/charts/MiniSvgChart";
import { PresetChip } from "@/components/ui/PresetToolbar";
import { CASE_PALETTE, getTaskCatalog } from "@/data/catalog";
import type { CargoItemInput } from "@/engine/case2/task2_1";
import {
  TASK24_BALANCED_ITEMS,
  TASK24_FAILING_ITEMS,
  generateTask24Trace,
  type Task24Algorithm,
  type Task24State,
} from "@/engine/case2/task2_4";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const ALGORITHMS: AlgorithmOption[] = [
  { id: "sequential_greedy", label: "Sequential Greedy (D1 then D2)" },
  { id: "exact_3n", label: "Exhaustive 3^n Squadron Search" },
  { id: "upper_bound", label: "Combined (W1 + W2) Upper Bound" },
];

type PresetId = "failing_4" | "balanced_5";

const PRESETS: Record<
  PresetId,
  { label: string; w1: number; w2: number; items: CargoItemInput[] }
> = {
  failing_4: {
    label: "Failing Case (W1=10, W2=8 -> 30 vs 33)",
    w1: 10,
    w2: 8,
    items: TASK24_FAILING_ITEMS,
  },
  balanced_5: {
    label: "5-Parcel Squadron (W1=12, W2=10)",
    w1: 12,
    w2: 10,
    items: TASK24_BALANCED_ITEMS,
  },
};

function CargoDroneIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 16" className={className} aria-hidden="true">
      <circle cx="5" cy="4" r="2.6" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="23" cy="4" r="2.6" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.2" />
      <line x1="5" y1="4" x2="10" y2="8" stroke="currentColor" strokeWidth="1.3" />
      <line x1="23" y1="4" x2="18" y2="8" stroke="currentColor" strokeWidth="1.3" />
      <rect x="9" y="7" width="10" height="5" rx="2" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function DualDroneStage({ state }: { state: Task24State }) {
  const isUpperBoundMode = state.parcels.some((p) => p.assignedTo === "partial_ub");
  const ceilingPct = Math.min(
    100,
    Math.round((state.totalValue / Math.max(1, state.upperBoundValue)) * 100)
  );
  const d1Cap = isUpperBoundMode ? state.w1 + state.w2 : state.w1;
  const d1Pct = Math.min(100, Math.round((state.drone1Weight / Math.max(1, d1Cap)) * 100));
  const d2Pct = Math.min(100, Math.round((state.drone2Weight / Math.max(1, state.w2)) * 100));

  const d1Parcels = state.parcels.filter(
    (p) => p.assignedTo === "drone1" || p.assignedTo === "partial_ub"
  );
  const d2Parcels = state.parcels.filter((p) => p.assignedTo === "drone2");
  const baseParcels = state.parcels.filter((p) => p.assignedTo === "unassigned");

  return (
    <div className="flex flex-col gap-3">
      {/* Combined Upper Bound Ceiling Gauge */}
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums">
          <span className="font-semibold text-[#463464]">
            Total vs. (W1 + W2) Upper Bound
          </span>
          <span className="text-[#1C2024]">
            Total <strong className="text-[#1F5143]">{state.totalValue.toFixed(1)}</strong> / UB{" "}
            <strong className="text-[#463464]">{state.upperBoundValue.toFixed(1)}</strong> ({ceilingPct}%)
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE5]">
          <div
            className="h-full rounded-full bg-[#6F5891] transition-[width] duration-300"
            style={{ width: `${ceilingPct}%` }}
          />
        </div>
      </div>

      {/* Twin Drone Hangar Bays */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[#B7D7CD] bg-[#F2F8F5] p-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F5143]">
              <CargoDroneIcon className="h-3.5 w-6 shrink-0" />
              {isUpperBoundMode
                ? `Pooled Cap (W1+W2 = ${d1Cap}kg)`
                : `Drone 1 (W1 = ${state.w1}kg)`}
            </span>
            <span className="tabular-nums text-[#1C2024]">
              {state.drone1Weight}kg · {d1Pct}% · val {state.drone1Value}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DFECE7]">
            <div className="h-full bg-[#3A7D6B]" style={{ width: `${d1Pct}%` }} />
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {d1Parcels.length === 0 ? (
              <span className="font-mono text-[11px] text-[#5A626A]">Bay empty</span>
            ) : (
              d1Parcels.map((p) => (
                <span
                  key={p.id}
                  className="rounded border border-[#B7D7CD] bg-white px-2 py-1 font-mono text-[10.5px] font-medium text-[#1F5143] tabular-nums"
                >
                  {p.name} ({p.weight}kg, {p.value})
                </span>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#E5C79B] bg-[#FCF7EE] p-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#78490E]">
              <CargoDroneIcon className="h-3.5 w-6 shrink-0" />
              Drone 2 (W2 = {state.w2}kg)
            </span>
            <span className="tabular-nums text-[#1C2024]">
              {isUpperBoundMode
                ? "Merged into pool"
                : `${state.drone2Weight}kg · ${d2Pct}% · val ${state.drone2Value}`}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE4CF]">
            <div className="h-full bg-[#C07D28]" style={{ width: `${d2Pct}%` }} />
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {isUpperBoundMode ? (
              <span className="font-mono text-[11px] text-[#78490E]">
                Bin boundary relaxed (W1 + W2 combined fractional fill).
              </span>
            ) : d2Parcels.length === 0 ? (
              <span className="font-mono text-[11px] text-[#5A626A]">Bay empty</span>
            ) : (
              d2Parcels.map((p) => (
                <span
                  key={p.id}
                  className="rounded border border-[#E5C79B] bg-white px-2 py-1 font-mono text-[10.5px] font-medium text-[#78490E] tabular-nums"
                >
                  {p.name} ({p.weight}kg, {p.value})
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Base Staged Parcels */}
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] text-[#5A626A]">
          <Boxes className="h-3.5 w-3.5" aria-hidden="true" />
          Unassigned ({baseParcels.length})
        </div>
        <div className="flex flex-wrap gap-1.5">
          {baseParcels.map((p) => (
            <span
              key={p.id}
              className="rounded border border-[#DEDAD0] bg-white px-2 py-1 font-mono text-[10.5px] text-[#5A626A] tabular-nums"
            >
              {p.name} ({p.weight}kg, v={p.value}, r={p.ratio})
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Task24Arena() {
  const task = getTaskCatalog(2, "2-4")!;
  const { data: benchmarks } = useBenchmarkData();

  const [presetId, setPresetId] = useState<PresetId>("failing_4");
  const [primaryAlg, setPrimaryAlg] = useState<Task24Algorithm>("sequential_greedy");
  const [vsMode, setVsMode] = useState(false);
  const [secondaryAlg, setSecondaryAlg] = useState<Task24Algorithm>("exact_3n");

  const active = PRESETS[presetId];
  const primaryRun = useMemo(
    () => generateTask24Trace(active.items, active.w1, active.w2, primaryAlg),
    [active, primaryAlg]
  );
  const secondaryRun = useMemo(
    () =>
      vsMode
        ? generateTask24Trace(active.items, active.w1, active.w2, secondaryAlg)
        : null,
    [vsMode, active, secondaryAlg]
  );

  const playback = useTimeTravel(primaryRun, secondaryRun);

  const t24 = benchmarks?.case_2.task_2_4;

  const pal = CASE_PALETTE[2];

  const presetsBar = (
    <div className="flex flex-wrap items-center gap-2">
      {(Object.keys(PRESETS) as PresetId[]).map((id) => (
        <PresetChip
          key={id}
          active={presetId === id}
          onClick={() => {
            setPresetId(id);
            playback.reset();
          }}
          accentHex={pal.accent}
          softBgHex={pal.softBg}
          borderHex={pal.border}
          inkHex={pal.ink}
        >
          {PRESETS[id].label}
        </PresetChip>
      ))}
    </div>
  );

  const proofExtra = t24 ? (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3 font-mono text-[11px] tabular-nums">
        <div className="font-sans text-xs font-semibold text-[#1C2024]">
          25-Trial Dual-Drone Squadron Summary (n = {t24.summary.n_items})
        </div>
        <p className="mt-1 text-[#78490E]">
          Greedy suboptimal: {t24.summary.greedy_suboptimal_count}/{t24.summary.trials} trials (avg gap {t24.summary.avg_greedy_gap_pct}%)
        </p>
        <p className="mt-1 text-[#463464]">
          Upper Bound avg integrality + bin gap: {t24.summary.avg_ub_gap_pct}%
        </p>
      </div>

      <BarComparisonChart
        title="Random Trials Sample (T0..T5): Exact 3^n vs Sequential Greedy"
        primaryLabel="Exact 3^n"
        secondaryLabel="Seq Greedy"
        primaryColor="#3A7D6B"
        secondaryColor="#BE5450"
        bars={t24.random_trials.slice(0, 6).map((tr) => ({
          label: `T${tr.trial}`,
          value: tr.exact_3n_value,
          secondaryValue: tr.greedy_value,
        }))}
      />
    </div>
  ) : null;

  return (
    <Arena.Provider
      value={{
        task,
        algorithms: ALGORITHMS,
        primaryAlg,
        onChangePrimaryAlg: (id) => {
          setPrimaryAlg(id as Task24Algorithm);
          playback.reset();
        },
        vsMode,
        onToggleVsMode: () => {
          setVsMode((v) => !v);
          playback.reset();
        },
        secondaryAlg,
        onChangeSecondaryAlg: (id) => {
          setSecondaryAlg(id as Task24Algorithm);
          playback.reset();
        },
        primaryRun,
        secondaryRun,
        primaryFrame: playback.primaryFrame,
        secondaryFrame: playback.secondaryFrame,
        primaryFinished: playback.primaryFinished,
        secondaryFinished: playback.secondaryFinished,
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
          labels: { workOps: "3^n States" },
        },
        presetsBar,
        proofExtra,
      }}
    >
      <Arena.TopBar />
      <Arena.Workspace
        renderStage={({ frame }) => <DualDroneStage state={frame.state as Task24State} />}
      />
      <Arena.TimeTravelConsole />
    </Arena.Provider>
  );
}
