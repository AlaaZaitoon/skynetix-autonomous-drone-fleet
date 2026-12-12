"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Wrench } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { ReactorCoreVisual } from "@/components/case4/ReactorCoreVisual";
import { PresetChip } from "@/components/ui/PresetToolbar";
import { CASE_PALETTE, getTaskCatalog } from "@/data/catalog";
import {
  generateFragmentTrace,
  type Case4State,
  type FragmentId,
} from "@/engine/case4/task4_1_4_3";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

type ScenarioId = "f7_n1" | "f8_n0" | "f8_n2" | "f5_neg1";

const SCENARIOS: Record<ScenarioId, { label: string; fid: FragmentId; n: number }> = {
  f7_n1: { label: "Trap F7 (n=1 -> 1//2=0)", fid: "F7", n: 1 },
  f8_n0: { label: "Trap F8 (n=0 Base Skip)", fid: "F8", n: 0 },
  f8_n2: { label: "Trap F8 (n=2 -> k(0))", fid: "F8", n: 2 },
  f5_neg1: { label: "Harden F5 (n=-1 Negative)", fid: "F5", n: -1 },
};

const ALGORITHMS: AlgorithmOption[] = [
  { id: "original", label: "Original Defective Source" },
  { id: "patched", label: "Task 4.2 Patched Code" },
];

export function Task42Arena() {
  const task = getTaskCatalog(4, "4-2")!;
  const { data: benchmarks } = useBenchmarkData();

  const [scenario, setScenario] = useState<ScenarioId>("f7_n1");
  const [primaryAlg, setPrimaryAlg] = useState<"original" | "patched">("original");
  const [vsMode, setVsMode] = useState(false);
  const [secondaryAlg, setSecondaryAlg] = useState<"original" | "patched">("patched");

  const active = SCENARIOS[scenario];
  const primaryRun = useMemo(
    () => generateFragmentTrace(active.fid, active.n, primaryAlg),
    [active, primaryAlg]
  );
  const secondaryRun = useMemo(
    () => (vsMode ? generateFragmentTrace(active.fid, active.n, secondaryAlg) : null),
    [vsMode, active, secondaryAlg]
  );

  const playback = useTimeTravel(primaryRun, secondaryRun);
  const t42 = benchmarks?.case_4.task_4_2;

  const pal = CASE_PALETTE[4];

  const presetsBar = (
    <div className="flex flex-wrap items-center gap-2">
      {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => (
        <PresetChip
          key={id}
          active={scenario === id}
          accentHex={pal.accent}
          softBgHex={pal.softBg}
          borderHex={pal.border}
          inkHex={pal.ink}
          onClick={() => {
            setScenario(id);
            playback.reset();
          }}
        >
          {SCENARIOS[id].label}
        </PresetChip>
      ))}

      <button
        type="button"
        onClick={() => {
          const nextPrimary = primaryAlg === "original" ? "patched" : "original";
          setPrimaryAlg(nextPrimary);
          if (vsMode) {
            setSecondaryAlg(nextPrimary === "patched" ? "original" : "patched");
          }
          playback.reset();
        }}
        className={`ml-auto inline-flex min-h-8 items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-bold touch-manipulation transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B] ${
          primaryAlg === "patched"
            ? "border-[#B7D7CD] bg-[#E7F2EE] text-[#1F5143] hover:bg-[#D8EAE3]"
            : "border-[#E5C79B] bg-[#F9F0E1] text-[#78490E] hover:bg-[#F3E4CA]"
        }`}
      >
        {primaryAlg === "patched" ? (
          <>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Revert to Buggy Code
          </>
        ) : (
          <>
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
            Apply Task 4.2 Patch
          </>
        )}
      </button>
    </div>
  );

  const proofExtra = t42 ? (
    <div className="space-y-2.5">
      {t42.defect_report.map((rep) => (
        <div
          key={rep.fragment}
          className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3 text-[11px]"
        >
          <div className="flex items-center justify-between font-mono font-bold">
            <span className="text-[#7C2D2A]">{rep.fragment}</span>
            <span className="text-[#1F5143]">{rep.revised_complexity}</span>
          </div>
          <p className="mt-1 text-[#1C2024]">{rep.bug_explanation}</p>
          <p className="mt-1 font-mono text-[10px] text-[#78490E]">
            Min Fail: {rep.minimal_failing_input}
          </p>
        </div>
      ))}
    </div>
  ) : null;

  return (
    <Arena.Provider
      value={{
        task,
        algorithms: ALGORITHMS,
        primaryAlg,
        onChangePrimaryAlg: (id) => {
          setPrimaryAlg(id as "original" | "patched");
          playback.reset();
        },
        vsMode,
        onToggleVsMode: () => {
          setVsMode((v) => !v);
          playback.reset();
        },
        secondaryAlg,
        onChangeSecondaryAlg: (id) => {
          setSecondaryAlg(id as "original" | "patched");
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
          labels: { workOps: "Loop Ops" },
        },
        presetsBar,
        proofExtra,
      }}
    >
      <Arena.TopBar />
      <Arena.Workspace
        renderStage={({ frame }) => <ReactorCoreVisual state={frame.state as Case4State} />}
      />
      <Arena.TimeTravelConsole />
    </Arena.Provider>
  );
}
