export interface Video {
  id: string;
  title: string;
  thumbnail: string;
  duration: string;
  position: number;
  completed: boolean;
  completedAt?: string; // ISO date string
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
