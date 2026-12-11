import type { SoundCue } from "@/engine/types";

type AudioListener = (state: { muted: boolean; volume: number }) => void;

class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.28;
  private lastPlayedAt = 0;
  private listeners = new Set<AudioListener>();

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public getState(): { muted: boolean; volume: number } {
    return { muted: this.muted, volume: this.volume };
  }

  public subscribe(listener: AudioListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getState();
    this.listeners.forEach((fn) => fn(snap));
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    this.emit();
  }

  public toggleMute(): void {
    this.setMuted(!this.muted);
  }

  public setVolume(next: number): void {
    this.volume = Math.max(0, Math.min(1, next));
    this.emit();
  }

  private canPlay(minGapMs = 45): boolean {
    if (this.muted || this.volume <= 0.001 || typeof window === "undefined") {
      return false;
    }
    const now = performance.now();
    if (now - this.lastPlayedAt < minGapMs) return false;
    this.lastPlayedAt = now;
    return true;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    gainScale = 1.0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        now + durationSec
      );
    }

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(3200, now);

    const peak = Math.max(0.001, this.volume * 0.25 * gainScale);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playCompare(intensity = 0.5): void {
    if (!this.canPlay(45)) return;
    const freq = 420 + Math.max(0, Math.min(1, intensity)) * 460;
    this.tone(freq, freq * 1.05, 0.065, "sine", 0.7);
  }

  public playSwap(): void {
    if (!this.canPlay(48)) return;
    this.tone(240, 510, 0.09, "triangle", 0.9);
  }

  public playLatch(): void {
    if (!this.canPlay(48)) return;
    this.tone(180, 95, 0.075, "square", 0.45);
  }

  public playLiquidFill(fillFraction = 0.5): void {
    if (!this.canPlay(55)) return;
    const clamped = Math.max(0, Math.min(1, fillFraction));
    const startFreq = 290 + clamped * 190;
    const endFreq = startFreq + 110;
    this.tone(startFreq, endFreq, 0.11, "triangle", 0.72);
  }

  public playTick(): void {
    if (!this.canPlay(65)) return;
    this.tone(680, 620, 0.035, "sine", 0.35);
  }

  public playSuccess(): void {
    if (!this.canPlay(90)) return;
    this.tone(523.25, 659.25, 0.14, "triangle", 0.9);
    setTimeout(() => {
      if (!this.muted) this.tone(659.25, 783.99, 0.18, "sine", 0.85);
    }, 85);
  }

  public playAlarm(): void {
    if (!this.canPlay(120)) return;
    this.tone(310, 215, 0.15, "sawtooth", 0.55);
  }

  public playCue(cue: SoundCue, intensity = 0.5): void {
    switch (cue) {
      case "compare":
        this.playCompare(intensity);
        break;
      case "swap":
        this.playSwap();
        break;
      case "latch":
        this.playLatch();
        break;
      case "fill":
        this.playLiquidFill(intensity);
        break;
      case "success":
        this.playSuccess();
        break;
      case "alarm":
        this.playAlarm();
        break;
      case "tick":
        this.playTick();
        break;
      case "none":
        break;
    }
  }
}

export const soundEngine = new ProceduralSoundEngine();
