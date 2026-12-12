"use client";

import { useMemo, useState } from "react";
import { GitMerge, MoveRight } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { InputCapsule, PresetChip } from "@/components/ui/PresetToolbar";
import { CASE_PALETTE, getTaskCatalog } from "@/data/catalog";
import {
  generateTask14Trace,
  type Task14Algorithm,
  type Task14State,
} from "@/engine/case1/task1_4";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const ALGORITHMS: AlgorithmOption[] = [
  { id: "two_pointer", label: "Strategy B: Two-Pointer O(n+m)" },
  { id: "binary_insert_shift", label: "Strategy C: Binary Insert + Shift" },
  { id: "append_resort", label: "Strategy A: Append & Re-Sort" },
];

type PresetId = "micro_m1" | "small_m5" | "sqrt_m" | "balanced" | "disjoint_min" | "interleaved_max";

const PRESETS: Record<
  PresetId,
  { label: string; master: number[]; batch: number[] }
> = {
  micro_m1: {
    label: "m = 1 (Single)",
    master: [10, 22, 35, 48, 60, 74, 88, 95],
    batch: [5],
  },
  small_m5: {
    label: "m = 5 (Micro)",
    master: [10, 22, 35, 48, 60, 74, 88, 95],
    batch: [5, 29, 55, 79, 99],
  },
  sqrt_m: {
    label: "m ≈ √n",
    master: [12, 24, 36, 48, 60, 72, 84, 96, 108],
    batch: [18, 52, 90],
  },
  balanced: {
    label: "m ≈ n (Balanced)",
    master: [10, 30, 50, 70, 90],
    batch: [20, 40, 60, 80, 100],
  },
  disjoint_min: {
    label: "Disjoint (Min Comps)",
    master: [10, 20, 30, 40, 50, 60],
    batch: [110, 120, 130, 140],
  },
  interleaved_max: {
    label: "Interleaved (Max)",
    master: [10, 30, 50, 70, 90, 110],
    batch: [15, 35, 55, 75, 95, 115],
  },
};

function parseSortedList(raw: string): number[] | null {
  const nums = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);
  if (nums.length < 1 || nums.length > 12 || nums.some((n) => !Number.isFinite(n))) {
    return null;
  }
  return [...nums].sort((a, b) => a - b);
}

