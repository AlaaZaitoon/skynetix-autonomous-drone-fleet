"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { AlertCircle, CheckCircle2, Layers, SearchCheck } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { LineSeriesChart } from "@/components/charts/MiniSvgChart";
import { InputCapsule, PresetChip } from "@/components/ui/PresetToolbar";
import { CASE_PALETTE, getTaskCatalog } from "@/data/catalog";
import {
  generateTask13Trace,
  type Task13Algorithm,
  type Task13State,
} from "@/engine/case1/task1_3";
import type { TraceRun } from "@/engine/types";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const ALGORITHMS: AlgorithmOption[] = [
  { id: "linear", label: "Linear Search O(N)" },
  { id: "binary_iterative", label: "Iterative Binary O(log N)" },
  { id: "binary_recursive", label: "Recursive Binary O(log N)" },
];

type PresetId = "found_mid" | "found_edge" | "miss_beyond_max" | "unsorted_auto";

const PRESETS: Record<PresetId, { label: string; arr: number[]; target: number }> = {
  found_mid: {
    label: "Found Interior",
    arr: [105, 140, 210, 290, 360, 440, 520, 610, 710, 840, 920, 990],
    target: 710,
  },
  found_edge: {
    label: "Found Min Edge",
    arr: [105, 140, 210, 290, 360, 440, 520, 610, 710, 840, 920, 990],
    target: 105,
  },
  miss_beyond_max: {
    label: "Miss (-1 Base Case)",
    arr: [105, 140, 210, 290, 360, 440, 520, 610, 710, 840, 920, 990],
    target: 999,
  },
  unsorted_auto: {
    label: "Unsorted Auto-Sort",
    arr: [840, 210, 990, 140, 710, 360, 105, 610, 440, 520, 920, 290],
    target: 440,
  },
};

function parseIds(raw: string): number[] | null {
  const nums = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);
  if (nums.length < 3 || nums.length > 16 || nums.some((n) => !Number.isFinite(n))) {
    return null;
  }
  return nums;
}

