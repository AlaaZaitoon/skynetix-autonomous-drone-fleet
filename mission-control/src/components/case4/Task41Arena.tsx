"use client";

import { useMemo, useState } from "react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { ReactorCoreVisual } from "@/components/case4/ReactorCoreVisual";
import { PresetChip } from "@/components/ui/PresetToolbar";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { CASE_PALETTE, getTaskCatalog } from "@/data/catalog";
import {
  FRAGMENT_CATALOG,
  generateFragmentTrace,
  type Case4State,
  type FragmentId,
} from "@/engine/case4/task4_1_4_3";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const FRAGMENT_IDS: FragmentId[] = ["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9"];

const ALGORITHMS: AlgorithmOption[] = FRAGMENT_IDS.map((fid) => ({
  id: fid,
  label: `${fid} — ${FRAGMENT_CATALOG[fid].name}`,
}));

export function Task41Arena() {
  const task = getTaskCatalog(4, "4-1")!;
  const { data: benchmarks } = useBenchmarkData();

  const [primaryAlg, setPrimaryAlg] = useState<FragmentId>("F1");
  const [nVal, setNVal] = useState<number>(8);
  const [vsMode, setVsMode] = useState(false);
  const [secondaryAlg, setSecondaryAlg] = useState<FragmentId>("F2");

  const primaryRun = useMemo(
    () => generateFragmentTrace(primaryAlg, nVal, "original"),
    [primaryAlg, nVal]
  );
  const secondaryRun = useMemo(
    () => (vsMode ? generateFragmentTrace(secondaryAlg, nVal, "original") : null),
    [vsMode, secondaryAlg, nVal]
  );

  const playback = useTimeTravel(primaryRun, secondaryRun);
  const t41 = benchmarks?.case_4.task_4_1;

  const presetsBar = (
    <div className="flex flex-wrap items-center gap-1.5">
      {FRAGMENT_IDS.map((fid) => {
        const chipPal = FRAGMENT_CATALOG[fid].hasDefect ? CASE_PALETTE[4] : CASE_PALETTE[1];
        return (
          <PresetChip
            key={fid}
            active={primaryAlg === fid}
            accentHex={chipPal.accent}
            softBgHex={chipPal.softBg}
            borderHex={chipPal.border}
            inkHex={chipPal.ink}
            onClick={() => {
              setPrimaryAlg(fid);
              playback.reset();
            }}
          >
            <span className="font-mono font-semibold">{fid}</span>
          </PresetChip>
        );
      })}

      <div className="ml-auto flex items-center gap-1.5">
        <span className="font-mono text-[11px] text-[#5A626A]">n:</span>
        <SegmentedControl
          layoutId="t41-n-val"
          ariaLabel="Input size n"
          size="sm"
          value={String(nVal)}
          onChange={(v) => {
            setNVal(Number(v));
            playback.reset();
          }}
          items={[2, 6, 8, 16].map((nv) => ({
            id: String(nv),
            label: <span className="font-mono">{nv}</span>,
          }))}
        />
      </div>
    </div>
  );

  const proofExtra = t41 ? (
    <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
      <p className="mb-2 text-xs font-semibold text-[#1C2024]">
        F1–F9 Audit Table (Python --full Hardware Measurements)
      </p>
      <div className="max-h-[250px] overflow-y-auto">
        <table className="w-full text-left font-mono text-[10.5px] tabular-nums">
          <thead>
            <tr className="border-b border-[#E4E1D8] text-[#5A626A]">
              <th className="py-1 pr-2">Frag</th>
              <th className="py-1 pr-2">Tight Θ</th>
              <th className="py-1 text-right">Audit Result</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE5]">
            {FRAGMENT_IDS.map((fid) => {
              const spec = t41.specs[fid];
              const run = t41.audit_runs[fid];
              return (
                <tr key={fid} className="text-[#1C2024]">
                  <td className="py-1 pr-2 font-bold text-[#463464]">{fid}</td>
                  <td className="py-1 pr-2 text-[#78490E]">{spec?.tight_theta}</td>
                  <td className="py-1 text-right">
                    {run && "status" in run ? (
                      <span className="font-medium text-[#7C2D2A]">
                        {run.status} (n={run.n})
                      </span>
                    ) : run ? (
                      <span className="text-[#1F5143]">
                        ops={run.work_ops.toLocaleString()}, calls={run.recursive_calls.toLocaleString()}
                      </span>
                    ) : null}
                  </td>
                </tr>
              );
            })}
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
          setPrimaryAlg(id as FragmentId);
          playback.reset();
        },
        vsMode,
        onToggleVsMode: () => {
          setVsMode((v) => !v);
          playback.reset();
        },
        secondaryAlg,
        onChangeSecondaryAlg: (id) => {
          setSecondaryAlg(id as FragmentId);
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
          labels: { workOps: "work() Ops" },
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
