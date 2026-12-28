import { hash128 } from '../engine/rng';
import type { Song } from '../engine/types';
import type { PlaybackAdapter, PlaybackEvents } from './adapter';

export interface ToneSimulation {
  /** Pause for 2 seconds partway through each clip, as if buffering. */
  buffering: boolean;
  /** Fail the first load attempt of each song. */
  failure: boolean;
}

const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16];

/**
 * Plays a deterministic melody per song with Web Audio, so the game can be
 * tested without real music. Time in the "song" maps to a fixed note sequence.
 */
export class ToneAdapter implements PlaybackAdapter {
  private ctx: AudioContext | null = null;
  private song: Song | null = null;
  private events: PlaybackEvents | null = null;
  private nodes: OscillatorNode[] = [];
  private timers: number[] = [];
  private readonly failedOnce = new Set<string>();

  constructor(private readonly simulation: () => ToneSimulation) {}

  async prepare(song: Song, events: PlaybackEvents): Promise<{ durationSec?: number }> {
    this.stop();
    this.song = song;
    this.events = events;
    this.ctx ??= new AudioContext();
    if (this.simulation().failure && !this.failedOnce.has(song.id)) {
      this.failedOnce.add(song.id);
      throw new Error('Simulated playback failure.');
    }
    return { durationSec: song.durationSec };
  }

  playSegment(startSec: number, clipSec: number): void {
    const ctx = this.ctx;
    const song = this.song;
    if (!ctx || !song) return;
    this.stop();
    const generation = this.timers;
    void ctx.resume().then(() => {
      if (generation !== this.timers) return;
      const [h1, h2] = hash128(song.id);
      const beat = 0.22 + (h1 % 5) * 0.04;
      const root = 196 * Math.pow(2, (h2 % 7) / 12);
      const at = ctx.currentTime + 0.05;
      const master = ctx.createGain();
      master.gain.value = 0.18;
      master.connect(ctx.destination);
      for (let t = 0; t < clipSec; t += beat) {
        const index = Math.floor((startSec + t) / beat);
        const degree = PENTATONIC[hash128(`${song.id}:${index}`)[0] % PENTATONIC.length];
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = index % 4 === 0 ? 'triangle' : 'sine';
        osc.frequency.value = root * Math.pow(2, degree / 12);
        const len = Math.min(beat * 0.9, clipSec - t);
        env.gain.setValueAtTime(0, at + t);
        env.gain.linearRampToValueAtTime(1, at + t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.001, at + t + Math.max(0.03, len));
        osc.connect(env).connect(master);
        osc.start(at + t);
        osc.stop(at + t + len + 0.02);
        this.nodes.push(osc);
      }
      this.later(50, () => this.events?.onStarted());
      // Clip end is measured in audio time, so simulated buffering extends it.
      const endAt = at + clipSec;
      const poll = window.setInterval(() => {
        if (ctx.state === 'running' && ctx.currentTime >= endAt) {
          window.clearInterval(poll);
          this.events?.onEnded();
        }
      }, 100);
      this.timers.push(poll);
      if (this.simulation().buffering && clipSec >= 2) {
        this.later(1000, () => {
          void ctx.suspend().then(() => this.events?.onBuffering());
          this.later(2000, () => void ctx.resume().then(() => this.events?.onStarted()));
        });
      }
    });
  }

  stop(): void {
    for (const id of this.timers) {
      window.clearTimeout(id);
      window.clearInterval(id);
    }
    this.timers = [];
    for (const n of this.nodes) {
      try {
        n.stop();
      } catch {
        // Already stopped.
      }
    }
    this.nodes = [];
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
  }

  private later(ms: number, fn: () => void): void {
    this.timers.push(window.setTimeout(fn, ms));
  }
}
