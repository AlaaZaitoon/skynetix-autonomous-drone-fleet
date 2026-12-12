"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Cpu, Crosshair, Gauge, Sparkles } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { LineSeriesChart } from "@/components/charts/MiniSvgChart";
import { CustomSlider } from "@/components/ui/CustomSlider";
import { InputCapsule, PresetChip } from "@/components/ui/PresetToolbar";
import { CASE_PALETTE, getTaskCatalog } from "@/data/catalog";
import {
  estimate1e6Ops,
  generateTask11Trace,
  type DroneOrderInput,
  type Task11Algorithm,
  type Task11State,
} from "@/engine/case1/task1_1";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const ALGORITHMS: AlgorithmOption[] = [
  { id: "insertion", label: "Insertion Sort" },
  { id: "selection", label: "Selection Sort" },
  { id: "merge", label: "Merge Sort" },
  { id: "quick_median3", label: "Quick Sort (Med-3)" },
  { id: "adaptive", label: "Adaptive Hybrid" },
];

type PresetId = "random" | "nearly_sorted" | "adversarial" | "reversed";

const PRESETS: Record<PresetId, { label: string; orders: DroneOrderInput[] }> = {
  random: {
    label: "Random",
    orders: [
      { id: "D-01", priority: 42, distance: 6 },
      { id: "D-02", priority: 95, distance: 3 },
      { id: "D-03", priority: 30, distance: 5 },
      { id: "D-04", priority: 84, distance: 4 },
      { id: "D-05", priority: 66, distance: 3 },
      { id: "D-06", priority: 90, distance: 9 },
      { id: "D-07", priority: 72, distance: 2 },
      { id: "D-08", priority: 48, distance: 8 },
      { id: "D-09", priority: 64, distance: 4 },
      { id: "D-10", priority: 55, distance: 5 },
    ],
  },
  nearly_sorted: {
    label: "Nearly Sorted",
    orders: [
      { id: "D-01", priority: 96, distance: 2 },
      { id: "D-02", priority: 84, distance: 2 },
      { id: "D-03", priority: 70, distance: 2 },
      { id: "D-04", priority: 90, distance: 3 }, // Slightly displaced ahead
      { id: "D-05", priority: 60, distance: 2 },
      { id: "D-06", priority: 50, distance: 2 },
      { id: "D-07", priority: 40, distance: 2 },
      { id: "D-08", priority: 30, distance: 2 },
      { id: "D-09", priority: 28, distance: 2 },
      { id: "D-10", priority: 18, distance: 2 },
    ],
  },
  adversarial: {
    label: "Adversarial Rotated",
    orders: [
      { id: "D-01", priority: 10, distance: 2 },
      { id: "D-02", priority: 20, distance: 2 },
      { id: "D-03", priority: 30, distance: 2 },
      { id: "D-04", priority: 40, distance: 2 },
      { id: "D-05", priority: 95, distance: 2 },
      { id: "D-06", priority: 50, distance: 2 },
      { id: "D-07", priority: 60, distance: 2 },
      { id: "D-08", priority: 70, distance: 2 },
      { id: "D-09", priority: 80, distance: 2 },
      { id: "D-10", priority: 90, distance: 2 },
    ],
  },
  reversed: {
    label: "Worst Case (Asc)",
    orders: [
      { id: "D-01", priority: 10, distance: 5 },
      { id: "D-02", priority: 20, distance: 5 },
      { id: "D-03", priority: 30, distance: 5 },
      { id: "D-04", priority: 40, distance: 5 },
      { id: "D-05", priority: 50, distance: 5 },
      { id: "D-06", priority: 60, distance: 5 },
      { id: "D-07", priority: 70, distance: 5 },
      { id: "D-08", priority: 80, distance: 5 },
      { id: "D-09", priority: 90, distance: 5 },
      { id: "D-10", priority: 100, distance: 5 },
    ],
  },
};

function parseCustomOrders(raw: string): DroneOrderInput[] | null {
  const parts = raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 3 || parts.length > 14) return null;

  const parsed: DroneOrderInput[] = [];
  for (let i = 0; i < parts.length; i++) {
    const [pStr, dStr] = parts[i].split(":").map((s) => s.trim());
    const p = Number(pStr);
    const d = dStr ? Number(dStr) : 2;
    if (!Number.isFinite(p) || !Number.isFinite(d) || d <= 0 || p < 0) return null;
    parsed.push({ id: `C-${String(i + 1).padStart(2, "0")}`, priority: p, distance: d });
  }
  return parsed;
}

