"use client";

import { useRef, useState } from "react";
import { Playlist } from "@/lib/types";
import { getRankInfo } from "@/lib/rank";
import { calculatePlaylistWatchTime, getDaysElapsed } from "@/lib/youtube";
import { toPng } from "html-to-image";
import {
  Download,
  Share2,
  Check,
  X,
  Trophy,
  Flame,
  Clock,
  Sparkles,
  Zap,
} from "lucide-react";

interface GloryProofCardProps {
  playlist: Playlist;
  streak: number;
  onClose: () => void;
}

export default function GloryProofCard({
  playlist,
  streak,
  onClose,
}: GloryProofCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  const completed = playlist.videos.filter((v) => v.completed).length;
  const total = playlist.totalVideos;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const { currentTier } = getRankInfo(percent);
  const { completedFormatted, totalFormatted } = calculatePlaylistWatchTime(
    playlist.videos
  );
  const daysElapsed = getDaysElapsed(playlist.createdAt);
  const isComplete = completed === total;

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        quality: 0.95,
        pixelRatio: 2, // High resolution retina output
      });
      const link = document.createElement("a");
      link.download = `GloryMeter-${playlist.title.replace(/[^a-zA-Z0-9]/g, "-")}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to generate image:", err);
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyFlex = () => {
    const text = `🏆 GLORY CONQUERED on GloryMeter!\n\n` +
      `📺 Playlist: ${playlist.title}\n` +
      `⚡ Progress: ${completed}/${total} videos (${percent}%)\n` +
      `⏱️ Conquered: ${completedFormatted} of watch time\n` +
      `🔥 Max Streak: ${streak} days\n` +
      `🎖️ Rank: ${currentTier.icon} ${currentTier.title}\n\n` +
      `Track your grind at https://glorymeter.vercel.app`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto fade-in">
      <div className="relative w-full max-w-lg bg-[#111114] border border-border-bright rounded-3xl p-6 shadow-2xl">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-surface hover:bg-surface-hover text-text-muted hover:text-text-primary transition-all cursor-pointer z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Card to be exported */}
        <div className="overflow-hidden rounded-2xl mb-6">
          <div
            ref={cardRef}
            className="relative bg-gradient-to-br from-[#141418] via-[#09090b] to-[#18181c] border border-white/15 rounded-2xl p-6 sm:p-8 text-left shadow-2xl"
          >
            {/* Background subtle monochrome glow */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-white/[0.03] rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/[0.02] rounded-full blur-3xl pointer-events-none" />

            {/* Top Bar: Brand & Rank */}
            <div className="flex items-center justify-between mb-6 relative z-10">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-white" />
                </div>
                <div>
                  <span className="text-sm font-black tracking-wider gradient-text">
                    GLORYMETER
                  </span>
                  <p className="text-[10px] text-text-muted tracking-widest uppercase">
                    Proof of Grind
                  </p>
                </div>
              </div>

              {/* Rank Pill */}
              <div
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full border ${currentTier.bg} ${currentTier.border}`}
              >
                <span className="text-[10px] font-mono text-zinc-400">
                  {currentTier.icon}
                </span>
                <span className={`text-xs font-bold ${currentTier.color}`}>
                  {currentTier.title}
                </span>
              </div>
            </div>

            {/* Playlist Title */}
            <div className="mb-6 relative z-10">
              <h2 className="text-lg sm:text-xl font-bold text-text-primary line-clamp-2 mb-1">
                {playlist.title}
              </h2>
              <p className="text-xs text-text-muted">{playlist.channelTitle}</p>
            </div>

            {/* Big Progress Stat */}
            <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-4 mb-6 relative z-10">
              <div className="flex items-end justify-between mb-2">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-text-muted font-mono">
                    Completion Status
                  </span>
                  <p className="text-3xl font-black text-text-primary">
                    {percent}%
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-white">
                    {completed} of {total}
                  </span>
                  <p className="text-[11px] text-text-muted">Videos Mastered</p>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full h-2.5 bg-background/80 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-zinc-400 to-white"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-2.5 mb-6 relative z-10">
              <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-3 text-center">
                <Clock className="w-4 h-4 text-zinc-300 mx-auto mb-1" />
                <p className="text-sm font-bold text-text-primary">
                  {completedFormatted}
                </p>
                <p className="text-[10px] text-text-muted">Time Conquered</p>
              </div>

              <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-3 text-center">
                <Flame className="w-4 h-4 text-zinc-300 mx-auto mb-1" />
                <p className="text-sm font-bold text-text-primary">
                  {streak} Days
                </p>
                <p className="text-[10px] text-text-muted">Max Streak</p>
              </div>

              <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-3 text-center">
                <Trophy className="w-4 h-4 text-white mx-auto mb-1" />
                <p className="text-sm font-bold text-text-primary">
                  {daysElapsed} Days
                </p>
                <p className="text-[10px] text-text-muted">Total Grind</p>
              </div>
            </div>

            {/* Footer / Watermark */}
            <div className="flex items-center justify-between pt-3 border-t border-zinc-800 text-[10px] text-text-muted relative z-10">
              <span>Verified: {new Date().toLocaleDateString()}</span>
              <span className="font-mono text-zinc-300">glorymeter.vercel.app</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="flex-1 py-3 px-4 rounded-xl bg-accent hover:bg-accent-dim text-background font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {downloading ? (
              <span>Rendering...</span>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Download Trophy PNG
              </>
            )}
          </button>

          <button
            onClick={handleCopyFlex}
            className="py-3 px-4 rounded-xl bg-surface hover:bg-surface-hover border border-border text-text-primary text-sm font-medium transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-success" />
                Copied!
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                Copy Flex Text
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
