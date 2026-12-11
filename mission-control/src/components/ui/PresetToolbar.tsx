"use client";

import { createContext, use } from "react";

export interface PresetChipProps {
  active: boolean;
  onClick: () => void;
  accentHex?: string;
  softBgHex?: string;
  borderHex?: string;
  inkHex?: string;
  children: React.ReactNode;
}

export function PresetChip({
  active,
  onClick,
  accentHex = "#3A7D6B",
  softBgHex = "#E7F2EE",
  borderHex = "#B7D7CD",
  inkHex = "#1F5143",
  children,
}: PresetChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      style={
        active
          ? {
              backgroundColor: softBgHex,
              borderColor: borderHex,
              color: inkHex,
            }
          : undefined
      }
      className={`inline-flex min-h-8 items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-medium touch-manipulation transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B] ${
        active
          ? "font-semibold shadow-[0_1px_2px_rgba(28,32,36,0.04)]"
          : "border-[#CFCBBE] bg-white text-[#5A626A] hover:bg-[#FAF9F5] hover:text-[#1C2024]"
      }`}
    >
      {active && (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: accentHex }}
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
}

interface CapsuleContextValue {
  accentHex: string;
}

const CapsuleContext = createContext<CapsuleContextValue>({ accentHex: "#3A7D6B" });

function CapsuleForm({
  onSubmit,
  error,
  accentHex = "#3A7D6B",
  children,
}: {
  onSubmit: (e: React.FormEvent) => void;
  error?: string | null;
  accentHex?: string;
  children: React.ReactNode;
}) {
  return (
    <CapsuleContext value={{ accentHex }}>
      <div className="flex w-full flex-col items-stretch gap-1 sm:ml-auto sm:w-auto sm:items-end">
        <form
          onSubmit={onSubmit}
          className="flex w-full flex-wrap items-center gap-1 rounded-xl border border-[#CFCBBE] bg-white p-1 focus-within:border-[#3A7D6B] focus-within:ring-2 focus-within:ring-[#3A7D6B]/15 sm:w-auto"
        >
          {children}
        </form>
        {error && (
          <span
            role="alert"
            className="rounded-md border border-[#E6BCBA] bg-[#FAECEB] px-2 py-0.5 text-[11px] font-medium text-[#7C2D2A]"
          >
            {error}
          </span>
        )}
      </div>
    </CapsuleContext>
  );
}

function CapsuleField({
  id,
  name,
  ariaLabel,
  prefixLabel,
  value,
  onChange,
  placeholder,
  widthClass = "w-44 sm:w-52",
}: {
  id: string;
  name?: string;
  ariaLabel: string;
  prefixLabel?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  widthClass?: string;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5 pl-1.5 sm:flex-initial">
      {prefixLabel && (
        <label
          htmlFor={id}
          className="shrink-0 font-mono text-[10px] font-medium text-[#636B73]"
        >
          {prefixLabel}
        </label>
      )}
      {!prefixLabel && (
        <label htmlFor={id} className="sr-only">
          {ariaLabel}
        </label>
      )}
      <input
        id={id}
        name={name}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        className={`min-w-0 flex-1 sm:flex-initial ${widthClass} bg-transparent px-1 py-0.5 font-mono text-[11px] text-[#1C2024] placeholder:text-[#636B73] focus:outline-none`}
      />
    </div>
  );
}

function CapsuleDivider() {
  return <span className="h-4 w-px bg-[#E4E1D8]" aria-hidden="true" />;
}

function CapsuleSubmit({ children }: { children: React.ReactNode }) {
  const { accentHex } = use(CapsuleContext);
  return (
    <button
      type="submit"
      style={{ backgroundColor: accentHex }}
      className="min-h-7 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white touch-manipulation transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C2024]"
    >
      {children}
    </button>
  );
}

export const InputCapsule = {
  Form: CapsuleForm,
  Field: CapsuleField,
  Divider: CapsuleDivider,
  Submit: CapsuleSubmit,
};
