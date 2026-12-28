// Minimal typings for the official YouTube IFrame Player API.
// https://developers.google.com/youtube/iframe_api_reference

export interface YTPlayer {
  cueVideoById(videoId: string): void;
  cuePlaylist(args: { listType: 'playlist'; list: string }): void;
  getPlaylist(): string[] | null;
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  mute(): void;
  unMute(): void;
  getDuration(): number;
  getCurrentTime(): number;
  getPlayerState(): number;
  getVideoUrl(): string;
  destroy(): void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement,
    options: {
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const YTState = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 } as const;

export function describeYouTubeError(code: number): string {
  switch (code) {
    case 2:
      return 'YouTube rejected the video ID.';
    case 5:
      return 'The browser could not play this video.';
    case 100:
      return 'This video is unavailable (removed or private).';
    case 101:
    case 150:
      return 'The owner does not allow this video to be embedded.';
    case 153:
      return 'YouTube refused the embed because the page has no referrer. Open Quaver over http(s), not as a file.';
    default:
      return `YouTube player error ${code}.`;
  }
}

type PlayerEvent = { type: 'state'; state: number } | { type: 'error'; code: number };

/**
 * Owns the single, always-visible YouTube player. It is mounted into a host
 * element that the app keeps on screen at a size YouTube allows.
 */
class YouTubeController {
  private apiPromise: Promise<YTNamespace> | null = null;
  private player: YTPlayer | null = null;
  private playerPromise: Promise<YTPlayer> | null = null;
  private host: HTMLElement | null = null;
  private readonly listeners = new Set<(e: PlayerEvent) => void>();

  private loadApi(): Promise<YTNamespace> {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    this.apiPromise ??= new Promise<YTNamespace>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        this.apiPromise = null;
        reject(
          new Error(
            'The YouTube player script didn’t start within 15 seconds. It may be blocked by a content blocker or this preview environment.',
          ),
        );
      }, 15000);
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        window.clearTimeout(timeout);
        resolve(window.YT!);
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = () => {
        window.clearTimeout(timeout);
        this.apiPromise = null;
        script.remove();
        reject(
          new Error(
            'Couldn’t reach www.youtube.com to load the player. Your connection, network or this preview environment may be blocking YouTube.',
          ),
        );
      };
      document.head.appendChild(script);
    });
    return this.apiPromise;
  }

  /** Attach to a host element. Re-attaching to a new host recreates the player there. */
  attach(host: HTMLElement): void {
    if (this.host === host) return;
    this.detach();
    this.host = host;
  }

  detach(): void {
    this.player?.destroy();
    this.player = null;
    this.playerPromise = null;
    this.host?.replaceChildren();
    this.host = null;
  }

  get isAttached(): boolean {
    return this.host !== null;
  }

  getPlayer(): Promise<YTPlayer> {
    const host = this.host;
    if (!host) return Promise.reject(new Error('The YouTube player isn’t on screen.'));
    this.playerPromise ??= this.loadApi().then(
      (YT) =>
        new Promise<YTPlayer>((resolve) => {
          const el = document.createElement('div');
          host.replaceChildren(el);
          const player: YTPlayer = new YT.Player(el, {
            width: '100%',
            height: '100%',
            playerVars: { playsinline: 1, rel: 0 },
            events: {
              onReady: () => {
                this.player = player;
                resolve(player);
              },
              onStateChange: (e) => this.emit({ type: 'state', state: e.data }),
              onError: (e) => this.emit({ type: 'error', code: e.data }),
            },
          });
        }),
    );
    const promise = this.playerPromise;
    promise.catch(() => {
      if (this.playerPromise === promise) this.playerPromise = null;
    });
    return promise;
  }

  subscribe(fn: (e: PlayerEvent) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Cue a video and wait until the player has actually switched to it. */
  async cueVideo(player: YTPlayer, videoId: string, timeoutMs = 15000): Promise<void> {
    let failure: string | null = null;
    const unsubscribe = this.subscribe((e) => {
      if (e.type === 'error') failure = describeYouTubeError(e.code);
    });
    try {
      player.cueVideoById(videoId);
      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        if (failure) throw new Error(failure);
        const url = player.getVideoUrl() ?? '';
        if (url.includes(videoId) && player.getPlayerState() === YTState.CUED) return;
        await new Promise((r) => window.setTimeout(r, 100));
      }
      throw new Error('YouTube took too long to load this video.');
    } finally {
      unsubscribe();
    }
  }

  /** Wait for a state change to one of `states` (or an error), with a timeout. */
  waitFor(states: number[], timeoutMs: number): Promise<number> {
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        unsubscribe();
        reject(new Error('YouTube took too long to respond.'));
      }, timeoutMs);
      const unsubscribe = this.subscribe((e) => {
        if (e.type === 'error') {
          window.clearTimeout(timer);
          unsubscribe();
          reject(new Error(describeYouTubeError(e.code)));
        } else if (states.includes(e.state)) {
          window.clearTimeout(timer);
          unsubscribe();
          resolve(e.state);
        }
      });
    });
  }

  /** Video IDs of a playlist, read through the official player API. */
  async loadPlaylistIds(listId: string): Promise<string[]> {
    const player = await this.getPlayer();
    // A previously cued playlist can linger briefly; wait for it to change (or settle).
    const previous = (player.getPlaylist() ?? []).join(',');
    player.cuePlaylist({ listType: 'playlist', list: listId });
    const started = Date.now();
    const deadline = started + 20000;
    while (Date.now() < deadline) {
      const ids = player.getPlaylist();
      if (ids && ids.length && (ids.join(',') !== previous || Date.now() - started > 3000)) return ids;
      await new Promise((r) => window.setTimeout(r, 250));
    }
    throw new Error('YouTube didn’t return any videos. Check that the playlist is public or unlisted.');
  }

  private emit(e: PlayerEvent): void {
    for (const fn of [...this.listeners]) fn(e);
  }
}

export const youtube = new YouTubeController();
