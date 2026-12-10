"use client";

import {
  useState,
  useRef,
  useSyncExternalStore,
  useEffect,
  useCallback,
} from "react";
import { DsaTopic, Playlist } from "@/lib/types";
import {
  getPlaylists,
  deletePlaylist as removePlaylist,
  getDsaTopics,
  saveDsaTopic,
  deleteDsaTopic as removeDsaTopic,
  exportBackup,
  importBackup,
  clearLocalVaultData,
  LOCAL_CHANGE_EVENT,
} from "@/lib/store";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  SyncStatus,
  clearCloudSyncMeta,
  getCloudSyncMeta,
  pullVaultFromCloud,
  pushVaultToCloud,
  syncVaultOnSession,
} from "@/lib/cloudSync";
import { getTopicStats } from "@/lib/dsaSeed";
import { formatTotalTime, parseDurationToSeconds, generateId } from "@/lib/youtube";
import AddPlaylist from "@/components/AddPlaylist";
import PlaylistCard from "@/components/PlaylistCard";
import PlaylistView from "@/components/PlaylistView";
import DsaTopicCard from "@/components/DsaTopicCard";
import DsaTopicTreeView from "@/components/DsaTopicTreeView";
import PatternProblemDrawer from "@/components/PatternProblemDrawer";
import CloudSyncModal from "@/components/CloudSyncModal";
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
  Cloud,
  CloudOff,
  RefreshCw,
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

  // Optional Cloud Sync state (Local-first by default)
  const [cloudUser, setCloudUser] = useState<{
    id: string;
    email: string;
  } | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    isSupabaseConfigured() ? "local_only" : "not_configured"
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(
    () => getCloudSyncMeta()?.lastSyncedAt ?? null
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const cloudUserRef = useRef<{ id: string; email: string } | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncedSessionUserRef = useRef<string | null>(null);

  const runSessionSync = useCallback(async (userId: string) => {
    setSyncStatus("syncing");
    setSyncError(null);
    try {
      const result = await syncVaultOnSession(userId);
      setPlaylists(result.playlists);
      setDsaTopics(result.dsaTopics);
      setLastSyncedAt(result.updatedAt);
      setSyncStatus("synced");
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : "Failed to sync cloud vault."
      );
      setSyncStatus("error");
    }
  }, []);

  useEffect(() => {
    const handleLocalChange = (event: Event) => {
      const custom = event as CustomEvent<{ source?: string }>;
      if (custom.detail?.source !== "local") return;
      const activeUser = cloudUserRef.current;
      if (!activeUser) return;

      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      setSyncStatus("syncing");
      setSyncError(null);

      syncTimerRef.current = setTimeout(async () => {
        try {
          const pushed = await pushVaultToCloud(activeUser.id);
          setLastSyncedAt(pushed.updatedAt);
          setSyncStatus("synced");
        } catch (err) {
          setSyncError(
            err instanceof Error ? err.message : "Auto-sync failed."
          );
          setSyncStatus("error");
        }
      }, 900);
    };

    window.addEventListener(LOCAL_CHANGE_EVENT, handleLocalChange);

    const supabase = getSupabaseClient();
    if (!supabase) {
      return () => {
        window.removeEventListener(LOCAL_CHANGE_EVENT, handleLocalChange);
        if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      };
    }

    let cancelled = false;

    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      const sessionUser = data.session?.user;
      if (sessionUser) {
        const nextUser = {
          id: sessionUser.id,
          email: sessionUser.email || "Signed-in user",
        };
        cloudUserRef.current = nextUser;
        setCloudUser(nextUser);
        if (syncedSessionUserRef.current !== sessionUser.id) {
          syncedSessionUserRef.current = sessionUser.id;
          void runSessionSync(sessionUser.id);
        }
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session?.user) {
        cloudUserRef.current = null;
        syncedSessionUserRef.current = null;
        setCloudUser(null);
        setSyncStatus("local_only");
        setSyncError(null);
        return;
      }

      if (event === "SIGNED_IN") {
        const nextUser = {
          id: session.user.id,
          email: session.user.email || "Signed-in user",
        };
        cloudUserRef.current = nextUser;
        setCloudUser(nextUser);
        if (syncedSessionUserRef.current !== session.user.id) {
          syncedSessionUserRef.current = session.user.id;
          void runSessionSync(session.user.id);
        }
      }
    });

    return () => {
      cancelled = true;
      window.removeEventListener(LOCAL_CHANGE_EVENT, handleLocalChange);
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      subscription.unsubscribe();
    };
  }, [runSessionSync]);

  const handleManualSyncNow = async () => {
    if (!cloudUser) return;
    setSyncStatus("syncing");
    setSyncError(null);
    const res = await pushVaultToCloud(cloudUser.id);
    setLastSyncedAt(res.updatedAt);
    setSyncStatus("synced");
  };

  const handlePullCloud = async () => {
    if (!cloudUser) return;
    setSyncStatus("syncing");
    setSyncError(null);
    const res = await pullVaultFromCloud(cloudUser.id);
    if (res) {
      setPlaylists(res.playlists);
      setDsaTopics(res.dsaTopics);
      setLastSyncedAt(res.updatedAt);
    }
    setSyncStatus("synced");
  };

  const handleSignOut = async (clearLocal: boolean) => {
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    clearCloudSyncMeta();
    cloudUserRef.current = null;
    syncedSessionUserRef.current = null;
    setCloudUser(null);
    setLastSyncedAt(null);
    setSyncError(null);
    setSyncStatus(isSupabaseConfigured() ? "local_only" : "not_configured");
    if (clearLocal) {
      clearLocalVaultData();
      setPlaylists([]);
      setDsaTopics(getDsaTopics());
      setSelectedId(null);
      setSelectedTopicId(null);
      setSelectedNodeId(null);
    }
    setShowSyncModal(false);
  };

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
      <div className="min-h-screen flex items-center justify-center bg-[#070B10]">
        <div className="w-8 h-8 border-2 border-[#00F0FF] border-t-transparent rounded-full animate-spin" />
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
        {/* Hero Header with subtle Cyber-Cyan radial spotlight */}
        <div className="relative text-center mb-7 pt-6">
          <div
            className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 w-96 h-44 rounded-full"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(0, 240, 255, 0.06) 0%, transparent 70%)",
            }}
          />
          <div className="relative z-10 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0E151F] border border-[#1B2838] mb-5">
            <Zap className="w-3.5 h-3.5 text-[#00F0FF]" />
            <span className="text-xs font-medium text-[#00F0FF]">
              Track Your Grind
            </span>
          </div>
          <h1 className="relative z-10 text-4xl md:text-5xl font-black mb-3 gradient-text">
            GloryMeter
          </h1>
          <p className="relative z-10 text-[#8B9EB3] text-sm max-w-md mx-auto">
            Paste a YouTube playlist or map your DSA pattern roadmap. Log your
            progress daily. Achieve glory.
          </p>

          {/* Top Navigation Pill Switch + Backup Controls */}
          <div className="relative z-10 mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#0E151F] border border-[#1B2838]">
              <button
                onClick={() => setActiveTab("playlists")}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === "playlists"
                    ? "bg-[#00F0FF] text-[#070B10] shadow-[0_0_16px_rgba(0,240,255,0.2)]"
                    : "text-[#8B9EB3] hover:text-[#F8FAFC]"
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                YouTube Playlists
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                    activeTab === "playlists"
                      ? "bg-[#070B10]/15 text-[#070B10]"
                      : "bg-[#070B10] text-[#8B9EB3]"
                  }`}
                >
                  {playlists.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab("dsa")}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === "dsa"
                    ? "bg-[#00F0FF] text-[#070B10] shadow-[0_0_16px_rgba(0,240,255,0.2)]"
                    : "text-[#8B9EB3] hover:text-[#F8FAFC]"
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                DSA Pattern Tracker
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                    activeTab === "dsa"
                      ? "bg-[#070B10]/15 text-[#070B10]"
                      : "bg-[#070B10] text-[#8B9EB3]"
                  }`}
                >
                  {dsaTopics.length}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleExportJson}
                className="px-3 py-2 rounded-xl bg-[#0E151F] hover:bg-[#141E2B] border border-[#1B2838] hover:border-[#00F0FF]/40 text-[#8B9EB3] hover:text-[#F8FAFC] text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
                title="Backup all playlists, custom trees, and problem notes to JSON"
              >
                <Download className="w-3.5 h-3.5 text-[#00F0FF]" />
                Export JSON
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 rounded-xl bg-[#0E151F] hover:bg-[#141E2B] border border-[#1B2838] hover:border-[#00FF9D]/40 text-[#8B9EB3] hover:text-[#F8FAFC] text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
                title="Restore playlists, custom trees, and problem notes from JSON"
              >
                <Upload className="w-3.5 h-3.5 text-[#00FF9D]" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />

              <button
                onClick={() => setShowSyncModal(true)}
                className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                  cloudUser
                    ? syncStatus === "error"
                      ? "bg-[#0E151F] border-danger/50 text-danger hover:bg-[#141E2B]"
                      : "bg-[#0E151F] border-[#00FF9D]/40 text-[#00FF9D] hover:border-[#00FF9D] hover:bg-[#141E2B]"
                    : "bg-[#0E151F] hover:bg-[#141E2B] border-[#1B2838] hover:border-[#00F0FF]/40 text-[#8B9EB3] hover:text-[#F8FAFC]"
                }`}
                title={
                  cloudUser
                    ? `Cloud Sync (${cloudUser.email})`
                    : "Local-only mode active · Click for optional Cloud Sync"
                }
              >
                {cloudUser ? (
                  syncStatus === "syncing" ? (
                    <RefreshCw className="w-3.5 h-3.5 text-[#00F0FF] animate-spin" />
                  ) : (
                    <Cloud className="w-3.5 h-3.5 text-[#00FF9D]" />
                  )
                ) : (
                  <CloudOff className="w-3.5 h-3.5 text-[#5E7187]" />
                )}
                {cloudUser
                  ? syncStatus === "syncing"
                    ? "Syncing..."
                    : syncStatus === "error"
                    ? "Sync Error"
                    : "Cloud Synced"
                  : "Local Only"}
              </button>
            </div>
          </div>

          {backupNotice && (
            <p
              className={`mt-3 text-xs font-medium fade-in ${
                backupNotice.type === "ok" ? "text-[#00FF9D]" : "text-danger"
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
                  <p className="text-2xl font-black text-[#00F0FF]">
                    {playlists.length}
                  </p>
                  <p className="text-xs text-[#8B9EB3]">Playlists</p>
                </div>
                <div className="glass rounded-xl p-4 text-center">
                  <p className="text-2xl font-black text-[#00FF9D]">
                    {totalCompleted}
                    <span className="text-sm font-normal text-[#5E7187]">
                      /{totalVideos}
                    </span>
                  </p>
                  <p className="text-xs text-[#8B9EB3]">Videos Done</p>
                </div>
                <div className="glass rounded-xl p-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Clock className="w-4 h-4 text-[#00F0FF]" />
                    <p className="text-2xl font-black text-[#F8FAFC]">
                      {totalConqueredFormatted}
                    </p>
                  </div>
                  <p className="text-xs text-[#8B9EB3]">Hours Conquered</p>
                </div>
                <div className="glass rounded-xl p-4 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <Trophy className="w-4 h-4 text-[#00FF9D]" />
                    <p className="text-2xl font-black text-[#00FF9D]">
                      {completedPlaylists}
                    </p>
                  </div>
                  <p className="text-xs text-[#8B9EB3]">Glory Runs</p>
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
                  className="absolute -top-2 -right-2 z-10 p-1.5 rounded-full bg-[#0E151F] border border-[#1B2838] hover:border-[#00F0FF]/50 text-[#8B9EB3] hover:text-[#F8FAFC] transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <AddPlaylist onAdd={handleAdd} />
              </div>
            ) : (
              <button
                onClick={() => setShowAdd(true)}
                className="w-full py-4 rounded-2xl border-2 border-dashed border-[#1B2838] hover:border-[#00F0FF]/60 text-[#8B9EB3] hover:text-[#00F0FF] transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
                <span className="font-medium text-sm">Add Playlist</span>
              </button>
            )}

            {playlists.length === 0 && !showAdd && (
              <div className="text-center py-14 fade-in">
                <h2 className="text-xl font-bold text-[#F8FAFC] mb-2">
                  Start Your Glory Run
                </h2>
                <p className="text-[#8B9EB3] text-sm mb-6 max-w-sm mx-auto">
                  Paste a YouTube playlist link, set your target days, and start
                  logging your daily progress.
                </p>
                <button
                  onClick={() => setShowAdd(true)}
                  className="px-6 py-3 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] text-[#070B10] font-bold transition-all inline-flex items-center gap-2 cursor-pointer shadow-[0_0_16px_rgba(0,240,255,0.2)]"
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
                  <p className="text-2xl font-black text-[#00F0FF]">
                    {dsaTopics.length}
                  </p>
                  <p className="text-xs text-[#8B9EB3]">Topics</p>
                </div>
                <div className="glass rounded-xl p-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-4 h-4 text-[#00FF9D]" />
                    <p className="text-2xl font-black text-[#00FF9D]">
                      {dsaSummary.solved}
                      <span className="text-sm font-normal text-[#5E7187]">
                        /{dsaSummary.target}
                      </span>
                    </p>
                  </div>
                  <p className="text-xs text-[#8B9EB3]">Problems Solved</p>
                </div>
                <div className="glass rounded-xl p-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Star className="w-4 h-4 text-[#00F0FF]" />
                    <p className="text-2xl font-black text-[#F8FAFC]">
                      {dsaSummary.revision}
                    </p>
                  </div>
                  <p className="text-xs text-[#8B9EB3]">Needs Revision</p>
                </div>
                <div className="glass rounded-xl p-4 text-center">
                  <p className="text-2xl font-black text-[#00F0FF]">
                    {dsaPercent}%
                  </p>
                  <p className="text-xs text-[#8B9EB3]">Overall Mastery</p>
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
                  className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-[#141E2B] text-[#8B9EB3] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[#00F0FF]/10 border border-[#00F0FF]/30 flex items-center justify-center">
                    <GitBranch className="w-5 h-5 text-[#00F0FF]" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-[#F8FAFC]">
                      Add DSA Topic
                    </h2>
                    <p className="text-xs text-[#8B9EB3]">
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
                    className="w-full bg-[#070B10] border border-[#1B2838] rounded-xl px-4 py-3 text-sm text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF]"
                    autoFocus
                  />
                  <input
                    type="text"
                    value={newTopicDesc}
                    onChange={(e) => setNewTopicDesc(e.target.value)}
                    placeholder="Short description (optional)"
                    className="w-full bg-[#070B10] border border-[#1B2838] rounded-xl px-4 py-2.5 text-xs text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF]"
                  />
                  <button
                    onClick={handleCreateTopic}
                    disabled={!newTopicTitle.trim()}
                    className="w-full py-3 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] disabled:opacity-40 text-[#070B10] font-bold text-sm transition-all cursor-pointer"
                  >
                    Create Topic Tree
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowAddTopic(true)}
                className="w-full py-4 rounded-2xl border-2 border-dashed border-[#1B2838] hover:border-[#00F0FF]/60 text-[#8B9EB3] hover:text-[#00F0FF] transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
                <span className="font-medium text-sm">Add Topic</span>
              </button>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-12 pb-8">
          <p className="text-xs text-[#5E7187]">
            {cloudUser ? (
              <>
                GloryMeter — synced to{" "}
                <span className="text-[#00FF9D]">{cloudUser.email}</span> (local
                copy cached in browser)
              </>
            ) : (
              "GloryMeter — Local Mode: your data stays strictly in your browser (Cloud Sync optional)"
            )}
          </p>
        </div>
      </div>

      <CloudSyncModal
        open={showSyncModal}
        onClose={() => setShowSyncModal(false)}
        user={cloudUser}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        syncError={syncError}
        onSyncNow={handleManualSyncNow}
        onPullCloud={handlePullCloud}
        onSignOut={handleSignOut}
      />
    </main>
  );
}
