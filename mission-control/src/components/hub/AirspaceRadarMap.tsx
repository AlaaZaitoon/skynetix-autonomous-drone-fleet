"use client";

import { ViewTransition, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Cpu, FileText, Radar, ShieldAlert, Wrench } from "lucide-react";
import { SkyNetixLogoMark } from "@/components/brand/SkyNetixLogo";
import { CASE_PALETTE, SKYNETIX_SECTORS, type SectorCatalog } from "@/data/catalog";
import { useBenchmarkData } from "@/hooks/useBenchmarkData";

const SECTOR_COORDS: Record<number, { xPct: number; yPct: number }> = {
  1: { xPct: 20, yPct: 20 },
  2: { xPct: 80, yPct: 20 },
  3: { xPct: 20, yPct: 80 },
  4: { xPct: 80, yPct: 80 },
};

const SECTOR_ICONS: Record<number, typeof Radar> = {
  1: Radar,
  2: Cpu,
  3: Wrench,
  4: ShieldAlert,
};

const DRONE_PALETTE = ["#3A7D6B", "#C07D28", "#6F5891", "#BE5450"] as const;

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function AirspaceRadarMap() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasSizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 600,
    height: 360,
    dpr: 1,
  });
  const { data } = useBenchmarkData();
  const [selectedCase, setSelectedCase] = useState<number>(1);
  const activeSector: SectorCatalog =
    SKYNETIX_SECTORS.find((s) => s.caseId === selectedCase) ?? SKYNETIX_SECTORS[0];
  const activePal = CASE_PALETTE[activeSector.caseId] ?? CASE_PALETTE[1];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId = 0;
    let sweepAngle = -0.65;

    const drones = Array.from({ length: 14 }, (_, i) => ({
      radiusFrac: 0.22 + ((i * 19) % 66) / 100,
      angle: (i * Math.PI * 2) / 14,
      speed: (i % 2 === 0 ? 1 : -1) * (0.002 + (i % 5) * 0.0006),
      color: DRONE_PALETTE[i % DRONE_PALETTE.length],
    }));

    const syncCanvasDimensions = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const pw = Math.max(1, Math.round(rect.width * dpr));
      const ph = Math.max(1, Math.round(rect.height * dpr));
      canvasSizeRef.current = { width: pw, height: ph, dpr };
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
    };

    const drawFrame = () => {
      const { width: w, height: h, dpr } = canvasSizeRef.current;
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.min(cx, cy) * 0.84;
      const sweepHex = (CASE_PALETTE[selectedCase] ?? CASE_PALETTE[1]).accent;

      ctx.clearRect(0, 0, w, h);

      // Architectural concentric rings in calm warm stone
      ctx.strokeStyle = "#DEDAD0";
      ctx.lineWidth = Math.max(1, dpr * 0.9);
      for (const ring of [0.28, 0.54, 0.8, 1.0]) {
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * ring, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 36 outer compass ticks
      ctx.strokeStyle = "#CFCBBE";
      ctx.lineWidth = Math.max(1, dpr * 0.8);
      for (let t = 0; t < 36; t++) {
        const theta = (t * Math.PI * 2) / 36;
        const innerR = t % 3 === 0 ? maxR * 0.94 : maxR * 0.97;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(theta) * innerR, cy + Math.sin(theta) * innerR);
        ctx.lineTo(cx + Math.cos(theta) * maxR, cy + Math.sin(theta) * maxR);
        ctx.stroke();
      }

      // Subtle crosshairs
      ctx.strokeStyle = "#E8E5DC";
      ctx.lineWidth = Math.max(1, dpr * 0.8);
      ctx.beginPath();
      ctx.moveTo(cx - maxR * 1.06, cy);
      ctx.lineTo(cx + maxR * 1.06, cy);
      ctx.moveTo(cx, cy - maxR * 1.06);
      ctx.lineTo(cx, cy + maxR * 1.06);
      ctx.stroke();

      // Dashed flight vectors to the 4 Case stations
      for (const s of SKYNETIX_SECTORS) {
        const coords = SECTOR_COORDS[s.caseId];
        const sx = (coords.xPct / 100) * w;
        const sy = (coords.yPct / 100) * h;
        const sPal = CASE_PALETTE[s.caseId];
        ctx.strokeStyle =
          s.caseId === selectedCase ? hexToRgba(sPal.accent, 0.65) : "#DEDAD0";
        ctx.lineWidth = (s.caseId === selectedCase ? 1.5 : 1) * dpr;
        ctx.setLineDash([4 * dpr, 4 * dpr]);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Rotating radar sweep cone in active Case color
      if (!motionQuery.matches && !document.hidden) {
        sweepAngle = (sweepAngle + 0.013) % (Math.PI * 2);
      }
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
      grad.addColorStop(0, hexToRgba(sweepHex, 0.18));
      grad.addColorStop(1, hexToRgba(sweepHex, 0.02));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, sweepAngle - 0.5, sweepAngle);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = hexToRgba(sweepHex, 0.55);
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * maxR, cy + Math.sin(sweepAngle) * maxR);
      ctx.stroke();

      // Orbiting directional drone blips with soft curved arc wakes
      for (const d of drones) {
        if (!motionQuery.matches && !document.hidden) {
          d.angle += d.speed;
        }
        const orbitR = maxR * d.radiusFrac;
        const tailSpan = d.speed >= 0 ? -0.14 : 0.14;
        ctx.strokeStyle = hexToRgba(d.color, 0.25);
        ctx.lineWidth = 1.4 * dpr;
        ctx.beginPath();
        ctx.arc(cx, cy, orbitR, d.angle + tailSpan, d.angle, d.speed < 0);
        ctx.stroke();

        const dx = cx + Math.cos(d.angle) * orbitR;
        const dy = cy + Math.sin(d.angle) * orbitR;
        const heading = d.angle + (d.speed >= 0 ? Math.PI / 2 : -Math.PI / 2);
        const sz = 4.2 * dpr;

        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(heading);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.moveTo(sz, 0);
        ctx.lineTo(-sz * 0.7, -sz * 0.6);
        ctx.lineTo(-sz * 0.35, 0);
        ctx.lineTo(-sz * 0.7, sz * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    };

    const tick = () => {
      drawFrame();
      if (!motionQuery.matches && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    syncCanvasDimensions();
    const ro = new ResizeObserver(() => {
      syncCanvasDimensions();
      if (motionQuery.matches || document.hidden) {
        drawFrame();
      }
    });
    ro.observe(canvas);

    const onVisibilityOrMotionChange = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      drawFrame();
      if (!motionQuery.matches && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    document.addEventListener("visibilitychange", onVisibilityOrMotionChange);
    motionQuery.addEventListener("change", onVisibilityOrMotionChange);

    if (motionQuery.matches || document.hidden) {
      drawFrame();
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityOrMotionChange);
      motionQuery.removeEventListener("change", onVisibilityOrMotionChange);
    };
  }, [selectedCase]);

  const n0Val = data?.case_1.task_1_2.crossover_n0 ?? 48;
  const recCalls =
    data?.case_1.task_1_3.theoretical_1e6.worst_case_calls_with_base_case ?? 21;

  const summaryChips = [
    { label: "1.2 Crossover", value: `N0 = ${n0Val}`, pal: CASE_PALETTE[1] },
    { label: "Case 2 W=100", value: "250 / 280 / 292", pal: CASE_PALETTE[2] },
    { label: "1.3 Calls (10⁶)", value: `${recCalls} (-1 incl.)`, pal: CASE_PALETTE[3] },
    { label: "F5 @ n=40", value: "~54.2h vs 0.002ms", pal: CASE_PALETTE[4] },
  ];

  return (
    <ViewTransition default="none" enter="vt-fade-in" exit="vt-fade-out">
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-[1660px] flex-1 flex-col justify-center gap-4 px-3 py-3 sm:gap-5 sm:px-6 sm:py-5 lg:px-8"
      >
        <section className="grid grid-cols-1 gap-4 sm:gap-5 lg:flex-1 lg:max-h-[820px] lg:grid-cols-12">
          {/* Left 7 cols: Daylight Interactive Airspace Radar */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E4E1D8] bg-white p-4 shadow-[0_1px_3px_rgba(28,32,36,0.04)] sm:p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <SkyNetixLogoMark size={42} className="shrink-0" />
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-[#1C2024] text-balance sm:text-3xl">
                    SkyNetix Fleet Map
                  </h1>
                  <p className="mt-0.5 text-sm text-[#5A626A]">
                    Select a sector on the radar or jump straight into any task.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-xl border border-[#E4E1D8] bg-[#FAF9F5] px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs font-medium text-[#5A626A] tabular-nums">
                  15 Tasks · 4 Cases
                </span>
                <Link
                  href="/report"
                  transitionTypes={["nav-arena"]}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-[#CFCBBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C2024] shadow-[0_1px_2px_rgba(28,32,36,0.04)] transition-colors hover:border-[#3A7D6B] hover:bg-[#F2F8F5] hover:text-[#1F5143] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
                >
                  <FileText className="h-3.5 w-3.5 text-[#3A7D6B]" aria-hidden="true" />
                  <span>Open Report</span>
                </Link>
              </div>
            </div>

            {/* Canvas Radar Layer + Floating Desktop Sector Stations */}
            <div className="relative my-3.5 min-h-[280px] flex-1 sm:min-h-[380px]">
              <canvas
                ref={canvasRef}
                aria-hidden="true"
                className="absolute inset-0 h-full w-full rounded-2xl border border-[#E5E2D9] bg-[#FAF9F5]"
              />

              {/* Central Medallion */}
              <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#CFCBBE] bg-white/95 px-3.5 py-2 text-center shadow-[0_2px_8px_rgba(28,32,36,0.08)] xl:px-5 xl:py-2.5">
                <span className="block font-[family-name:var(--font-mono)] text-[10px] font-semibold tracking-wider text-[#1C2024] xl:text-xs">
                  SKYNETIX
                </span>
                <span className="block font-[family-name:var(--font-mono)] text-[9.5px] text-[#636B73] xl:text-[11px]">
                  Fleet Map
                </span>
              </div>

              {/* Desktop quadrant station buttons */}
              {SKYNETIX_SECTORS.map((sector) => {
                const pos = SECTOR_COORDS[sector.caseId];
                const Icon = SECTOR_ICONS[sector.caseId] ?? Radar;
                const isSelected = sector.caseId === selectedCase;
                const pal = CASE_PALETTE[sector.caseId];

                return (
                  <button
                    key={sector.caseId}
                    type="button"
                    onClick={() => setSelectedCase(sector.caseId)}
                    aria-pressed={isSelected}
                    style={{
                      left: `${pos.xPct}%`,
                      top: `${pos.yPct}%`,
                      borderColor: isSelected ? pal.accent : "#DEDAD0",
                      backgroundColor: isSelected ? pal.subtleWash : "rgba(255,255,255,0.94)",
                      boxShadow: isSelected
                        ? `0 4px 16px ${hexToRgba(pal.accent, 0.14)}`
                        : "0 1px 3px rgba(28,32,36,0.06)",
                    }}
                    className="hidden sm:block absolute min-w-[175px] -translate-x-1/2 -translate-y-1/2 rounded-xl border px-3 py-2 text-left touch-manipulation transition-[border-color,background-color,box-shadow] hover:border-[#A8A296] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B] xl:min-w-[210px] xl:px-4 xl:py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        style={{ color: pal.ink }}
                        className="font-[family-name:var(--font-mono)] text-[10px] font-semibold xl:text-[11px]"
                      >
                        {sector.sectorCode}
                      </span>
                      <Icon
                        className="h-3.5 w-3.5 xl:h-4 xl:w-4"
                        style={{ color: pal.accent }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-[#1C2024] xl:text-[15px]">
                      {sector.name}
                    </div>
                    <div className="mt-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[#636B73] xl:text-[11px]">
                      {sector.tasks.length} tasks
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Mobile-only clean 2x2 station grid below radar so center medallion never overlaps */}
            <div className="mb-3 grid grid-cols-2 gap-2 sm:hidden">
              {SKYNETIX_SECTORS.map((sector) => {
                const Icon = SECTOR_ICONS[sector.caseId] ?? Radar;
                const isSelected = sector.caseId === selectedCase;
                const pal = CASE_PALETTE[sector.caseId];
                return (
                  <button
                    key={sector.caseId}
                    type="button"
                    onClick={() => setSelectedCase(sector.caseId)}
                    aria-pressed={isSelected}
                    style={{
                      borderColor: isSelected ? pal.accent : "#E4E1D8",
                      backgroundColor: isSelected ? pal.subtleWash : "#FAF9F5",
                    }}
                    className="rounded-xl border px-3 py-2 text-left touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        style={{ color: pal.ink }}
                        className="font-[family-name:var(--font-mono)] text-[10px] font-semibold"
                      >
                        {sector.sectorCode}
                      </span>
                      <Icon className="h-3.5 w-3.5" style={{ color: pal.accent }} aria-hidden="true" />
                    </div>
                    <div className="mt-0.5 truncate text-xs font-semibold text-[#1C2024]">
                      {sector.name}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Quick Multi-Color Benchmark Strip */}
            <div className="grid grid-cols-2 gap-2 border-t border-[#EFECE5] pt-3 sm:grid-cols-4 xl:gap-3 xl:pt-3.5">
              {summaryChips.map((chip) => (
                <div
                  key={chip.label}
                  style={{
                    backgroundColor: chip.pal.subtleWash,
                    borderColor: chip.pal.border,
                  }}
                  className="rounded-xl border px-3 py-2 xl:px-4 xl:py-2.5"
                >
                  <div className="text-[11px] font-medium text-[#5A626A] xl:text-xs">{chip.label}</div>
                  <div
                    style={{ color: chip.pal.ink }}
                    className="mt-0.5 font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums xl:text-sm"
                  >
                    {chip.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right 5 cols: Active Sector Task Roster */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E4E1D8] bg-white shadow-[0_1px_3px_rgba(28,32,36,0.04)] lg:col-span-5">
            <div
              style={{
                backgroundColor: activePal.subtleWash,
                borderColor: activePal.border,
              }}
              className="flex items-start justify-between gap-3 border-b px-5 py-4 xl:px-6 xl:py-5"
            >
              <div>
                <span
                  style={{
                    backgroundColor: activePal.softBg,
                    borderColor: activePal.border,
                    color: activePal.ink,
                  }}
                  className="inline-block rounded-md border px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold"
                >
                  {activeSector.sectorCode}
                </span>
                <h2 className="mt-1.5 text-xl font-bold text-[#1C2024] xl:text-2xl">
                  {activeSector.name}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5A626A] xl:text-[13px]">
                  {activeSector.summary}
                </p>
              </div>
              <Link
                href={`/sector/${activeSector.caseId}/${activeSector.tasks[0].taskId}`}
                transitionTypes={["nav-arena"]}
                style={{
                  backgroundColor: activePal.accent,
                  color: "#FFFFFF",
                }}
                className="inline-flex min-h-8 shrink-0 items-center rounded-lg px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C2024] xl:min-h-9 xl:px-3.5"
              >
                Open {activeSector.sectorCode}
              </Link>
            </div>

            <div className="flex flex-1 flex-col gap-2.5 p-4 xl:gap-3 xl:p-5">
              {activeSector.tasks.map((task) => (
                <Link
                  key={task.taskId}
                  href={`/sector/${task.caseId}/${task.taskId}`}
                  prefetch={true}
                  transitionTypes={["nav-arena"]}
                  className="group flex flex-1 items-center justify-between gap-3 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3.5 transition-colors hover:border-[#CFCBBE] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B] xl:px-5 xl:py-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        style={{ color: activePal.ink }}
                        className="font-[family-name:var(--font-mono)] text-xs font-semibold xl:text-[13px]"
                      >
                        {task.code}
                      </span>
                      <span className="rounded-md border border-[#E4E1D8] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#5A626A] xl:text-[11px]">
                        {task.paradigm}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[#1C2024] group-hover:underline decoration-[#CFCBBE] underline-offset-4 xl:text-[15px]">
                      {task.title}
                    </h3>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#5A626A] xl:text-[13px]">
                      {task.subtitle}
                    </p>
                  </div>
                  <span
                    style={{
                      backgroundColor: activePal.softBg,
                      color: activePal.ink,
                    }}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 xl:h-8 xl:w-8"
                    aria-hidden="true"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5 xl:h-4 xl:w-4" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
    </ViewTransition>
  );
}
