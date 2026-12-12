"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { AlertTriangle, Droplets, PackageCheck, Scale } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { LineSeriesChart } from "@/components/charts/MiniSvgChart";
import { InputCapsule, PresetChip } from "@/components/ui/PresetToolbar";
import { CASE_PALETTE, getTaskCatalog } from "@/data/catalog";
import {
  HIGHEST_VALUE_COUNTEREXAMPLE,
  LOWEST_WEIGHT_COUNTEREXAMPLE,
  OFFICIAL_HAND_TRACE_ITEMS,
  generateTask21Trace,
  type CargoItemInput,
  type Task21Algorithm,
  type Task21State,
} from "@/engine/case2/task2_1";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const ALGORITHMS: AlgorithmOption[] = [
  { id: "hand_trace_greedy", label: "Mixed Greedy (Respect Indivisible)" },
  { id: "hand_trace_hybrid", label: "Task 2.2 Hybrid Exact Optimum" },
  { id: "hand_trace_fractional", label: "Relaxed All-Divisible Upper Bound" },
  { id: "highest_ratio", label: "Pure Fractional: Highest Ratio" },
  { id: "highest_value", label: "Heuristic: Highest Value" },
  { id: "lowest_weight", label: "Heuristic: Lowest Weight" },
];

type PresetId = "hand_trace" | "hv_fails" | "lw_fails";

const PRESETS: Record<PresetId, { label: string; capacity: number; items: CargoItemInput[] }> = {
  hand_trace: {
    label: "Official W=100 Hand-Trace",
    capacity: 100,
    items: OFFICIAL_HAND_TRACE_ITEMS,
  },
  hv_fails: {
    label: "Highest-Value Fails (W=50)",
    capacity: HIGHEST_VALUE_COUNTEREXAMPLE.capacity,
    items: HIGHEST_VALUE_COUNTEREXAMPLE.items,
  },
  lw_fails: {
    label: "Lowest-Weight Fails (W=50)",
    capacity: LOWEST_WEIGHT_COUNTEREXAMPLE.capacity,
    items: LOWEST_WEIGHT_COUNTEREXAMPLE.items,
  },
};

function parseCustomCargo(raw: string): { capacity: number; items: CargoItemInput[] } | null {
  const [capPart, ...rest] = raw.split("|");
  const capacity = Number(capPart?.trim());
  const listRaw = rest.join("|").trim();
  if (!Number.isFinite(capacity) || capacity <= 0 || !listRaw) return null;

  const chunks = listRaw.split(",").map((c) => c.trim()).filter(Boolean);
  if (chunks.length < 2 || chunks.length > 8) return null;

  const items: CargoItemInput[] = [];
  for (let i = 0; i < chunks.length; i++) {
    const [wStr, vStr, flag] = chunks[i].split(":").map((s) => s.trim());
    const weight = Number(wStr);
    const value = Number(vStr);
    if (!Number.isFinite(weight) || weight <= 0 || !Number.isFinite(value) || value < 0) {
      return null;
    }
    const divisible = flag ? flag.toLowerCase().startsWith("d") : true;
    items.push({
      id: `C-${i + 1}`,
      name: `${divisible ? "Tank" : "Crate"} #${i + 1}`,
      weight,
      value,
      divisible,
    });
  }
  return { capacity, items };
}

