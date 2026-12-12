"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, FileText, LayoutGrid, Volume2, VolumeX } from "lucide-react";
import { soundEngine } from "@/audio/soundEngine";
import { SkyNetixLogoMark } from "@/components/brand/SkyNetixLogo";
import { CASE_PALETTE, SKYNETIX_SECTORS } from "@/data/catalog";
import { CustomSlider } from "@/components/ui/CustomSlider";

export function MissionNavbar({
  activeCaseId,
  activePage,
}: {
  activeCaseId?: number;
  activePage?: "hub" | "sector" | "report";
}) {
  const [audio, setAudio] = useState(() => soundEngine.getState());
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return soundEngine.subscribe(setAudio);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E1D8] bg-[#F6F5F0]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1660px] items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6 sm:py-2.5 lg:px-8">
        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
          <Link
            href="/"
            transitionTypes={["nav-arena"]}
            className="group flex shrink-0 items-center gap-2 rounded-lg px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B] sm:gap-2.5 sm:px-1.5"
          >
            <SkyNetixLogoMark size={28} className="shrink-0 transition-transform duration-150 group-hover:scale-105 sm:h-[30px] sm:w-[30px]" />
            <span className="text-sm font-bold tracking-tight text-[#1C2024]">
              SkyNetix
            </span>
          </Link>

          <nav aria-label="Cases" className="hidden md:flex items-center gap-1.5">
            {(activeCaseId !== undefined || activePage === "report") && (
              <Link
                href="/"
                transitionTypes={["nav-arena"]}
                className="inline-flex min-h-8 items-center rounded-lg border border-transparent px-2.5 py-1 text-xs font-medium text-[#5A626A] transition-colors hover:bg-[#ECEAE3] hover:text-[#1C2024] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
              >
                Overview
              </Link>
            )}
            {SKYNETIX_SECTORS.map((sector) => {
              const firstTask = sector.tasks[0];
              const isActive = activeCaseId === sector.caseId;
              const pal = CASE_PALETTE[sector.caseId];
              return (
                <Link
                  key={sector.caseId}
                  href={`/sector/${sector.caseId}/${firstTask.taskId}`}
                  transitionTypes={["nav-arena"]}
                  style={
                    isActive
                      ? {
                          backgroundColor: pal.softBg,
                          borderColor: pal.border,
                          color: pal.ink,
                        }
                      : undefined
                  }
                  className={`inline-flex min-h-8 items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B] ${
                    isActive
                      ? "font-semibold"
                      : "border-[#E4E1D8] bg-white/85 text-[#5A626A] hover:border-[#CFCBBE] hover:bg-white hover:text-[#1C2024]"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: pal.accent }}
                    aria-hidden="true"
                  />
                  {sector.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Technical Report Route Button */}
          <Link
            href="/report"
            transitionTypes={["nav-arena"]}
            aria-current={activePage === "report" ? "page" : undefined}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-2 py-1 text-xs font-medium touch-manipulation transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B] sm:px-2.5 ${
              activePage === "report"
                ? "border-[#B7D7CD] bg-[#E7F2EE] font-semibold text-[#1F5143]"
                : "border-[#E4E1D8] bg-white text-[#1C2024] hover:border-[#CFCBBE] hover:bg-[#FAF9F5]"
            }`}
          >
            <FileText
              className={`h-3.5 w-3.5 ${
                activePage === "report" ? "text-[#1F5143]" : "text-[#3A7D6B]"
              }`}
              aria-hidden="true"
            />
            <span>Report</span>
          </Link>

          {/* Quick-Jump All 15 Tasks Popover */}
          <div ref={menuRef} className="relative" data-no-playback-keys="true">
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-haspopup="true"
              aria-label="Jump to any task"
              onClick={() => setMenuOpen((v) => !v)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-2 py-1 text-xs font-medium touch-manipulation transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B] sm:px-2.5 ${
                menuOpen
                  ? "border-[#B7D7CD] bg-[#E7F2EE] text-[#1F5143]"
                  : "border-[#E4E1D8] bg-white text-[#1C2024] hover:border-[#CFCBBE]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5 text-[#5A626A]" aria-hidden="true" />
              <span className="hidden sm:inline">All Tasks</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#5A626A] transition-transform duration-150 ${
                  menuOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.12 }}
                  className="fixed inset-x-3 top-[54px] z-50 max-h-[75vh] overflow-y-auto rounded-2xl border border-[#DEDAD0] bg-white p-2.5 shadow-[0_14px_34px_rgba(28,32,36,0.14)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[360px]"
                >
                  <div className="space-y-2.5">
                    {SKYNETIX_SECTORS.map((sector) => {
                      const pal = CASE_PALETTE[sector.caseId];
                      return (
                        <div key={sector.caseId}>
                          <div
                            style={{ color: pal.ink }}
                            className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold"
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: pal.accent }}
                              aria-hidden="true"
                            />
                            {sector.sectorCode}: {sector.name}
                          </div>
                          <div className="mt-0.5 space-y-0.5">
                            {sector.tasks.map((task) => (
                              <Link
                                key={task.taskId}
                                href={`/sector/${task.caseId}/${task.taskId}`}
                                transitionTypes={["nav-arena"]}
                                onClick={() => setMenuOpen(false)}
                                className="flex min-h-8 items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs text-[#1C2024] transition-colors hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
                              >
                                <span className="truncate font-medium">{task.title}</span>
                                <span
                                  style={{
                                    backgroundColor: pal.softBg,
                                    color: pal.ink,
                                  }}
                                  className="shrink-0 rounded px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-semibold"
                                >
                                  {task.code.replace("Task ", "")}
                                </span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Quiet Custom Sound Slider (icon-only mute button on narrow mobile, slider on sm+) */}
          <div className="flex min-h-9 items-center gap-2 rounded-xl border border-[#E4E1D8] bg-white px-1.5 py-1 sm:px-2.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.toggleMute();
              }}
              aria-label={audio.muted ? "Unmute sound effects" : "Mute sound effects"}
              className="rounded p-1 text-[#5A626A] transition-colors hover:text-[#1C2024] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
            >
              {audio.muted ? (
                <VolumeX className="h-4 w-4 text-[#BE5450]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#3A7D6B]" aria-hidden="true" />
              )}
            </button>
            <div className="hidden sm:flex items-center">
              <CustomSlider
                id="hud-volume"
                ariaLabel="Sound effects volume"
                min={0}
                max={100}
                step={5}
                value={Math.round(audio.volume * 100)}
                onChange={(val) => {
                  soundEngine.unlock();
                  soundEngine.setVolume(val / 100);
                  if (audio.muted && val > 0) {
                    soundEngine.setMuted(false);
                  }
                }}
                accentHex="#3A7D6B"
                className="w-16"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Compact mobile sector navigation */}
      <nav
        aria-label="Cases Mobile"
        className="flex md:hidden items-center gap-1.5 overflow-x-auto border-t border-[#E4E1D8] px-3 py-1.5"
      >
        {(activeCaseId !== undefined || activePage === "report") && (
          <Link
            href="/"
            transitionTypes={["nav-arena"]}
            className="inline-flex min-h-7 shrink-0 items-center rounded-lg border border-[#E4E1D8] bg-white px-2.5 py-1 text-[11px] font-medium text-[#5A626A] transition-colors hover:text-[#1C2024] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
          >
            Overview
          </Link>
        )}
        {SKYNETIX_SECTORS.map((sector) => {
          const firstTask = sector.tasks[0];
          const isActive = activeCaseId === sector.caseId;
          const pal = CASE_PALETTE[sector.caseId];
          return (
            <Link
              key={sector.caseId}
              href={`/sector/${sector.caseId}/${firstTask.taskId}`}
              transitionTypes={["nav-arena"]}
              style={
                isActive
                  ? {
                      backgroundColor: pal.softBg,
                      borderColor: pal.border,
                      color: pal.ink,
                    }
                  : undefined
              }
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B] ${
                isActive ? "font-semibold" : "border-[#E4E1D8] bg-white text-[#5A626A]"
              }`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: pal.accent }}
                aria-hidden="true"
              />
              {sector.name}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
