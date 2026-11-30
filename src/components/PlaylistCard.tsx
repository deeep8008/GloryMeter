"use client";

import { Playlist } from "@/lib/types";
import {
  Trophy,
  Clock,
  Flame,
  TrendingUp,
  ChevronRight,
  Trash2,
} from "lucide-react";
import { getDaysRemaining, getDaysElapsed, calculatePlaylistWatchTime } from "@/lib/youtube";
import { getRankInfo } from "@/lib/rank";

interface PlaylistCardProps {
  playlist: Playlist;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function PlaylistCard({
  playlist,
  onSelect,
  onDelete,
}: PlaylistCardProps) {
  const completed = playlist.videos.filter((v) => v.completed).length;
  const total = playlist.totalVideos;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const daysRemaining = getDaysRemaining(playlist.createdAt, playlist.targetDays);
  const daysElapsed = getDaysElapsed(playlist.createdAt);
  const isComplete = completed === total && total > 0;

  // RPG Rank
  const { currentTier } = getRankInfo(percent);

  // Watch Time
  const { completedFormatted, totalFormatted } = calculatePlaylistWatchTime(
    playlist.videos
  );

  // Calculate if on track
  const expectedProgress = Math.min(
    (daysElapsed / playlist.targetDays) * total,
    total
  );
  const isAhead = completed >= expectedProgress;

  // Streak
  const todayStr = new Date().toISOString().split("T")[0];
  const completionDates = playlist.videos
    .filter((v) => v.completed && v.completedAt)
    .map((v) => v.completedAt!.split("T")[0]);
  const uniqueDates = [...new Set(completionDates)].sort().reverse();
  let streak = 0;
  const checkDate = new Date();
  for (let i = 0; i < 365; i++) {
    const dateStr = checkDate.toISOString().split("T")[0];
    if (uniqueDates.includes(dateStr)) {
      streak++;
    } else if (i > 0) {
      break;
    }
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return (
    <div
      className={`glass rounded-2xl p-5 cursor-pointer transition-all duration-300 hover:border-accent/40 hover:scale-[1.01] group fade-in ${
        isComplete ? "border-success/30 glow-success" : ""
      }`}
      onClick={() => onSelect(playlist.id)}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {playlist.thumbnail && (
            <img
              src={playlist.thumbnail}
              alt={playlist.title}
              className="w-14 h-10 rounded-lg object-cover flex-shrink-0 border border-white/10"
            />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${currentTier.bg} ${currentTier.border} ${currentTier.color}`}
              >
                {currentTier.icon} {currentTier.title}
              </span>
            </div>
            <h3 className="font-semibold text-text-primary truncate text-sm">
              {playlist.title}
            </h3>
            <p className="text-xs text-text-muted">{playlist.channelTitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (confirm("Delete this playlist tracker?")) {
                onDelete(playlist.id);
              }
            }}
            className="p-1.5 rounded-lg hover:bg-danger/10 text-text-muted hover:text-danger transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
            title="Delete playlist"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <ChevronRight className="w-5 h-5 text-text-muted group-hover:text-accent transition-colors" />
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative h-2.5 bg-background rounded-full overflow-hidden mb-4">
        <div
          className={`absolute left-0 top-0 h-full rounded-full transition-all duration-700 ${
            isComplete
              ? "bg-gradient-to-r from-success to-emerald-400"
              : "bg-gradient-to-r from-accent to-cyan-400"
          }`}
          style={{ width: `${percent}%` }}
        />
        {!isComplete && (
          <div
            className="absolute top-0 h-full shimmer rounded-full"
            style={{ width: `${percent}%` }}
          />
        )}
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-xs">
            {isComplete ? (
              <Trophy className="w-3.5 h-3.5 text-success" />
            ) : (
              <TrendingUp
                className={`w-3.5 h-3.5 ${isAhead ? "text-success" : "text-warning"}`}
              />
            )}
            <span className="text-text-secondary font-medium">
              {completed}/{total}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <Clock className="w-3.5 h-3.5 text-text-muted" />
            <span className="text-text-secondary">
              {completedFormatted} / {totalFormatted}
            </span>
          </div>

          {streak > 0 && (
            <div className="flex items-center gap-1.5 text-xs">
              <Flame className="w-3.5 h-3.5 text-warning" />
              <span className="text-text-secondary">{streak}d streak</span>
            </div>
          )}
        </div>

        <span
          className={`text-sm font-bold ${
            isComplete ? "text-success" : "text-accent"
          }`}
        >
          {percent}%
        </span>
      </div>
    </div>
  );
}
