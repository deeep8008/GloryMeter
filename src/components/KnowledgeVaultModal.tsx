"use client";

import { useState } from "react";
import { Video } from "@/lib/types";
import {
  Brain,
  X,
  Copy,
  Check,
  Search,
  BookOpen,
  FileText,
  Play,
} from "lucide-react";

interface KnowledgeVaultModalProps {
  playlistTitle: string;
  videos: Video[];
  onClose: () => void;
}

export default function KnowledgeVaultModal({
  playlistTitle,
  videos,
  onClose,
}: KnowledgeVaultModalProps) {
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);

  const videosWithNotes = videos.filter((v) => v.note && v.note.trim().length > 0);

  const filtered = videosWithNotes.filter((v) => {
    const q = search.toLowerCase();
    return (
      v.title.toLowerCase().includes(q) ||
      (v.note && v.note.toLowerCase().includes(q))
    );
  });

  const handleCopyAll = () => {
    if (videosWithNotes.length === 0) return;
    const lines = [
      `# 🧠 Knowledge Vault: ${playlistTitle}`,
      `Generated from GloryMeter on ${new Date().toLocaleDateString()}`,
      "",
      ...videosWithNotes.map(
        (v) => `### Video ${v.position}: ${v.title}\n> 💡 ${v.note}\n`
      ),
    ];

    navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto fade-in">
      <div className="relative w-full max-w-2xl bg-[#0e0e17] border border-border-bright rounded-3xl p-6 shadow-2xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text-primary">
                Knowledge Vault
              </h2>
              <p className="text-xs text-text-muted truncate max-w-sm">
                {playlistTitle} ({videosWithNotes.length} notes captured)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {videosWithNotes.length > 0 && (
              <button
                onClick={handleCopyAll}
                className="px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-border text-xs font-medium text-text-secondary hover:text-text-primary transition-all flex items-center gap-1.5 cursor-pointer"
                title="Copy all notes to Markdown"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-success" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Markdown
                  </>
                )}
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-surface hover:bg-surface-hover text-text-muted hover:text-text-primary transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search Input */}
        {videosWithNotes.length > 0 && (
          <div className="my-4 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search concepts or notes..."
              className="w-full bg-surface border border-border rounded-xl pl-9 pr-4 py-2 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/50"
            />
          </div>
        )}

        {/* Notes List */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 py-2">
          {filtered.map((video) => (
            <div
              key={video.id}
              className="bg-[#13131f] border border-border/80 rounded-xl p-3.5 transition-all hover:border-purple-500/30"
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <span className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                  <span className="text-[10px] bg-surface-hover px-1.5 py-0.5 rounded text-accent font-mono">
                    #{video.position}
                  </span>
                  <span className="line-clamp-1">{video.title}</span>
                </span>
                <a
                  href={`https://youtube.com/watch?v=${video.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1 rounded hover:bg-red-500/10 text-text-muted hover:text-red-400 flex-shrink-0"
                  title="Open video"
                >
                  <Play className="w-3 h-3" />
                </a>
              </div>
              <p className="text-sm text-text-primary pl-2 border-l-2 border-accent font-mono bg-accent/[0.03] py-1 rounded-r">
                {video.note}
              </p>
            </div>
          ))}

          {videosWithNotes.length === 0 && (
            <div className="text-center py-16 text-text-muted">
              <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30 text-accent" />
              <p className="text-sm font-medium text-text-secondary mb-1">
                No Brain Dumps Yet
              </p>
              <p className="text-xs max-w-sm mx-auto">
                Click the small pencil/note icon on any video row to write down
                a quick 1-line key takeaway while studying!
              </p>
            </div>
          )}

          {videosWithNotes.length > 0 && filtered.length === 0 && (
            <div className="text-center py-12 text-text-muted text-xs">
              No notes match your search term.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
