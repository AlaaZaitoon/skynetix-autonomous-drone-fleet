"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Radio, ShieldAlert } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { LineSeriesChart } from "@/components/charts/MiniSvgChart";
import { InputCapsule, PresetChip } from "@/components/ui/PresetToolbar";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { CASE_PALETTE, getTaskCatalog } from "@/data/catalog";
import {
  generateTask12Trace,
  type Task12Algorithm,
  type Task12State,
} from "@/engine/case1/task1_2";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const ALGORITHMS: AlgorithmOption[] = [
  { id: "bruteforce", label: "Brute-Force All-Pairs O(n²)" },
  { id: "sort_scan", label: "Merge Sort + Scan O(n log n)" },
];

type PresetId = "with_echoes" | "distinct" | "adjacent";

const PRESETS: Record<PresetId, { label: string; packets: number[] }> = {
  with_echoes: {
    label: "With Echoes (10)",
    packets: [402, 118, 731, 402, 510, 899, 118, 204, 615, 731],
  },
  distinct: {
    label: "Distinct Clean (10)",
    packets: [912, 304, 150, 777, 421, 608, 845, 239, 512, 680],
  },
  adjacent: {
    label: "Near-Boundary Pairs",
    packets: [110, 220, 330, 440, 550, 660, 770, 880, 990, 110],
  },
};

function parsePackets(raw: string): number[] | null {
  const vals = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);
  if (vals.length < 3 || vals.length > 14 || vals.some((v) => !Number.isFinite(v))) {
    return null;
  }
  return vals;
}

