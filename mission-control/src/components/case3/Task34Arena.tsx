"use client";

import { useMemo, useState } from "react";
import { Activity, Trophy } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { BarComparisonChart } from "@/components/charts/MiniSvgChart";
import { InputCapsule, PresetChip } from "@/components/ui/PresetToolbar";
import { CASE_PALETTE, getTaskCatalog } from "@/data/catalog";
import {
  generateTask34Trace,
  type BracketNode,
  type Task34Algorithm,
  type Task34State,
} from "@/engine/case3/task3_4";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const ALGORITHMS: AlgorithmOption[] = [
  { id: "sequential_scan", label: "Method A: Two Sequential Scans (2n - 2)" },
  { id: "divide_conquer", label: "Method B: Divide & Conquer Tournament (3n/2 - 2)" },
];

type PresetId = "n8" | "n4" | "n16";

const PRESETS: Record<PresetId, { label: string; readings: number[] }> = {
  n8: {
    label: "n = 8 (10 vs 14 Comps)",
    readings: [42, -5, 19, 88, 3, 71, 0, 56],
  },
  n4: {
    label: "n = 4 (4 vs 6 Comps)",
    readings: [27, 94, -12, 63],
  },
  n16: {
    label: "n = 16 (22 vs 30 Comps)",
    readings: [14, 82, 3, 49, -11, 95, 22, 67, 8, 54, 91, -4, 38, 76, 19, 60],
  },
};

