"use client";

import { useMemo, useState } from "react";
import { ShieldAlert, Zap } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { BarComparisonChart } from "@/components/charts/MiniSvgChart";
import { ReactorCoreVisual } from "@/components/case4/ReactorCoreVisual";
import { PresetChip } from "@/components/ui/PresetToolbar";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { CASE_PALETTE, getTaskCatalog } from "@/data/catalog";
import {
  generateFragmentTrace,
  type Case4State,
  type FragmentId,
  type FragmentVariant,
} from "@/engine/case4/task4_1_4_3";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const ALGORITHMS: AlgorithmOption[] = [
  { id: "F5:optimized_o1", label: "F5 Optimized Θ(1)" },
  { id: "F5:patched", label: "F5 Unoptimized Θ(2^n)" },
  { id: "F8:optimized_matrix", label: "F8 Optimized 2×2 Matrix Θ(log n)" },
  { id: "F8:optimized_dp", label: "F8 Optimized Iterative DP Θ(n)" },
  { id: "F8:patched", label: "F8 Unoptimized Recursion Θ(φ^n)" },
];

function parseAlgId(raw: string): { fid: FragmentId; variant: FragmentVariant } {
  const [fid, variant] = raw.split(":");
  return {
    fid: (fid as FragmentId) || "F8",
    variant: (variant as FragmentVariant) || "optimized_matrix",
  };
}