function formatSeconds(s: number): string {
  if (s >= 3600) return `${(s / 3600).toFixed(2)} hrs`;
  if (s >= 60) return `${(s / 60).toFixed(2)} min`;
  if (s >= 1) return `${s.toFixed(2)} s`;
  if (s >= 0.001) return `${(s * 1000).toFixed(2)} ms`;
  return `${(s * 1_000_000).toFixed(1)} us`;
}

function DroneSquadronStage({
  state,
  compact,
}: {
  state: Task11State;
  compact?: boolean;
}) {
  const count = state.orders.length;
  const maxRatio = Math.max(1, ...state.orders.map((o) => o.ratio));

  // Center coordinates in percentage for overhead SVG laser arc
  const idxToX = (idx: number) => ((idx + 0.5) / Math.max(1, count)) * 100;

  return (
    <div className="flex flex-col gap-3">
      {/* Status Banner (Adaptive dispatch or Median-of-Three notice) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {state.activeRange && (
            <span className="rounded-md border border-[#BDD0D6] bg-[#EAF0F2] px-2 py-0.5 font-mono text-[11px] font-medium text-[#29464F] tabular-nums">
              Range: [{state.activeRange[0]}..{state.activeRange[1]}]
            </span>
          )}
          {state.pivotTriple && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#E5C79B] bg-[#F9F0E1] px-2 py-0.5 font-mono text-[11px] font-medium text-[#78490E] tabular-nums">
              <Crosshair className="h-3 w-3" aria-hidden="true" />
              Med-3: [{state.pivotTriple.join(", ")}]
            </span>
          )}
          {state.adaptiveDecision && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#B7D7CD] bg-[#E7F2EE] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#1F5143]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {state.adaptiveDecision}
            </span>
          )}
        </div>
        <span className="font-mono text-[11px] text-[#5A626A] tabular-nums">
          Sorted: {state.sortedIndices.length}/{count}
        </span>
      </div>

      {/* Laser Radar Beam Overlay + Hovering Drone Deck */}
      <div className="overflow-x-auto rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <div
          className="relative pt-10"
          style={{ minWidth: `${count * (compact ? 56 : 64)}px` }}
        >
          {/* Two-Layer Proportional Compare & Swap Arcs + True Circular Dots */}
          <svg
            viewBox="0 0 100 26"
            preserveAspectRatio="none"
            className="pointer-events-none absolute top-0 right-0 left-0 h-9 w-full"
            aria-hidden="true"
          >
            {state.comparePair && (
              <path
                d={`M ${idxToX(state.comparePair[0])} 24 Q ${(idxToX(state.comparePair[0]) + idxToX(state.comparePair[1])) / 2} 2 ${idxToX(state.comparePair[1])} 24`}
                fill="none"
                stroke="#4D707A"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                strokeDasharray="4 3"
              />
            )}
            {state.swapPair && (
              <path
                d={`M ${idxToX(state.swapPair[0])} 24 Q ${(idxToX(state.swapPair[0]) + idxToX(state.swapPair[1])) / 2} 5 ${idxToX(state.swapPair[1])} 24`}
                fill="none"
                stroke="#C07D28"
                strokeWidth="2.4"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
          {state.comparePair &&
            state.comparePair.map((pIdx, k) => (
              <span
                key={`cmp-dot-${k}`}
                aria-hidden="true"
                style={{ left: `${idxToX(pIdx)}%` }}
                className="pointer-events-none absolute top-[30px] h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-white bg-[#4D707A] shadow-2xs"
              />
            ))}
          {state.swapPair &&
            state.swapPair.map((pIdx, k) => (
              <span
                key={`swp-dot-${k}`}
                aria-hidden="true"
                style={{ left: `${idxToX(pIdx)}%` }}
                className="pointer-events-none absolute top-[30px] h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-white bg-[#C07D28] shadow-2xs"
              />
            ))}

        {/* Squadron Grid */}
        <div
          className="grid gap-1.5 sm:gap-2"
          style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
        >
          {state.orders.map((order, idx) => {
            const isCompare =
              state.comparePair !== null &&
              (state.comparePair[0] === idx || state.comparePair[1] === idx);
            const isSwap =
              state.swapPair !== null &&
              (state.swapPair[0] === idx || state.swapPair[1] === idx);
            const isPivot = state.pivotIdx === idx;
            const isMedianMember =
              state.pivotTriple !== null && state.pivotTriple.includes(idx);
            const isSorted = state.sortedIndices.includes(idx);
            const inActiveRange =
              state.activeRange === null ||
              (idx >= state.activeRange[0] && idx <= state.activeRange[1]);

            const ratioPct = Math.max(12, Math.round((order.ratio / maxRatio) * 100));

            let cardTone = "border-[#DEDAD0] bg-white text-[#1C2024]";
            if (isSwap) {
              cardTone =
                "border-[#C07D28] bg-[#F9F0E1] text-[#78490E] shadow-sm -translate-y-1.5";
            } else if (isCompare) {
              cardTone =
                "border-[#4D707A] bg-[#EAF0F2] text-[#29464F] shadow-sm -translate-y-1";
            } else if (isPivot) {
              cardTone = "border-[#6F5891] bg-[#F0ECF6] text-[#463464]";
            } else if (isSorted) {
              cardTone = "border-[#B7D7CD] bg-[#EEF6F3] text-[#1F5143]";
            }

            return (
              <motion.div
                key={order.id}
                layout="position"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className={`relative flex flex-col items-center justify-between rounded-xl border px-1.5 py-2 transition-colors ${cardTone} ${
                  inActiveRange ? "opacity-100" : "opacity-40"
                }`}
              >
                {/* Reticle tag */}
                {isPivot ? (
                  <span className="mb-1 rounded bg-[#6F5891]/15 px-1 font-mono text-[8.5px] font-bold text-[#463464]">
                    PIVOT
                  </span>
                ) : isMedianMember ? (
                  <span className="mb-1 rounded bg-[#C07D28]/15 px-1 font-mono text-[8.5px] font-semibold text-[#78490E]">
                    MED-3
                  </span>
                ) : (
                  <span className="mb-1 font-mono text-[8.5px] text-[#636B73] tabular-nums">
                    #{idx}
                  </span>
                )}

                {/* Detailed Quadcopter Drone SVG */}
                <svg
                  viewBox="0 0 44 24"
                  className={`h-5 w-9 ${
                    isSwap
                      ? "text-[#C07D28]"
                      : isCompare
                        ? "text-[#4D707A]"
                        : isSorted
                          ? "text-[#3A7D6B]"
                          : "text-[#636B73]"
                  }`}
                  aria-hidden="true"
                >
                  <circle cx="9" cy="6" r="4" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="35" cy="6" r="4" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="9" cy="6" r="1.1" fill="currentColor" />
                  <circle cx="35" cy="6" r="1.1" fill="currentColor" />
                  <line x1="9" y1="6" x2="17" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="35" y1="6" x2="27" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <rect x="15" y="10" width="14" height="7" rx="3" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.3" />
                  <line x1="18" y1="17" x2="17" y2="21" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  <line x1="26" y1="17" x2="27" y2="21" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  <rect x="18" y="19" width="8" height="3" rx="1" fill="currentColor" fillOpacity="0.4" />
                </svg>

                <span className="mt-1 font-mono text-[10px] font-semibold tracking-tight">
                  {order.id}
                </span>

                {/* Ratio Telemetry Value */}
                <span
                  className={`mt-0.5 font-mono font-bold tabular-nums ${
                    compact ? "text-xs" : "text-sm"
                  }`}
                >
                  {order.ratio.toFixed(1)}
                </span>

                {/* Vertical thrust ratio bar */}
                <div className="mt-1.5 flex h-12 w-full items-end justify-center px-1">
                  <div
                    className={`w-full max-w-[18px] rounded-t-sm transition-[height] duration-200 ${
                      isSwap
                        ? "bg-[#C07D28]"
                        : isCompare
                          ? "bg-[#4D707A]"
                          : isPivot
                            ? "bg-[#6F5891]"
                            : isSorted
                              ? "bg-[#3A7D6B]"
                              : "bg-[#B7D7CD]"
                    }`}
                    style={{ height: `${ratioPct}%` }}
                  />
                </div>

                {!compact && (
                  <span className="mt-1 font-mono text-[9px] text-[#5A626A] tabular-nums">
                    {order.priority}/{order.distance}
                  </span>
                )}
              </motion.div>
            );
          })}
        </div>
        </div>
      </div>
    </div>
  );
}

export function Task11Arena() {
  const task = getTaskCatalog(1, "1-1")!;
  const { data: benchmarks } = useBenchmarkData();

  const [presetId, setPresetId] = useState<PresetId | "custom">("random");
  const [orders, setOrders] = useState<DroneOrderInput[]>(PRESETS.random.orders);
  const [customText, setCustomText] = useState("90:3, 40:2, 85:5, 25:5, 60:2, 75:3");
  const [customError, setCustomError] = useState<string | null>(null);

  const [primaryAlg, setPrimaryAlg] = useState<Task11Algorithm>("quick_median3");
  const [vsMode, setVsMode] = useState(false);
  const [secondaryAlg, setSecondaryAlg] = useState<Task11Algorithm>("insertion");

  // Interactive 10^8 ops/sec scaling slider inside Proof Drawer
  const [scaleExp, setScaleExp] = useState(6); // 10^2 .. 10^6

  const primaryRun = useMemo(
    () => generateTask11Trace(orders, primaryAlg),
    [orders, primaryAlg]
  );

  const secondaryRun = useMemo(
    () => (vsMode ? generateTask11Trace(orders, secondaryAlg) : null),
    [vsMode, orders, secondaryAlg]
  );

  const playback = useTimeTravel(primaryRun, secondaryRun);

  const handleSelectPreset = (id: PresetId) => {
    setPresetId(id);
    setOrders(PRESETS[id].orders);
    setCustomError(null);
    playback.reset();
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseCustomOrders(customText);
    if (!parsed) {
      setCustomError("Enter 3 to 14 pairs like priority:distance (distance > 0).");
      return;
    }
    setCustomError(null);
    setPresetId("custom");
    setOrders(parsed);
    playback.reset();
  };

  const simN = Math.pow(10, scaleExp);
  const scaleEstimates = useMemo(() => estimate1e6Ops(simN, 1e8), [simN]);

  const kSweepSeries = useMemo(() => {
    const sweep = benchmarks?.case_1.task_1_1.nearly_sorted_k_sweep ?? [];
    if (sweep.length === 0) return [];
    const byAlg = new Map<string, Array<{ x: number; xLabel: string; y: number }>>();
    for (const row of sweep) {
      const list = byAlg.get(row.algorithm) ?? [];
      list.push({
        x: row.k_displaced,
        xLabel: `k=${row.k_displaced}`,
        y: row.comparisons,
      });
      byAlg.set(row.algorithm, list);
    }
    const palette: Record<string, { label: string; color: string }> = {
      insertion_sort: { label: "Insertion", color: "#C07D28" },
      merge_sort: { label: "Merge", color: "#4D707A" },
      adaptive_hybrid: { label: "Adaptive", color: "#3A7D6B" },
    };
    return Array.from(byAlg.entries())
      .filter(([id]) => palette[id])
      .map(([id, pts]) => ({
        id,
        label: palette[id].label,
        color: palette[id].color,
        points: pts,
      }));
  }, [benchmarks]);

  const pal = CASE_PALETTE[1];

  const presetsBar = (
    <div className="flex w-full flex-wrap items-center gap-2">
      {(Object.keys(PRESETS) as PresetId[]).map((id) => (
        <PresetChip
          key={id}
          active={presetId === id && !customError}
          onClick={() => handleSelectPreset(id)}
          accentHex={pal.accent}
          softBgHex={pal.softBg}
          borderHex={pal.border}
          inkHex={pal.ink}
        >
          {PRESETS[id].label}
        </PresetChip>
      ))}

      <InputCapsule.Form
        onSubmit={handleApplyCustom}
        error={customError}
        accentHex={pal.accent}
      >
        <InputCapsule.Field
          id="task11-custom-orders"
          name="customOrders"
          ariaLabel="Custom priority:distance drone pairs"
          prefixLabel="p:d"
          value={customText}
          onChange={setCustomText}
          placeholder="90:3, 40:2, 85:5…"
        />
        <InputCapsule.Submit>Load</InputCapsule.Submit>
      </InputCapsule.Form>
    </div>
  );

  const proofExtra = (
    <div className="space-y-4">
      {/* 10^8 ops/sec Interactive Projection Calculator */}
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1C2024]">
            <Gauge className="h-4 w-4 text-[#3A7D6B]" aria-hidden="true" />
            10^8 ops/sec Throughput Extrapolation (N = {simN.toLocaleString()})
          </div>
          <span className="font-mono text-[11px] font-semibold text-[#1F5143] tabular-nums">
            N = 10^{scaleExp}
          </span>
        </div>

        <CustomSlider
          id="scale-exp-slider"
          ariaLabel="Input scale exponent 10^N"
          min={2}
          max={6}
          step={1}
          value={scaleExp}
          onChange={setScaleExp}
          accentHex={pal.accent}
          showTicks={true}
          className="mb-3 w-full"
        />

        <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-3">
          <div className="rounded-lg border border-[#E6BCBA] bg-[#FDF5F4] p-2">
            <p className="text-[#5A626A]">Insertion Worst (n²/2)</p>
            <p className="font-mono font-bold text-[#7C2D2A] tabular-nums">
              {formatSeconds(scaleEstimates.insertionWorst.seconds)}
            </p>
          </div>
          <div className="rounded-lg border border-[#E5C79B] bg-[#FCF7EE] p-2">
            <p className="text-[#5A626A]">Selection All Cases</p>
            <p className="font-mono font-bold text-[#78490E] tabular-nums">
              {formatSeconds(scaleEstimates.selectionAll.seconds)}
            </p>
          </div>
          <div className="rounded-lg border border-[#B7D7CD] bg-[#F2F8F5] p-2">
            <p className="text-[#5A626A]">Merge Sort (n log₂n)</p>
            <p className="font-mono font-bold text-[#1F5143] tabular-nums">
              {formatSeconds(scaleEstimates.mergeSort.seconds)}
            </p>
          </div>
        </div>
      </div>

      {/* k-sweep chart from real Python benchmarks */}
      {kSweepSeries.length > 0 && (
        <LineSeriesChart
          title="Nearly-Sorted Sweep"
          subtitle="Comparisons vs. displaced count k (n = 100)"
          xLabel="k"
          yLabel="Comps"
          series={kSweepSeries}
        />
      )}

      {/* Two-Hub Split Merge Benchmark */}
      {benchmarks?.case_1.task_1_1.two_hub_merge && (
        <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3 text-xs">
          <div className="mb-1 flex items-center gap-2 font-semibold text-[#1C2024]">
            <Cpu className="h-3.5 w-3.5 text-[#3A7D6B]" aria-hidden="true" />
            Two-Hub Split Merge Verified (N = {benchmarks.case_1.task_1_1.two_hub_merge.total_n})
          </div>
          <p className="font-mono text-[11px] text-[#5A626A] tabular-nums">
            Left comps: {benchmarks.case_1.task_1_1.two_hub_merge.left_sort_comparisons.toLocaleString()} |
            Right comps: {benchmarks.case_1.task_1_1.two_hub_merge.right_sort_comparisons.toLocaleString()} |
            Final linear merge: {benchmarks.case_1.task_1_1.two_hub_merge.final_merge_comparisons.toLocaleString()} |{" "}
            {benchmarks.case_1.task_1_1.two_hub_merge.total_ms.toFixed(2)} ms
          </p>
        </div>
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
          setPrimaryAlg(id as Task11Algorithm);
          playback.reset();
        },
        vsMode,
        onToggleVsMode: () => {
          setVsMode((v) => !v);
          playback.reset();
        },
        secondaryAlg,
        onChangeSecondaryAlg: (id) => {
          setSecondaryAlg(id as Task11Algorithm);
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
        presetsBar,
        proofExtra,
      }}
    >
      <Arena.TopBar />
      <Arena.Workspace
        renderStage={({ frame }) => (
          <DroneSquadronStage state={frame.state as Task11State} compact={vsMode} />
        )}
      />
      <Arena.TimeTravelConsole />
    </Arena.Provider>
  );
}
