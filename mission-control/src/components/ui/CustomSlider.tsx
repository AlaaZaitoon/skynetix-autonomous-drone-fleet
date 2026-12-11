"use client";

import { useRef, useState } from "react";

export interface CustomSliderProps {
  id: string;
  ariaLabel: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  accentHex?: string;
  showTicks?: boolean;
  className?: string;
}

export function CustomSlider({
  id,
  ariaLabel,
  min,
  max,
  step = 1,
  value,
  onChange,
  accentHex = "#3A7D6B",
  showTicks = false,
  className = "",
}: CustomSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const safeSpan = Math.max(step, max - min);
  const clamped = Math.max(min, Math.min(max, value));
  const pct = max > min ? ((clamped - min) / (max - min)) * 100 : 0;

  const commitClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el || max <= min) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const raw = min + ratio * (max - min);
    const snapped = Math.round((raw - min) / step) * step + min;
    const finalVal = Math.max(min, Math.min(max, Number(snapped.toFixed(6))));
    onChange(finalVal);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    commitClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    commitClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      next = Math.min(max, clamped + step);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      next = Math.max(min, clamped - step);
    } else if (e.key === "Home") {
      next = min;
    } else if (e.key === "End") {
      next = max;
    } else if (e.key === "PageUp") {
      next = Math.min(max, clamped + Math.max(step, Math.round(safeSpan / 10)));
    } else if (e.key === "PageDown") {
      next = Math.max(min, clamped - Math.max(step, Math.round(safeSpan / 10)));
    }
    if (next !== null) {
      e.preventDefault();
      e.stopPropagation();
      onChange(next);
    }
  };

  const tickCount = showTicks && max > min ? Math.floor((max - min) / step) + 1 : 0;
  const ticks =
    tickCount > 1 && tickCount <= 12
      ? Array.from({ length: tickCount }, (_, i) => ((i * step) / (max - min)) * 100)
      : [];

  return (
    <div
      ref={trackRef}
      id={id}
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={clamped}
      data-no-playback-keys="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={`group relative flex h-6 cursor-pointer touch-none select-none items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B] ${className}`}
    >
      {/* Stone track */}
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#E6E3DA]">
        <div
          className="h-full rounded-full transition-[width] duration-75"
          style={{ width: `${pct}%`, backgroundColor: accentHex }}
        />
      </div>

      {/* Optional step ticks */}
      {ticks.map((tPct, i) => (
        <span
          key={i}
          aria-hidden="true"
          style={{ left: `${tPct}%` }}
          className="pointer-events-none absolute h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-white/80 ring-1 ring-[#CFCBBE]"
        />
      ))}

      {/* Crisp white thumb */}
      <span
        aria-hidden="true"
        style={{
          left: `${pct}%`,
          borderColor: accentHex,
        }}
        className={`pointer-events-none absolute h-4 w-4 -translate-x-1/2 rounded-full border-2 bg-white shadow-[0_1px_3px_rgba(28,32,36,0.22)] transition-transform ${
          dragging ? "scale-115" : "group-hover:scale-110"
        }`}
      />
    </div>
  );
}