function AirspaceTunnelStage({
  state,
  summary,
  compact,
}: {
  state: Task13State;
  summary: Record<string, number | string>;
  compact?: boolean;
}) {
  const autoSorted = summary.wasAutoSorted === 1;
  const hasBaseCaseFrame = state.callStack.some((f) => f.status === "base_case_minus_1");

  return (
    <div className="flex flex-col gap-3">
      {/* Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#B7D7CD] bg-[#E7F2EE] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1F5143] tabular-nums">
            <SearchCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Target: {state.target}
          </span>
          <span className="rounded-md border border-[#E4E1D8] bg-[#FAF9F5] px-2 py-0.5 font-mono text-[11px] text-[#5A626A] tabular-nums">
            Range: [{state.low}..{state.high}]
          </span>
          {autoSorted && (
            <span className="rounded-md border border-[#E5C79B] bg-[#F9F0E1] px-2 py-0.5 font-mono text-[10.5px] text-[#78490E]">
              Pre-sorted for Binary Search
            </span>
          )}
        </div>

        {state.foundIndex !== null && (
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
              state.foundIndex >= 0
                ? "border-[#B7D7CD] bg-[#E7F2EE] text-[#1F5143]"
                : "border-[#E6BCBA] bg-[#FAECEB] text-[#7C2D2A]"
            }`}
          >
            {state.foundIndex >= 0 ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Found @ idx {state.foundIndex}
              </>
            ) : (
              <>
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Returned -1 (Not NFZ)
              </>
            )}
          </span>
        )}
      </div>

      {/* Main Halving Corridor + Call-Stack Tower */}
      <div
        className={`grid gap-3 ${
          compact ? "grid-cols-1" : "grid-cols-1 xl:grid-cols-[minmax(0,1fr)_220px]"
        }`}
      >
        {/* Airspace Sector Strip */}
        <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
          <div className="mb-2 flex items-center justify-between text-[11px] text-[#5A626A]">
            <span className="font-medium">Search Array</span>
            <span className="font-mono tabular-nums">
              Active: {state.eliminatedMask.filter((e) => !e).length}/{state.items.length}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
            {state.items.map((sectorId, idx) => {
              const eliminated = state.eliminatedMask[idx];
              const isChecked = state.checkedIndex === idx;
              const isMid = state.mid === idx;
              const isFound = state.foundIndex === idx;
              const isLow = state.low === idx;
              const isHigh = state.high === idx;

              let tone = "border-[#DEDAD0] bg-white text-[#1C2024]";
              if (isFound) {
                tone = "border-[#3A7D6B] bg-[#E7F2EE] text-[#1F5143] shadow-sm";
              } else if (isChecked || isMid) {
                tone = "border-[#6F5891] bg-[#F0ECF6] text-[#463464] shadow-sm";
              } else if (eliminated) {
                tone = "border-[#E5E2D9] bg-[#F3F1EC] text-[#636B73]";
              }

              return (
                <motion.div
                  key={`${idx}-${sectorId}`}
                  layout="position"
                  className={`relative flex flex-col items-center rounded-xl border px-1.5 py-2 transition-opacity ${tone} ${
                    eliminated && !isFound ? "opacity-45" : "opacity-100"
                  }`}
                >
                  <div className="flex w-full items-center justify-between font-mono text-[8.5px] text-[#636B73] tabular-nums">
                    <span>#{idx}</span>
                    <span className="font-semibold text-[#78490E]">
                      {isLow && isHigh ? "L/H" : isLow ? "L" : isHigh ? "H" : isMid ? "MID" : ""}
                    </span>
                  </div>
                  <span className="mt-1 font-mono text-sm font-bold tabular-nums">
                    {sectorId}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Live Call-Stack Tower */}
        <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#1C2024]">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-[#6F5891]" aria-hidden="true" />
              Call Stack
            </span>
            <span className="font-mono text-[10px] font-normal text-[#5A626A] tabular-nums">
              {state.callStack.length} frames
            </span>
          </div>

          {state.callStack.length === 0 ? (
            <p className="py-4 text-center font-mono text-[11px] text-[#636B73]">
              No recursion frames (iterative O(1) stack).
            </p>
          ) : (
            <div className="max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
              {[...state.callStack].reverse().map((frameItem) => {
                const isBaseCase = frameItem.status === "base_case_minus_1";
                const isFound = frameItem.status === "found";
                return (
                  <div
                    key={frameItem.depth}
                    className={`rounded-lg border px-2 py-1.5 font-mono text-[10.5px] tabular-nums ${
                      isBaseCase
                        ? "border-[#E6BCBA] bg-[#FAECEB] text-[#7C2D2A]"
                        : isFound
                          ? "border-[#B7D7CD] bg-[#E7F2EE] text-[#1F5143]"
                          : "border-[#CCC0E0] bg-[#F0ECF6] text-[#463464]"
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>Depth {frameItem.depth}</span>
                      <span>
                        {isBaseCase
                          ? "Base (-1)"
                          : isFound
                            ? "Hit"
                            : `mid=${frameItem.mid ?? "-"}`}
                      </span>
                    </div>
                    <div className="text-[10px] opacity-85">
                      range [{frameItem.low}..{frameItem.high}]
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {hasBaseCaseFrame && (
            <div className="mt-2 rounded-lg border border-[#E5C79B] bg-[#F9F0E1] p-2 text-[10.5px] text-[#78490E]">
              Base-case entry (low &gt; high) included: {state.callStack.length} total vs{" "}
              {state.callStack.length - 1} non-base.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function Task13Arena() {
  const task = getTaskCatalog(1, "1-3")!;
  const { data: benchmarks } = useBenchmarkData();

  const [presetId, setPresetId] = useState<PresetId | "custom">("miss_beyond_max");
  const [arr, setArr] = useState<number[]>(PRESETS.miss_beyond_max.arr);
  const [target, setTarget] = useState<number>(PRESETS.miss_beyond_max.target);
  const [customIdsText, setCustomIdsText] = useState(
    "105, 140, 210, 290, 360, 440, 520, 610, 710, 840"
  );
  const [customTargetText, setCustomTargetText] = useState("710");
  const [customError, setCustomError] = useState<string | null>(null);

  const [primaryAlg, setPrimaryAlg] = useState<Task13Algorithm>("linear");
  const [vsMode, setVsMode] = useState(false);
  const [secondaryAlg, setSecondaryAlg] = useState<Task13Algorithm>("binary_recursive");

  const primaryRun = useMemo(
    () => generateTask13Trace(arr, target, primaryAlg),
    [arr, target, primaryAlg]
  );
  const secondaryRun = useMemo(
    () => (vsMode ? generateTask13Trace(arr, target, secondaryAlg) : null),
    [vsMode, arr, target, secondaryAlg]
  );

  const playback = useTimeTravel(primaryRun, secondaryRun);

  const handleSelectPreset = (id: PresetId) => {
    setPresetId(id);
    setArr(PRESETS[id].arr);
    setTarget(PRESETS[id].target);
    setCustomError(null);
    playback.reset();
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedArr = parseIds(customIdsText);
    const parsedTarget = Number(customTargetText);
    if (!parsedArr || !Number.isFinite(parsedTarget)) {
      setCustomError("Provide 3..16 comma-separated sector IDs and a numeric target.");
      return;
    }
    setCustomError(null);
    setPresetId("custom");
    setArr(parsedArr);
    setTarget(parsedTarget);
    playback.reset();
  };

  const t13Data = benchmarks?.case_1.task_1_3;

  const breakevenSeries = useMemo(() => {
    const rows = t13Data?.empirical_breakeven ?? [];
    if (rows.length === 0) return [];
    return [
      {
        id: "lin",
        label: "Q Linear Searches",
        color: "#BE5450",
        points: rows.map((r) => ({ x: r.q, y: r.linear_total_ms })),
      },
      {
        id: "bin",
        label: "Sort + Q Binary",
        color: "#3A7D6B",
        points: rows.map((r) => ({ x: r.q, y: r.sort_plus_binary_ms })),
      },
    ];
  }, [t13Data]);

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
          id="task13-custom-ids"
          name="sectorIds"
          ariaLabel="NFZ sector IDs"
          prefixLabel="IDs"
          value={customIdsText}
          onChange={setCustomIdsText}
          widthClass="w-36 sm:w-44"
        />
        <InputCapsule.Divider />
        <InputCapsule.Field
          id="task13-custom-target"
          name="targetSector"
          ariaLabel="Target sector ID"
          prefixLabel="Target"
          value={customTargetText}
          onChange={setCustomTargetText}
          widthClass="w-12"
        />
        <InputCapsule.Submit>Probe</InputCapsule.Submit>
      </InputCapsule.Form>
    </div>
  );

  const proofExtra = (
    <div className="space-y-3">
      {t13Data?.theoretical_1e6 && (
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3 text-[11px]">
          <div>
            <p className="text-[#5A626A]">Worst Calls @ N=10^6 (With -1)</p>
            <p className="font-mono text-sm font-bold text-[#78490E] tabular-nums">
              {t13Data.theoretical_1e6.worst_case_calls_with_base_case} calls
            </p>
          </div>
          <div>
            <p className="text-[#5A626A]">Worst Calls @ N=10^6 (Without -1)</p>
            <p className="font-mono text-sm font-bold text-[#463464] tabular-nums">
              {t13Data.theoretical_1e6.worst_case_calls_without_base_case} calls
            </p>
          </div>
          <div>
            <p className="text-[#5A626A]">Break-Even Q (Avg Case @ 10^6)</p>
            <p className="font-mono font-semibold text-[#1F5143] tabular-nums">
              Q &ge; {t13Data.theoretical_1e6.breakeven_q_avg_case}
            </p>
          </div>
          <div>
            <p className="text-[#5A626A]">Break-Even Q (Worst Case @ 10^6)</p>
            <p className="font-mono font-semibold text-[#1F5143] tabular-nums">
              Q &ge; {t13Data.theoretical_1e6.breakeven_q_worst_case}
            </p>
          </div>
        </div>
      )}

      {breakevenSeries.length > 0 && (
        <LineSeriesChart
          title="Sort + Binary Search vs. Linear Queries"
          subtitle={`Unsorted array N = ${(t13Data?.theoretical_empirical_n.n ?? 50000).toLocaleString()}`}
          xLabel="Q"
          yLabel="ms"
          series={breakevenSeries}
          marker={{
            xValue: 100,
            label: "Sort+Bin Wins",
            color: "#3A7D6B",
          }}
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
          setPrimaryAlg(id as Task13Algorithm);
          playback.reset();
        },
        vsMode,
        onToggleVsMode: () => {
          setVsMode((v) => !v);
          playback.reset();
        },
        secondaryAlg,
        onChangeSecondaryAlg: (id) => {
          setSecondaryAlg(id as Task13Algorithm);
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
        renderStage={({ run, frame }) => {
          const typedRun = run as TraceRun<Task13State>;
          return (
            <AirspaceTunnelStage
              state={frame.state as Task13State}
              summary={typedRun.summary}
              compact={vsMode}
            />
          );
        }}
      />
      <Arena.TimeTravelConsole />
    </Arena.Provider>
  );
}
