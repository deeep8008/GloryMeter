import { DsaTopic, GloryMeterBackup, Playlist } from "./types";
import { createSeedDpTopic } from "./dsaSeed";

const STORAGE_KEY = "glorymeter_playlists";
const DSA_STORAGE_KEY = "glorymeter_dsa_topics";
const DSA_SEEDED_KEY = "glorymeter_dsa_seeded";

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

/**
 * DSA Topics persistence (isolated from YouTube playlist localStorage key)
 */
export function getDsaTopics(): DsaTopic[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(DSA_STORAGE_KEY);
  const alreadySeeded = localStorage.getItem(DSA_SEEDED_KEY);

  if (!raw && !alreadySeeded) {
    const starter = [createSeedDpTopic()];
    localStorage.setItem(DSA_STORAGE_KEY, JSON.stringify(starter));
    localStorage.setItem(DSA_SEEDED_KEY, "1");
    return starter;
  }

  return raw ? JSON.parse(raw) : [];
}

export function saveDsaTopic(topic: DsaTopic): void {
  const topics = getDsaTopics();
  const idx = topics.findIndex((t) => t.id === topic.id);
  if (idx >= 0) {
    topics[idx] = topic;
  } else {
    topics.push(topic);
  }
  localStorage.setItem(DSA_STORAGE_KEY, JSON.stringify(topics));
  localStorage.setItem(DSA_SEEDED_KEY, "1");
}

export function deleteDsaTopic(id: string): void {
  const topics = getDsaTopics().filter((t) => t.id !== id);
  localStorage.setItem(DSA_STORAGE_KEY, JSON.stringify(topics));
  localStorage.setItem(DSA_SEEDED_KEY, "1");
}

/**
 * Backup & Restore (both playlists and DSA topics)
 */
export function exportBackup(): GloryMeterBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    playlists: getPlaylists(),
    dsaTopics: getDsaTopics(),
  };
}

export function importBackup(jsonText: string): {
  playlists: Playlist[];
  dsaTopics: DsaTopic[];
} {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Invalid backup file format.");
  }

  const playlists = Array.isArray(parsed.playlists)
    ? (parsed.playlists as Playlist[])
    : getPlaylists();
  const dsaTopics = Array.isArray(parsed.dsaTopics)
    ? (parsed.dsaTopics as DsaTopic[])
    : getDsaTopics();

  localStorage.setItem(STORAGE_KEY, JSON.stringify(playlists));
  localStorage.setItem(DSA_STORAGE_KEY, JSON.stringify(dsaTopics));
  localStorage.setItem(DSA_SEEDED_KEY, "1");

  return { playlists, dsaTopics };
}
