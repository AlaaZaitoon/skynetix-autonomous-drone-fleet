"use client";

import { useId, useState } from "react";

export interface ChartSeries {
  id: string;
  label: string;
  color: string;
  dashed?: boolean;
  points: Array<{ x: number; xLabel?: string; y: number }>;
}

export interface VerticalMarker {
  xValue: number;
  label: string;
  color?: string;
}

interface LineSeriesChartProps {
  title: string;
  subtitle?: string;
  yLabel: string;
  xLabel: string;
  series: ChartSeries[];
  marker?: VerticalMarker;
  height?: number;
  yFormatter?: (v: number) => string;
}

function defaultFormat(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}k`;
  if (v > 0 && v < 1) return v.toFixed(2);
  return Math.round(v).toString();
}

export function LineSeriesChart({
  title,
  subtitle,
  yLabel,
  xLabel,
  series,
  marker,
  height = 190,
  yFormatter = defaultFormat,
}: LineSeriesChartProps) {
  const uid = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 460;
  const padL = 48;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const allPoints = series.flatMap((s) => s.points);
  if (allPoints.length === 0) {
    return (
      <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3 text-xs text-[#636B73]">
        No benchmark points available.
      </div>
    );
  }

  const xValues = Array.from(new Set(allPoints.map((p) => p.x))).sort((a, b) => a - b);
  const minX = xValues[0] ?? 0;
  const maxX = xValues[xValues.length - 1] ?? 1;
  const maxY = Math.max(1e-6, ...allPoints.map((p) => p.y));

  const indexMap = new Map<number, number>();
  xValues.forEach((xv, idx) => indexMap.set(xv, idx));

  const mapX = (xv: number): number => {
    const idx = indexMap.get(xv);
    if (idx !== undefined && xValues.length > 1) {
      return padL + (idx / (xValues.length - 1)) * plotW;
    }
    if (maxX === minX) return padL + plotW / 2;
    return padL + ((xv - minX) / (maxX - minX)) * plotW;
  };

  const mapY = (yv: number): number => {
    const ratio = Math.max(0, Math.min(1, yv / (maxY * 1.08)));
    return padT + plotH - ratio * plotH;
  };

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * maxY * 1.08);
  const markerX = marker ? mapX(marker.xValue) : null;
  const hoveredX = hoverIdx !== null ? xValues[hoverIdx] : null;
  const hoveredGuideX = hoveredX !== null ? mapX(hoveredX) : null;
  const hoveredLabel =
    hoveredX !== null
      ? allPoints.find((p) => p.x === hoveredX && p.xLabel)?.xLabel ?? String(hoveredX)
      : null;

  return (
    <figure className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <figcaption className="text-xs font-semibold text-[#1C2024]">{title}</figcaption>
          {subtitle && <p className="text-[11px] text-[#5A626A]">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-[10px]">
          {hoveredX !== null ? (
            <div className="inline-flex flex-wrap items-center gap-2 rounded-md border border-[#DEDAD0] bg-white px-2 py-0.5 font-mono text-[10px] text-[#1C2024] tabular-nums shadow-2xs">
              <span className="font-semibold text-[#5A626A]">
                {xLabel}={hoveredLabel}:
              </span>
              {series.map((s) => {
                const pt = s.points.find((p) => p.x === hoveredX);
                if (!pt) return null;
                return (
                  <span key={s.id} className="inline-flex items-center gap-1">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    <strong>{yFormatter(pt.y)}</strong>
                  </span>
                );
              })}
            </div>
          ) : (
            series.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1.5 font-mono text-[#5A626A]">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                {s.label}
              </span>
            ))
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full select-none"
        role="img"
        aria-label={`${title}: ${yLabel} vs ${xLabel}`}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          {series.map((s) => (
            <linearGradient key={s.id} id={`${uid}-${s.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.16" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>

        {yTicks.map((tv, i) => {
          const y = mapY(tv);
          return (
            <g key={i}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="#E4E1D8"
                strokeDasharray={i === 0 ? undefined : "3 3"}
                strokeWidth="1"
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fill="#5A626A"
                className="font-mono text-[9px] tabular-nums"
              >
                {yFormatter(tv)}
              </text>
            </g>
          );
        })}

        {xValues.map((xv, i) => {
          const x = mapX(xv);
          const customLbl =
            allPoints.find((p) => p.x === xv && p.xLabel)?.xLabel ?? xv.toString();
          const showLabel =
            xValues.length <= 8 || i === 0 || i === xValues.length - 1 || i % 2 === 0;
          return (
            <g key={xv}>
              <line x1={x} y1={padT + plotH} x2={x} y2={padT + plotH + 4} stroke="#CFCBBE" />
              {showLabel && (
                <text
                  x={x}
                  y={height - 8}
                  textAnchor="middle"
                  fill="#5A626A"
                  className="font-mono text-[9px] tabular-nums"
                >
                  {customLbl}
                </text>
              )}
            </g>
          );
        })}

        {marker && markerX !== null && (
          <g>
            <line
              x1={markerX}
              y1={padT}
              x2={markerX}
              y2={padT + plotH}
              stroke={marker.color ?? "#3A7D6B"}
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <rect
              x={Math.min(width - padR - 86, Math.max(padL, markerX - 42))}
              y={padT + 2}
              width="84"
              height="16"
              rx="4"
              fill="#FFFFFF"
              stroke={marker.color ?? "#3A7D6B"}
              strokeOpacity="0.7"
            />
            <text
              x={Math.min(width - padR - 44, Math.max(padL + 42, markerX))}
              y={padT + 13}
              textAnchor="middle"
              fill={marker.color ?? "#1F5143"}
              className="font-mono text-[9px] font-semibold tabular-nums"
            >
              {marker.label}
            </text>
          </g>
        )}

        {/* Vertical interactive hover guide line */}
        {hoveredGuideX !== null && (
          <line
            x1={hoveredGuideX}
            y1={padT}
            x2={hoveredGuideX}
            y2={padT + plotH}
            stroke="#CFCBBE"
            strokeWidth="1.2"
          />
        )}

        {series.map((s) => {
          const sorted = [...s.points].sort((a, b) => a.x - b.x);
          const pathD = sorted
            .map((p, idx) => `${idx === 0 ? "M" : "L"}${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`)
            .join(" ");
          const areaD =
            sorted.length >= 2
              ? `${pathD} L${mapX(sorted[sorted.length - 1].x).toFixed(1)},${padT + plotH} L${mapX(sorted[0].x).toFixed(1)},${padT + plotH} Z`
              : "";

          return (
            <g key={s.id}>
              {areaD && !s.dashed && <path d={areaD} fill={`url(#${uid}-${s.id})`} />}
              <path
                d={pathD}
                fill="none"
                stroke={s.color}
                strokeWidth="2"
                strokeDasharray={s.dashed ? "5 4" : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {sorted.map((p) => {
                const isHovered = hoveredX === p.x;
                return (
                  <g key={`${s.id}-${p.x}`}>
                    {isHovered && (
                      <circle
                        cx={mapX(p.x)}
                        cy={mapY(p.y)}
                        r="6"
                        fill={s.color}
                        fillOpacity="0.18"
                      />
                    )}
                    <circle
                      cx={mapX(p.x)}
                      cy={mapY(p.y)}
                      r={isHovered ? "4" : "3"}
                      fill="#FFFFFF"
                      stroke={s.color}
                      strokeWidth={isHovered ? "2.2" : "1.75"}
                    >
                      <title>{`${s.label} (${xLabel}=${p.xLabel ?? p.x}): ${yFormatter(p.y)} ${yLabel}`}</title>
                    </circle>
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Zero-layout-thrash invisible hover & focus columns */}
        {xValues.map((xv, i) => {
          const colW = plotW / Math.max(1, xValues.length);
          const xStart =
            xValues.length > 1
              ? Math.max(padL, mapX(xv) - colW / 2)
              : padL;
          const clampedW = Math.min(width - padR - xStart, colW);
          return (
            <rect
              key={`hit-${xv}`}
              x={xStart}
              y={padT}
              width={Math.max(4, clampedW)}
              height={plotH}
              fill="transparent"
              tabIndex={0}
              aria-label={`Inspect ${xLabel} = ${xv}`}
              onMouseEnter={() => setHoverIdx(i)}
              onFocus={() => setHoverIdx(i)}
              onBlur={() => setHoverIdx(null)}
              className="cursor-crosshair outline-none"
            />
          );
        })}

        <text
          x={padL + 4}
          y={padT + 10}
          fill="#636B73"
          className="font-mono text-[8.5px]"
        >
          {yLabel}
        </text>
      </svg>
    </figure>
  );
}

export interface BarItem {
  label: string;
  value: number;
  secondaryValue?: number;
  highlight?: boolean;
  tag?: string;
}

interface BarComparisonChartProps {
  title: string;
  subtitle?: string;
  yLabel?: string;
  bars: BarItem[];
  primaryLabel?: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  height?: number;
  yFormatter?: (v: number) => string;
}

export function BarComparisonChart({
  title,
  subtitle,
  yLabel = "Value",
  bars,
  primaryLabel = "Primary",
  secondaryLabel = "Baseline",
  primaryColor = "#3A7D6B",
  secondaryColor = "#C07D28",
  height = 175,
  yFormatter = defaultFormat,
}: BarComparisonChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (bars.length === 0) {
    return null;
  }

  const width = 460;
  const padL = 46;
  const padR = 14;
  const padT = 22;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const hasSecondary = bars.some((b) => typeof b.secondaryValue === "number");
  const maxY = Math.max(
    1,
    ...bars.flatMap((b) =>
      typeof b.secondaryValue === "number" ? [b.value, b.secondaryValue] : [b.value]
    )
  );
  const groupW = plotW / bars.length;
  const hoveredBar = hoverIdx !== null ? bars[hoverIdx] : null;

  return (
    <figure className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <figcaption className="text-xs font-semibold text-[#1C2024]">{title}</figcaption>
          {subtitle && <p className="text-[11px] text-[#5A626A]">{subtitle}</p>}
        </div>
        {hoveredBar ? (
          <div className="inline-flex items-center gap-2 rounded-md border border-[#DEDAD0] bg-white px-2 py-0.5 font-mono text-[10px] text-[#1C2024] tabular-nums shadow-2xs">
            <span className="font-semibold text-[#5A626A]">{hoveredBar.label}:</span>
            <strong style={{ color: primaryColor }}>{yFormatter(hoveredBar.value)}</strong>
            {hasSecondary && typeof hoveredBar.secondaryValue === "number" && (
              <>
                <span className="text-[#636B73]">vs</span>
                <strong style={{ color: secondaryColor }}>
                  {yFormatter(hoveredBar.secondaryValue)}
                </strong>
              </>
            )}
          </div>
        ) : (
          hasSecondary && (
            <div className="flex items-center gap-2.5 text-[10px] font-mono text-[#5A626A]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-xs" style={{ backgroundColor: primaryColor }} />
                {primaryLabel}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-xs" style={{ backgroundColor: secondaryColor }} />
                {secondaryLabel}
              </span>
            </div>
          )
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full select-none"
        role="img"
        aria-label={`${title}: ${yLabel}`}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {[0, 0.5, 1].map((t, i) => {
          const y = padT + plotH - t * plotH;
          return (
            <g key={i}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="#E4E1D8"
                strokeDasharray={i === 0 ? undefined : "3 3"}
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fill="#5A626A"
                className="font-mono text-[9px] tabular-nums"
              >
                {yFormatter(t * maxY)}
              </text>
            </g>
          );
        })}

        {bars.map((bar, idx) => {
          const gx = padL + idx * groupW;
          const barW = hasSecondary
            ? Math.max(8, Math.min(22, groupW * 0.32))
            : Math.max(12, Math.min(34, groupW * 0.54));
          const gap = hasSecondary ? 3 : 0;
          const totalBarsW = hasSecondary ? barW * 2 + gap : barW;
          const startX = gx + (groupW - totalBarsW) / 2;

          const h1 = Math.max(2, (bar.value / (maxY * 1.08)) * plotH);
          const y1 = padT + plotH - h1;
          const fill1 = bar.highlight ? "#C07D28" : primaryColor;

          const v2 = bar.secondaryValue ?? 0;
          const h2 = Math.max(2, (v2 / (maxY * 1.08)) * plotH);
          const y2 = padT + plotH - h2;
          const isHovered = hoverIdx === idx;

          return (
            <g key={`${bar.label}-${idx}`}>
              {isHovered && (
                <rect
                  x={gx + 2}
                  y={padT}
                  width={Math.max(4, groupW - 4)}
                  height={plotH}
                  rx="4"
                  fill="#EFECE5"
                  fillOpacity="0.65"
                />
              )}
              <rect
                x={startX}
                y={y1}
                width={barW}
                height={h1}
                rx="2.5"
                fill={fill1}
                fillOpacity={isHovered || bar.highlight ? 0.96 : 0.85}
              >
                <title>{`${bar.label} (${primaryLabel}): ${yFormatter(bar.value)}`}</title>
              </rect>
              <text
                x={startX + barW / 2}
                y={y1 - 4}
                textAnchor="middle"
                fill={bar.highlight ? "#78490E" : "#1C2024"}
                className={`font-mono text-[8.5px] tabular-nums ${bar.highlight ? "font-bold" : ""}`}
              >
                {bar.tag ?? yFormatter(bar.value)}
              </text>

              {hasSecondary && (
                <rect
                  x={startX + barW + gap}
                  y={y2}
                  width={barW}
                  height={h2}
                  rx="2.5"
                  fill={secondaryColor}
                  fillOpacity={isHovered ? 0.96 : 0.85}
                >
                  <title>{`${bar.label} (${secondaryLabel}): ${yFormatter(v2)}`}</title>
                </rect>
              )}

              <text
                x={gx + groupW / 2}
                y={height - 7}
                textAnchor="middle"
                fill={isHovered ? "#1C2024" : "#5A626A"}
                className={`font-mono text-[9px] tabular-nums ${isHovered ? "font-semibold" : ""}`}
              >
                {bar.label}
              </text>

              {/* Zero-layout-thrash hit column */}
              <rect
                x={gx}
                y={padT}
                width={groupW}
                height={plotH}
                fill="transparent"
                tabIndex={0}
                aria-label={`Inspect ${bar.label}`}
                onMouseEnter={() => setHoverIdx(idx)}
                onFocus={() => setHoverIdx(idx)}
                onBlur={() => setHoverIdx(null)}
                className="cursor-pointer outline-none"
              />
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

interface HistogramBin {
  label: string;
  count: number;
  highlight?: boolean;
}

export function HistogramChart({
  title,
  subtitle,
  bins,
  height = 165,
}: {
  title: string;
  subtitle?: string;
  bins: HistogramBin[];
  height?: number;
}) {
  return (
    <BarComparisonChart
      title={title}
      subtitle={subtitle}
      yLabel="Instances"
      primaryLabel="Count"
      primaryColor="#3A7D6B"
      height={height}
      bars={bins.map((b) => ({
        label: b.label,
        value: b.count,
        highlight: b.highlight,
        tag: `${b.count}`,
      }))}
    />
  );
}
