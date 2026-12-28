import { useEffect, useRef } from 'react';
import { youtube } from '../playback/youtubeApi';

/**
 * The YouTube player stays visible at an allowed size and is never covered.
 * React never renders inside the host, so the player survives screen changes.
 */
export function YouTubePanel() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    youtube.attach(host);
    return () => youtube.detach();
  }, []);

  return (
    <aside className="yt-panel" aria-label="YouTube player">
      <div className="yt-frame" ref={hostRef} />
      <p className="hint">
        Honour system: this player may show the song. Look away while you guess, or press <strong>Skip / saw it</strong>.
      </p>
    </aside>
  );
}