export function Task43Arena() {
  const task = getTaskCatalog(4, "4-3")!;
  const { data: benchmarks } = useBenchmarkData();

  const [nVal, setNVal] = useState<number>(40);
  const [primaryAlg, setPrimaryAlg] = useState<string>("F8:optimized_matrix");
  const [vsMode, setVsMode] = useState(true);
  const [secondaryAlg, setSecondaryAlg] = useState<string>("F8:optimized_dp");

  const primaryParsed = parseAlgId(primaryAlg);
  const secondaryParsed = parseAlgId(secondaryAlg);

  const primaryRun = useMemo(
    () => generateFragmentTrace(primaryParsed.fid, nVal, primaryParsed.variant),
    [primaryParsed.fid, primaryParsed.variant, nVal]
  );
  const secondaryRun = useMemo(
    () =>
      vsMode
        ? generateFragmentTrace(secondaryParsed.fid, nVal, secondaryParsed.variant)
        : null,
    [vsMode, secondaryParsed.fid, secondaryParsed.variant, nVal]
  );

  const playback = useTimeTravel(primaryRun, secondaryRun);
  const t43 = benchmarks?.case_4.task_4_3;
  const f5_40 = t43?.f5_comparison.find((r) => r.n === 40);
  const f8_40 = t43?.f8_comparison.find((r) => r.n === 40);

  const f5Pal = CASE_PALETTE[2];
  const f8Pal = CASE_PALETTE[3];

  const presetsBar = (
    <div className="flex flex-wrap items-center gap-2">
      <PresetChip
        active={primaryAlg === "F5:optimized_o1"}
        accentHex={f5Pal.accent}
        softBgHex={f5Pal.softBg}
        borderHex={f5Pal.border}
        inkHex={f5Pal.ink}
        onClick={() => {
          setPrimaryAlg("F5:optimized_o1");
          setSecondaryAlg("F5:patched");
          setNVal(40);
          playback.reset();
        }}
      >
        <Zap className="h-3 w-3" aria-hidden="true" />
        <span>Collapse F5: Θ(2^n) → Θ(1)</span>
      </PresetChip>

      <PresetChip
        active={primaryAlg.startsWith("F8:optimized")}
        accentHex={f8Pal.accent}
        softBgHex={f8Pal.softBg}
        borderHex={f8Pal.border}
        inkHex={f8Pal.ink}
        onClick={() => {
          setPrimaryAlg("F8:optimized_matrix");
          setSecondaryAlg("F8:optimized_dp");
          setNVal(40);
          playback.reset();
        }}
      >
        <span>Collapse F8: Θ(φ^n) → Matrix O(log n)</span>
      </PresetChip>

      <div className="ml-auto flex items-center gap-1.5">
        <span className="font-mono text-[11px] text-[#5A626A]">Target n:</span>
        <SegmentedControl
          layoutId="t43-target-n"
          ariaLabel="Target n"
          size="sm"
          value={String(nVal)}
          onChange={(v) => {
            setNVal(Number(v));
            playback.reset();
          }}
          items={[10, 20, 30, 40].map((nv) => ({
            id: String(nv),
            label: <span className="font-mono">{nv}</span>,
          }))}
        />
      </div>
    </div>
  );

  const proofExtra = t43 ? (
    <div className="space-y-3">
      {/* n = 40 Summary Card */}
      {f5_40 && f8_40 && (
        <div className="rounded-xl border border-[#E6BCBA] bg-[#FDF5F4] p-3 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-[#7C2D2A]">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Why F5(40) Uses a Timeout + Estimate
          </div>
          <p className="mt-1.5 font-mono text-[10.5px] text-[#1C2024] tabular-nums">
            F5(40): {f5_40.naive_status} (&gt;{f5_40.timeout_cap_sec}s), est{" "}
            <strong className="text-[#7C2D2A]">{f5_40.extrapolated_naive_hours} hrs</strong> (
            {(f5_40.theoretical_calls / 1e12).toFixed(2)}T calls) vs{" "}
            <strong className="text-[#1F5143]">{f5_40.optimized_o1_ms} ms</strong> Θ(1)
          </p>
          <p className="mt-1 font-mono text-[10.5px] text-[#1C2024] tabular-nums">
            F8(40): {f8_40.naive_calls.toLocaleString()} calls (
            <strong className="text-[#7C2D2A]">{(f8_40.naive_ms / 1000).toFixed(2)}s</strong>) vs{" "}
            <strong className="text-[#1F5143]">{f8_40.dp_ms} ms</strong> DP /{" "}
            <strong className="text-[#463464]">{f8_40.matrix_ms} ms</strong> Matrix
          </p>
        </div>
      )}

      {/* F8 Log10 Scale Collapse Chart */}
      <BarComparisonChart
        title="F8 Collapse (log10 Operations): Exponential vs Matrix O(log n)"
        subtitle="At n = 40: 10^8.52 recursive calls (331.2M) vs 10^1.75 matrix ops (56 ops)"
        yLabel="log10(ops)"
        primaryLabel="log10 Naive"
        secondaryLabel="log10 Matrix"
        primaryColor="#BE5450"
        secondaryColor="#3A7D6B"
        height={160}
        yFormatter={(v) => `10^${v.toFixed(1)}`}
        bars={t43.f8_comparison.map((r) => ({
          label: `n=${r.n}`,
          value: Number(Math.log10(Math.max(1, r.naive_calls)).toFixed(2)),
          secondaryValue: Number(Math.log10(Math.max(1, r.matrix_ops)).toFixed(2)),
          tag: `${r.naive_calls >= 1e6 ? `${(r.naive_calls / 1e6).toFixed(0)}M` : r.naive_calls}`,
        }))}
      />

      {/* Full n=10..40 Table */}
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
        <p className="mb-1.5 text-xs font-semibold text-[#1C2024]">
          F5 Benchmark &amp; Extrapolation Table (n = 10..40)
        </p>
        <table className="w-full text-left font-mono text-[10.5px] tabular-nums">
          <thead>
            <tr className="border-b border-[#E4E1D8] text-[#5A626A]">
              <th className="py-1 pr-2">n</th>
              <th className="py-1 pr-2">Naive Status / Est</th>
              <th className="py-1 text-right">Opt O(1)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE5]">
            {t43.f5_comparison.map((row) => (
              <tr key={row.n} className="text-[#1C2024]">
                <td className="py-1 pr-2 font-medium text-[#463464]">n = {row.n}</td>
                <td className="py-1 pr-2">
                  {row.naive_status === "TIMEOUT" ? (
                    <span className="text-[#7C2D2A]">
                      TIMEOUT -&gt;{" "}
                      {row.extrapolated_naive_hours && row.extrapolated_naive_hours >= 1
                        ? `${row.extrapolated_naive_hours} hrs`
                        : `${row.extrapolated_naive_seconds}s`}
                    </span>
                  ) : (
                    <span>{row.naive_ms?.toFixed(2)} ms</span>
                  )}
                </td>
                <td className="py-1 text-right font-medium text-[#1F5143]">{row.optimized_o1_ms} ms</td>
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
          setPrimaryAlg(id);
          playback.reset();
        },
        vsMode,
        onToggleVsMode: () => {
          setVsMode((v) => !v);
          playback.reset();
        },
        secondaryAlg,
        onChangeSecondaryAlg: (id) => {
          setSecondaryAlg(id);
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
          labels: { workOps: "Core Ops" },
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
