"use client";

import { useMemo, useState } from "react";
import { Binary, Cpu, Search } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { LineSeriesChart } from "@/components/charts/MiniSvgChart";
import { PresetChip } from "@/components/ui/PresetToolbar";
import { CASE_PALETTE, getTaskCatalog } from "@/data/catalog";
import type { CargoItemInput } from "@/engine/case2/task2_1";
import { OFFICIAL_HAND_TRACE_ITEMS } from "@/engine/case2/task2_1";
import {
  generateTask22Trace,
  type HybridCargoInput,
  type Task22Algorithm,
  type Task22State,
} from "@/engine/case2/task2_2";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const ALGORITHMS: AlgorithmOption[] = [
  { id: "naive_subset_scan", label: "Version 1: Naive Subset Full Rescan" },
  { id: "optimized_prefix_bs", label: "Version 2: Prefix Sums + Binary Search" },
];

type PresetId = "hand_trace" | "dense_hangar";

const DENSE_DIVISIBLE: CargoItemInput[] = [
  { id: "BD-1", name: "Cryo Serum", weight: 10, value: 45, divisible: true },
  { id: "BD-2", name: "High-Grade Fuel", weight: 15, value: 54, divisible: true },
  { id: "BD-3", name: "Plasma Coolant", weight: 20, value: 52, divisible: true },
  { id: "BD-4", name: "Saline Bulk", weight: 25, value: 45, divisible: true },
  { id: "BD-5", name: "Standard Reserve", weight: 30, value: 30, divisible: true },
];

const DENSE_INDIVISIBLE: CargoItemInput[] = [
  { id: "IC-1", name: "Surgical Pod", weight: 30, value: 110, divisible: false },
  { id: "IC-2", name: "Defib Bank", weight: 25, value: 92, divisible: false },
  { id: "IC-3", name: "Cold Storage", weight: 20, value: 78, divisible: false },
  { id: "IC-4", name: "Comms Relay", weight: 15, value: 48, divisible: false },
];

const PRESETS: Record<PresetId, { label: string; input: HybridCargoInput }> = {
  hand_trace: {
    label: "Official W=100 (k=3, m=2)",
    input: {
      indivisible: OFFICIAL_HAND_TRACE_ITEMS.filter((i) => !i.divisible),
      divisible: OFFICIAL_HAND_TRACE_ITEMS.filter((i) => i.divisible),
      capacity: 100,
    },
  },
  dense_hangar: {
    label: "Dense Bay W=80 (k=4, m=5)",
    input: {
      indivisible: DENSE_INDIVISIBLE,
      divisible: DENSE_DIVISIBLE,
      capacity: 80,
    },
  },
};

