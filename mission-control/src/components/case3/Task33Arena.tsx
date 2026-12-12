"use client";

import { useMemo, useState } from "react";
import { GitBranch, TrendingUp } from "lucide-react";
import { Arena, type AlgorithmOption } from "@/components/arena/ArenaShell";
import { BarComparisonChart } from "@/components/charts/MiniSvgChart";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { getTaskCatalog } from "@/data/catalog";
import {
  generateTask33Trace,
  type Task33Algorithm,
  type Task33State,
} from "@/engine/case3/task3_3";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";
import { useTimeTravel } from "@/hooks/useTimeTravel";

const ALGORITHMS: AlgorithmOption[] = [
  { id: "naive_recursion", label: "Naive Recursion O(φ^n)" },
  { id: "iterative_dp", label: "Iterative Bottom-Up DP O(n)" },
];

function WaypointHopsStage({ state }: { state: Task33State }) {
  const showTree = state.treeNodes.length > 0;
  const maxDepth = Math.max(1, ...state.treeNodes.map((t) => t.depth));
  const svgW = 540;
  const svgH = Math.max(190, (maxDepth + 1) * 44 + 24);
  const nodeMap = new Map(state.treeNodes.map((node) => [node.id, node]));

  const repeatTags = Object.entries(state.subproblemCounts)
    .filter(([, count]) => count > 1)
    .sort((a, b) => Number(b[0]) - Number(a[0]));

  return (
    <div className="flex flex-col gap-3">
      {/* Canyon Altitude Climb Meter */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-2 text-xs font-mono tabular-nums">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#463464]">
          <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
          Height: {state.canyonAltitude} / {state.n}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {repeatTags.map(([arg, cnt]) => (
            <span
              key={arg}
              className="rounded border border-[#E5C79B] bg-[#F9F0E1] px-1.5 py-0.5 text-[10px] font-medium text-[#78490E]"
            >
              R({arg}) ×{cnt}
            </span>
          ))}
        </div>
      </div>

      {showTree ? (
        <div className="overflow-x-auto rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-[#5A626A]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#463464]">
              <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
              Call Tree ({state.treeNodes.length} calls)
            </span>
            <span>Ochre = repeated call</span>
          </div>

          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="h-auto min-w-[440px] w-full select-none"
            role="img"
            aria-label={`Recursion call tree for n=${state.n}`}
          >
            {/* Edges */}
            {state.treeNodes.map((node) => {
              if (!node.parentId) return null;
              const parent = nodeMap.get(node.parentId);
              if (!parent) return null;
              return (
                <line
                  key={`e-${node.id}`}
                  x1={parent.xFrac * svgW}
                  y1={24 + parent.depth * 42}
                  x2={node.xFrac * svgW}
                  y2={24 + node.depth * 42}
                  stroke={node.isDuplicateSubproblem ? "#C07D28" : "#CFCBBE"}
                  strokeOpacity={node.isDuplicateSubproblem ? 0.75 : 0.9}
                  strokeWidth="1.4"
                />
              );
            })}

            {/* Nodes */}
            {state.treeNodes.map((node) => {
              const cx = node.xFrac * svgW;
              const cy = 24 + node.depth * 42;
              const isCurrent = state.activeCallId === node.id;
              const fill = isCurrent
                ? "#F0ECF6"
                : node.isDuplicateSubproblem
                  ? "#F9F0E1"
                  : node.status === "resolved"
                    ? "#E7F2EE"
                    : "#FFFFFF";
              const stroke = isCurrent
                ? "#6F5891"
                : node.isDuplicateSubproblem
                  ? "#C07D28"
                  : node.status === "resolved"
                    ? "#3A7D6B"
                    : "#CFCBBE";
              const textFill = isCurrent
                ? "#463464"
                : node.isDuplicateSubproblem
                  ? "#78490E"
                  : node.status === "resolved"
                    ? "#1F5143"
                    : "#1C2024";

              return (
                <g key={node.id}>
                  <circle cx={cx} cy={cy} r="14" fill={fill} stroke={stroke} strokeWidth="1.6" />
                  <text
                    x={cx}
                    y={cy + 3.5}
                    textAnchor="middle"
                    fill={textFill}
                    className="font-mono text-[9.5px] font-bold"
                  >
                    R({node.argN})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        /* Iterative DP Bottom-Up Ribbon */
        <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] font-semibold text-[#1F5143]">
            <span>Iterative O(n) DP Array</span>
            <span>R({state.n}) = {state.result ?? "-"}</span>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {state.dpTable.slice(1).map((val, i) => {
              const k = i + 1;
              const isActive = state.activeDpIndex === k;
              return (
                <div
                  key={k}
                  className={`rounded-lg border p-2 text-center font-mono tabular-nums transition-colors ${
                    isActive
                      ? "border-[#6F5891] bg-[#F0ECF6] text-[#463464]"
                      : val !== null
                        ? "border-[#B7D7CD] bg-[#E7F2EE] text-[#1F5143]"
                        : "border-[#DEDAD0] bg-white text-[#636B73]"
                  }`}
                >
                  <div className="text-[10px] opacity-80">dp[{k}]</div>
                  <div className="mt-0.5 text-sm font-bold">{val ?? "-"}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function Task33Arena() {
  const task = getTaskCatalog(3, "3-3")!;
  const { data: benchmarks } = useBenchmarkData();

  const [heightN, setHeightN] = useState<number>(6);
  const [primaryAlg, setPrimaryAlg] = useState<Task33Algorithm>("naive_recursion");
  const [vsMode, setVsMode] = useState(false);
  const [secondaryAlg, setSecondaryAlg] = useState<Task33Algorithm>("iterative_dp");

  const primaryRun = useMemo(
    () => generateTask33Trace(heightN, primaryAlg),
    [heightN, primaryAlg]
  );
  const secondaryRun = useMemo(
    () => (vsMode ? generateTask33Trace(heightN, secondaryAlg) : null),
    [vsMode, heightN, secondaryAlg]
  );

  const playback = useTimeTravel(primaryRun, secondaryRun);
  const benchRows = benchmarks?.case_3.task_3_3.benchmarks ?? [];

  const presetsBar = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono text-[11px] text-[#5A626A]">Canyon Levels n:</span>
      <SegmentedControl
        layoutId="t33-levels"
        ariaLabel="Canyon Levels n"
        size="sm"
        value={String(heightN)}
        onChange={(v) => {
          setHeightN(Number(v));
          playback.reset();
        }}
        items={[4, 5, 6].map((nVal) => ({
          id: String(nVal),
          label: `n = ${nVal}${nVal === 6 ? " (Tree: 15 calls)" : ""}`,
        }))}
      />
    </div>
  );

  const proofExtra =
    benchRows.length > 0 ? (
      <div className="space-y-3">
        <BarComparisonChart
          title="Log10 Operation Order: Naive Calls vs DP Additions"
          subtitle="n = 40: 10^8.31 Naive calls (204.7M, 12.52s) vs 10^1.58 DP ops (38 ops, 0.0084ms)"
          yLabel="log10(ops)"
          primaryLabel="log10 Naive"
          secondaryLabel="log10 DP"
          primaryColor="#BE5450"
          secondaryColor="#3A7D6B"
          height={165}
          yFormatter={(v) => `10^${v.toFixed(1)}`}
          bars={benchRows.map((r) => ({
            label: `n=${r.n}`,
            value: Number(Math.log10(Math.max(1, r.naive_calls)).toFixed(2)),
            secondaryValue: Number(Math.log10(Math.max(1, r.dp_ops)).toFixed(2)),
            tag: `${r.naive_calls >= 1e6 ? `${(r.naive_calls / 1e6).toFixed(1)}M` : r.naive_calls}`,
          }))}
        />

        <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
          <table className="w-full text-left font-mono text-[10.5px] tabular-nums">
            <thead>
              <tr className="border-b border-[#E4E1D8] text-[#5A626A]">
                <th className="py-1 pr-2">n</th>
                <th className="py-1 pr-2 text-right">Naive Calls</th>
                <th className="py-1 pr-2 text-right">Naive ms</th>
                <th className="py-1 text-right">DP ms</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE5]">
              {benchRows.map((r) => (
                <tr key={r.n} className="text-[#1C2024]">
                  <td className="py-1 pr-2 font-medium text-[#463464]">{r.n}</td>
                  <td className="py-1 pr-2 text-right">{r.naive_calls.toLocaleString()}</td>
                  <td className="py-1 pr-2 text-right text-[#7C2D2A]">{r.naive_ms.toFixed(2)}</td>
                  <td className="py-1 text-right text-[#1F5143]">{r.dp_ms.toFixed(4)}</td>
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
          setPrimaryAlg(id as Task33Algorithm);
          playback.reset();
        },
        vsMode,
        onToggleVsMode: () => {
          setVsMode((v) => !v);
          playback.reset();
        },
        secondaryAlg,
        onChangeSecondaryAlg: (id) => {
          setSecondaryAlg(id as Task33Algorithm);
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
          labels: { workOps: "DP Additions" },
        },
        presetsBar,
        proofExtra,
      }}
    >
      <Arena.TopBar />
      <Arena.Workspace
        renderStage={({ frame }) => <WaypointHopsStage state={frame.state as Task33State} />}
      />
      <Arena.TimeTravelConsole />
    </Arena.Provider>
  );
}
