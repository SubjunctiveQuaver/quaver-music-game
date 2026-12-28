import type { Song } from '../engine/types';
import type { PlaybackAdapter, PlaybackEvents } from './adapter';
import { describeYouTubeError, youtube, YTState, type YTPlayer } from './youtubeApi';

/**
 * Plays clips in the visible YouTube player through the official IFrame API.
 * The player is never hidden or covered; Quaver relies on the honour system.
 */
export class YouTubeAdapter implements PlaybackAdapter {
  private player: YTPlayer | null = null;
  private events: PlaybackEvents | null = null;
  private segmentEnd: number | null = null;
  private poll: number | null = null;
  private unsubscribe: (() => void) | null = null;

  async prepare(song: Song, events: PlaybackEvents): Promise<{ durationSec?: number }> {
    this.stop();
    this.events = null;
    const player = await youtube.getPlayer();
    this.player = player;
    await youtube.cueVideo(player, song.id);
    let duration = player.getDuration();
    if (!(duration > 0)) {
      // Some videos only report a duration once playback begins: probe it silently.
      player.mute();
      const playing = youtube.waitFor([YTState.PLAYING], 20000);
      player.playVideo();
      try {
        await playing;
        duration = player.getDuration();
      } finally {
        player.pauseVideo();
        player.unMute();
      }
    }
    this.events = events;
    this.unsubscribe?.();
    this.unsubscribe = youtube.subscribe((e) => {
      if (!this.events) return;
      if (e.type === 'error') this.events.onError(describeYouTubeError(e.code));
      else if (this.segmentEnd === null) return;
      else if (e.state === YTState.PLAYING) this.events.onStarted();
      else if (e.state === YTState.BUFFERING) this.events.onBuffering();
    });
    return { durationSec: duration > 0 ? duration : undefined };
  }

  playSegment(startSec: number, clipSec: number): void {
    const player = this.player;
    if (!player) return;
    this.clearPoll();
    this.segmentEnd = startSec + clipSec;
    player.seekTo(startSec, true);
    player.playVideo();
    this.poll = window.setInterval(() => {
      if (this.segmentEnd !== null && player.getCurrentTime() >= this.segmentEnd) {
        this.segmentEnd = null;
        this.clearPoll();
        player.pauseVideo();
        this.events?.onEnded();
      }
    }, 25);
  }

  stop(): void {
    this.clearPoll();
    this.segmentEnd = null;
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.player?.pauseVideo();
  }

  private clearPoll(): void {
    if (this.poll !== null) window.clearInterval(this.poll);
    this.poll = null;
  }
}
