import { Playlist } from "./types";

const STORAGE_KEY = "glorymeter_playlists";

export function getPlaylists(): Playlist[] {
  if (typeof window === "undefined") return [];
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

export function savePlaylist(playlist: Playlist): void {
  const playlists = getPlaylists();
  const idx = playlists.findIndex((p) => p.id === playlist.id);
  if (idx >= 0) {
    playlists[idx] = playlist;
  } else {
    playlists.push(playlist);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(playlists));
}

export function deletePlaylist(id: string): void {
  const playlists = getPlaylists().filter((p) => p.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(playlists));
}

export function getPlaylistById(id: string): Playlist | undefined {
  return getPlaylists().find((p) => p.id === id);
}