function CargoScaleStage({
  state,
  compact,
}: {
  state: Task21State;
  compact?: boolean;
}) {
  const loadPct = Math.min(100, Math.round((state.totalWeight / Math.max(1, state.capacity)) * 100));

  return (
    <div className="flex flex-col gap-3">
      {/* Digital Electronic Drone Scale */}
      <div
        className={`rounded-xl border p-3 transition-colors ${
          state.overloadAlert
            ? "border-[#E6BCBA] bg-[#FDF5F4]"
            : "border-[#E5E2D9] bg-[#FAF9F5]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#78490E]">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            Payload Scale
          </span>
          <div className="flex items-center gap-3 font-mono tabular-nums">
            {state.overloadAlert && (
              <span className="inline-flex items-center gap-1 rounded border border-[#E6BCBA] bg-[#FAECEB] px-2 py-0.5 text-[10.5px] font-bold text-[#7C2D2A]">
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                Too heavy — skipped
              </span>
            )}
            <span className="text-[#1C2024]">
              {state.totalWeight.toFixed(1)} / {state.capacity} kg
            </span>
            <span className="rounded border border-[#B7D7CD] bg-[#E7F2EE] px-2 py-0.5 font-bold text-[#1F5143]">
              Value: {state.totalValue.toFixed(1)}
            </span>
          </div>
        </div>

        {/* Weight capacity progress bar */}
        <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full border border-[#E4E1D8] bg-[#EFECE5]">
          <motion.div
            initial={false}
            animate={{ width: `${loadPct}%` }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className={`h-full rounded-full ${
              loadPct >= 100
                ? "bg-[#3A7D6B]"
                : state.overloadAlert
                  ? "bg-[#BE5450]"
                  : "bg-[#C07D28]"
            }`}
          />
        </div>
        <div className="mt-1 flex justify-between px-0.5 font-mono text-[9.5px] text-[#636B73] tabular-nums">
          <span>0%</span>
          <span>50% ({(state.capacity / 2).toFixed(0)} kg)</span>
          <span>100% ({state.capacity} kg)</span>
        </div>
      </div>

      {/* Cargo Manifest Queue Deck */}
      <div className={`grid gap-2 ${compact ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"}`}>
        {state.items.map((item) => {
          const isChecking = state.activeItemId === item.id;
          let tone = "border-[#DEDAD0] bg-white text-[#1C2024]";
          if (item.status === "loaded") {
            tone = "border-[#B7D7CD] bg-[#E7F2EE] text-[#1F5143]";
          } else if (item.status === "partial") {
            tone = "border-[#BDD0D6] bg-[#EAF0F2] text-[#29464F] shadow-xs";
          } else if (item.status === "skipped_overload") {
            tone = "border-[#E6BCBA] bg-[#FAECEB] text-[#7C2D2A]";
          } else if (isChecking) {
            tone = "border-[#C07D28] bg-[#F9F0E1] text-[#78490E]";
          } else if (item.status === "unused") {
            tone = "border-[#E5E2D9] bg-[#FAF9F5] text-[#636B73]";
          }

          return (
            <motion.div
              key={item.id}
              layout="position"
              className={`relative overflow-hidden rounded-xl border p-3 transition-colors ${tone}`}
            >
              {/* Liquid fill level indicator for divisible tanks / partial fills */}
              {item.fraction > 0 && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#4D707A]/12 transition-[height] duration-300"
                  style={{ height: `${Math.round(item.fraction * 100)}%` }}
                />
              )}

              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {item.divisible ? (
                      <Droplets className="h-3.5 w-3.5 shrink-0 text-[#4D707A]" aria-hidden="true" />
                    ) : (
                      <PackageCheck className="h-3.5 w-3.5 shrink-0 text-[#C07D28]" aria-hidden="true" />
                    )}
                    <span className="truncate text-xs font-bold">{item.name}</span>
                  </div>
                  <div className="mt-1 font-mono text-[10.5px] opacity-85 tabular-nums">
                    {item.weight}kg | val {item.value} | r={item.ratio.toFixed(2)}
                  </div>
                </div>
                <span className="shrink-0 rounded border border-current/25 px-1.5 py-0.5 font-mono text-[9px] font-semibold">
                  {item.divisible ? "Div" : "0/1"}
                </span>
              </div>

              <div className="relative z-10 mt-2 flex items-center justify-between border-t border-black/10 pt-1.5 font-mono text-[10px] tabular-nums">
                <span>
                  {item.status === "skipped_overload"
                    ? "Skipped (too heavy)"
                    : item.fraction > 0
                      ? `Loaded ${(item.fraction * 100).toFixed(0)}% (${item.takenWeight}kg)`
                      : item.status}
                </span>
                <span className="font-bold">+{item.takenValue.toFixed(1)}</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export function Task21Arena() {
  const task = getTaskCatalog(2, "2-1")!;
  const { data: benchmarks } = useBenchmarkData();

  const [presetId, setPresetId] = useState<PresetId | "custom">("hand_trace");
  const [capacity, setCapacity] = useState<number>(PRESETS.hand_trace.capacity);
  const [items, setItems] = useState<CargoItemInput[]>(PRESETS.hand_trace.items);
  const [customText, setCustomText] = useState("50 | 50:100:d, 25:90:d, 25:90:d");
  const [customError, setCustomError] = useState<string | null>(null);

  const [primaryAlg, setPrimaryAlg] = useState<Task21Algorithm>("hand_trace_greedy");
  const [vsMode, setVsMode] = useState(false);
  const [secondaryAlg, setSecondaryAlg] = useState<Task21Algorithm>("hand_trace_hybrid");

  const primaryRun = useMemo(
    () => generateTask21Trace(items, capacity, primaryAlg),
    [items, capacity, primaryAlg]
  );
  const secondaryRun = useMemo(
    () => (vsMode ? generateTask21Trace(items, capacity, secondaryAlg) : null),
    [vsMode, items, capacity, secondaryAlg]
  );

  const playback = useTimeTravel(primaryRun, secondaryRun);

  const handlePreset = (id: PresetId) => {
    setPresetId(id);
    setCapacity(PRESETS[id].capacity);
    setItems(PRESETS[id].items);
    setCustomError(null);
    if (id === "hand_trace") {
      setPrimaryAlg("hand_trace_greedy");
      setSecondaryAlg("hand_trace_hybrid");
    } else if (id === "hv_fails") {
      setPrimaryAlg("highest_ratio");
      setSecondaryAlg("highest_value");
    } else {
      setPrimaryAlg("highest_ratio");
      setSecondaryAlg("lowest_weight");
    }
    playback.reset();
  };

  const handleLoadCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseCustomCargo(customText);
    if (!parsed) {
      setCustomError("Format: W | w:v:d, w:v:i (d=divisible, i=indivisible; 2..8 items).");
      return;
    }
    setCustomError(null);
    setPresetId("custom");
    setCapacity(parsed.capacity);
    setItems(parsed.items);
    playback.reset();
  };

  const scalingSeries = useMemo(() => {
    const rows = benchmarks?.case_2.task_2_1.scaling ?? [];
    if (rows.length === 0) return [];
    return [
      {
        id: "t21-comps",
        label: "Sort Comparisons",
        color: "#C07D28",
        points: rows.map((r) => ({ x: r.n, y: r.comparisons })),
      },
    ];
  }, [benchmarks]);

  const handTrace = benchmarks?.case_2.hand_trace;

  const pal = CASE_PALETTE[2];

  const presetsBar = (
    <div className="flex w-full flex-wrap items-center gap-2">
      {(Object.keys(PRESETS) as PresetId[]).map((id) => (
        <PresetChip
          key={id}
          active={presetId === id}
          onClick={() => handlePreset(id)}
          accentHex={pal.accent}
          softBgHex={pal.softBg}
          borderHex={pal.border}
          inkHex={pal.ink}
        >
          {PRESETS[id].label}
        </PresetChip>
      ))}

      <InputCapsule.Form
        onSubmit={handleLoadCustom}
        error={customError}
        accentHex={pal.accent}
      >
        <InputCapsule.Field
          id="task21-custom"
          ariaLabel="Custom knapsack capacity and w:v:type items"
          prefixLabel="W | w:v:t"
          value={customText}
          onChange={setCustomText}
          widthClass="w-48 sm:w-56"
        />
        <InputCapsule.Submit>Load</InputCapsule.Submit>
      </InputCapsule.Form>
    </div>
  );

  const proofExtra = (
    <div className="space-y-3">
      {handTrace && (
        <div className="rounded-xl border border-[#E5C79B] bg-[#FAF9F5] p-3 text-xs">
          <p className="font-semibold text-[#78490E]">
            Hand-Trace Results (W = {handTrace.capacity_kg} kg)
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums">
            <div className="rounded-lg border border-[#E6BCBA] bg-[#FDF5F4] p-2">
              <div className="text-[#5A626A]">Greedy Rule</div>
              <div className="text-sm font-bold text-[#7C2D2A]">{handTrace.greedy_value}</div>
            </div>
            <div className="rounded-lg border border-[#B7D7CD] bg-[#F2F8F5] p-2">
              <div className="text-[#5A626A]">Hybrid Exact</div>
              <div className="text-sm font-bold text-[#1F5143]">{handTrace.hybrid_optimal_value}</div>
            </div>
            <div className="rounded-lg border border-[#CCC0E0] bg-[#F7F4FB] p-2">
              <div className="text-[#5A626A]">Fractional UB</div>
              <div className="text-sm font-bold text-[#463464]">{handTrace.fractional_upper_bound_value}</div>
            </div>
          </div>
          <p className="mt-2 font-mono text-[10.5px] text-[#5A626A] tabular-nums">
            Gap (Hybrid - Greedy) = +{handTrace.gap_hybrid_minus_greedy} | Integrality Gap = +{handTrace.gap_fractional_minus_hybrid}
          </p>
        </div>
      )}

      {scalingSeries.length > 0 && (
        <LineSeriesChart
          title="O(n log n) Ratio Sort Scaling (Python --full)"
          xLabel="n"
          yLabel="Comps"
          series={scalingSeries}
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
          setPrimaryAlg(id as Task21Algorithm);
          playback.reset();
        },
        vsMode,
        onToggleVsMode: () => {
          setVsMode((v) => !v);
          playback.reset();
        },
        secondaryAlg,
        onChangeSecondaryAlg: (id) => {
          setSecondaryAlg(id as Task21Algorithm);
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
          labels: { workOps: "Evaluations" },
        },
        presetsBar,
        proofExtra,
      }}
    >
      <Arena.TopBar />
      <Arena.Workspace
        renderStage={({ frame }) => (
          <CargoScaleStage state={frame.state as Task21State} compact={vsMode} />
        )}
      />
      <Arena.TimeTravelConsole />
    </Arena.Provider>
  );
}
