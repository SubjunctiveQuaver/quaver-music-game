import type { Song } from '../engine/types';

export interface PlaybackEvents {
  /** Audio is actually audible (first start, or resumed after buffering). */
  onStarted(): void;
  onBuffering(): void;
  /** The clip reached its end. */
  onEnded(): void;
  onError(message: string): void;
}

export interface PlaybackAdapter {
  /** Load the song; resolves with its duration in seconds when known. */
  prepare(song: Song, events: PlaybackEvents): Promise<{ durationSec?: number }>;
  /** Play [startSec, startSec + clipSec). Calling again replays the same segment. */
  playSegment(startSec: number, clipSec: number): void;
  stop(): void;
}
