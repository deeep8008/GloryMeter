import { Video } from "./types";

/**
 * Extract playlist ID from various YouTube playlist URL formats
 */
export function extractPlaylistId(url: string): string | null {
  const patterns = [
    /[?&]list=([a-zA-Z0-9_-]+)/,
    /playlist\?list=([a-zA-Z0-9_-]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  // If it's just a raw playlist ID
  if (/^[A-Za-z0-9_-]{10,}$/.test(url.trim())) {
    return url.trim();
  }
  return null;
}

/**
 * Fetch playlist info and videos using YouTube oEmbed + noembed as fallback
 * Since we don't want to require an API key, we'll use a creative approach:
 * Parse the playlist page or use the invidious API
 */
export async function fetchPlaylistData(playlistId: string): Promise<{
  title: string;
  channelTitle: string;
  thumbnail: string;
  videos: Video[];
}> {
  // Try using Invidious public API (no key needed)
  const instances = [
    "https://inv.nadeko.net",
    "https://invidious.fdn.fr",
    "https://vid.puffyan.us",
    "https://invidious.nerdvpn.de",
  ];

  let lastError: Error | null = null;

  for (const instance of instances) {
    try {
      const res = await fetch(
        `${instance}/api/v1/playlists/${playlistId}?fields=title,author,authorThumbnails,videos`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (!res.ok) continue;

      const data = await res.json();

      const videos: Video[] = (data.videos || []).map(
        (v: { videoId: string; title: string; videoThumbnails?: { url: string }[]; lengthSeconds: number }, i: number) => ({
          id: v.videoId,
          title: v.title,
          thumbnail:
            v.videoThumbnails?.[0]?.url ||
            `https://i.ytimg.com/vi/${v.videoId}/mqdefault.jpg`,
          duration: formatDuration(v.lengthSeconds),
          position: i + 1,
          completed: false,
        })
      );

      return {
        title: data.title || "Unknown Playlist",
        channelTitle: data.author || "Unknown Channel",
        thumbnail:
          videos.length > 0
            ? `https://i.ytimg.com/vi/${videos[0].id}/mqdefault.jpg`
            : "",
        videos,
      };
    } catch (e) {
      lastError = e as Error;
      continue;
    }
  }

  throw new Error(
    lastError?.message ||
      "Could not fetch playlist data. Please check the URL and try again."
  );
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Generate a unique ID
 */
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/**
 * Get today's date as YYYY-MM-DD
 */
export function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

/**
 * Calculate days remaining
 */
export function getDaysRemaining(createdAt: string, targetDays: number): number {
  const created = new Date(createdAt);
  const deadline = new Date(created);
  deadline.setDate(deadline.getDate() + targetDays);
  const now = new Date();
  const diff = Math.ceil(
    (deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );
  return Math.max(0, diff);
}

/**
 * Calculate days elapsed since creation
 */
export function getDaysElapsed(createdAt: string): number {
  const created = new Date(createdAt);
  const now = new Date();
  return Math.max(
    1,
    Math.ceil((now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24))
  );
}
