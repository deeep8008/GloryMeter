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
      className={`rounded-2xl p-5 cursor-pointer transition-all duration-300 hover:scale-[1.01] group fade-in border bg-[#0E151F] ${
        isComplete
          ? "border-[#00FF9D] shadow-[0_0_18px_rgba(0,255,157,0.2)]"
          : completed > 0
          ? "border-[#1B2838] hover:border-[#00F0FF]"
          : "border-[#1B2838] hover:border-[#273A50]"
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
              className="w-14 h-10 rounded-lg object-cover flex-shrink-0 border border-[#1B2838]"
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
            <h3 className="font-semibold text-[#F8FAFC] truncate text-sm">
              {playlist.title}
            </h3>
            <p className="text-xs text-[#8B9EB3]">{playlist.channelTitle}</p>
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
            className="p-1.5 rounded-lg hover:bg-danger/10 text-[#5E7187] hover:text-danger transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
            title="Delete playlist"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <ChevronRight className="w-5 h-5 text-[#5E7187] group-hover:text-[#00F0FF] transition-colors" />
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative h-2.5 bg-[#070B10] rounded-full overflow-hidden mb-4">
        <div
          className={`absolute left-0 top-0 h-full rounded-full transition-all duration-700 ${
            isComplete
              ? "bg-[#00FF9D]"
              : "bg-gradient-to-r from-[#00F0FF] to-[#00FF9D]"
          }`}
          style={{ width: `${percent}%` }}
        />
        {!isComplete && percent > 0 && (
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
              <Trophy className="w-3.5 h-3.5 text-[#00FF9D]" />
            ) : (
              <TrendingUp
                className={`w-3.5 h-3.5 ${
                  isAhead ? "text-[#00FF9D]" : "text-[#00F0FF]"
                }`}
              />
            )}
            <span className="text-[#8B9EB3] font-medium">
              {completed}/{total}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <Clock className="w-3.5 h-3.5 text-[#5E7187]" />
            <span className="text-[#8B9EB3]">
              {completedFormatted} / {totalFormatted}
            </span>
          </div>

          {streak > 0 && (
            <div className="flex items-center gap-1.5 text-xs">
              <Flame className="w-3.5 h-3.5 text-[#00F0FF]" />
              <span className="text-[#00F0FF] font-semibold">{streak}d streak</span>
            </div>
          )}
        </div>

        <span
          className={`text-sm font-bold font-mono ${
            isComplete ? "text-[#00FF9D]" : "text-[#00F0FF]"
          }`}
        >
          {percent}%
        </span>
      </div>
    </div>
  );
}
