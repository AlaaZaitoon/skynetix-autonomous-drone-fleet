"use client";

import { createContext, use, useState } from "react";
import {
  BookOpen,
  Code2,
  GitCompare,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { CASE_PALETTE, type TaskCatalogEntry } from "@/data/catalog";
import type { StepCounters, TraceRun, TraceStep } from "@/engine/types";
import { PLAYBACK_SPEEDS } from "@/hooks/useTimeTravel";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { CustomSlider } from "@/components/ui/CustomSlider";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

export interface AlgorithmOption {
  id: string;
  label: string;
}

export interface CounterConfig {
  showWorkOps?: boolean;
  labels?: Partial<
    Record<"comparisons" | "swaps" | "shifts" | "recursiveCalls" | "workOps", string>
  >;
}

interface ArenaContextValue<TState = unknown> {
  task: TaskCatalogEntry;
  algorithms: AlgorithmOption[];
  primaryAlg: string;
  onChangePrimaryAlg: (id: string) => void;
  vsMode: boolean;
  onToggleVsMode: () => void;
  secondaryAlg: string;
  onChangeSecondaryAlg: (id: string) => void;
  primaryRun: TraceRun<TState>;
  secondaryRun: TraceRun<TState> | null;
  primaryFrame: TraceStep<TState>;
  secondaryFrame: TraceStep<TState> | null;
  primaryFinished: boolean;
  secondaryFinished: boolean;
  stepIndex: number;
  maxSteps: number;
  isPlaying: boolean;
  speed: number;
  onSetSpeed: (s: number) => void;
  onReset: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
  onTogglePlay: () => void;
  onScrub: (idx: number) => void;
  counterConfig?: CounterConfig;
  presetsBar?: React.ReactNode;
  proofExtra?: React.ReactNode;
}

const ArenaContext = createContext<ArenaContextValue | null>(null);

function useArena() {
  const ctx = use(ArenaContext);
  if (!ctx) throw new Error("Arena compound components must live inside Arena.Provider");
  return ctx;
}

function ArenaProvider<TState>({
  value,
  children,
}: {
  value: ArenaContextValue<TState>;
  children: React.ReactNode;
}) {
  return (
    <ArenaContext value={value as ArenaContextValue}>
      <div className="mx-auto flex w-full max-w-[1660px] flex-1 flex-col gap-3 px-3 py-3 sm:gap-4 sm:px-6 sm:py-4 lg:px-8">
        {children}
      </div>
    </ArenaContext>
  );
}

function ArenaTopBar() {
  const {
    task,
    algorithms,
    primaryAlg,
    onChangePrimaryAlg,
    vsMode,
    onToggleVsMode,
    secondaryAlg,
    onChangeSecondaryAlg,
    presetsBar,
  } = useArena();

  const pal = CASE_PALETTE[task.caseId] ?? CASE_PALETTE[1];
  const plumPal = CASE_PALETTE[3];

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span
            style={{
              backgroundColor: pal.softBg,
              borderColor: pal.border,
              color: pal.ink,
            }}
            className="rounded-lg border px-2.5 py-1 font-[family-name:var(--font-mono)] text-xs font-semibold"
          >
            {task.code}
          </span>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[#1C2024] text-balance sm:text-xl">
              {task.title}
            </h1>
            <p className="text-xs text-[#5A626A] sm:text-sm">{task.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CustomSelect
            id="primary-alg-select"
            label="Algorithm:"
            value={primaryAlg}
            options={algorithms}
            onChange={onChangePrimaryAlg}
            align="left"
            accentHex={pal.accent}
            softBgHex={pal.softBg}
            borderHex={pal.border}
            inkHex={pal.ink}
          />

          {algorithms.length > 1 && (
            <button
              type="button"
              onClick={onToggleVsMode}
              aria-pressed={vsMode}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold touch-manipulation transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F5891] ${
                vsMode
                  ? "border-[#CCC0E0] bg-[#F0ECF6] text-[#463464]"
                  : "border-[#CFCBBE] bg-white text-[#5A626A] hover:border-[#CCC0E0] hover:text-[#463464]"
              }`}
            >
              <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
              Compare
            </button>
          )}

          {vsMode && (
            <CustomSelect
              id="secondary-alg-select"
              label="With:"
              value={secondaryAlg}
              options={algorithms}
              onChange={onChangeSecondaryAlg}
              align="right"
              accentHex={plumPal.accent}
              softBgHex={plumPal.softBg}
              borderHex={plumPal.border}
              inkHex={plumPal.ink}
            />
          )}
        </div>
      </div>

      {presetsBar && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E4E1D8] bg-[#EFECE5]/80 px-3 py-2">
          {presetsBar}
        </div>
      )}
    </section>
  );
}

type PillTone = "sage" | "ochre" | "fjord" | "plum" | "coral";

const PILL_STYLES: Record<PillTone, { bg: string; border: string; ink: string }> = {
  sage: { bg: "#F2F8F5", border: "#B7D7CD", ink: "#1F5143" },
  ochre: { bg: "#FCF7EE", border: "#E5C79B", ink: "#78490E" },
  fjord: { bg: "#F1F5F7", border: "#BDD0D6", ink: "#29464F" },
  plum: { bg: "#F7F4FB", border: "#CCC0E0", ink: "#463464" },
  coral: { bg: "#FDF5F4", border: "#E6BCBA", ink: "#7C2D2A" },
};

function CounterPill({
  label,
  value,
  tone = "sage",
}: {
  label: string;
  value: number;
  tone?: PillTone;
}) {
  const s = PILL_STYLES[tone];
  return (
    <div
      style={{ backgroundColor: s.bg, borderColor: s.border }}
      className="rounded-xl border px-2.5 py-1.5"
    >
      <div className="text-[10px] font-medium text-[#5A626A]">{label}</div>
      <div
        style={{ color: s.ink }}
        className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums"
      >
        {value.toLocaleString()}
      </div>
    </div>
  );
}

function CounterRow({
  counters,
  config,
}: {
  counters: StepCounters;
  config?: CounterConfig;
}) {
  const lbl = config?.labels;
  return (
    <div
      className={`grid gap-1.5 ${
        config?.showWorkOps ? "grid-cols-2 sm:grid-cols-5" : "grid-cols-2 sm:grid-cols-4"
      }`}
    >
      <CounterPill label={lbl?.comparisons ?? "Comparisons"} value={counters.comparisons} tone="sage" />
      <CounterPill label={lbl?.swaps ?? "Swaps"} value={counters.swaps} tone="ochre" />
      <CounterPill label={lbl?.shifts ?? "Shifts"} value={counters.shifts} tone="fjord" />
      <CounterPill label={lbl?.recursiveCalls ?? "Calls"} value={counters.recursiveCalls} tone="plum" />
      {config?.showWorkOps && (
        <CounterPill label={lbl?.workOps ?? "Work Ops"} value={counters.workOps} tone="coral" />
      )}
    </div>
  );
}

function ArenaTelemetryDock() {
  const {
    task,
    primaryRun,
    primaryFrame,
    vsMode,
    secondaryRun,
    secondaryFrame,
    counterConfig,
    proofExtra,
  } = useArena();
  const [tab, setTab] = useState<"code" | "proof">("code");
  const pal = CASE_PALETTE[task.caseId] ?? CASE_PALETTE[1];

  return (
    <aside className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E4E1D8] bg-white p-4 shadow-[0_1px_2px_rgba(28,32,36,0.04)]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE5] pb-3">
          <SegmentedControl
            layoutId="arena-dock-tab"
            ariaLabel="Inspector panel view"
            value={tab}
            onChange={(val) => setTab(val)}
            items={[
              {
                id: "code",
                label: (
                  <>
                    <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Code
                  </>
                ),
              },
              {
                id: "proof",
                label: (
                  <>
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Notes &amp; Charts
                  </>
                ),
              },
            ]}
          />
          <span
            style={{
              backgroundColor: pal.softBg,
              color: pal.ink,
            }}
            className="rounded-md px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-semibold"
          >
            {primaryRun.complexityLabel}
          </span>
        </div>

        {tab === "code" ? (
          <div className="mt-3 flex flex-col gap-3">
            <CounterRow counters={primaryFrame.counters} config={counterConfig} />

            {vsMode && secondaryRun && secondaryFrame && (
              <div className="rounded-xl border border-[#CCC0E0] bg-[#F7F4FB] px-3 py-2">
                <div className="flex items-center justify-between text-[11px] font-medium text-[#463464]">
                  <span>With: {secondaryRun.algorithmName}</span>
                  <span className="font-[family-name:var(--font-mono)] tabular-nums">
                    C:{secondaryFrame.counters.comparisons} S:{secondaryFrame.counters.swaps} Sh:
                    {secondaryFrame.counters.shifts}
                    {counterConfig?.showWorkOps ? ` W:${secondaryFrame.counters.workOps}` : ""}
                  </span>
                </div>
              </div>
            )}

            <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
              <div className="mb-2 flex items-center justify-between text-[11px] text-[#5A626A]">
                <span className="font-medium">{primaryRun.algorithmName}</span>
                <span className="font-[family-name:var(--font-mono)]">
                  Line {primaryFrame.activeLine}
                </span>
              </div>
              <pre
                translate="no"
                className="overflow-x-auto font-[family-name:var(--font-mono)] text-xs leading-6"
              >
                {primaryRun.codeLines.map((line, i) => {
                  const lineNo = i + 1;
                  const active = primaryFrame.activeLine === lineNo;
                  return (
                    <div
                      key={lineNo}
                      className={`flex items-center gap-2 rounded px-1.5 ${
                        active
                          ? "border-l-2 border-[#C07D28] bg-[#F9F0E1] font-medium text-[#1C2024]"
                          : "text-[#5A626A]"
                      }`}
                    >
                      <span className="w-4 select-none text-right text-[10px] text-[#636B73] tabular-nums">
                        {lineNo}
                      </span>
                      <span>{line}</span>
                    </div>
                  );
                })}
              </pre>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-3 text-xs">
            <div className="rounded-xl border border-[#B7D7CD] bg-[#F2F8F5] p-3">
              <div className="font-semibold text-[#1F5143]">Formula &amp; Complexity</div>
              <p className="mt-1 font-[family-name:var(--font-mono)] text-[11px] text-[#1C2024]">
                {task.mathProof.recurrenceOrFormula}
              </p>
              <p className="mt-2 text-[#5A626A]">{task.mathProof.complexitySummary}</p>
            </div>

            <div className="rounded-xl border border-[#E5C79B] bg-[#FCF7EE] p-3">
              <div className="font-semibold text-[#78490E]">Takeaway</div>
              <p className="mt-1 text-[#1C2024]">{task.mathProof.masterTheoremNote}</p>
              <p className="mt-2 text-[#5A626A]">{task.mathProof.defenseTakeaway}</p>
            </div>

            {proofExtra}
          </div>
        )}
      </div>
    </aside>
  );
}

function ArenaStageFooter() {
  const {
    task,
    primaryFrame,
    stepIndex,
    maxSteps,
    isPlaying,
    speed,
    onSetSpeed,
    onReset,
    onStepBack,
    onStepForward,
    onTogglePlay,
    onScrub,
  } = useArena();

  const pal = CASE_PALETTE[task.caseId] ?? CASE_PALETTE[1];

  return (
    <div className="flex flex-col gap-3 border-t border-[#E4E1D8] bg-[#FAF9F5] px-4 py-3">
      {/* Integrated Live Narrator Line */}
      <div
        aria-live="polite"
        className="flex items-start gap-2 text-xs leading-relaxed text-[#1C2024]"
      >
        <span
          style={{
            backgroundColor: pal.softBg,
            color: pal.ink,
          }}
          className="mt-0.5 shrink-0 rounded-md px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10.5px] font-semibold tabular-nums"
        >
          Step {primaryFrame.stepIndex}
        </span>
        <span className="pt-0.5 text-[13px] text-[#1C2024]">{primaryFrame.narrator}</span>
      </div>

      {/* Unified Playback Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onReset}
            aria-label="Reset timeline to step 0"
            className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg border border-[#CFCBBE] bg-white p-1.5 text-[#5A626A] touch-manipulation transition-colors hover:bg-[#EFECE5] hover:text-[#1C2024] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onStepBack}
            disabled={stepIndex <= 0}
            aria-label="Step backward"
            className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg border border-[#CFCBBE] bg-white p-1.5 text-[#5A626A] touch-manipulation transition-colors hover:bg-[#EFECE5] hover:text-[#1C2024] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
          >
            <SkipBack className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause playback" : "Play simulation"}
            style={{ backgroundColor: pal.accent, color: "#FFFFFF" }}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold touch-manipulation transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" /> Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" /> Play
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onStepForward}
            disabled={stepIndex >= maxSteps - 1}
            aria-label="Step forward"
            className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg border border-[#CFCBBE] bg-white p-1.5 text-[#5A626A] touch-manipulation transition-colors hover:bg-[#EFECE5] hover:text-[#1C2024] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
          >
            <SkipForward className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex w-full min-w-0 flex-1 items-center gap-3 sm:min-w-[200px]">
          <CustomSlider
            id="timeline-scrubber"
            ariaLabel="Execution step timeline"
            min={0}
            max={Math.max(0, maxSteps - 1)}
            step={1}
            value={stepIndex}
            onChange={onScrub}
            accentHex={pal.accent}
            className="w-full"
          />
          <span className="shrink-0 font-[family-name:var(--font-mono)] text-xs text-[#5A626A] tabular-nums">
            {stepIndex} / {Math.max(0, maxSteps - 1)}
          </span>
        </div>

        <SegmentedControl
          layoutId="arena-speed"
          ariaLabel="Playback speed"
          size="sm"
          value={String(speed)}
          onChange={(val) => onSetSpeed(Number(val))}
          items={PLAYBACK_SPEEDS.map((s) => ({
            id: String(s),
            label: `${s}x`,
          }))}
        />
      </div>
    </div>
  );
}

function ArenaTimeTravelConsole() {
  return null;
}

function ArenaWorkspace({
  renderStage,
}: {
  renderStage: (args: {
    variant: "primary" | "secondary";
    run: TraceRun<unknown>;
    frame: TraceStep<unknown>;
    finished: boolean;
  }) => React.ReactNode;
}) {
  const {
    primaryRun,
    primaryFrame,
    primaryFinished,
    vsMode,
    secondaryRun,
    secondaryFrame,
    secondaryFinished,
  } = useArena();

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
      <section className="flex flex-col overflow-hidden rounded-2xl border border-[#E4E1D8] bg-white shadow-[0_1px_2px_rgba(28,32,36,0.04)] lg:col-span-8">
        <div className="p-4 sm:p-5">
          {vsMode && secondaryRun && secondaryFrame ? (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <div className="flex flex-col gap-2.5 rounded-xl border border-[#B7D7CD] bg-[#FAF9F5] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1F5143]">
                    {primaryRun.algorithmName}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-semibold ${
                      primaryFinished
                        ? "bg-[#E7F2EE] text-[#1F5143]"
                        : "bg-[#EAF0F2] text-[#29464F]"
                    }`}
                  >
                    {primaryFinished ? "Done" : `Step ${primaryFrame.stepIndex}`}
                  </span>
                </div>
                {renderStage({
                  variant: "primary",
                  run: primaryRun,
                  frame: primaryFrame,
                  finished: primaryFinished,
                })}
              </div>

              <div className="flex flex-col gap-2.5 rounded-xl border border-[#CCC0E0] bg-[#FAF9F5] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#463464]">
                    {secondaryRun.algorithmName}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-semibold ${
                      secondaryFinished
                        ? "bg-[#E7F2EE] text-[#1F5143]"
                        : "bg-[#F0ECF6] text-[#463464]"
                    }`}
                  >
                    {secondaryFinished ? "Done" : `Step ${secondaryFrame.stepIndex}`}
                  </span>
                </div>
                {renderStage({
                  variant: "secondary",
                  run: secondaryRun,
                  frame: secondaryFrame,
                  finished: secondaryFinished,
                })}
              </div>
            </div>
          ) : (
            renderStage({
              variant: "primary",
              run: primaryRun,
              frame: primaryFrame,
              finished: primaryFinished,
            })
          )}
        </div>

        <ArenaStageFooter />
      </section>

      <div className="lg:col-span-4">
        <ArenaTelemetryDock />
      </div>
    </div>
  );
}

export const Arena = {
  Provider: ArenaProvider,
  TopBar: ArenaTopBar,
  Workspace: ArenaWorkspace,
  TimeTravelConsole: ArenaTimeTravelConsole,
};