function EchoRadarStage({
  state,
  compact,
}: {
  state: Task12State;
  compact?: boolean;
}) {
  const count = state.packets.length;
  const idxToX = (idx: number) => ((idx + 0.5) / Math.max(1, count)) * 100;
  const isSortingWindow = state.phase === "sorting" && state.activePair !== null;
  const isComparePair =
    (state.phase === "pairwise" || state.phase === "scanning") &&
    state.activePair !== null;

  return (
    <div className="flex flex-col gap-3">
      {/* Phase & Duplicate Counter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#BDD0D6] bg-[#EAF0F2] px-2 py-0.5 font-mono text-[11px] font-medium text-[#29464F]">
            <Radio className="h-3 w-3" aria-hidden="true" />
            Phase: {state.phase}
          </span>
          <span className="font-mono text-[11px] text-[#5A626A] tabular-nums">
            Pairs Tested: {state.testedPairs.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {state.duplicatesFound.length > 0 ? (
            state.duplicatesFound.map((dup) => (
              <span
                key={dup}
                className="inline-flex items-center gap-1 rounded-md border border-[#E6BCBA] bg-[#FAECEB] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#7C2D2A] tabular-nums"
              >
                <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                Dup #{dup}
              </span>
            ))
          ) : (
            <span className="font-mono text-[11px] text-[#636B73]">
              No duplicates found yet
            </span>
          )}
        </div>
      </div>

      {/* Two-Layer Proportional Pair Arcs + True Circular Dots */}
      <div className="overflow-x-auto rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <div
          className="relative pt-24"
          style={{ minWidth: `${count * (compact ? 54 : 62)}px` }}
        >
          {/* Overhead Chord Mesh */}
          <svg
            viewBox="0 0 100 36"
            preserveAspectRatio="none"
            className="pointer-events-none absolute top-0 right-0 left-0 h-20 w-full"
            aria-hidden="true"
          >
            {state.testedPairs.slice(-60).map(([a, b], i) => {
              const x1 = idxToX(a);
              const x2 = idxToX(b);
              const mid = (x1 + x2) / 2;
              const span = Math.abs(b - a);
              const ctrlY = Math.max(2, 34 - span * 3.1);
              return (
                <path
                  key={`${a}-${b}-${i}`}
                  d={`M ${x1} 35 Q ${mid} ${ctrlY} ${x2} 35`}
                  fill="none"
                  stroke="#D5D1C7"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                  strokeOpacity="0.85"
                />
              );
            })}

            {isSortingWindow && state.activePair && (
              <path
                d={`M ${idxToX(state.activePair[0])} 33 V 27 H ${idxToX(state.activePair[1])} V 33`}
                fill="none"
                stroke="#C07D28"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            )}

            {isComparePair && state.activePair && (
              (() => {
                const [a, b] = state.activePair;
                const x1 = idxToX(a);
                const x2 = idxToX(b);
                const mid = (x1 + x2) / 2;
                const span = Math.abs(b - a);
                const ctrlY = Math.max(2, 34 - span * 3.1);
                const isHit =
                  state.packets[a]?.packetId === state.packets[b]?.packetId;
                const strokeColor = isHit ? "#BE5450" : "#4D707A";
                return (
                  <path
                    d={`M ${x1} 35 Q ${mid} ${ctrlY} ${x2} 35`}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="2.4"
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })()
            )}
          </svg>
          {isComparePair && state.activePair && (() => {
            const [a, b] = state.activePair;
            const isHit =
              state.packets[a]?.packetId === state.packets[b]?.packetId;
            const dotBg = isHit ? "#BE5450" : "#4D707A";
            return [a, b].map((pIdx, k) => (
              <span
                key={`cmp-echo-dot-${k}`}
                aria-hidden="true"
                style={{ left: `${idxToX(pIdx)}%`, backgroundColor: dotBg }}
                className="pointer-events-none absolute top-[72px] h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-white shadow-2xs"
              />
            ));
          })()}

          {/* Transponder Packet Strip */}
          <div
            className="grid gap-1.5 sm:gap-2"
            style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
          >
            {state.packets.map((pkt, idx) => {
              const isPairActive =
                isComparePair &&
                state.activePair !== null &&
                (state.activePair[0] === idx || state.activePair[1] === idx);
              const inSortedWindow =
                isSortingWindow &&
                state.activePair !== null &&
                idx >= state.activePair[0] &&
                idx <= state.activePair[1];
              const isMatchedEcho =
                state.duplicatesFound.includes(pkt.packetId) || pkt.isDuplicate;

              let tone = "border-[#DEDAD0] bg-white text-[#1C2024]";
              if (isPairActive && isMatchedEcho) {
                tone = "border-[#BE5450] bg-[#FAECEB] text-[#7C2D2A] shadow-sm";
              } else if (isPairActive) {
                tone = "border-[#4D707A] bg-[#EAF0F2] text-[#29464F] shadow-sm";
              } else if (inSortedWindow) {
                tone = "border-[#E5C79B] bg-[#F9F0E1] text-[#78490E]";
              } else if (isMatchedEcho) {
                tone = "border-[#E6BCBA] bg-[#FDF5F4] text-[#7C2D2A]";
              }

              return (
                <motion.div
                  key={`${pkt.idx}-${idx}`}
                  layout
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2.5 transition-colors ${tone}`}
                >
                  <span className="font-mono text-[9px] text-[#636B73] tabular-nums">
                    [{idx}]
                  </span>
                  <span
                    className={`mt-1 font-mono font-bold tabular-nums ${
                      compact ? "text-xs" : "text-sm"
                    }`}
                  >
                    {pkt.packetId}
                  </span>
                  <span className="mt-1 font-mono text-[8.5px] text-[#5A626A]">
                    {isMatchedEcho ? "Dup" : inSortedWindow ? "Sort" : "ID"}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Task12Arena() {
  const task = getTaskCatalog(1, "1-2")!;
  const { data: benchmarks } = useBenchmarkData();

  const [presetId, setPresetId] = useState<PresetId | "custom">("with_echoes");
  const [packets, setPackets] = useState<number[]>(PRESETS.with_echoes.packets);
  const [customText, setCustomText] = useState("402, 118, 731, 402, 510, 899, 118");
  const [customError, setCustomError] = useState<string | null>(null);
  const [chartMetric, setChartMetric] = useState<"time" | "comparisons">("time");

  const [primaryAlg, setPrimaryAlg] = useState<Task12Algorithm>("bruteforce");
  const [vsMode, setVsMode] = useState(true);
  const [secondaryAlg, setSecondaryAlg] = useState<Task12Algorithm>("sort_scan");

  const primaryRun = useMemo(
    () => generateTask12Trace(packets, primaryAlg),
    [packets, primaryAlg]
  );
  const secondaryRun = useMemo(
    () => (vsMode ? generateTask12Trace(packets, secondaryAlg) : null),
    [vsMode, packets, secondaryAlg]
  );

  const playback = useTimeTravel(primaryRun, secondaryRun);

  const handleSelectPreset = (id: PresetId) => {
    setPresetId(id);
    setPackets(PRESETS[id].packets);
    setCustomError(null);
    playback.reset();
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parsePackets(customText);
    if (!parsed) {
      setCustomError("Enter 3 to 14 numeric packet IDs separated by commas.");
      return;
    }
    setCustomError(null);
    setPresetId("custom");
    setPackets(parsed);
    playback.reset();
  };

  const crossoverChart = useMemo(() => {
    const t12 = benchmarks?.case_1.task_1_2;
    if (!t12) return null;
    const isTime = chartMetric === "time";
    return {
      markerValue: isTime ? t12.crossover_n0 : t12.crossover_n0_comparisons,
      markerLabel: isTime
        ? `Time N0 = ${t12.crossover_n0}`
        : `Comps N0 = ${t12.crossover_n0_comparisons}`,
      series: [
        {
          id: "bf",
          label: "Brute Force",
          color: "#BE5450",
          points: t12.rows.map((r) => ({
            x: r.n,
            y: isTime ? r.bruteforce_ms : r.bruteforce_comparisons,
          })),
        },
        {
          id: "ss",
          label: "Sort + Scan",
          color: "#3A7D6B",
          points: t12.rows.map((r) => ({
            x: r.n,
            y: isTime ? r.sort_scan_ms : r.sort_scan_comparisons,
          })),
        },
      ],
    };
  }, [benchmarks, chartMetric]);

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
          id="task12-custom-packets"
          name="customPackets"
          ariaLabel="Custom comma-separated packet IDs"
          prefixLabel="IDs"
          value={customText}
          onChange={setCustomText}
        />
        <InputCapsule.Submit>Load</InputCapsule.Submit>
      </InputCapsule.Form>
    </div>
  );

  const proofExtra = crossoverChart ? (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#1C2024]">
          Crossover Chart
        </span>
        <SegmentedControl
          layoutId="t12-metric-toggle"
          ariaLabel="Crossover metric"
          size="sm"
          value={chartMetric}
          onChange={setChartMetric}
          items={[
            { id: "time", label: "Runtime (ms)" },
            { id: "comparisons", label: "Comparisons" },
          ]}
        />
      </div>

      <LineSeriesChart
        title={
          chartMetric === "time"
            ? `Execution Time Crossover (N0 = ${benchmarks?.case_1.task_1_2.crossover_n0 ?? 48})`
            : `Comparison Count Crossover (N0 = ${benchmarks?.case_1.task_1_2.crossover_n0_comparisons ?? 8})`
        }
        xLabel="n"
        yLabel={chartMetric === "time" ? "ms" : "Comps"}
        series={crossoverChart.series}
        marker={
          crossoverChart.markerValue
            ? {
                xValue: crossoverChart.markerValue,
                label: crossoverChart.markerLabel,
                color: "#6F5891",
              }
            : undefined
        }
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
          setPrimaryAlg(id as Task12Algorithm);
          playback.reset();
        },
        vsMode,
        onToggleVsMode: () => {
          setVsMode((v) => !v);
          playback.reset();
        },
        secondaryAlg,
        onChangeSecondaryAlg: (id) => {
          setSecondaryAlg(id as Task12Algorithm);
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
          <EchoRadarStage state={frame.state as Task12State} compact={vsMode} />
        )}
      />
      <Arena.TimeTravelConsole />
    </Arena.Provider>
  );
}