function TournamentStage({ state }: { state: Task34State }) {
  // Group D&C bracket nodes by level descending (leaves at bottom or top -> let's render bottom-up or top-down cleanly)
  const levels = Array.from(new Set(state.bracketNodes.map((b) => b.level))).sort(
    (a, b) => b - a
  );
  const byLevel = new Map<number, BracketNode[]>();
  levels.forEach((lvl) => {
    byLevel.set(
      lvl,
      state.bracketNodes
        .filter((b) => b.level === lvl)
        .sort((x, y) => x.low - y.low)
    );
  });

  return (
    <div className="flex flex-col gap-3">
      {/* Running Min/Max Telemetry Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-2 text-xs font-mono tabular-nums">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#463464]">
          <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          Step: {state.phase}
        </span>
        <div className="flex items-center gap-2">
          <span className="rounded border border-[#B7D7CD] bg-[#E7F2EE] px-2 py-0.5 text-[#1F5143]">
            Min: {state.runningMin ?? "-"}
          </span>
          <span className="rounded border border-[#E5C79B] bg-[#F9F0E1] px-2 py-0.5 text-[#78490E]">
            Max: {state.runningMax ?? "-"}
          </span>
        </div>
      </div>

      {/* Sensor Array Strip */}
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
          {state.readings.map((val, idx) => {
            const active = state.activeIndices.includes(idx);
            const isMin = state.runningMin === val;
            const isMax = state.runningMax === val;
            return (
              <div
                key={idx}
                className={`rounded-lg border px-1.5 py-1.5 text-center font-mono tabular-nums transition-colors ${
                  active
                    ? "border-[#6F5891] bg-[#F0ECF6] text-[#463464]"
                    : isMin
                      ? "border-[#B7D7CD] bg-[#E7F2EE] text-[#1F5143]"
                      : isMax
                        ? "border-[#E5C79B] bg-[#F9F0E1] text-[#78490E]"
                        : "border-[#DEDAD0] bg-white text-[#1C2024]"
                }`}
              >
                <div className="text-[9px] opacity-65">S[{idx}]</div>
                <div className="text-xs font-bold">{val}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Divide & Conquer Tournament Rounds */}
      {levels.length > 0 && (
        <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
          <div className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#1F5143]">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            Tournament Bracket (min, max)
          </div>
          <div className="space-y-2">
            {levels.map((lvl, lvlIdx) => {
              const nodes = byLevel.get(lvl) ?? [];
              return (
                <div
                  key={lvl}
                  className="flex flex-wrap items-center justify-center gap-1.5"
                >
                  <span className="mr-1 font-mono text-[9px] uppercase tracking-wider text-[#636B73]">
                    R{lvlIdx + 1}
                  </span>
                  {nodes.map((node) => (
                    <div
                      key={node.id}
                      className={`rounded-lg border px-2 py-1 font-mono text-[10px] tabular-nums transition-colors ${
                        node.state === "active"
                          ? "border-[#6F5891] bg-[#F0ECF6] text-[#463464] shadow-xs"
                          : node.state === "resolved"
                            ? "border-[#B7D7CD] bg-[#E7F2EE] text-[#1F5143]"
                            : "border-[#DEDAD0] bg-white text-[#636B73]"
                      }`}
                    >
                      <span className="font-semibold">
                        [{node.low}..{node.high}]
                      </span>{" "}
                      {node.minVal !== null ? (
                        <span className="ml-0.5 text-[9px]">
                          min:{node.minVal} max:{node.maxVal}
                        </span>
                      ) : (
                        "(?, ?)"
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function Task34Arena() {
  const task = getTaskCatalog(3, "3-4")!;
  const { data: benchmarks } = useBenchmarkData();

  const [presetId, setPresetId] = useState<PresetId | "custom">("n8");
  const [readings, setReadings] = useState<number[]>(PRESETS.n8.readings);
  const [customText, setCustomText] = useState("42, -5, 19, 88, 3, 71, 0, 56");
  const [customError, setCustomError] = useState<string | null>(null);

  const [primaryAlg, setPrimaryAlg] = useState<Task34Algorithm>("sequential_scan");
  const [vsMode, setVsMode] = useState(false);
  const [secondaryAlg, setSecondaryAlg] = useState<Task34Algorithm>("divide_conquer");

  const primaryRun = useMemo(
    () => generateTask34Trace(readings, primaryAlg),
    [readings, primaryAlg]
  );
  const secondaryRun = useMemo(
    () => (vsMode ? generateTask34Trace(readings, secondaryAlg) : null),
    [vsMode, readings, secondaryAlg]
  );

  const playback = useTimeTravel(primaryRun, secondaryRun);
  const rows = benchmarks?.case_3.task_3_4.comparisons_table ?? [];

  const handleLoadCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const nums = customText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number);
    if (nums.length < 2 || nums.length > 16 || nums.some((v) => !Number.isFinite(v))) {
      setCustomError("Enter 2..16 numeric sensor readings separated by commas.");
      return;
    }
    setCustomError(null);
    setPresetId("custom");
    setReadings(nums);
    playback.reset();
  };

  const pal = CASE_PALETTE[3];

  const presetsBar = (
    <div className="flex flex-wrap items-center gap-2">
      {(Object.keys(PRESETS) as PresetId[]).map((id) => (
        <PresetChip
          key={id}
          active={presetId === id}
          accentHex={pal.accent}
          softBgHex={pal.softBg}
          borderHex={pal.border}
          inkHex={pal.ink}
          onClick={() => {
            setPresetId(id);
            setReadings(PRESETS[id].readings);
            setCustomError(null);
            playback.reset();
          }}
        >
          {PRESETS[id].label}
        </PresetChip>
      ))}

      <div className="ml-auto">
        <InputCapsule.Form
          onSubmit={handleLoadCustom}
          error={customError}
          accentHex={pal.accent}
        >
          <InputCapsule.Field
            id="task34-sensors"
            ariaLabel="Custom sensor readings"
            prefixLabel="sensors"
            value={customText}
            onChange={setCustomText}
            widthClass="w-40"
          />
          <InputCapsule.Submit>Calibrate</InputCapsule.Submit>
        </InputCapsule.Form>
      </div>
    </div>
  );

  const proofExtra =
    rows.length > 0 ? (
      <div className="space-y-3">
        <BarComparisonChart
          title="Comparisons: Method A (2n - 2) vs Method B (1.5n - 2)"
          subtitle="25% constant-factor savings without changing Θ(n) asymptotic order"
          primaryLabel="Seq (2n-2)"
          secondaryLabel="D&C (1.5n-2)"
          primaryColor="#C07D28"
          secondaryColor="#3A7D6B"
          bars={rows.map((r) => ({
            label: `n=${r.n}`,
            value: r.sequential_comparisons,
            secondaryValue: r.divide_conquer_comparisons,
          }))}
        />

        <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
          <table className="w-full text-left font-mono text-[10.5px] tabular-nums">
            <thead>
              <tr className="border-b border-[#E4E1D8] text-[#5A626A]">
                <th className="py-1 pr-2">n</th>
                <th className="py-1 pr-2 text-right">Method A</th>
                <th className="py-1 pr-2 text-right">Method B</th>
                <th className="py-1 text-right">Saved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE5]">
              {rows.map((r) => (
                <tr key={r.n} className="text-[#1C2024]">
                  <td className="py-1 pr-2 font-medium text-[#463464]">{r.n}</td>
                  <td className="py-1 pr-2 text-right">{r.sequential_comparisons.toLocaleString()}</td>
                  <td className="py-1 pr-2 text-right text-[#1F5143]">
                    {r.divide_conquer_comparisons.toLocaleString()}
                  </td>
                  <td className="py-1 text-right text-[#78490E]">{r.reduction_pct}%</td>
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
        onChangePrimaryAlg: (id) => {
          setPrimaryAlg(id as Task34Algorithm);
          playback.reset();
        },
        vsMode,
        onToggleVsMode: () => {
          setVsMode((v) => !v);
          playback.reset();
        },
        secondaryAlg,
        onChangeSecondaryAlg: (id) => {
          setSecondaryAlg(id as Task34Algorithm);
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
        renderStage={({ frame }) => <TournamentStage state={frame.state as Task34State} />}
      />
      <Arena.TimeTravelConsole />
    </Arena.Provider>
  );
}
