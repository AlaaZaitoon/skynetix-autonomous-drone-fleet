"use client";

import Link from "next/link";
import { motion } from "motion/react";

export interface SegmentedItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  ariaLabel?: string;
}

export interface SegmentedControlProps<T extends string = string> {
  layoutId: string;
  ariaLabel: string;
  value: T;
  items: Array<SegmentedItem<T>>;
  onChange: (value: T) => void;
  size?: "sm" | "md";
}

export function SegmentedControl<T extends string = string>({
  layoutId,
  ariaLabel,
  value,
  items,
  onChange,
  size = "md",
}: SegmentedControlProps<T>) {
  const padClass = size === "sm" ? "px-2 py-1 text-[11px]" : "px-2.5 py-1 text-xs";

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-[#E4E1D8] bg-[#EFECE5] p-1"
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            aria-label={item.ariaLabel}
            aria-pressed={active}
            onClick={() => onChange(item.id)}
            className={`relative inline-flex min-h-7 shrink-0 items-center gap-1.5 rounded-lg font-medium touch-manipulation transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B] ${padClass} ${
              active ? "font-semibold text-[#1C2024]" : "text-[#5A626A] hover:text-[#1C2024]"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-lg bg-white shadow-[0_1px_2px_rgba(28,32,36,0.08)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export interface SegmentedLinkItem {
  id: string;
  href: string;
  label: React.ReactNode;
  ariaLabel?: string;
  transitionTypes?: string[];
}

export interface SegmentedLinksProps {
  layoutId: string;
  ariaLabel: string;
  activeId: string;
  items: SegmentedLinkItem[];
}

export function SegmentedLinks({
  layoutId,
  ariaLabel,
  activeId,
  items,
}: SegmentedLinksProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-[#E4E1D8] bg-[#EFECE5] p-1"
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <Link
            key={item.id}
            href={item.href}
            prefetch={true}
            transitionTypes={item.transitionTypes}
            aria-label={item.ariaLabel}
            aria-current={active ? "page" : undefined}
            className={`relative inline-flex min-h-8 shrink-0 items-center rounded-lg px-2.5 py-1 text-xs font-medium touch-manipulation transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B] ${
              active ? "font-semibold text-[#1C2024]" : "text-[#5A626A] hover:text-[#1C2024]"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-lg bg-white shadow-[0_1px_2px_rgba(28,32,36,0.08)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
