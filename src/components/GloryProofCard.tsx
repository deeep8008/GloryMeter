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
      <div className="relative w-full max-w-lg bg-[#0E151F] border border-[#1B2838] rounded-3xl p-6 shadow-2xl">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-[#070B10] hover:bg-[#141E2B] text-[#8B9EB3] hover:text-[#F8FAFC] transition-all cursor-pointer z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Card to be exported */}
        <div className="overflow-hidden rounded-2xl mb-6">
          <div
            ref={cardRef}
            className="relative bg-gradient-to-br from-[#0E151F] via-[#070B10] to-[#0B1017] border border-[#00F0FF]/40 rounded-2xl p-6 sm:p-8 text-left shadow-2xl"
          >
            {/* Background subtle Cyber-Cyan & Mint glow */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-[#00F0FF]/[0.06] rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#00FF9D]/[0.05] rounded-full blur-3xl pointer-events-none" />

            {/* Top Bar: Brand & Rank */}
            <div className="flex items-center justify-between mb-6 relative z-10">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/40 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-[#00F0FF]" />
                </div>
                <div>
                  <span className="text-sm font-black tracking-wider gradient-text">
                    GLORYMETER
                  </span>
                  <p className="text-[10px] text-[#8B9EB3] tracking-widest uppercase">
                    Proof of Grind
                  </p>
                </div>
              </div>

              {/* Rank Pill */}
              <div
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full border ${currentTier.bg} ${currentTier.border}`}
              >
                <span className="text-[10px] font-mono text-[#8B9EB3]">
                  {currentTier.icon}
                </span>
                <span className={`text-xs font-bold ${currentTier.color}`}>
                  {currentTier.title}
                </span>
              </div>
            </div>

            {/* Playlist Title */}
            <div className="mb-6 relative z-10">
              <h2 className="text-lg sm:text-xl font-bold text-[#F8FAFC] line-clamp-2 mb-1">
                {playlist.title}
              </h2>
              <p className="text-xs text-[#8B9EB3]">{playlist.channelTitle}</p>
            </div>

            {/* Big Progress Stat */}
            <div className="bg-[#070B10]/90 border border-[#1B2838] rounded-xl p-4 mb-6 relative z-10">
              <div className="flex items-end justify-between mb-2">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#8B9EB3] font-mono">
                    Completion Status
                  </span>
                  <p className="text-3xl font-black text-[#F8FAFC]">
                    {percent}%
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-[#00FF9D]">
                    {completed} of {total}
                  </span>
                  <p className="text-[11px] text-[#8B9EB3]">Videos Mastered</p>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full h-2.5 bg-[#0B1017] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#00F0FF] to-[#00FF9D]"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-2.5 mb-6 relative z-10">
              <div className="bg-[#070B10]/80 border border-[#1B2838] rounded-xl p-3 text-center">
                <Clock className="w-4 h-4 text-[#00F0FF] mx-auto mb-1" />
                <p className="text-sm font-bold text-[#F8FAFC]">
                  {completedFormatted}
                </p>
                <p className="text-[10px] text-[#8B9EB3]">Time Conquered</p>
              </div>

              <div className="bg-[#070B10]/80 border border-[#1B2838] rounded-xl p-3 text-center">
                <Flame className="w-4 h-4 text-[#00F0FF] mx-auto mb-1" />
                <p className="text-sm font-bold text-[#F8FAFC]">
                  {streak} Days
                </p>
                <p className="text-[10px] text-[#8B9EB3]">Max Streak</p>
              </div>

              <div className="bg-[#070B10]/80 border border-[#1B2838] rounded-xl p-3 text-center">
                <Trophy className="w-4 h-4 text-[#00FF9D] mx-auto mb-1" />
                <p className="text-sm font-bold text-[#F8FAFC]">
                  {daysElapsed} Days
                </p>
                <p className="text-[10px] text-[#8B9EB3]">Total Grind</p>
              </div>
            </div>

            {/* Footer / Watermark */}
            <div className="flex items-center justify-between pt-3 border-t border-[#1B2838] text-[10px] text-[#8B9EB3] relative z-10">
              <span>Verified: {new Date().toLocaleDateString()}</span>
              <span className="font-mono text-[#00F0FF]">
                glorymeter.vercel.app
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="flex-1 py-3 px-4 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] text-[#070B10] font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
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
