import { useEffect, useRef } from 'react';
import { youtube } from '../playback/youtubeApi';

/**
 * The YouTube player stays uncovered below the game.
 * React never renders inside the host, so the player survives screen changes.
 */
export function YouTubePanel({ duringGame }: { duringGame: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    youtube.attach(host);
    return () => youtube.detach();
  }, []);

  return (
    <aside className={duringGame ? 'yt-panel yt-panel-in-game' : 'yt-panel'} aria-label="YouTube player">
      <div className="yt-spoiler-warning">
        <h2>Eyes up!</h2>
        <p>Honour system: this player may show the song. Look away while you guess, or press <strong>Skip / saw it</strong>.</p>
      </div>
      <div className="yt-frame" ref={hostRef} />
    </aside>
  );
}
