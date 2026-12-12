"use client";

import { useMemo, useState } from "react";
import { Grid, Package } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { HistogramChart } from "@/components/charts/MiniSvgChart";
import { PresetChip } from "@/components/ui/PresetToolbar";
import { CASE_PALETTE, getTaskCatalog } from "@/data/catalog";
import type { CargoItemInput } from "@/engine/case2/task2_1";
import {
  TASK23_BALANCED_PRESET,
  TASK23_COUNTEREXAMPLE_ITEMS,
  generateTask23Trace,
  type Task23Algorithm,
  type Task23State,
} from "@/engine/case2/task2_3";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const ALGORITHMS: AlgorithmOption[] = [
  { id: "ratio_greedy", label: "Ratio-Greedy Heuristic (0/1)" },
  { id: "dp_table", label: "Dynamic Programming O(nW)" },
  { id: "exhaustive_2n", label: "Exhaustive Subset Search O(2^n)" },
];

type PresetId = "counterexample_w50" | "balanced_w7";

const PRESETS: Record<PresetId, { label: string; capacity: number; items: CargoItemInput[] }> = {
  counterexample_w50: {
    label: "W=50 Counterexample (160 vs 220)",
    capacity: 50,
    items: TASK23_COUNTEREXAMPLE_ITEMS,
  },
  balanced_w7: {
    label: "4-Crate Tactical (W=7)",
    capacity: 7,
    items: TASK23_BALANCED_PRESET,
  },
};

