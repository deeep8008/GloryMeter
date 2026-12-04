"use client";

import { DsaTopic } from "@/lib/types";
import { getTopicStats } from "@/lib/dsaSeed";
import {
  GitBranch,
  CheckCircle2,
  Star,
  ChevronRight,
  Trash2,
  Trophy,
} from "lucide-react";

interface DsaTopicCardProps {
  topic: DsaTopic;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function DsaTopicCard({
  topic,
  onSelect,
  onDelete,
}: DsaTopicCardProps) {
  const { solved, target, percent, revisionCount, nodeCount } =
    getTopicStats(topic);
  const isComplete = target > 0 && solved >= target;

  return (
    <div
      className={`glass rounded-2xl p-5 cursor-pointer transition-all duration-300 hover:border-border-bright hover:scale-[1.01] group fade-in ${
        isComplete ? "border-white/40 glow-success" : ""
      }`}
      onClick={() => onSelect(topic.id)}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center flex-shrink-0">
            <GitBranch className="w-5 h-5 text-zinc-200" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border bg-zinc-900 border-zinc-700 text-zinc-300">
                {nodeCount} Patterns
              </span>
              {revisionCount > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border bg-zinc-900 border-zinc-700 text-zinc-200 flex items-center gap-1">
                  <Star className="w-2.5 h-2.5 fill-current" />
                  {revisionCount} Revision
                </span>
              )}
            </div>
            <h3 className="font-semibold text-text-primary truncate text-sm">
              {topic.title}
            </h3>
            {topic.description && (
              <p className="text-xs text-text-muted truncate">
                {topic.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (
                confirm(
                  `Delete topic "${topic.title}" and all its pattern nodes?`
                )
              ) {
                onDelete(topic.id);
              }
            }}
            className="p-1.5 rounded-lg hover:bg-danger/10 text-text-muted hover:text-danger transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
            title="Delete topic"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <ChevronRight className="w-5 h-5 text-text-muted group-hover:text-white transition-colors" />
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative h-2.5 bg-background rounded-full overflow-hidden mb-4">
        <div
          className="absolute left-0 top-0 h-full rounded-full transition-all duration-700 bg-gradient-to-r from-zinc-400 to-white"
          style={{ width: `${percent}%` }}
        />
        {!isComplete && percent > 0 && (
          <div
            className="absolute top-0 h-full shimmer rounded-full"
            style={{ width: `${percent}%` }}
          />
        )}
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-xs">
            {isComplete ? (
              <Trophy className="w-3.5 h-3.5 text-white" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-zinc-300" />
            )}
            <span className="text-text-secondary font-medium">
              {solved} / {target} solved
            </span>
          </div>
        </div>

        <span className="text-sm font-bold text-white">{percent}%</span>
      </div>
    </div>
  );
}
