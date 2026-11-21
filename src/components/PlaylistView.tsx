"use client";

import { useState, useMemo } from "react";
import { Playlist, Video } from "@/lib/types";
import { savePlaylist } from "@/lib/store";
import { getDaysRemaining, getDaysElapsed, getTodayDate } from "@/lib/youtube";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Trophy,
  Target,
  Clock,
  Flame,
  TrendingUp,
  Calendar,
  Play,
  Search,
  Filter,
  BarChart3,
} from "lucide-react";

interface PlaylistViewProps {
  playlist: Playlist;
  onBack: () => void;
  onUpdate: (playlist: Playlist) => void;
}

type FilterType = "all" | "pending" | "completed" | "today";
type SortType = "position" | "title";

export default function PlaylistView({
  playlist,
  onBack,
  onUpdate,
}: PlaylistViewProps) {
  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");
  const [sort] = useState<SortType>("position");
  const [showStats, setShowStats] = useState(false);

  const today = getTodayDate();
  const completed = playlist.videos.filter((v) => v.completed).length;
  const total = playlist.totalVideos;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const daysRemaining = getDaysRemaining(playlist.createdAt, playlist.targetDays);
  const daysElapsed = getDaysElapsed(playlist.createdAt);
  const isComplete = completed === total;

  // Today's completions
  const todayCompletions = playlist.videos.filter(
    (v) => v.completed && v.completedAt?.startsWith(today)
  ).length;

  // Videos per day needed
  const remaining = total - completed;
  const neededPerDay =
    daysRemaining > 0 ? Math.ceil(remaining / daysRemaining) : remaining;

  // Expected vs actual
  const expectedProgress = Math.min(
    Math.round((daysElapsed / playlist.targetDays) * total),
    total
  );
  const isAhead = completed >= expectedProgress;

  // Streak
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

  // Daily breakdown for chart (last 14 days)
  const dailyStats = useMemo(() => {
    const stats: { date: string; count: number; label: string }[] = [];
    const d = new Date();
    for (let i = 13; i >= 0; i--) {
      const date = new Date(d);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      const count = completionDates.filter((cd) => cd === dateStr).length;
      stats.push({
        date: dateStr,
        count,
        label: date.toLocaleDateString("en", { weekday: "short", day: "numeric" }),
      });
    }
    return stats;
  }, [completionDates]);

  const maxDaily = Math.max(...dailyStats.map((d) => d.count), 1);

  // Filtered & sorted videos
  const filteredVideos = useMemo(() => {
    let vids = [...playlist.videos];

    if (search) {
      const q = search.toLowerCase();
      vids = vids.filter((v) => v.title.toLowerCase().includes(q));
    }

    switch (filter) {
      case "pending":
        vids = vids.filter((v) => !v.completed);
        break;
      case "completed":
        vids = vids.filter((v) => v.completed);
        break;
      case "today":
        vids = vids.filter(
          (v) => v.completed && v.completedAt?.startsWith(today)
        );
        break;
    }

    if (sort === "title") {
      vids.sort((a, b) => a.title.localeCompare(b.title));
    }

    return vids;
  }, [playlist.videos, filter, search, sort, today]);

  const toggleVideo = (videoId: string) => {
    const updated = {
      ...playlist,
      videos: playlist.videos.map((v) =>
        v.id === videoId
          ? {
              ...v,
              completed: !v.completed,
              completedAt: !v.completed ? new Date().toISOString() : undefined,
            }
          : v
      ),
    };
    savePlaylist(updated);
    onUpdate(updated);
  };

  const markTodayBatch = (count: number) => {
    let marked = 0;
    const updated = {
      ...playlist,
      videos: playlist.videos.map((v) => {
        if (!v.completed && marked < count) {
          marked++;
          return { ...v, completed: true, completedAt: new Date().toISOString() };
        }
        return v;
      }),
    };
    savePlaylist(updated);
    onUpdate(updated);
  };

  return (
    <div className="max-w-4xl mx-auto fade-in">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={onBack}
          className="p-2 rounded-xl hover:bg-surface-hover transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 text-text-secondary" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-text-primary truncate">
            {playlist.title}
          </h1>
          <p className="text-sm text-text-muted">{playlist.channelTitle}</p>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard
          icon={<Target className="w-4 h-4" />}
          label="Progress"
          value={`${completed}/${total}`}
          accent={isComplete ? "success" : "accent"}
        />
        <StatCard
          icon={<Clock className="w-4 h-4" />}
          label="Days Left"
          value={isComplete ? "Done!" : `${daysRemaining}`}
          accent={daysRemaining <= 3 && !isComplete ? "danger" : "accent"}
        />
        <StatCard
          icon={<Flame className="w-4 h-4" />}
          label="Streak"
          value={`${streak}d`}
          accent="warning"
        />
        <StatCard
          icon={<TrendingUp className="w-4 h-4" />}
          label="Today"
          value={`${todayCompletions}`}
          accent="success"
        />
      </div>

      {/* Big Progress Bar */}
      <div className="glass rounded-2xl p-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-text-secondary">Overall Progress</span>
          <span
            className={`text-2xl font-black ${
              isComplete ? "text-success" : "gradient-text"
            }`}
          >
            {percent}%
          </span>
        </div>
        <div className="relative h-4 bg-background rounded-full overflow-hidden">
          <div
            className={`absolute left-0 top-0 h-full rounded-full transition-all duration-700 ${
              isComplete
                ? "bg-gradient-to-r from-success to-emerald-400"
                : "bg-gradient-to-r from-accent via-purple-400 to-cyan-400"
            }`}
            style={{ width: `${percent}%` }}
          />
          {!isComplete && (
            <div
              className="absolute top-0 h-full shimmer rounded-full"
              style={{ width: `${percent}%` }}
            />
          )}
          {/* Expected marker */}
          {!isComplete && (
            <div
              className="absolute top-0 h-full w-0.5 bg-warning/60"
              style={{
                left: `${Math.round((expectedProgress / total) * 100)}%`,
              }}
              title={`Expected: ${expectedProgress} videos`}
            />
          )}
        </div>
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs text-text-muted">
            {isAhead ? "🔥 Ahead of schedule!" : "⚡ Push harder!"}
          </span>
          {!isComplete && (
            <span className="text-xs text-text-muted">
              Need ~{neededPerDay}/day to finish on time
            </span>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      {!isComplete && (
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => markTodayBatch(playlist.videosPerDay)}
            className="flex-1 py-3 rounded-xl bg-accent/10 hover:bg-accent/20 border border-accent/20 text-accent font-medium transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Log Today ({playlist.videosPerDay} videos)
          </button>
          <button
            onClick={() => setShowStats(!showStats)}
            className="px-4 py-3 rounded-xl bg-surface hover:bg-surface-hover border border-border text-text-secondary transition-all cursor-pointer"
          >
            <BarChart3 className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Activity Chart */}
      {showStats && (
        <div className="glass rounded-2xl p-5 mb-6 fade-in">
          <h3 className="text-sm font-medium text-text-secondary mb-4 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Last 14 Days Activity
          </h3>
          <div className="flex items-end gap-1 h-24">
            {dailyStats.map((day) => (
              <div
                key={day.date}
                className="flex-1 flex flex-col items-center gap-1"
              >
                <span className="text-[10px] text-text-muted">
                  {day.count > 0 ? day.count : ""}
                </span>
                <div
                  className={`w-full rounded-t-sm transition-all ${
                    day.count > 0
                      ? "bg-gradient-to-t from-accent to-accent/60"
                      : "bg-border/30"
                  }`}
                  style={{
                    height: `${Math.max(4, (day.count / maxDaily) * 80)}%`,
                  }}
                />
                <span className="text-[9px] text-text-muted truncate w-full text-center">
                  {day.label.split(" ")[0]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {isComplete && (
        <div className="glass rounded-2xl p-8 mb-6 text-center glow-success fade-in">
          <Trophy className="w-16 h-16 text-success mx-auto mb-4" />
          <h2 className="text-2xl font-black text-success mb-2">
            GLORY ACHIEVED! 🏆
          </h2>
          <p className="text-text-secondary">
            You completed all {total} videos
            {daysElapsed <= playlist.targetDays
              ? ` in ${daysElapsed} days — ahead of your ${playlist.targetDays}-day goal!`
              : ` in ${daysElapsed} days. The grind is real.`}
          </p>
        </div>
      )}

      {/* Filter + Search */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search videos..."
            className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/50 transition-all"
          />
        </div>
        <div className="flex gap-1.5 bg-surface rounded-xl p-1 border border-border">
          {(
            [
              { key: "all", label: "All" },
              { key: "pending", label: "Pending" },
              { key: "completed", label: "Done" },
              { key: "today", label: "Today" },
            ] as { key: FilterType; label: string }[]
          ).map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                filter === f.key
                  ? "bg-accent text-white"
                  : "text-text-muted hover:text-text-secondary"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Video count */}
      <p className="text-xs text-text-muted mb-3">
        Showing {filteredVideos.length} of {total} videos
      </p>

      {/* Video List */}
      <div className="space-y-1.5">
        {filteredVideos.map((video) => (
          <VideoRow
            key={video.id}
            video={video}
            onToggle={() => toggleVideo(video.id)}
          />
        ))}
      </div>

      {filteredVideos.length === 0 && (
        <div className="text-center py-12 text-text-muted">
          <Filter className="w-8 h-8 mx-auto mb-3 opacity-50" />
          <p className="text-sm">No videos match your filter</p>
        </div>
      )}
    </div>
  );
}

function VideoRow({
  video,
  onToggle,
}: {
  video: Video;
  onToggle: () => void;
}) {
  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-xl transition-all cursor-pointer group ${
        video.completed
          ? "bg-success/5 hover:bg-success/10"
          : "hover:bg-surface-hover"
      }`}
      onClick={onToggle}
    >
      <button className="flex-shrink-0 cursor-pointer" onClick={(e) => { e.stopPropagation(); onToggle(); }}>
        {video.completed ? (
          <CheckCircle2 className="w-5 h-5 text-success check-pop" />
        ) : (
          <Circle className="w-5 h-5 text-text-muted group-hover:text-accent transition-colors" />
        )}
      </button>

      <span className="text-xs text-text-muted w-6 text-right flex-shrink-0">
        {video.position}
      </span>

      <div className="flex-1 min-w-0">
        <p
          className={`text-sm truncate ${
            video.completed
              ? "text-text-muted line-through"
              : "text-text-primary"
          }`}
        >
          {video.title}
        </p>
      </div>

      <span className="text-xs text-text-muted flex-shrink-0">
        {video.duration}
      </span>

      <a
        href={`https://youtube.com/watch?v=${video.id}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="p-1.5 rounded-lg hover:bg-red-500/10 transition-all flex-shrink-0"
        title="Watch on YouTube"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
          <rect x="2" y="4" width="20" height="16" rx="4" fill="#FF0000" />
          <path d="M10 8.5V15.5L16 12L10 8.5Z" fill="white" />
        </svg>
      </a>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent: string;
}) {
  const colorMap: Record<string, string> = {
    accent: "text-accent border-accent/20 bg-accent/5",
    success: "text-success border-success/20 bg-success/5",
    warning: "text-warning border-warning/20 bg-warning/5",
    danger: "text-danger border-danger/20 bg-danger/5",
  };
  const cls = colorMap[accent] || colorMap.accent;

  return (
    <div className={`rounded-xl border p-3 ${cls}`}>
      <div className="flex items-center gap-1.5 mb-1 opacity-70">{icon}</div>
      <p className="text-lg font-bold">{value}</p>
      <p className="text-xs opacity-60">{label}</p>
    </div>
  );
}
