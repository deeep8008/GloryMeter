import {
  DsaProblem,
  DsaTopic,
  PatternNode,
  Playlist,
  Video,
} from "./types";
import {
  applySyncedData,
  clearLocalDataDirty,
  getDsaTopics,
  getPlaylists,
  isLocalDataDirty,
} from "./store";
import { getSupabaseClient } from "./supabase";

const CLOUD_META_KEY = "glorymeter_cloud_meta";
const TABLE_NAME = "glorymeter_vaults";

export type SyncStatus =
  | "local_only"
  | "not_configured"
  | "syncing"
  | "synced"
  | "error";

export interface CloudSyncMeta {
  userId: string;
  lastSyncedAt: string;
}

interface CloudVaultRow {
  user_id: string;
  playlists: Playlist[] | null;
  dsa_topics: DsaTopic[] | null;
  updated_at: string;
}

export function getCloudSyncMeta(): CloudSyncMeta | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(CLOUD_META_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CloudSyncMeta>;
    if (parsed.userId && parsed.lastSyncedAt) {
      return { userId: parsed.userId, lastSyncedAt: parsed.lastSyncedAt };
    }
    return null;
  } catch {
    return null;
  }
}

export function setCloudSyncMeta(meta: CloudSyncMeta): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(CLOUD_META_KEY, JSON.stringify(meta));
}

export function clearCloudSyncMeta(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(CLOUD_META_KEY);
}

function mergeVideos(baseVideos: Video[], incomingVideos: Video[]): Video[] {
  const byId = new Map<string, Video>();
  for (const v of baseVideos) byId.set(v.id, v);
  for (const inc of incomingVideos) {
    const existing = byId.get(inc.id);
    if (!existing) {
      byId.set(inc.id, inc);
      continue;
    }
    const completed = existing.completed || inc.completed;
    const completedAt =
      existing.completedAt && inc.completedAt
        ? existing.completedAt >= inc.completedAt
          ? existing.completedAt
          : inc.completedAt
        : existing.completedAt || inc.completedAt;
    const note =
      (inc.note?.length || 0) > (existing.note?.length || 0)
        ? inc.note
        : existing.note || inc.note;

    byId.set(inc.id, {
      ...existing,
      ...inc,
      completed,
      completedAt,
      note,
    });
  }
  return Array.from(byId.values()).sort((a, b) => a.position - b.position);
}

/**
 * Conflict-free merge for YouTube playlists across two devices.
 */
export function mergePlaylists(
  local: Playlist[],
  cloud: Playlist[]
): Playlist[] {
  const byId = new Map<string, Playlist>();
  for (const p of cloud) byId.set(p.id, p);

  for (const loc of local) {
    const cld = byId.get(loc.id);
    if (!cld) {
      byId.set(loc.id, loc);
      continue;
    }
    byId.set(loc.id, {
      ...cld,
      ...loc,
      targetDays: loc.targetDays || cld.targetDays,
      videosPerDay: loc.videosPerDay || cld.videosPerDay,
      videos: mergeVideos(cld.videos, loc.videos),
    });
  }

  return Array.from(byId.values());
}

function mergeProblems(
  baseProblems: DsaProblem[],
  incomingProblems: DsaProblem[]
): DsaProblem[] {
  const byId = new Map<string, DsaProblem>();
  for (const p of baseProblems) byId.set(p.id, p);

  for (const inc of incomingProblems) {
    const existing = byId.get(inc.id);
    if (!existing) {
      byId.set(inc.id, inc);
      continue;
    }
    const approaches = Array.from(
      new Set([...(existing.approaches || []), ...(inc.approaches || [])])
    );
    const notes =
      (inc.notes?.length || 0) >= (existing.notes?.length || 0)
        ? inc.notes ?? existing.notes
        : existing.notes;

    byId.set(inc.id, {
      ...existing,
      ...inc,
      solved: existing.solved || inc.solved,
      solvedAt: existing.solvedAt || inc.solvedAt,
      needsRevision: Boolean(existing.needsRevision || inc.needsRevision),
      approaches,
      notes,
    });
  }

  return Array.from(byId.values());
}

function mergeNodes(
  baseNodes: PatternNode[],
  incomingNodes: PatternNode[]
): PatternNode[] {
  const byId = new Map<string, PatternNode>();
  for (const n of baseNodes) byId.set(n.id, n);

  for (const inc of incomingNodes) {
    const existing = byId.get(inc.id);
    if (!existing) {
      byId.set(inc.id, inc);
      continue;
    }
    byId.set(inc.id, {
      ...existing,
      ...inc,
      parentIds: Array.from(
        new Set([...(existing.parentIds || []), ...(inc.parentIds || [])])
      ),
      problems: mergeProblems(existing.problems, inc.problems),
    });
  }

  return Array.from(byId.values());
}

/**
 * Conflict-free merge for DSA topic trees and problem notes across devices.
 */
export function mergeDsaTopics(
  local: DsaTopic[],
  cloud: DsaTopic[]
): DsaTopic[] {
  const byId = new Map<string, DsaTopic>();
  for (const t of cloud) byId.set(t.id, t);

  for (const loc of local) {
    const cld = byId.get(loc.id);
    if (!cld) {
      byId.set(loc.id, loc);
      continue;
    }
    byId.set(loc.id, {
      ...cld,
      ...loc,
      nodes: mergeNodes(cld.nodes, loc.nodes),
    });
  }

  return Array.from(byId.values());
}

