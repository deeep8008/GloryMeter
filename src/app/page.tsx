"use client";

import { useState, useRef, useSyncExternalStore } from "react";
import { DsaTopic, Playlist } from "@/lib/types";
import {
  getPlaylists,
  deletePlaylist as removePlaylist,
  getDsaTopics,
  saveDsaTopic,
  deleteDsaTopic as removeDsaTopic,
  exportBackup,
  importBackup,
} from "@/lib/store";
import { getTopicStats } from "@/lib/dsaSeed";
import { formatTotalTime, parseDurationToSeconds, generateId } from "@/lib/youtube";
import AddPlaylist from "@/components/AddPlaylist";
import PlaylistCard from "@/components/PlaylistCard";
import PlaylistView from "@/components/PlaylistView";
import DsaTopicCard from "@/components/DsaTopicCard";
import DsaTopicTreeView from "@/components/DsaTopicTreeView";
import PatternProblemDrawer from "@/components/PatternProblemDrawer";
import {
  Plus,
  Trophy,
  Zap,
  X,
  Clock,
  Play,
  GitBranch,
  Download,
  Upload,
  CheckCircle2,
  Star,
} from "lucide-react";

type HomeTab = "playlists" | "dsa";

const emptySubscribe = () => () => {};

export default function Home() {
  const [activeTab, setActiveTab] = useState<HomeTab>("playlists");

  // YouTube Playlists state
  const [playlists, setPlaylists] = useState<Playlist[]>(() => getPlaylists());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  // DSA Pattern Tracker state
  const [dsaTopics, setDsaTopics] = useState<DsaTopic[]>(() => getDsaTopics());
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showAddTopic, setShowAddTopic] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [newTopicDesc, setNewTopicDesc] = useState("");

  // Backup / Restore feedback
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backupNotice, setBackupNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const selectedPlaylist = playlists.find((p) => p.id === selectedId);
  const selectedTopic = dsaTopics.find((t) => t.id === selectedTopicId);
  const selectedNode = selectedTopic?.nodes.find(
    (n) => n.id === selectedNodeId
  );

  // Playlist handlers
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

  // DSA Topic handlers
  const handleCreateTopic = () => {
    const title = newTopicTitle.trim();
    if (!title) return;
    const topic: DsaTopic = {
      id: `topic_${generateId()}`,
      title,
      description: newTopicDesc.trim() || undefined,
      createdAt: new Date().toISOString(),
      nodes: [],
    };
    saveDsaTopic(topic);
    setDsaTopics((prev) => [...prev, topic]);
    setNewTopicTitle("");
    setNewTopicDesc("");
    setShowAddTopic(false);
    setSelectedTopicId(topic.id);
    setSelectedNodeId(null);
  };

  const handleDeleteTopic = (id: string) => {
    removeDsaTopic(id);
    setDsaTopics((prev) => prev.filter((t) => t.id !== id));
    if (selectedTopicId === id) {
      setSelectedTopicId(null);
      setSelectedNodeId(null);
    }
  };

  const handleUpdateTopic = (updated: DsaTopic) => {
    setDsaTopics((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );
  };

  // Backup Export / Import handlers
  const handleExportJson = () => {
    const data = exportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `glorymeter-backup-${new Date().toISOString().split("T")[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupNotice({
      type: "ok",
      text: "Backup JSON exported (playlists, trees & notes).",
    });
    setTimeout(() => setBackupNotice(null), 3500);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = importBackup(text);
      setPlaylists(restored.playlists);
      setDsaTopics(restored.dsaTopics);
      setBackupNotice({
        type: "ok",
        text: `Restored ${restored.playlists.length} playlist(s) and ${restored.dsaTopics.length} DSA topic(s).`,
      });
    } catch (err) {
      setBackupNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Invalid JSON backup file.",
      });
    } finally {
      e.target.value = "";
      setTimeout(() => setBackupNotice(null), 4000);
    }
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-zinc-300 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Playlist Detail View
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

  // Full-Screen Pattern Branch View
  if (selectedTopic && selectedNode) {
    return (
      <main className="min-h-screen p-4 md:p-8">
        <PatternProblemDrawer
          topic={selectedTopic}
          node={selectedNode}
          onClose={() => setSelectedNodeId(null)}
          onUpdateTopic={handleUpdateTopic}
        />
      </main>
    );
  }

  // DSA Topic Tree View
  if (selectedTopic) {
    return (
      <main className="min-h-screen p-4 md:p-8">
        <DsaTopicTreeView
          topic={selectedTopic}
          onBack={() => {
            setSelectedTopicId(null);
            setSelectedNodeId(null);
          }}
          onUpdate={handleUpdateTopic}
          onOpenNode={(nodeId) => setSelectedNodeId(nodeId)}
          selectedNodeId={selectedNodeId}
        />
      </main>
    );
  }

  // Playlist Dashboard Stats
  const totalCompleted = playlists.reduce(
    (sum, p) => sum + p.videos.filter((v) => v.completed).length,
    0
  );
  const totalVideos = playlists.reduce((sum, p) => sum + p.totalVideos, 0);
  const completedPlaylists = playlists.filter(
    (p) =>
      p.totalVideos > 0 &&
      p.videos.filter((v) => v.completed).length === p.totalVideos
  ).length;

  const totalConqueredSeconds = playlists.reduce((sum, p) => {
    return (
      sum +
      p.videos
        .filter((v) => v.completed)
        .reduce(
          (vSum, v) =>
            vSum + (v.durationSeconds || parseDurationToSeconds(v.duration)),
          0
        )
    );
  }, 0);
  const totalConqueredFormatted = formatTotalTime(totalConqueredSeconds);

  // DSA Dashboard Stats
  const dsaSummary = dsaTopics.reduce(
    (acc, t) => {
      const s = getTopicStats(t);
      acc.solved += s.solved;
      acc.target += s.target;
      acc.revision += s.revisionCount;
      return acc;
    },
    { solved: 0, target: 0, revision: 0 }
  );
  const dsaPercent =
    dsaSummary.target > 0
      ? Math.min(100, Math.round((dsaSummary.solved / dsaSummary.target) * 100))
      : 0;

  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Hero Header */}
        <div className="text-center mb-7 pt-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface border border-border mb-5">
            <Zap className="w-3.5 h-3.5 text-zinc-200" />
            <span className="text-xs font-medium text-zinc-300">
              Track Your Grind
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black mb-3 gradient-text">
            GloryMeter
          </h1>
          <p className="text-text-muted text-sm max-w-md mx-auto">
            Paste a YouTube playlist or map your DSA pattern roadmap. Log your
            progress daily. Achieve glory.
          </p>

          {/* Top Navigation Pill Switch + Backup Controls */}
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-surface border border-border">
              <button
                onClick={() => setActiveTab("playlists")}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === "playlists"
                    ? "bg-accent text-background"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                YouTube Playlists
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                    activeTab === "playlists"
                      ? "bg-black/15 text-black"
                      : "bg-zinc-900 text-zinc-400"
                  }`}
                >
                  {playlists.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab("dsa")}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === "dsa"
                    ? "bg-accent text-background"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                DSA Pattern Tracker
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                    activeTab === "dsa"
                      ? "bg-black/15 text-black"
                      : "bg-zinc-900 text-zinc-400"
                  }`}
                >
                  {dsaTopics.length}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleExportJson}
                className="px-3 py-2 rounded-xl bg-surface hover:bg-surface-hover border border-border text-text-secondary hover:text-text-primary text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
                title="Backup all playlists, custom trees, and problem notes to JSON"
              >
                <Download className="w-3.5 h-3.5 text-zinc-300" />
                Export JSON
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 rounded-xl bg-surface hover:bg-surface-hover border border-border text-text-secondary hover:text-text-primary text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
                title="Restore playlists, custom trees, and problem notes from JSON"
              >
                <Upload className="w-3.5 h-3.5 text-zinc-300" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>

          {backupNotice && (
            <p
              className={`mt-3 text-xs font-medium fade-in ${
                backupNotice.type === "ok" ? "text-zinc-200" : "text-danger"
              }`}
            >
              {backupNotice.text}
            </p>
          )}
        </div>

        {/* TAB 1: YOUTUBE PLAYLISTS */}
        {activeTab === "playlists" && (
          <div className="fade-in">
            {playlists.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
                <div className="glass rounded-xl p-4 text-center">
                  <p className="text-2xl font-black text-white">
                    {playlists.length}
                  </p>
                  <p className="text-xs text-text-muted">Playlists</p>
                </div>
                <div className="glass rounded-xl p-4 text-center">
                  <p className="text-2xl font-black text-zinc-100">
                    {totalCompleted}
                    <span className="text-sm font-normal text-text-muted">
                      /{totalVideos}
                    </span>
                  </p>
                  <p className="text-xs text-text-muted">Videos Done</p>
                </div>
                <div className="glass rounded-xl p-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Clock className="w-4 h-4 text-zinc-300" />
                    <p className="text-2xl font-black text-zinc-200">
                      {totalConqueredFormatted}
                    </p>
                  </div>
                  <p className="text-xs text-text-muted">Hours Conquered</p>
                </div>
                <div className="glass rounded-xl p-4 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <Trophy className="w-4 h-4 text-zinc-200" />
                    <p className="text-2xl font-black text-white">
                      {completedPlaylists}
                    </p>
                  </div>
                  <p className="text-xs text-text-muted">Glory Runs</p>
                </div>
              </div>
            )}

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
                className="w-full py-4 rounded-2xl border-2 border-dashed border-border hover:border-zinc-500 text-text-muted hover:text-white transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
                <span className="font-medium text-sm">Add Playlist</span>
              </button>
            )}

            {playlists.length === 0 && !showAdd && (
              <div className="text-center py-14 fade-in">
                <h2 className="text-xl font-bold text-text-primary mb-2">
                  Start Your Glory Run
                </h2>
                <p className="text-text-muted text-sm mb-6 max-w-sm mx-auto">
                  Paste a YouTube playlist link, set your target days, and start
                  logging your daily progress.
                </p>
                <button
                  onClick={() => setShowAdd(true)}
                  className="px-6 py-3 rounded-xl bg-accent hover:bg-accent-dim text-background font-bold transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Your First Playlist
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: DSA PATTERN TRACKER */}
        {activeTab === "dsa" && (
          <div className="fade-in">
            {dsaTopics.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
                <div className="glass rounded-xl p-4 text-center">
                  <p className="text-2xl font-black text-white">
                    {dsaTopics.length}
                  </p>
                  <p className="text-xs text-text-muted">Topics</p>
                </div>
                <div className="glass rounded-xl p-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-4 h-4 text-zinc-200" />
                    <p className="text-2xl font-black text-white">
                      {dsaSummary.solved}
                      <span className="text-sm font-normal text-text-muted">
                        /{dsaSummary.target}
                      </span>
                    </p>
                  </div>
                  <p className="text-xs text-text-muted">Problems Solved</p>
                </div>
                <div className="glass rounded-xl p-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Star className="w-4 h-4 text-zinc-300" />
                    <p className="text-2xl font-black text-zinc-200">
                      {dsaSummary.revision}
                    </p>
                  </div>
                  <p className="text-xs text-text-muted">Needs Revision</p>
                </div>
                <div className="glass rounded-xl p-4 text-center">
                  <p className="text-2xl font-black text-white">
                    {dsaPercent}%
                  </p>
                  <p className="text-xs text-text-muted">Overall Mastery</p>
                </div>
              </div>
            )}

            {dsaTopics.length > 0 && (
              <div className="space-y-3 mb-6">
                {dsaTopics.map((topic) => (
                  <DsaTopicCard
                    key={topic.id}
                    topic={topic}
                    onSelect={(id) => {
                      setSelectedTopicId(id);
                      setSelectedNodeId(null);
                    }}
                    onDelete={handleDeleteTopic}
                  />
                ))}
              </div>
            )}

            {showAddTopic ? (
              <div className="glass rounded-2xl p-6 max-w-2xl mx-auto relative fade-in">
                <button
                  onClick={() => setShowAddTopic(false)}
                  className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-surface-hover text-text-muted hover:text-text-primary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                    <GitBranch className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-text-primary">
                      Add DSA Topic
                    </h2>
                    <p className="text-xs text-text-muted">
                      Create a visual pattern roadmap tree for any topic
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <input
                    type="text"
                    value={newTopicTitle}
                    onChange={(e) => setNewTopicTitle(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleCreateTopic()}
                    placeholder="Topic name (e.g. Graphs, Trees, Sliding Window)"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-bright"
                    autoFocus
                  />
                  <input
                    type="text"
                    value={newTopicDesc}
                    onChange={(e) => setNewTopicDesc(e.target.value)}
                    placeholder="Short description (optional)"
                    className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-bright"
                  />
                  <button
                    onClick={handleCreateTopic}
                    disabled={!newTopicTitle.trim()}
                    className="w-full py-3 rounded-xl bg-accent hover:bg-accent-dim disabled:opacity-40 text-background font-bold text-sm transition-all cursor-pointer"
                  >
                    Create Topic Tree
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowAddTopic(true)}
                className="w-full py-4 rounded-2xl border-2 border-dashed border-border hover:border-zinc-500 text-text-muted hover:text-white transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
                <span className="font-medium text-sm">Add Topic</span>
              </button>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-12 pb-8">
          <p className="text-xs text-text-muted">
            GloryMeter — your data stays strictly in your browser
          </p>
        </div>
      </div>
    </main>
  );
}