function HybridBitmaskStage({ state }: { state: Task22State }) {
  const maskStr = state.mask.toString(2).padStart(state.maskBits.length, "0");

  return (
    <div className="flex flex-col gap-3">
      {/* Subset Bitmask Controller */}
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#78490E]">
            <Binary className="h-3.5 w-3.5" aria-hidden="true" />
            Mask 0b{maskStr} ({state.mask + 1}/{state.totalSubsets})
          </span>
          <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
            <span
              className={`rounded border px-2 py-0.5 ${
                state.feasible
                  ? "border-[#B7D7CD] bg-[#E7F2EE] text-[#1F5143]"
                  : "border-[#E6BCBA] bg-[#FAECEB] text-[#7C2D2A]"
              }`}
            >
              Crates: {state.cratesWeight}/{state.capacity} kg ({state.feasible ? `Rem ${state.remainingCap}kg` : "Overload"})
            </span>
            <span className="rounded border border-[#E5C79B] bg-[#F9F0E1] px-2 py-0.5 font-bold text-[#78490E]">
              Best: {state.bestValue.toFixed(1)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {state.indivisibleNames.map((name, idx) => {
            const on = state.maskBits[idx];
            const isBest = state.bestMaskBits[idx];
            return (
              <div
                key={`${idx}-${name}`}
                className={`rounded-lg border px-2.5 py-2 font-mono text-[11px] transition-colors ${
                  on
                    ? "border-[#C07D28] bg-[#F9F0E1] text-[#78490E]"
                    : "border-[#DEDAD0] bg-white text-[#5A626A]"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <span
                      className={`inline-flex h-4 w-7 items-center rounded-full border p-0.5 transition-colors ${
                        on
                          ? "justify-end border-[#C07D28] bg-[#C07D28]/20"
                          : "justify-start border-[#CFCBBE] bg-[#EFECE5]"
                      }`}
                      aria-hidden="true"
                    >
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          on ? "bg-[#C07D28]" : "bg-[#636B73]"
                        }`}
                      />
                    </span>
                    b{idx}={on ? "1" : "0"}
                  </span>
                  {isBest && (
                    <span className="rounded bg-[#E7F2EE] px-1 text-[9px] font-semibold text-[#1F5143]">
                      Best
                    </span>
                  )}
                </div>
                <div className="mt-0.5 truncate text-[10.5px] font-semibold text-[#1C2024]">{name}</div>
                <div className="text-[10px] opacity-85 tabular-nums">
                  {state.indivisibleWeights[idx]}kg | v={state.indivisibleValues[idx]}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Prefix-Sum Binary Search Divisible Bulk Table */}
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#1F5143]">
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            Divisible Bulk Tanks (m = {state.prefixArray.length})
          </span>
          <span className="font-mono text-[11px] text-[#5A626A] tabular-nums">
            Bulk Fill: +{state.divisibleFillValue.toFixed(1)} | Subset Total:{" "}
            <strong className="text-[#1F5143]">{state.currentTotalValue.toFixed(1)}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:grid-cols-3">
          {state.prefixArray.map((entry, idx) => {
            const isMid = state.bsMid === idx;
            const isTarget = state.activePrefixIdx === idx;
            return (
              <div
                key={entry.id}
                className={`rounded-lg border px-2.5 py-2 font-mono text-[10.5px] tabular-nums transition-colors ${
                  isTarget
                    ? "border-[#3A7D6B] bg-[#E7F2EE] text-[#1F5143]"
                    : isMid
                      ? "border-[#6F5891] bg-[#F0ECF6] text-[#463464]"
                      : "border-[#DEDAD0] bg-white text-[#1C2024]"
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>[{idx}] {entry.name}</span>
                  <span>r={entry.ratio}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-[#5A626A]">
                  <span>cumW={entry.cumWeight}kg</span>
                  <span>cumV={entry.cumValue}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function Task22Arena() {
  const task = getTaskCatalog(2, "2-2")!;
  const { data: benchmarks } = useBenchmarkData();

  const [presetId, setPresetId] = useState<PresetId>("hand_trace");
  const [primaryAlg, setPrimaryAlg] = useState<Task22Algorithm>("naive_subset_scan");
  const [vsMode, setVsMode] = useState(false);
  const [secondaryAlg, setSecondaryAlg] = useState<Task22Algorithm>("optimized_prefix_bs");

  const activeInput = PRESETS[presetId].input;
  const primaryRun = useMemo(
    () => generateTask22Trace(activeInput, primaryAlg),
    [activeInput, primaryAlg]
  );
  const secondaryRun = useMemo(
    () => (vsMode ? generateTask22Trace(activeInput, secondaryAlg) : null),
    [vsMode, activeInput, secondaryAlg]
  );

  const playback = useTimeTravel(primaryRun, secondaryRun);

  const t22 = benchmarks?.case_2.task_2_2;
  const empiricalSeries = useMemo(() => {
    const rows = t22?.empirical_naive_vs_optimized ?? [];
    if (rows.length === 0) return [];
    return [
      {
        id: "v1-naive",
        label: "V1 Naive (ms)",
        color: "#BE5450",
        points: rows.map((r) => ({ x: r.m, y: r.naive_ms })),
      },
      {
        id: "v2-opt",
        label: "V2 Prefix+BS (ms)",
        color: "#3A7D6B",
        points: rows.map((r) => ({ x: r.m, y: r.optimized_ms })),
      },
    ];
  }, [t22]);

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

  const proofExtra = (
    <div className="space-y-3">
      {t22?.estimates_k20_m1e5 && (
        <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3 text-xs">
          <div className="mb-1.5 flex items-center gap-2 font-semibold text-[#1C2024]">
            <Cpu className="h-3.5 w-3.5 text-[#C07D28]" aria-hidden="true" />
            Projection @ k = 20, m = 10^5 &amp; k = 35 Intractability
          </div>
          <p className="font-mono text-[11px] text-[#5A626A] tabular-nums">
            V1 Scan: {(t22.estimates_k20_m1e5.naive_scan_ops / 1e9).toFixed(1)}B ops | V2 BS:{" "}
            {(t22.estimates_k20_m1e5.optimized_ops / 1e6).toFixed(2)}M ops (
            <strong className="text-[#1F5143]">
              {t22.estimates_k20_m1e5.speedup_vs_scan.toLocaleString()}× faster
            </strong>
            )
          </p>
          <p className="mt-1.5 text-[11px] text-[#78490E] tabular-nums">
            k = 35 =&gt; {t22.estimates_k20_m1e5.k35_subsets.toLocaleString()} subsets (3.44×10^10); fallback heuristic runs in {t22.k35_fallback_demo.elapsed_ms.toFixed(2)} ms.
          </p>
        </div>
      )}

      {empiricalSeries.length > 0 && (
        <LineSeriesChart
          title="Version 1 vs Version 2 Empirical Runtime (k = 8, Python --full)"
          xLabel="m"
          yLabel="ms"
          series={empiricalSeries}
        />
      )}
    </div>
  );

  return (
    <Arena.Provider
      value={{
        task,
        algorithms: ALGORITHMS,
        primaryAlg,
        onChangePrimaryAlg: (id) => {
          setPrimaryAlg(id as Task22Algorithm);
          playback.reset();
        },
        vsMode,
        onToggleVsMode: () => {
          setVsMode((v) => !v);
          playback.reset();
        },
        secondaryAlg,
        onChangeSecondaryAlg: (id) => {
          setSecondaryAlg(id as Task22Algorithm);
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
          labels: { workOps: "Ops" },
        },
        presetsBar,
        proofExtra,
      }}
    >
      <Arena.TopBar />
      <Arena.Workspace
        renderStage={({ frame }) => <HybridBitmaskStage state={frame.state as Task22State} />}
      />
      <Arena.TimeTravelConsole />
    </Arena.Provider>
  );
}