export interface SyncResult {
  playlists: Playlist[];
  dsaTopics: DsaTopic[];
  updatedAt: string;
  action: "pushed" | "pulled" | "merged" | "unchanged";
}

/**
 * Upload current local snapshot to the authenticated user's cloud vault.
 */
export async function pushVaultToCloud(
  userId: string,
  overrideData?: { playlists: Playlist[]; dsaTopics: DsaTopic[] }
): Promise<SyncResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const playlists = overrideData ? overrideData.playlists : getPlaylists();
  const dsaTopics = overrideData ? overrideData.dsaTopics : getDsaTopics();

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .upsert(
      {
        user_id: userId,
        playlists,
        dsa_topics: dsaTopics,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    )
    .select("updated_at")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  const updatedAt =
    (data as { updated_at?: string } | null)?.updated_at ||
    new Date().toISOString();

  setCloudSyncMeta({ userId, lastSyncedAt: updatedAt });
  clearLocalDataDirty();

  return { playlists, dsaTopics, updatedAt, action: "pushed" };
}

/**
 * Force-pull the latest cloud vault into local storage.
 */
export async function pullVaultFromCloud(
  userId: string
): Promise<SyncResult | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select("user_id, playlists, dsa_topics, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  const row = data as CloudVaultRow | null;
  if (!row) return null;

  const playlists = Array.isArray(row.playlists) ? row.playlists : [];
  const dsaTopics = Array.isArray(row.dsa_topics) ? row.dsa_topics : [];

  applySyncedData(playlists, dsaTopics);
  setCloudSyncMeta({ userId, lastSyncedAt: row.updated_at });

  return { playlists, dsaTopics, updatedAt: row.updated_at, action: "pulled" };
}

/**
 * Reconcile local browser storage and cloud vault when signing in or resuming session.
 */
export async function syncVaultOnSession(userId: string): Promise<SyncResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select("user_id, playlists, dsa_topics, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  const row = data as CloudVaultRow | null;
  const localPlaylists = getPlaylists();
  const localTopics = getDsaTopics();
  const dirty = isLocalDataDirty();
  const meta = getCloudSyncMeta();
  const sameUserLinked = meta?.userId === userId;

  // No cloud vault yet: push current local progress up as initial vault.
  if (!row) {
    return await pushVaultToCloud(userId, {
      playlists: localPlaylists,
      dsaTopics: localTopics,
    });
  }

  const cloudPlaylists = Array.isArray(row.playlists) ? row.playlists : [];
  const cloudTopics = Array.isArray(row.dsa_topics) ? row.dsa_topics : [];

  // Already linked to this same user on this browser
  if (sameUserLinked && meta) {
    const cloudNewer =
      new Date(row.updated_at).getTime() >
      new Date(meta.lastSyncedAt).getTime();

    if (dirty && !cloudNewer) {
      return await pushVaultToCloud(userId, {
        playlists: localPlaylists,
        dsaTopics: localTopics,
      });
    }

    if (!dirty && cloudNewer) {
      applySyncedData(cloudPlaylists, cloudTopics);
      setCloudSyncMeta({ userId, lastSyncedAt: row.updated_at });
      return {
        playlists: cloudPlaylists,
        dsaTopics: cloudTopics,
        updatedAt: row.updated_at,
        action: "pulled",
      };
    }

    if (!dirty && !cloudNewer) {
      return {
        playlists: localPlaylists,
        dsaTopics: localTopics,
        updatedAt: row.updated_at,
        action: "unchanged",
      };
    }

    // Both dirty and cloud newer: merge cleanly so neither device loses progress
    const mergedPlaylists = mergePlaylists(localPlaylists, cloudPlaylists);
    const mergedTopics = mergeDsaTopics(localTopics, cloudTopics);
    applySyncedData(mergedPlaylists, mergedTopics);
    const pushed = await pushVaultToCloud(userId, {
      playlists: mergedPlaylists,
      dsaTopics: mergedTopics,
    });
    return { ...pushed, action: "merged" };
  }

  // First login on this browser (or switching accounts):
  // If user never edited local data here (untouched starter seed), load cloud directly.
  if (!dirty) {
    applySyncedData(cloudPlaylists, cloudTopics);
    setCloudSyncMeta({ userId, lastSyncedAt: row.updated_at });
    return {
      playlists: cloudPlaylists,
      dsaTopics: cloudTopics,
      updatedAt: row.updated_at,
      action: "pulled",
    };
  }

  // User made local edits before signing in: non-destructively merge with cloud vault.
  const mergedPlaylists = mergePlaylists(localPlaylists, cloudPlaylists);
  const mergedTopics = mergeDsaTopics(localTopics, cloudTopics);
  applySyncedData(mergedPlaylists, mergedTopics);
  const pushed = await pushVaultToCloud(userId, {
    playlists: mergedPlaylists,
    dsaTopics: mergedTopics,
  });
  return { ...pushed, action: "merged" };
}
