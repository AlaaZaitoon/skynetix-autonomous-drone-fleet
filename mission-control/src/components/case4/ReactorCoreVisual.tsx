"use client";

import { motion } from "motion/react";
import { AlertOctagon, Cpu, Grid3X3, ShieldCheck, Zap } from "lucide-react";
import type { Case4State } from "@/engine/case4/task4_1_4_3";

export function ReactorCoreVisual({ state }: { state: Case4State }) {
  const isFault = state.reactorStatus === "infinite_loop";
  const isOpt = state.reactorStatus === "optimized";
  const isWarn = state.reactorStatus === "warning";

  const dialAccent = isFault
    ? "#BE5450"
    : isOpt
      ? "#3A7D6B"
      : isWarn
        ? "#C07D28"
        : "#4D707A";

  const dialBg = isFault
    ? "#FDF5F4"
    : isOpt
      ? "#F2F8F5"
      : isWarn
        ? "#FCF7EE"
        : "#F1F5F7";

  const arcDash = isFault ? "280 340" : isOpt ? "301 340" : isWarn ? "210 340" : "250 340";

  const statusBadge = isFault
    ? "Infinite Loop"
    : state.stepCapReached && isWarn
      ? state.fragmentId === "F5"
        ? "Capped at n=7"
        : state.fragmentId === "F8"
          ? "Capped at n=10"
          : "Capped"
      : isOpt
        ? "Optimized"
        : isWarn
          ? "Warning"
          : "OK";

  return (
    <div className="flex flex-col gap-3">
      {/* Top Diagnostic Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-2 text-xs font-mono tabular-nums">
        <span className="font-semibold text-[#1C2024]">
          {state.fragmentId} | {state.tightTheta}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10.5px] font-bold ${
            isFault
              ? "border-[#E6BCBA] bg-[#FAECEB] text-[#7C2D2A]"
              : isOpt
                ? "border-[#B7D7CD] bg-[#E7F2EE] text-[#1F5143]"
                : isWarn
                  ? "border-[#E5C79B] bg-[#F9F0E1] text-[#78490E]"
                  : "border-[#BDD0D6] bg-[#EAF0F2] text-[#29464F]"
          }`}
        >
          {isFault ? (
            <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
          ) : isOpt ? (
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {statusBadge}
        </span>
      </div>

      {/* Execution State Inspector */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-4 sm:grid-cols-[175px_minmax(0,1fr)]">
        {/* Status Precision Ring Gauge */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#DEDAD0] bg-white p-4">
          <motion.div
            animate={isFault ? { scale: [1, 1.03, 1] } : { scale: 1 }}
            transition={{ repeat: isFault ? Infinity : 0, duration: 0.9 }}
            className="relative flex h-32 w-32 items-center justify-center"
          >
            <svg
              width="128"
              height="128"
              viewBox="0 0 128 128"
              aria-hidden="true"
              className="absolute inset-0"
            >
              <circle cx="64" cy="64" r="46" fill={dialBg} />
              {Array.from({ length: 36 }).map((_, idx) => {
                const deg = idx * 10;
                const major = idx % 3 === 0;
                return (
                  <line
                    key={idx}
                    x1="64"
                    y1={major ? 5 : 8}
                    x2="64"
                    y2={12}
                    stroke={major ? "#9CA3AA" : "#D4D0C5"}
                    strokeWidth={major ? 1.4 : 1}
                    transform={`rotate(${deg} 64 64)`}
                  />
                );
              })}
              <circle
                cx="64"
                cy="64"
                r="48"
                fill="none"
                stroke="#E8E5DC"
                strokeWidth="5"
              />
              <circle
                cx="64"
                cy="64"
                r="48"
                fill="none"
                stroke={dialAccent}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={arcDash}
                transform="rotate(-90 64 64)"
              />
            </svg>
            <div className="relative z-10 flex flex-col items-center justify-center text-center font-mono">
              <span className="text-lg font-bold text-[#1C2024]">{state.fragmentId}</span>
              <span className="text-[10px] text-[#5A626A] tabular-nums">n = {state.n}</span>
              {state.returnValue !== null && (
                <span className="mt-0.5 text-[10px] font-semibold text-[#1F5143] tabular-nums">
                  ret={state.returnValue.toLocaleString()}
                </span>
              )}
            </div>
          </motion.div>
        </div>

        {/* Live Variables, Call Stack & 2x2 Matrix Power */}
        <div className="flex flex-col justify-between gap-2.5">
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] text-[#5A626A]">
              <Cpu className="h-3.5 w-3.5 text-[#4D707A]" aria-hidden="true" />
              Variables
            </div>
            <div className="flex flex-wrap gap-1.5 font-mono text-[11px] tabular-nums">
              {Object.entries(state.loopVars).map(([k, v]) => (
                <span
                  key={k}
                  className={`rounded border px-2 py-1 ${
                    isFault && k === "j" && v === 0
                      ? "border-[#E6BCBA] bg-[#FAECEB] font-bold text-[#7C2D2A]"
                      : "border-[#DEDAD0] bg-white text-[#1C2024]"
                  }`}
                >
                  {k} = {v.toLocaleString()}
                </span>
              ))}
            </div>
          </div>

          {state.matrixState && (
            <div className="rounded-lg border border-[#B7D7CD] bg-[#F2F8F5] p-2.5">
              <div className="mb-1 flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#1F5143]">
                <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
                2×2 Matrix State
              </div>
              <div className="grid max-w-[210px] grid-cols-2 gap-1 font-mono text-xs text-[#1F5143] tabular-nums">
                <div className="rounded border border-[#B7D7CD] bg-white px-2 py-1 text-center font-semibold">
                  {state.matrixState[0][0].toLocaleString()}
                </div>
                <div className="rounded border border-[#B7D7CD] bg-white px-2 py-1 text-center font-semibold">
                  {state.matrixState[0][1].toLocaleString()}
                </div>
                <div className="rounded border border-[#B7D7CD] bg-white px-2 py-1 text-center font-semibold">
                  {state.matrixState[1][0].toLocaleString()}
                </div>
                <div className="rounded border border-[#B7D7CD] bg-white px-2 py-1 text-center font-semibold">
                  {state.matrixState[1][1].toLocaleString()}
                </div>
              </div>
            </div>
          )}

          {state.callStack.length > 0 && (
            <div className="rounded-lg border border-[#DEDAD0] bg-white p-2">
              <div className="mb-1 font-mono text-[10px] text-[#5A626A]">
                Call Stack ({state.callStack.length} active)
              </div>
              <div className="flex flex-wrap gap-1 font-mono text-[10.5px]">
                {state.callStack.map((frame, i) => (
                  <span
                    key={i}
                    className={`rounded border px-1.5 py-0.5 ${
                      isFault
                        ? "border-[#E6BCBA] bg-[#FAECEB] text-[#7C2D2A]"
                        : "border-[#CCC0E0] bg-[#F0ECF6] text-[#463464]"
                    }`}
                  >
                    {frame}
                  </span>
                ))}
              </div>
            </div>
          )}

          {state.defectReason && (
            <div
              role="alert"
              className="rounded-lg border border-[#E6BCBA] bg-[#FAECEB] px-2.5 py-2 text-xs text-[#7C2D2A]"
            >
              <strong>Note:</strong> {state.defectReason}
            </div>
          )}

          <div className="rounded border border-[#E5C79B] bg-[#FCF7EE] px-2.5 py-1.5 text-[11px] text-[#1C2024]">
            <strong className="text-[#78490E]">Master Theorem:</strong>{" "}
            {state.masterTheoremVerdict}
          </div>
        </div>
      </div>
    </div>
  );
}
