"use client";

import { useState } from "react";
import { Loader2, Link as LinkIcon, Sparkles } from "lucide-react";
import { extractPlaylistId, fetchPlaylistData, generateId } from "@/lib/youtube";
import { Playlist } from "@/lib/types";
import { savePlaylist } from "@/lib/store";

interface AddPlaylistProps {
  onAdd: (playlist: Playlist) => void;
}

export default function AddPlaylist({ onAdd }: AddPlaylistProps) {
  const [url, setUrl] = useState("");
  const [targetDays, setTargetDays] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<"url" | "config">("url");
  const [previewData, setPreviewData] = useState<{
    title: string;
    channelTitle: string;
    thumbnail: string;
    videoCount: number;
    playlistId: string;
  } | null>(null);

  const handleFetch = async () => {
    setError("");
    const playlistId = extractPlaylistId(url);
    if (!playlistId) {
      setError("Invalid YouTube playlist URL. Try pasting the full URL.");
      return;
    }

    setLoading(true);
    try {
      const data = await fetchPlaylistData(playlistId);
      setPreviewData({
        title: data.title,
        channelTitle: data.channelTitle,
        thumbnail: data.thumbnail,
        videoCount: data.videos.length,
        playlistId: data.playlistId || playlistId,
      });
      setStep("config");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to fetch playlist. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!previewData) return;
    setLoading(true);
    try {
      const data = await fetchPlaylistData(previewData.playlistId);
      const playlist: Playlist = {
        id: generateId(),
        playlistId: previewData.playlistId,
        title: data.title,
        channelTitle: data.channelTitle,
        thumbnail: data.thumbnail,
        videos: data.videos,
        totalVideos: data.videos.length,
        targetDays,
        createdAt: new Date().toISOString(),
        videosPerDay: Math.ceil(data.videos.length / targetDays),
      };
      savePlaylist(playlist);
      onAdd(playlist);
      setUrl("");
      setStep("url");
      setPreviewData(null);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to create playlist tracker."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass rounded-2xl p-6 max-w-2xl mx-auto fade-in">
      {step === "url" ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#00F0FF]/10 border border-[#00F0FF]/30 flex items-center justify-center">
              <LinkIcon className="w-5 h-5 text-[#00F0FF]" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#F8FAFC]">
                Add Playlist
              </h2>
              <p className="text-sm text-[#8B9EB3]">
                Paste a YouTube playlist link to start tracking
              </p>
            </div>
          </div>

          <div className="relative">
            <input
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && handleFetch()}
              placeholder="https://youtube.com/playlist?list=..."
              className="w-full bg-[#070B10] border border-[#1B2838] rounded-xl px-4 py-3.5 text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF] transition-all text-sm"
            />
          </div>

          {error && (
            <p className="text-danger text-sm flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-danger" />
              {error}
            </p>
          )}

          <button
            onClick={handleFetch}
            disabled={!url.trim() || loading}
            className="w-full py-3 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] disabled:opacity-40 disabled:cursor-not-allowed text-[#070B10] font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Fetching playlist...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Fetch Playlist
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-5 fade-in">
          {/* Preview Card */}
          {previewData && (
            <div className="flex items-center gap-4 p-4 bg-background rounded-xl border border-border">
              {previewData.thumbnail && (
                <img
                  src={previewData.thumbnail}
                  alt={previewData.title}
                  className="w-24 h-14 rounded-lg object-cover"
                />
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-text-primary truncate">
                  {previewData.title}
                </h3>
                <p className="text-sm text-text-secondary">
                  {previewData.channelTitle}
                </p>
                <p className="text-xs text-text-muted mt-1">
                  {previewData.videoCount} videos
                </p>
              </div>
            </div>
          )}

          {/* Target Days Config */}
          <div>
            <label className="text-sm font-medium text-text-secondary mb-2 block">
              Complete in how many days?
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={1}
                max={Math.max(90, previewData?.videoCount || 90)}
                value={targetDays}
                onChange={(e) => setTargetDays(parseInt(e.target.value))}
                className="flex-1 accent-accent"
              />
              <div className="bg-background border border-border rounded-lg px-4 py-2 min-w-[80px] text-center">
                <span className="text-xl font-bold text-accent">
                  {targetDays}
                </span>
                <span className="text-xs text-text-muted ml-1">days</span>
              </div>
            </div>
            {previewData && (
              <p className="text-xs text-text-muted mt-2">
                That&apos;s ~
                <span className="text-accent font-medium">
                  {Math.ceil(previewData.videoCount / targetDays)}
                </span>{" "}
                videos per day
              </p>
            )}
          </div>

          {error && (
            <p className="text-danger text-sm flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-danger" />
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => {
                setStep("url");
                setPreviewData(null);
              }}
              className="flex-1 py-3 rounded-xl border border-border hover:border-border-bright text-text-secondary hover:text-text-primary transition-all cursor-pointer"
            >
              Back
            </button>
            <button
              onClick={handleCreate}
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] disabled:opacity-40 text-[#070B10] font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Start Tracking
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