function Knapsack01Stage({ state }: { state: Task23State }) {
  const showTable = state.dpRows.length > 0 && state.dpRows[0].length > 0;

  return (
    <div className="flex flex-col gap-3">
      {/* Crate Selection Deck */}
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#78490E]">
            <Package className="h-3.5 w-3.5" aria-hidden="true" />
            0/1 Crates (W = {state.capacity} kg)
          </span>
          <span className="rounded border border-[#B7D7CD] bg-[#E7F2EE] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1F5143] tabular-nums">
            {state.totalWeight}kg | Value = {state.totalValue}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:grid-cols-4">
          {state.items.map((item, idx) => {
            const isSelected = state.selectedIndices.includes(idx);
            const isActive = state.activeItemIdx === idx;
            return (
              <div
                key={item.id}
                className={`rounded-lg border px-2.5 py-2 font-mono text-[11px] transition-colors ${
                  isSelected
                    ? "border-[#B7D7CD] bg-[#E7F2EE] text-[#1F5143]"
                    : isActive
                      ? "border-[#C07D28] bg-[#F9F0E1] text-[#78490E]"
                      : "border-[#DEDAD0] bg-white text-[#1C2024]"
                }`}
              >
                <div className="truncate font-bold">{item.name}</div>
                <div className="mt-0.5 text-[10px] opacity-85 tabular-nums">
                  {item.weight}kg | val {item.value} | r={item.ratio}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live 2D DP[i][w] Heatmap Table */}
      {showTable && (
        <div className="overflow-x-auto rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#463464]">
              <Grid className="h-3.5 w-3.5" aria-hidden="true" />
              DP Table dp[i][w]
            </span>
            <span className="font-mono text-[10px] text-[#5A626A]">
              Ochre: current | Plum: from above
            </span>
          </div>

          <table className="w-full border-collapse font-mono text-[11px] tabular-nums">
            <thead>
              <tr className="border-b border-[#E4E1D8] text-[#5A626A]">
                <th className="py-1 pr-2 text-left">Item \ W</th>
                {state.wCols.map((w) => (
                  <th key={w} className="px-2 py-1 text-center">
                    {w}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {state.dpRows.map((row, rIdx) => (
                <tr key={rIdx} className="border-b border-[#EFECE5]">
                  <td className="py-1 pr-2 text-left text-[10px] text-[#5A626A]">
                    {rIdx === 0 ? "0 (Empty)" : `${rIdx}. ${state.items[rIdx - 1]?.name.slice(0, 12)}`}
                  </td>
                  {row.map((val, cIdx) => {
                    const isActive =
                      state.activeCell !== null &&
                      state.activeCell[0] === rIdx &&
                      state.activeCell[1] === cIdx;
                    const isDep = state.dependencyCells.some(
                      ([dr, dc]) => dr === rIdx && dc === cIdx
                    );
                    return (
                      <td
                        key={cIdx}
                        className={`rounded-xs border px-2 py-1 text-center transition-colors ${
                          isActive
                            ? "border-[#C07D28] bg-[#F9F0E1] font-bold text-[#78490E]"
                            : isDep
                              ? "border-[#CCC0E0] bg-[#F0ECF6] text-[#463464]"
                              : val > 0
                                ? "border-[#E4E1D8] bg-white font-semibold text-[#1F5143]"
                                : "border-[#EFECE5] bg-[#FAF9F5] text-[#636B73]"
                        }`}
                      >
                        {val}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function Task23Arena() {
  const task = getTaskCatalog(2, "2-3")!;
  const { data: benchmarks } = useBenchmarkData();

  const [presetId, setPresetId] = useState<PresetId>("counterexample_w50");
  const [primaryAlg, setPrimaryAlg] = useState<Task23Algorithm>("ratio_greedy");
  const [vsMode, setVsMode] = useState(false);
  const [secondaryAlg, setSecondaryAlg] = useState<Task23Algorithm>("dp_table");

  const activePreset = PRESETS[presetId];
  const primaryRun = useMemo(
    () => generateTask23Trace(activePreset.items, activePreset.capacity, primaryAlg),
    [activePreset, primaryAlg]
  );
  const secondaryRun = useMemo(
    () =>
      vsMode
        ? generateTask23Trace(activePreset.items, activePreset.capacity, secondaryAlg)
        : null,
    [vsMode, activePreset, secondaryAlg]
  );

  const playback = useTimeTravel(primaryRun, secondaryRun);

  const t23 = benchmarks?.case_2.task_2_3;
  const histogramBins = useMemo(() => {
    const dist = t23?.stress_test_n12.gap_distribution_pct ?? [];
    if (dist.length === 0) return [];
    const exactZero = dist.filter((g) => g <= 0.001).length;
    const b1 = dist.filter((g) => g > 0.001 && g <= 2).length;
    const b2 = dist.filter((g) => g > 2 && g <= 5).length;
    const b3 = dist.filter((g) => g > 5 && g <= 8).length;
    const b4 = dist.filter((g) => g > 8).length;
    return [
      { label: "0% Exact", count: exactZero },
      { label: "0-2%", count: b1, highlight: true },
      { label: "2-5%", count: b2, highlight: true },
      { label: "5-8%", count: b3, highlight: true },
      { label: ">8%", count: b4, highlight: true },
    ];
  }, [t23]);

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

  const proofExtra = t23 ? (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3 font-mono text-[11px] tabular-nums">
        <div>
          <span className="text-[#5A626A]">Greedy Exact Rate</span>
          <div className="text-sm font-bold text-[#7C2D2A]">
            {t23.stress_test_n12.greedy_exact_optimal_pct}% ({t23.stress_test_n12.greedy_exact_optimal_count}/200)
          </div>
        </div>
        <div>
          <span className="text-[#5A626A]">Avg Gap / Max Gap</span>
          <div className="text-sm font-bold text-[#78490E]">
            {t23.stress_test_n12.avg_optimality_gap_pct}% / {t23.stress_test_n12.max_optimality_gap_pct}%
          </div>
        </div>
        <div>
          <span className="text-[#5A626A]">200x DP vs Exhaustive</span>
          <div className="text-sm font-bold text-[#1F5143]">
            {t23.stress_test_n12.total_dp_ms.toFixed(1)}ms vs {t23.stress_test_n12.total_exhaustive_ms.toFixed(0)}ms
          </div>
        </div>
      </div>

      {histogramBins.length > 0 && (
        <HistogramChart
          title="200 Random 0/1 Trials (n = 12)"
          subtitle="Greedy misses exact optimum on 47.5% of trials (max gap 10.89%)"
          bins={histogramBins}
        />
      )}
    </div>
  ) : null;

  return (
    <Arena.Provider
      value={{
        task,
        algorithms: ALGORITHMS,
        primaryAlg,
        onChangePrimaryAlg: (id) => {
          setPrimaryAlg(id as Task23Algorithm);
          playback.reset();
        },
        vsMode,
        onToggleVsMode: () => {
          setVsMode((v) => !v);
          playback.reset();
        },
        secondaryAlg,
        onChangeSecondaryAlg: (id) => {
          setSecondaryAlg(id as Task23Algorithm);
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
          labels: { workOps: "Cells/Masks" },
        },
        presetsBar,
        proofExtra,
      }}
    >
      <Arena.TopBar />
      <Arena.Workspace
        renderStage={({ frame }) => <Knapsack01Stage state={frame.state as Task23State} />}
      />
      <Arena.TimeTravelConsole />
    </Arena.Provider>
  );
}
