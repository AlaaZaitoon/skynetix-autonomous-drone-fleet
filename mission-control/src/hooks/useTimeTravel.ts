"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { soundEngine } from "@/audio/soundEngine";
import type { TraceRun } from "@/engine/types";

export const PLAYBACK_SPEEDS = [0.25, 0.5, 1, 2, 5, 10] as const;

export function useTimeTravel<TState>(
  primaryRun: TraceRun<TState>,
  secondaryRun?: TraceRun<TState> | null
) {
  const maxSteps = Math.max(
    1,
    primaryRun.steps.length,
    secondaryRun ? secondaryRun.steps.length : 0
  );

  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isPlayingState, setIsPlayingState] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const audioTriggerRef = useRef<"none" | "step" | "scrub">("none");

  const safeIndex = Math.max(0, Math.min(stepIndex, maxSteps - 1));
  const isPlaying = isPlayingState && safeIndex < maxSteps - 1;
  const safeIndexRef = useRef<number>(safeIndex);

  useEffect(() => {
    safeIndexRef.current = safeIndex;
  }, [safeIndex]);

  const primaryIdx = Math.min(safeIndex, primaryRun.steps.length - 1);
  const secondaryIdx = secondaryRun
    ? Math.min(safeIndex, secondaryRun.steps.length - 1)
    : 0;

  const primaryFrame = primaryRun.steps[primaryIdx];
  const secondaryFrame = secondaryRun ? secondaryRun.steps[secondaryIdx] : null;
  const primaryFinished = primaryIdx >= primaryRun.steps.length - 1;
  const secondaryFinished = secondaryRun
    ? secondaryIdx >= secondaryRun.steps.length - 1
    : false;

  // Trigger procedural audio cleanly in an effect (never inside React setState updaters)
  useEffect(() => {
    const mode = audioTriggerRef.current;
    audioTriggerRef.current = "none";
    if (mode === "none") return;
    if (mode === "scrub") {
      soundEngine.playTick();
      return;
    }

    const primaryActive = safeIndex < primaryRun.steps.length;
    if (primaryActive) {
      const pFrame = primaryRun.steps[safeIndex];
      if (pFrame && pFrame.soundCue !== "none") {
        soundEngine.playCue(pFrame.soundCue, pFrame.intensity ?? 0.5);
        return;
      }
    }

    if (secondaryRun && safeIndex < secondaryRun.steps.length) {
      const sFrame = secondaryRun.steps[safeIndex];
      if (sFrame && sFrame.soundCue !== "none") {
        soundEngine.playCue(sFrame.soundCue, sFrame.intensity ?? 0.5);
      }
    }
  }, [safeIndex, primaryRun.steps, secondaryRun]);

  const reset = useCallback(() => {
    soundEngine.unlock();
    audioTriggerRef.current = "none";
    setIsPlayingState(false);
    setStepIndex(0);
  }, []);

  const stepForward = useCallback(() => {
    soundEngine.unlock();
    setIsPlayingState(false);
    const next = Math.min(maxSteps - 1, safeIndexRef.current + 1);
    if (next !== safeIndexRef.current) {
      audioTriggerRef.current = "step";
      setStepIndex(next);
    }
  }, [maxSteps]);

  const stepBack = useCallback(() => {
    soundEngine.unlock();
    setIsPlayingState(false);
    const next = Math.max(0, safeIndexRef.current - 1);
    if (next !== safeIndexRef.current) {
      audioTriggerRef.current = "scrub";
      setStepIndex(next);
    }
  }, []);

  const scrubTo = useCallback(
    (idx: number) => {
      soundEngine.unlock();
      setIsPlayingState(false);
      const clamped = Math.max(0, Math.min(maxSteps - 1, idx));
      if (clamped !== safeIndexRef.current) {
        audioTriggerRef.current = "scrub";
      }
      setStepIndex(clamped);
    },
    [maxSteps]
  );

  const togglePlay = useCallback(() => {
    soundEngine.unlock();
    if (isPlaying) {
      setIsPlayingState(false);
      return;
    }
    if (safeIndexRef.current >= maxSteps - 1) {
      audioTriggerRef.current = "none";
      setStepIndex(0);
    }
    setIsPlayingState(true);
  }, [isPlaying, maxSteps]);

  useEffect(() => {
    if (!isPlaying) return;
    const baseDelayMs = 460;
    const intervalMs = Math.max(42, Math.round(baseDelayMs / speed));
    const timer = window.setInterval(() => {
      const next = Math.min(maxSteps - 1, safeIndexRef.current + 1);
      if (next !== safeIndexRef.current) {
        audioTriggerRef.current = "step";
        setStepIndex(next);
      }
      if (next >= maxSteps - 1) {
        setIsPlayingState(false);
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, maxSteps, speed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          Boolean(
            target.closest(
              "input, textarea, select, [role='listbox'], [role='option'], [role='slider'], [data-no-playback-keys='true']"
            )
          ))
      ) {
        return;
      }
      if (e.code === "Space") {
        if (target && target.closest("button, a")) {
          return;
        }
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        stepForward();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        stepBack();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepBack, stepForward, togglePlay]);

  return {
    stepIndex: safeIndex,
    maxSteps,
    isPlaying,
    speed,
    setSpeed,
    primaryFrame,
    secondaryFrame,
    primaryFinished,
    secondaryFinished,
    reset,
    stepForward,
    stepBack,
    scrubTo,
    togglePlay,
  };
}
