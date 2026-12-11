"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown } from "lucide-react";

export interface SelectOption<T extends string = string> {
  id: T;
  label: string;
  badge?: string;
}

export interface CustomSelectProps<T extends string = string> {
  id: string;
  label?: string;
  value: T;
  options: Array<SelectOption<T>>;
  onChange: (value: T) => void;
  align?: "left" | "right";
  accentHex?: string;
  softBgHex?: string;
  borderHex?: string;
  inkHex?: string;
  className?: string;
}

export function CustomSelect<T extends string = string>({
  id,
  label,
  value,
  options,
  onChange,
  align = "left",
  accentHex = "#3A7D6B",
  softBgHex = "#E7F2EE",
  borderHex = "#B7D7CD",
  inkHex = "#1F5143",
  className = "",
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.id === value)
  );
  const [highlightedIndex, setHighlightedIndex] = useState(selectedIndex);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const listboxId = useId();

  const selected = options[selectedIndex] ?? options[0];

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[highlightedIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, highlightedIndex]);

  const commitSelection = (idx: number) => {
    const opt = options[idx];
    if (!opt) return;
    onChange(opt.id);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (options.length === 0) return;

    if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      e.stopPropagation();
      if (!open) {
        setHighlightedIndex(selectedIndex);
        setOpen(true);
      } else {
        setHighlightedIndex((i) => Math.min(options.length - 1, i + 1));
      }
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      e.stopPropagation();
      if (!open) {
        setHighlightedIndex(selectedIndex);
        setOpen(true);
      } else {
        setHighlightedIndex((i) => Math.max(0, i - 1));
      }
      return;
    }

    if (e.key === "Home" && open) {
      e.preventDefault();
      e.stopPropagation();
      setHighlightedIndex(0);
      return;
    }

    if (e.key === "End" && open) {
      e.preventDefault();
      e.stopPropagation();
      setHighlightedIndex(options.length - 1);
      return;
    }

    if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      e.stopPropagation();
      commitSelection(highlightedIndex);
    }
  };

  return (
    <div
      ref={containerRef}
      data-no-playback-keys="true"
      onKeyDown={handleKeyDown}
      className={`relative inline-flex items-center gap-2 ${className}`}
    >
      {label && (
        <label htmlFor={id} className="text-xs font-medium text-[#5A626A]">
          {label}
        </label>
      )}

      <div className="relative">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          onClick={() => {
            setOpen((prev) => {
              if (!prev) setHighlightedIndex(selectedIndex);
              return !prev;
            });
          }}
          style={
            open
              ? {
                  borderColor: accentHex,
                  boxShadow: `0 0 0 3px ${softBgHex}`,
                }
              : undefined
          }
          className="inline-flex min-h-9 items-center justify-between gap-2 rounded-xl border border-[#CFCBBE] bg-white px-3 py-1.5 text-xs font-medium text-[#1C2024] touch-manipulation transition-[border-color,box-shadow,background-color] hover:border-[#A8A296] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
        >
          <span className="max-w-[165px] truncate sm:max-w-[250px]">
            {selected?.label ?? "Select…"}
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-[#5A626A] transition-transform duration-150 ${
              open ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        <AnimatePresence>
          {open && (
            <motion.ul
              id={listboxId}
              role="listbox"
              aria-labelledby={id}
              aria-activedescendant={`${id}-opt-${highlightedIndex}`}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12 }}
              className={`absolute top-full z-50 mt-1.5 max-h-72 w-max min-w-full max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-[#DEDAD0] bg-white p-1.5 shadow-[0_12px_32px_rgba(28,32,36,0.12)] sm:max-w-[340px] ${
                align === "right" ? "left-0 sm:left-auto sm:right-0" : "left-0"
              }`}
            >
              {options.map((opt, idx) => {
                const isSelected = opt.id === value;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <li key={opt.id} role="presentation">
                    <button
                      ref={(el) => {
                        optionRefs.current[idx] = el;
                      }}
                      id={`${id}-opt-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => commitSelection(idx)}
                      style={
                        isSelected
                          ? {
                              backgroundColor: softBgHex,
                              color: inkHex,
                              borderColor: borderHex,
                            }
                          : isHighlighted
                            ? { backgroundColor: "#FAF9F5" }
                            : undefined
                      }
                      className={`flex min-h-9 w-full items-center justify-between gap-2.5 rounded-lg border border-transparent px-2.5 py-1.5 text-left text-xs transition-colors ${
                        isSelected ? "font-semibold" : "text-[#1C2024]"
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        {opt.badge && (
                          <span className="rounded bg-[#EFECE5] px-1.5 py-0.5 font-mono text-[10px] text-[#5A626A]">
                            {opt.badge}
                          </span>
                        )}
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
