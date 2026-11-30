"use client";

import { useState, useEffect } from "react";
import { Playlist } from "@/lib/types";
import { getPlaylists, deletePlaylist as removePlaylist } from "@/lib/store";
import AddPlaylist from "@/components/AddPlaylist";
import PlaylistCard from "@/components/PlaylistCard";
import PlaylistView from "@/components/PlaylistView";
import { Plus, Trophy, Zap, X, Clock } from "lucide-react";
import { formatTotalTime, parseDurationToSeconds } from "@/lib/youtube";

export default function Home() {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setPlaylists(getPlaylists());
    setMounted(true);
  }, []);

  const selectedPlaylist = playlists.find((p) => p.id === selectedId);

  const handleAdd = (playlist: Playlist) => {
    setPlaylists((prev) => [...prev, playlist]);
    setShowAdd(false);
    setSelectedId(playlist.id);
  };

  const handleDelete = (id: string) => {
    removePlaylist(id);
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleUpdate = (updated: Playlist) => {
    setPlaylists((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Detail View
  if (selectedPlaylist) {
    return (
      <main className="min-h-screen p-4 md:p-8">
        <PlaylistView
          playlist={selectedPlaylist}
          onBack={() => setSelectedId(null)}
          onUpdate={handleUpdate}
        />
      </main>
    );
  }

  // Dashboard
  const totalCompleted = playlists.reduce(
    (sum, p) => sum + p.videos.filter((v) => v.completed).length,
    0
  );
  const totalVideos = playlists.reduce((sum, p) => sum + p.totalVideos, 0);
  const completedPlaylists = playlists.filter(
    (p) => p.totalVideos > 0 && p.videos.filter((v) => v.completed).length === p.totalVideos
  ).length;

  const totalConqueredSeconds = playlists.reduce((sum, p) => {
    return (
      sum +
      p.videos
        .filter((v) => v.completed)
        .reduce((vSum, v) => vSum + (v.durationSeconds || parseDurationToSeconds(v.duration)), 0)
    );
  }, 0);
  const totalConqueredFormatted = formatTotalTime(totalConqueredSeconds);

  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Hero Header */}
        <div className="text-center mb-10 pt-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/10 border border-accent/20 mb-6">
            <Zap className="w-3.5 h-3.5 text-accent" />
            <span className="text-xs font-medium text-accent">
              Track Your Grind
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black mb-3 gradient-text">
            GloryMeter
          </h1>
          <p className="text-text-muted text-sm max-w-md mx-auto">
            Paste a YouTube playlist. Set a deadline. Log your progress daily.
            Achieve glory.
          </p>
        </div>

        {/* Global Stats */}
        {playlists.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            <div className="glass rounded-xl p-4 text-center">
              <p className="text-2xl font-black text-accent">{playlists.length}</p>
              <p className="text-xs text-text-muted">Playlists</p>
            </div>
            <div className="glass rounded-xl p-4 text-center">
              <p className="text-2xl font-black text-success">
                {totalCompleted}
                <span className="text-sm font-normal text-text-muted">
                  /{totalVideos}
                </span>
              </p>
              <p className="text-xs text-text-muted">Videos Done</p>
            </div>
            <div className="glass rounded-xl p-4 text-center">
              <div className="flex items-center justify-center gap-1">
                <Clock className="w-4 h-4 text-purple-400" />
                <p className="text-2xl font-black text-purple-400">
                  {totalConqueredFormatted}
                </p>
              </div>
              <p className="text-xs text-text-muted">Hours Conquered</p>
            </div>
            <div className="glass rounded-xl p-4 text-center">
              <div className="flex items-center justify-center gap-1.5">
                <Trophy className="w-4 h-4 text-warning" />
                <p className="text-2xl font-black text-warning">
                  {completedPlaylists}
                </p>
              </div>
              <p className="text-xs text-text-muted">Glory Runs</p>
            </div>
          </div>
        )}

        {/* Playlist Cards */}
        {playlists.length > 0 && (
          <div className="space-y-3 mb-6">
            {playlists.map((p) => (
              <PlaylistCard
                key={p.id}
                playlist={p}
                onSelect={setSelectedId}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}

        {/* Add Playlist */}
        {showAdd ? (
          <div className="relative">
            <button
              onClick={() => setShowAdd(false)}
              className="absolute -top-2 -right-2 z-10 p-1.5 rounded-full bg-surface border border-border hover:border-border-bright text-text-muted hover:text-text-primary transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <AddPlaylist onAdd={handleAdd} />
          </div>
        ) : (
          <button
            onClick={() => setShowAdd(true)}
            className="w-full py-4 rounded-2xl border-2 border-dashed border-border hover:border-accent/40 text-text-muted hover:text-accent transition-all flex items-center justify-center gap-2 group cursor-pointer"
          >
            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
            <span className="font-medium text-sm">Add Playlist</span>
          </button>
        )}

        {/* Empty State */}
        {playlists.length === 0 && !showAdd && (
          <div className="text-center py-16 fade-in">
            <div className="text-6xl mb-4">🎯</div>
            <h2 className="text-xl font-bold text-text-primary mb-2">
              Start Your Glory Run
            </h2>
            <p className="text-text-muted text-sm mb-6 max-w-sm mx-auto">
              Paste a YouTube playlist link, set your target days, and start
              logging your daily progress.
            </p>
            <button
              onClick={() => setShowAdd(true)}
              className="px-6 py-3 rounded-xl bg-accent hover:bg-accent-dim text-white font-medium transition-all inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Your First Playlist
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-12 pb-8">
          <p className="text-xs text-text-muted">
            GloryMeter — your data stays in your browser 🔒
          </p>
        </div>
      </div>
    </main>
  );
}