function RunwayMergeStage({ state }: { state: Task14State }) {
  return (
    <div className="flex flex-col gap-3">
      {/* Header badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#B7D7CD] bg-[#E7F2EE] px-2 py-0.5 font-mono text-[11px] font-medium text-[#1F5143]">
          <GitMerge className="h-3.5 w-3.5" aria-hidden="true" />
          Mode: {state.strategy}
        </span>
        <span className="font-mono text-[11px] text-[#5A626A] tabular-nums">
          n={state.master.length} | m={state.batch.length}
        </span>
      </div>

      {/* Master Runway */}
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-mono text-[#5A626A]">
          <span className="font-medium text-[#1C2024]">Master Array (n = {state.master.length})</span>
          {state.strategy === "two_pointer" && (
            <span className="tabular-nums text-[#29464F]">i = {state.ptrMaster}</span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {state.master.map((val, idx) => {
            const isPtr = state.strategy === "two_pointer" && state.activeMasterIdx === idx;
            const consumed = state.strategy === "two_pointer" && idx < state.ptrMaster;
            return (
              <div
                key={`m-${idx}`}
                className="flex flex-col items-center gap-0.5"
              >
                <span
                  className={`h-3 font-mono text-[9px] font-bold ${
                    isPtr ? "text-[#29464F]" : "text-transparent select-none"
                  }`}
                  aria-hidden={!isPtr}
                >
                  ▼ i
                </span>
                <div
                  className={`min-w-[44px] rounded-lg border px-2 py-1.5 text-center font-mono text-xs font-bold tabular-nums transition-colors ${
                    isPtr
                      ? "border-[#4D707A] bg-[#EAF0F2] text-[#29464F] shadow-sm"
                      : consumed
                        ? "border-[#E5E2D9] bg-[#F3F1EC] text-[#636B73]"
                        : "border-[#DEDAD0] bg-white text-[#1C2024]"
                  }`}
                >
                  {val}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Incoming Batch Runway */}
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-mono text-[#5A626A]">
          <span className="font-medium text-[#1C2024]">New Batch (m = {state.batch.length})</span>
          <span className="tabular-nums text-[#463464]">j = {state.ptrBatch}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {state.batch.map((val, idx) => {
            const isPtr = state.activeBatchIdx === idx;
            const consumed =
              (state.strategy === "two_pointer" || state.strategy === "binary_insert_shift") &&
              idx < state.ptrBatch &&
              !isPtr;
            return (
              <div
                key={`b-${idx}`}
                className="flex flex-col items-center gap-0.5"
              >
                <span
                  className={`h-3 font-mono text-[9px] font-bold ${
                    isPtr ? "text-[#463464]" : "text-transparent select-none"
                  }`}
                  aria-hidden={!isPtr}
                >
                  ▼ j
                </span>
                <div
                  className={`min-w-[44px] rounded-lg border px-2 py-1.5 text-center font-mono text-xs font-bold tabular-nums transition-colors ${
                    isPtr
                      ? "border-[#6F5891] bg-[#F0ECF6] text-[#463464] shadow-sm"
                      : consumed
                        ? "border-[#E5E2D9] bg-[#F3F1EC] text-[#636B73]"
                        : "border-[#CCC0E0] bg-white text-[#463464]"
                  }`}
                >
                  {val}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Merged / Working Output Deck */}
      <div className="rounded-xl border border-[#B7D7CD] bg-[#F2F8F5] p-3">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-mono font-medium text-[#1F5143]">
          <span className="inline-flex items-center gap-1.5">
            <MoveRight className="h-3.5 w-3.5" aria-hidden="true" />
            {state.strategy === "binary_insert_shift"
              ? "Working Array (shifts in ochre)"
              : state.strategy === "append_resort"
                ? "Combined Array (Merge Sort)"
                : "Merged Output"}
            {state.strategy === "append_resort" && state.activeRange && (
              <span className="rounded bg-[#E7F2EE] px-1.5 py-0.5 text-[10px] text-[#1F5143] tabular-nums">
                [{state.activeRange[0]}..{state.activeRange[1]}]
                {state.mergeMid !== null && state.mergeMid !== undefined
                  ? ` | mid=${state.mergeMid}`
                  : ""}
              </span>
            )}
          </span>
          <span className="tabular-nums">
            {state.strategy === "binary_insert_shift" && state.activeMasterIdx !== null && (
              <span className="mr-2 text-[#29464F]">pos = {state.activeMasterIdx} |</span>
            )}
            {(state.strategy === "binary_insert_shift"
              ? state.workingInsertArr
              : state.merged
            ).length}{" "}
            items
          </span>
        </div>

        {(() => {
          const displayArr =
            state.strategy === "binary_insert_shift"
              ? state.workingInsertArr
              : state.merged;

          if (displayArr.length === 0) {
            return (
              <p className="py-2 font-mono text-[11px] text-[#5A626A]">
                Waiting for first merged element…
              </p>
            );
          }

          return (
            <div className="flex flex-wrap gap-1.5">
              {displayArr.map((val, idx) => {
                const isShifted = state.shiftedIndices.includes(idx);
                const isInsertedSlot =
                  state.strategy === "binary_insert_shift" &&
                  state.activeMasterIdx === idx;
                const inMergeWindow =
                  state.strategy !== "append_resort" ||
                  !state.activeRange ||
                  (idx >= state.activeRange[0] && idx <= state.activeRange[1]);
                const isSplitLeft =
                  state.strategy === "append_resort" &&
                  state.mergeMid !== null &&
                  state.mergeMid !== undefined &&
                  inMergeWindow &&
                  idx <= state.mergeMid;
                const isSplitRight =
                  state.strategy === "append_resort" &&
                  state.mergeMid !== null &&
                  state.mergeMid !== undefined &&
                  inMergeWindow &&
                  idx > state.mergeMid;
                return (
                  <div
                    key={`out-${idx}-${val}`}
                    className="flex flex-col items-center gap-0.5"
                  >
                    {state.strategy === "binary_insert_shift" && (
                      <span
                        className={`h-3 font-mono text-[9px] font-bold tabular-nums ${
                          isInsertedSlot ? "text-[#29464F]" : "text-transparent select-none"
                        }`}
                        aria-hidden={!isInsertedSlot}
                      >
                        ▼ pos={idx}
                      </span>
                    )}
                    <div
                      className={`min-w-[42px] rounded-lg border px-2 py-1.5 text-center font-mono text-xs font-bold tabular-nums transition-colors ${
                        isInsertedSlot
                          ? "border-[#4D707A] bg-[#EAF0F2] text-[#29464F] shadow-sm"
                          : isSplitLeft
                            ? "border-[#4D707A] bg-[#EAF0F2] text-[#29464F]"
                            : isSplitRight
                              ? "border-[#6F5891] bg-[#F0ECF6] text-[#463464]"
                              : isShifted
                                ? "border-[#C07D28] bg-[#F9F0E1] text-[#78490E]"
                                : "border-[#B7D7CD] bg-white text-[#1F5143]"
                      } ${inMergeWindow ? "opacity-100" : "opacity-40"}`}
                    >
                      {val}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>
    </div>
  );
}

export function Task14Arena() {
  const task = getTaskCatalog(1, "1-4")!;
  const { data: benchmarks } = useBenchmarkData();

  const [presetId, setPresetId] = useState<PresetId | "custom">("micro_m1");
  const [master, setMaster] = useState<number[]>(PRESETS.micro_m1.master);
  const [batch, setBatch] = useState<number[]>(PRESETS.micro_m1.batch);
  const [masterText, setMasterText] = useState("10, 22, 35, 48, 60, 74");
  const [batchText, setBatchText] = useState("5, 40");
  const [customError, setCustomError] = useState<string | null>(null);

  const [primaryAlg, setPrimaryAlg] = useState<Task14Algorithm>("two_pointer");
  const [vsMode, setVsMode] = useState(true);
  const [secondaryAlg, setSecondaryAlg] = useState<Task14Algorithm>("binary_insert_shift");

  const primaryRun = useMemo(
    () => generateTask14Trace(master, batch, primaryAlg),
    [master, batch, primaryAlg]
  );
  const secondaryRun = useMemo(
    () => (vsMode ? generateTask14Trace(master, batch, secondaryAlg) : null),
    [vsMode, master, batch, secondaryAlg]
  );

  const playback = useTimeTravel(primaryRun, secondaryRun);

  const handleSelectPreset = (id: PresetId) => {
    setPresetId(id);
    setMaster(PRESETS[id].master);
    setBatch(PRESETS[id].batch);
    setCustomError(null);
    playback.reset();
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedM = parseSortedList(masterText);
    const parsedB = parseSortedList(batchText);
    if (!parsedM || !parsedB) {
      setCustomError("Provide 1..12 valid comma-separated numbers for Master and Batch.");
      return;
    }
    setCustomError(null);
    setPresetId("custom");
    setMaster(parsedM);
    setBatch(parsedB);
    playback.reset();
  };

  const regimes = benchmarks?.case_1.task_1_4.regimes ?? [];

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
          id="task14-master"
          name="masterList"
          ariaLabel="Master sorted list"
          prefixLabel="Master"
          value={masterText}
          onChange={setMasterText}
          widthClass="w-32 sm:w-36"
        />
        <InputCapsule.Divider />
        <InputCapsule.Field
          id="task14-batch"
          name="batchList"
          ariaLabel="Incoming batch list"
          prefixLabel="Batch"
          value={batchText}
          onChange={setBatchText}
          widthClass="w-20"
        />
        <InputCapsule.Submit>Load</InputCapsule.Submit>
      </InputCapsule.Form>
    </div>
  );

  const proofExtra =
    regimes.length > 0 ? (
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <p className="mb-2 text-xs font-semibold text-[#1C2024]">
          Measured Regimes (n = {benchmarks?.case_1.task_1_4.master_size_n.toLocaleString()})
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-[11px] tabular-nums">
            <thead>
              <tr className="border-b border-[#E4E1D8] text-[#5A626A]">
                <th className="py-1.5 pr-2">Regime</th>
                <th className="py-1.5 pr-2">Strategy</th>
                <th className="py-1.5 pr-2 text-right">Comps</th>
                <th className="py-1.5 pr-2 text-right">Shifts</th>
                <th className="py-1.5 text-right">ms</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE5]">
              {regimes.map((r, i) => (
                <tr key={i} className="text-[#1C2024]">
                  <td className="py-1 pr-2 font-medium text-[#1F5143]">{r.regime}</td>
                  <td className="py-1 pr-2">{r.strategy}</td>
                  <td className="py-1 pr-2 text-right">{r.comparisons.toLocaleString()}</td>
                  <td className="py-1 pr-2 text-right text-[#78490E]">
                    {r.shifts.toLocaleString()}
                  </td>
                  <td className="py-1 text-right">{r.elapsed_ms.toFixed(3)}</td>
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
          setPrimaryAlg(id as Task14Algorithm);
          playback.reset();
        },
        vsMode,
        onToggleVsMode: () => {
          setVsMode((v) => !v);
          playback.reset();
        },
        secondaryAlg,
        onChangeSecondaryAlg: (id) => {
          setSecondaryAlg(id as Task14Algorithm);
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
        renderStage={({ frame }) => <RunwayMergeStage state={frame.state as Task14State} />}
      />
      <Arena.TimeTravelConsole />
    </Arena.Provider>
  );
}
