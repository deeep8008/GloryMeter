export interface Video {
  id: string;
  title: string;
  thumbnail: string;
  duration: string;
  durationSeconds?: number;
  position: number;
  completed: boolean;
  completedAt?: string; // ISO date string
  note?: string; // 1-line brain dump / key takeaway
}

export interface Playlist {
  id: string;
  playlistId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  videos: Video[];
  totalVideos: number;
  targetDays: number;
  createdAt: string;
  videosPerDay: number;
}

export interface DayLog {
  date: string; // YYYY-MM-DD
  completedVideoIds: string[];
}

export type ApproachTag = "Top-Down" | "Bottom-Up" | "Space-Optimized";

export interface DpStateNotes {
  state: string;
  transition: string;
  baseCase: string;
}

export interface DsaProblem {
  id: string;
  title: string; // e.g. "198. House Robber"
  url?: string;
  solved: boolean;
  solvedAt?: string;
  approaches: ApproachTag[];
  needsRevision?: boolean;
  notes?: string; // Multi-line Notion-style problem notes
  dpNotes?: DpStateNotes; // Legacy 3-line DP notes kept for backward compatibility
}

export interface PatternNode {
  id: string;
  name: string;
  targetCount: number;
  parentIds: string[]; // ["__root__"] for direct root children, or node IDs
  problems: DsaProblem[];
}

export interface DsaTopic {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  nodes: PatternNode[];
}

export interface GloryMeterBackup {
  version: number;
  exportedAt: string;
  playlists: Playlist[];
  dsaTopics: DsaTopic[];
}
