import { isPlaylistId } from '../import/youtube';

export function readChallengeLink(input: string) {
  const trimmed = input.trim();
  const hashIndex = trimmed.indexOf('#');
  const params = new URLSearchParams(hashIndex < 0 ? '' : trimmed.slice(hashIndex + 1));
  const code = params.get('challenge') ?? trimmed;
  const playlist = params.get('youtube');
  return {
    code,
    playlistId: playlist !== null && isPlaylistId(playlist) ? playlist : null,
    invalidPlaylist: playlist !== null && !isPlaylistId(playlist),
  };
}

export function challengeLink(href: string, code: string, playlistId?: string): string {
  const link = new URL(href);
  const params = new URLSearchParams({ challenge: code });
  if (playlistId && isPlaylistId(playlistId)) params.set('youtube', playlistId);
  link.hash = params.toString();
  return link.href;
}

export function youtubePlaylistUrl(id: string): string {
  return `https://www.youtube.com/playlist?list=${encodeURIComponent(id)}`;
}
