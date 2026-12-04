"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { Playlist, Video } from "@/lib/types";
import { savePlaylist } from "@/lib/store";
import {
  getDaysRemaining,
  getDaysElapsed,
  getTodayDate,
  calculatePlaylistWatchTime,
} from "@/lib/youtube";
import { getRankInfo } from "@/lib/rank";
import {
  playCheckSound,
  playUncheckSound,
  playLevelUpSound,
  playGlorySound,
} from "@/lib/sound";
import GrindHeatmap from "./GrindHeatmap";
import GloryProofCard from "./GloryProofCard";
import KnowledgeVaultModal from "./KnowledgeVaultModal";
import confetti from "canvas-confetti";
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
  Share2,
  Brain,
  MessageSquare,
  Sparkles,
  Zap,
} from "lucide-react";

interface PlaylistViewProps {
  playlist: Playlist;
  onBack: () => void;
  onUpdate: (playlist: Playlist) => void;
}

type FilterType = "all" | "pending" | "completed" | "today" | "hasNote";
type SortType = "position" | "title";

export default function PlaylistView({
  playlist,
  onBack,
  onUpdate,
}: PlaylistViewProps) {
  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");
  const [sort] = useState<SortType>("position");
  const [showStats, setShowStats] = useState(true);
  const [showProofCard, setShowProofCard] = useState(false);
  const [showKnowledgeVault, setShowKnowledgeVault] = useState(false);

  const prevPercentRef = useRef<number | null>(null);

  const today = getTodayDate();
  const completed = playlist.videos.filter((v) => v.completed).length;
  const total = playlist.totalVideos;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const daysRemaining = getDaysRemaining(playlist.createdAt, playlist.targetDays);
  const daysElapsed = getDaysElapsed(playlist.createdAt);
  const isComplete = completed === total && total > 0;

  // RPG Rank
  const { currentTier, nextTier, percentToNext } = getRankInfo(percent);

  // Watch Time Calculations
  const { completedFormatted, totalFormatted } = useMemo(
    () => calculatePlaylistWatchTime(playlist.videos),
    [playlist.videos]
  );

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

  // Streak & dates
  const completionDates = useMemo(
    () =>
      playlist.videos
        .filter((v) => v.completed && v.completedAt)
        .map((v) => v.completedAt!),
    [playlist.videos]
  );

  const uniqueDateStrings = useMemo(() => {
    return [...new Set(completionDates.map((d) => d.split("T")[0]))].sort().reverse();
  }, [completionDates]);

  let streak = 0;
  const checkDate = new Date();
  for (let i = 0; i < 365; i++) {
    const dateStr = checkDate.toISOString().split("T")[0];
    if (uniqueDateStrings.includes(dateStr)) {
      streak++;
    } else if (i > 0) {
      break;
    }
    checkDate.setDate(checkDate.getDate() - 1);
  }

  // Check for Rank level-up or 100% glory completion
  useEffect(() => {
    if (prevPercentRef.current !== null && prevPercentRef.current !== percent) {
      const prev = prevPercentRef.current;
      // Reached 100%
      if (percent === 100 && prev < 100) {
        playGlorySound();
        triggerGloryCelebration();
      } else if (percent > prev) {
        // Check if crossed 25, 50, 75 thresholds
        const thresholds = [25, 50, 75];
        const crossed = thresholds.some((t) => prev < t && percent >= t);
        if (crossed) {
          playLevelUpSound();
          triggerMicroCelebration();
        }
      }
    }
    prevPercentRef.current = percent;
  }, [percent]);

  const triggerMicroCelebration = () => {
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.8 },
        colors: ["#00F0FF", "#00FF9D", "#F8FAFC"],
      });
    } catch {
      // Ignore if confetti fails
    }
  };

  const triggerGloryCelebration = () => {
    try {
      const duration = 3.5 * 1000;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 5,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ["#00F0FF", "#00FF9D", "#F8FAFC", "#8B9EB3"],
        });
        confetti({
          particleCount: 5,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ["#00F0FF", "#00FF9D", "#F8FAFC", "#8B9EB3"],
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };
      frame();
    } catch {
      // Ignore
    }
  };

  // Filtered & sorted videos
  const filteredVideos = useMemo(() => {
    let vids = [...playlist.videos];

    if (search) {
      const q = search.toLowerCase();
      vids = vids.filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          (v.note && v.note.toLowerCase().includes(q))
      );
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
      case "hasNote":
        vids = vids.filter((v) => Boolean(v.note && v.note.trim().length > 0));
        break;
    }

    if (sort === "title") {
      vids.sort((a, b) => a.title.localeCompare(b.title));
    }

    return vids;
  }, [playlist.videos, filter, search, sort, today]);

  const toggleVideo = (videoId: string) => {
    const target = playlist.videos.find((v) => v.id === videoId);
    const willComplete = !target?.completed;

    if (willComplete) {
      playCheckSound();
      triggerMicroCelebration();
    } else {
      playUncheckSound();
    }

    const updated = {
      ...playlist,
      videos: playlist.videos.map((v) =>
        v.id === videoId
          ? {
              ...v,
              completed: willComplete,
              completedAt: willComplete ? new Date().toISOString() : undefined,
            }
          : v
      ),
    };
    savePlaylist(updated);
    onUpdate(updated);
  };

  const handleUpdateNote = (videoId: string, note: string) => {
    const updated = {
      ...playlist,
      videos: playlist.videos.map((v) =>
        v.id === videoId ? { ...v, note } : v
      ),
    };
    savePlaylist(updated);
    onUpdate(updated);
  };

  const markTodayBatch = (count: number) => {
    let marked = 0;
    playCheckSound();
    triggerMicroCelebration();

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

  const totalNotesCount = playlist.videos.filter(
    (v) => v.note && v.note.trim().length > 0
  ).length;

  return (
    <div className="max-w-4xl mx-auto fade-in pb-12">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="p-2 rounded-xl hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors cursor-pointer flex-shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-text-primary truncate">
              {playlist.title}
            </h1>
            <p className="text-xs text-text-muted">{playlist.channelTitle}</p>
          </div>
        </div>

        {/* Action Pills */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => setShowKnowledgeVault(true)}
            className="px-3 py-2 rounded-xl bg-[#0E151F] hover:bg-[#141E2B] border border-[#1B2838] hover:border-[#00F0FF]/50 text-[#F8FAFC] text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            title="View all your study notes"
          >
            <Brain className="w-3.5 h-3.5 text-[#00F0FF]" />
            <span className="hidden sm:inline">Vault</span>
            {totalNotesCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#00F0FF] text-[#070B10] text-[10px] flex items-center justify-center font-bold">
                {totalNotesCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setShowProofCard(true)}
            className="px-3.5 py-2 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] text-[#070B10] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_0_16px_rgba(0,240,255,0.2)]"
            title="Generate shareable trophy graphic"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export Glory</span>
          </button>
        </div>
      </div>

      {/* RPG Rank Banner */}
      <div
        className={`glass rounded-2xl p-4 sm:p-5 mb-6 border ${currentTier.border} relative overflow-hidden`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-xl ${currentTier.bg} border ${currentTier.border} flex items-center justify-center text-sm font-mono font-bold text-[#F8FAFC] flex-shrink-0`}
            >
              {currentTier.icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-mono font-bold tracking-widest px-2 py-0.5 rounded bg-[#070B10] border border-[#1B2838] text-[#00F0FF]">
                  Rank {currentTier.rank}
                </span>
                <h3 className={`text-base font-black ${currentTier.color}`}>
                  {currentTier.title}
                </h3>
              </div>
              <p className="text-xs text-[#8B9EB3] mt-0.5 italic">
                &quot;{currentTier.motto}&quot;
              </p>
            </div>
          </div>

          {/* Next rank status */}
          <div className="sm:text-right">
            {nextTier ? (
              <div>
                <p className="text-xs text-[#8B9EB3]">
                  Next Tier:{" "}
                  <span className="font-semibold text-[#F8FAFC]">
                    {nextTier.title} ({nextTier.minPercent}%)
                  </span>
                </p>
                <p className="text-[11px] text-[#00F0FF] mt-0.5">
                  {percentToNext}% progress toward next rank
                </p>
              </div>
            ) : (
              <span className="text-xs font-bold text-[#00FF9D] flex items-center sm:justify-end gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Max Rank Achieved
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Core Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard
          icon={<Target className="w-4 h-4" />}
          label="Progress"
          value={`${completed}/${total}`}
          accent={isComplete ? "success" : "accent"}
        />
        <StatCard
          icon={<Clock className="w-4 h-4" />}
          label="Watch Conquered"
          value={completedFormatted}
          subValue={`of ${totalFormatted}`}
          accent="accent"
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
          value={`${todayCompletions} vids`}
          accent="success"
        />
      </div>

      {/* Overall Progress Bar */}
      <div className="glass rounded-2xl p-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-[#8B9EB3]">Overall Mastery</span>
          <span className="text-2xl font-black gradient-text">{percent}%</span>
        </div>
        <div className="relative h-4 bg-[#070B10] rounded-full overflow-hidden">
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
          {/* Expected progress indicator marker */}
          {!isComplete && (
            <div
              className="absolute top-0 h-full w-0.5 bg-[#F8FAFC]/60"
              style={{
                left: `${Math.round((expectedProgress / total) * 100)}%`,
              }}
              title={`Expected: ${expectedProgress} videos`}
            />
          )}
        </div>

        <div className="flex items-center justify-between mt-2.5">
          <span
            className={`text-xs font-medium ${
              isAhead ? "text-[#00FF9D]" : "text-[#8B9EB3]"
            }`}
          >
            {isAhead ? "Ahead of target schedule" : "Push harder"}
          </span>
          {!isComplete && (
            <span className="text-xs text-[#8B9EB3]">
              Need ~{neededPerDay}/day to finish on time ({daysRemaining}d left)
            </span>
          )}
        </div>
      </div>

      {/* Quick Action & Heatmap toggle */}
      <div className="flex gap-3 mb-6">
        {!isComplete && (
          <button
            onClick={() => markTodayBatch(playlist.videosPerDay)}
            className="flex-1 py-3 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] text-[#070B10] font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_16px_rgba(0,240,255,0.2)]"
          >
            <Play className="w-4 h-4 fill-current" />
            Log Today ({playlist.videosPerDay} videos)
          </button>
        )}
        <button
          onClick={() => setShowStats(!showStats)}
          className={`px-4 py-3 rounded-xl border text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
            showStats
              ? "bg-[#0E151F] border-[#00F0FF]/50 text-[#00F0FF]"
              : "bg-[#0E151F] border-[#1B2838] text-[#8B9EB3]"
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>{showStats ? "Hide Heatmap" : "View Heatmap"}</span>
        </button>
      </div>

      {/* GitHub-Style Grind Heatmap */}
      {showStats && (
        <div className="mb-6">
          <GrindHeatmap
            completionDates={completionDates}
            createdAt={playlist.createdAt}
          />
        </div>
      )}

      {/* Completion Banner */}
      {isComplete && (
        <div className="glass rounded-2xl p-8 mb-6 text-center border-[#00FF9D] glow-success fade-in relative overflow-hidden">
          <Trophy className="w-16 h-16 text-[#00FF9D] mx-auto mb-4 animate-bounce" />
          <h2 className="text-2xl font-black text-[#00FF9D] mb-2">
            GLORY ACHIEVED
          </h2>
          <p className="text-[#8B9EB3] text-sm max-w-md mx-auto mb-5">
            You conquered all {total} videos ({totalFormatted} of study time) in{" "}
            {daysElapsed} days!
          </p>
          <button
            onClick={() => setShowProofCard(true)}
            className="px-6 py-2.5 rounded-xl bg-[#00FF9D] hover:bg-[#00D986] text-[#070B10] font-bold text-sm transition-all inline-flex items-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            Claim & Share Proof of Grind
          </button>
        </div>
      )}

      {/* Filter + Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5E7187]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search videos or personal notes..."
            className="w-full bg-[#0E151F] border border-[#1B2838] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF] transition-all"
          />
        </div>
        <div className="flex gap-1 bg-[#0E151F] rounded-xl p-1 border border-[#1B2838] overflow-x-auto">
          {(
            [
              { key: "all", label: "All" },
              { key: "pending", label: "Pending" },
              { key: "completed", label: "Done" },
              { key: "today", label: "Today" },
              { key: "hasNote", label: "Notes" },
            ] as { key: FilterType; label: string }[]
          ).map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                filter === f.key
                  ? "bg-[#00F0FF] text-[#070B10]"
                  : "text-[#8B9EB3] hover:text-[#F8FAFC]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Video count notice */}
      <p className="text-xs text-text-muted mb-3 flex items-center justify-between">
        <span>
          Showing {filteredVideos.length} of {total} videos
        </span>
        <span className="text-[11px] text-text-muted">
          💡 Click 💬 icon to write 1-line takeaways
        </span>
      </p>

      {/* Video List */}
      <div className="space-y-2">
        {filteredVideos.map((video) => (
          <VideoRow
            key={video.id}
            video={video}
            onToggle={() => toggleVideo(video.id)}
            onUpdateNote={(note) => handleUpdateNote(video.id, note)}
          />
        ))}
      </div>

      {filteredVideos.length === 0 && (
        <div className="text-center py-12 text-text-muted">
          <Filter className="w-8 h-8 mx-auto mb-3 opacity-50" />
          <p className="text-sm">No videos match your filter</p>
        </div>
      )}

      {/* Modals */}
      {showProofCard && (
        <GloryProofCard
          playlist={playlist}
          streak={streak}
          onClose={() => setShowProofCard(false)}
        />
      )}

      {showKnowledgeVault && (
        <KnowledgeVaultModal
          playlistTitle={playlist.title}
          videos={playlist.videos}
          onClose={() => setShowKnowledgeVault(false)}
        />
      )}
    </div>
  );
}

function VideoRow({
  video,
  onToggle,
  onUpdateNote,
}: {
  video: Video;
  onToggle: () => void;
  onUpdateNote: (note: string) => void;
}) {
  const [editingNote, setEditingNote] = useState(false);
  const [noteText, setNoteText] = useState(video.note || "");

  const handleSaveNote = () => {
    onUpdateNote(noteText.trim());
    setEditingNote(false);
  };

  return (
    <div
      className={`rounded-xl border transition-all p-3 ${
        video.completed
          ? "bg-[#0E151F] border-[#00FF9D]/30"
          : "bg-[#0B1017] border-[#1B2838] hover:border-[#273A50]"
      }`}
    >
      <div className="flex items-center gap-3">
        {/* Toggle Checkbox */}
        <button
          className="flex-shrink-0 cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          title={video.completed ? "Mark incomplete" : "Mark complete"}
        >
          {video.completed ? (
            <CheckCircle2 className="w-5 h-5 text-[#00FF9D] check-pop" />
          ) : (
            <Circle className="w-5 h-5 text-[#5E7187] hover:text-[#00F0FF] transition-colors" />
          )}
        </button>

        {/* Position */}
        <span className="text-xs text-[#5E7187] w-6 text-right flex-shrink-0 font-mono">
          {video.position}
        </span>

        {/* Title */}
        <div className="flex-1 min-w-0" onClick={onToggle}>
          <p
            className={`text-sm cursor-pointer truncate ${
              video.completed
                ? "text-[#8B9EB3] line-through"
                : "text-[#F8FAFC]"
            }`}
          >
            {video.title}
          </p>
        </div>

        {/* Duration */}
        <span className="text-xs text-[#5E7187] flex-shrink-0 font-mono">
          {video.duration}
        </span>

        {/* Brain Dump Note toggle icon */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setEditingNote(!editingNote);
          }}
          className={`p-1.5 rounded-lg transition-all flex-shrink-0 cursor-pointer ${
            video.note
              ? "text-[#00F0FF] bg-[#00F0FF]/10 hover:bg-[#00F0FF]/20"
              : "text-[#5E7187] hover:text-[#F8FAFC] hover:bg-[#141E2B]"
          }`}
          title={video.note ? "Edit Takeaway Note" : "Add 1-Line Takeaway"}
        >
          <MessageSquare className="w-4 h-4" />
        </button>

        {/* YouTube Watch Link */}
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

      {/* Note view/edit section */}
      {(editingNote || video.note) && (
        <div className="mt-2.5 pt-2 border-t border-[#1B2838] pl-9 pr-2">
          {editingNote ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSaveNote()}
                placeholder="Write a 1-line key takeaway... (e.g. '0/1 Knapsack recurrence')"
                className="flex-1 bg-[#070B10] border border-[#1B2838] rounded-lg px-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF]"
                autoFocus
              />
              <button
                onClick={handleSaveNote}
                className="px-2.5 py-1.5 rounded-lg bg-[#00F0FF] text-[#070B10] text-xs font-bold cursor-pointer"
              >
                Save
              </button>
              <button
                onClick={() => setEditingNote(false)}
                className="px-2 py-1.5 text-xs text-[#8B9EB3] hover:text-[#F8FAFC] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div
              onClick={() => setEditingNote(true)}
              className="flex items-center gap-2 text-xs text-[#F8FAFC] font-mono bg-[#070B10] border border-[#1B2838] rounded-lg px-2.5 py-1 cursor-pointer hover:border-[#00F0FF]/50 transition-colors"
              title="Click to edit"
            >
              <span className="text-[10px] text-[#00F0FF] uppercase tracking-wider font-bold">
                Note:
              </span>
              <span className="truncate flex-1">{video.note}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  subValue,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  subValue?: string;
  accent: string;
}) {
  const colorMap: Record<string, string> = {
    accent: "text-[#00F0FF] border-[#1B2838] bg-[#0E151F]",
    success: "text-[#00FF9D] border-[#1B2838] bg-[#0E151F]",
    warning: "text-[#00F0FF] border-[#1B2838] bg-[#0E151F]",
    danger: "text-danger border-danger/20 bg-danger/5",
  };
  const cls = colorMap[accent] || colorMap.accent;

  return (
    <div className={`rounded-xl border p-3 ${cls}`}>
      <div className="flex items-center gap-1.5 mb-1 opacity-70">{icon}</div>
      <p className="text-lg font-bold leading-tight">{value}</p>
      {subValue && (
        <p className="text-[10px] text-text-muted font-mono">{subValue}</p>
      )}
      <p className="text-xs opacity-60 mt-0.5">{label}</p>
    </div>
  );
}
