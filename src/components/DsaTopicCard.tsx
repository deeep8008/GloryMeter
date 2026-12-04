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
  const isInProgress = solved > 0 && !isComplete;

  return (
    <div
      className={`rounded-2xl p-5 cursor-pointer transition-all duration-300 hover:scale-[1.01] group fade-in border bg-[#0E151F] ${
        isComplete
          ? "border-[#00FF9D] shadow-[0_0_18px_rgba(0,255,157,0.2)]"
          : isInProgress
          ? "border-[#00F0FF]/55 hover:border-[#00F0FF] shadow-[0_0_16px_rgba(0,240,255,0.12)]"
          : "border-[#1B2838] hover:border-[#273A50]"
      }`}
      onClick={() => onSelect(topic.id)}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div
            className={`w-11 h-11 rounded-xl border flex items-center justify-center flex-shrink-0 ${
              isComplete
                ? "bg-[#00FF9D]/10 border-[#00FF9D]/40"
                : isInProgress
                ? "bg-[#00F0FF]/10 border-[#00F0FF]/30"
                : "bg-[#0B1017] border-[#1B2838]"
            }`}
          >
            <GitBranch
              className={`w-5 h-5 ${
                isComplete
                  ? "text-[#00FF9D]"
                  : isInProgress
                  ? "text-[#00F0FF]"
                  : "text-[#8B9EB3]"
              }`}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border bg-[#070B10] border-[#1B2838] text-[#8B9EB3]">
                {nodeCount} Patterns
              </span>
              {revisionCount > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border bg-[#00F0FF]/10 border-[#00F0FF]/30 text-[#00F0FF] flex items-center gap-1">
                  <Star className="w-2.5 h-2.5 fill-current" />
                  {revisionCount} Revision
                </span>
              )}
            </div>
            <h3 className="font-semibold text-[#F8FAFC] truncate text-sm">
              {topic.title}
            </h3>
            {topic.description && (
              <p className="text-xs text-[#8B9EB3] truncate">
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
            className="p-1.5 rounded-lg hover:bg-danger/10 text-[#5E7187] hover:text-danger transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
            title="Delete topic"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <ChevronRight className="w-5 h-5 text-[#5E7187] group-hover:text-[#00F0FF] transition-colors" />
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative h-2.5 bg-[#070B10] rounded-full overflow-hidden mb-4">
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
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-xs">
            {isComplete ? (
              <Trophy className="w-3.5 h-3.5 text-[#00FF9D]" />
            ) : (
              <CheckCircle2
                className={`w-3.5 h-3.5 ${
                  isInProgress ? "text-[#00F0FF]" : "text-[#5E7187]"
                }`}
              />
            )}
            <span className="text-[#8B9EB3] font-medium">
              {solved} / {target} solved
            </span>
          </div>
        </div>

        <span
          className={`text-sm font-bold font-mono ${
            isComplete
              ? "text-[#00FF9D]"
              : isInProgress
              ? "text-[#00F0FF]"
              : "text-[#8B9EB3]"
          }`}
        >
          {percent}%
        </span>
      </div>
    </div>
  );
}
