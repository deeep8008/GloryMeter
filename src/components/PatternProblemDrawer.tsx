"use client";

import { useState, useMemo } from "react";
import {
  ApproachTag,
  DpStateNotes,
  DsaProblem,
  DsaTopic,
  PatternNode,
} from "@/lib/types";
import { saveDsaTopic } from "@/lib/store";
import { generateId } from "@/lib/youtube";
import { playCheckSound, playUncheckSound } from "@/lib/sound";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  Plus,
  CheckCircle2,
  Circle,
  ExternalLink,
  Star,
  EyeOff,
  Eye,
  ChevronDown,
  ChevronRight,
  Trash2,
  Pencil,
  Layers,
} from "lucide-react";

interface PatternProblemDrawerProps {
  topic: DsaTopic;
  node: PatternNode;
  onClose: () => void;
  onUpdateTopic: (updated: DsaTopic) => void;
}

const APPROACH_OPTIONS: ApproachTag[] = [
  "Top-Down",
  "Bottom-Up",
  "Space-Optimized",
];

const APPROACH_STYLES: Record<ApproachTag, string> = {
  "Top-Down": "bg-[#00F0FF]/10 text-[#00F0FF] border-[#00F0FF]/35",
  "Bottom-Up": "bg-[#141E2B] text-[#F8FAFC] border-[#273A50]",
  "Space-Optimized": "bg-[#00FF9D]/15 text-[#00FF9D] border-[#00FF9D]/35",
};

function normalizeUrl(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function PatternProblemDrawer({
  topic,
  node,
  onClose,
  onUpdateTopic,
}: PatternProblemDrawerProps) {
  const [blindRecall, setBlindRecall] = useState(false);
  const [revisionOnly, setRevisionOnly] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Expanded DP State Notes per problem ID
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});
  const [editingNotesForId, setEditingNotesForId] = useState<string | null>(null);
  const [editNotesDraft, setEditNotesDraft] = useState<DpStateNotes>({
    state: "",
    transition: "",
    baseCase: "",
  });

  // Add Problem Form state
  const [newTitle, setNewTitle] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newSolved, setNewSolved] = useState(false);
  const [newApproaches, setNewApproaches] = useState<ApproachTag[]>([]);
  const [showNewNotes, setShowNewNotes] = useState(false);
  const [newState, setNewState] = useState("");
  const [newTransition, setNewTransition] = useState("");
  const [newBaseCase, setNewBaseCase] = useState("");

  const solvedCount = node.problems.filter((p) => p.solved).length;
  const targetCount = Math.max(1, node.targetCount || 1);
  const percent = Math.min(100, Math.round((solvedCount / targetCount) * 100));
  const revisionCount = node.problems.filter((p) => p.needsRevision).length;

  const visibleProblems = useMemo(() => {
    return revisionOnly
      ? node.problems.filter((p) => p.needsRevision)
      : node.problems;
  }, [node.problems, revisionOnly]);

  const persistNodeProblems = (nextProblems: DsaProblem[]) => {
    const updated: DsaTopic = {
      ...topic,
      nodes: topic.nodes.map((n) =>
        n.id === node.id ? { ...n, problems: nextProblems } : n
      ),
    };
    saveDsaTopic(updated);
    onUpdateTopic(updated);
  };

  const toggleSolved = (problemId: string) => {
    const target = node.problems.find((p) => p.id === problemId);
    const willSolve = !target?.solved;

    if (willSolve) {
      playCheckSound();
      try {
        confetti({
          particleCount: 35,
          spread: 55,
          origin: { y: 0.7 },
          colors: ["#00F0FF", "#00FF9D", "#F8FAFC"],
        });
      } catch {
        // Ignore confetti failures
      }
    } else {
      playUncheckSound();
    }

    persistNodeProblems(
      node.problems.map((p) =>
        p.id === problemId
          ? {
              ...p,
              solved: willSolve,
              solvedAt: willSolve ? new Date().toISOString() : undefined,
            }
          : p
      )
    );
  };

  const toggleRevision = (problemId: string) => {
    persistNodeProblems(
      node.problems.map((p) =>
        p.id === problemId ? { ...p, needsRevision: !p.needsRevision } : p
      )
    );
  };

  const toggleApproachOnProblem = (problemId: string, tag: ApproachTag) => {
    persistNodeProblems(
      node.problems.map((p) => {
        if (p.id !== problemId) return p;
        const exists = p.approaches.includes(tag);
        return {
          ...p,
          approaches: exists
            ? p.approaches.filter((a) => a !== tag)
            : [...p.approaches, tag],
        };
      })
    );
  };

  const deleteProblem = (problemId: string) => {
    persistNodeProblems(node.problems.filter((p) => p.id !== problemId));
  };

  const startEditNotes = (problem: DsaProblem) => {
    setEditingNotesForId(problem.id);
    setExpandedNotes((prev) => ({ ...prev, [problem.id]: true }));
    setEditNotesDraft({
      state: problem.dpNotes?.state || "",
      transition: problem.dpNotes?.transition || "",
      baseCase: problem.dpNotes?.baseCase || "",
    });
  };

  const saveEditedNotes = (problemId: string) => {
    const cleaned: DpStateNotes = {
      state: editNotesDraft.state.trim(),
      transition: editNotesDraft.transition.trim(),
      baseCase: editNotesDraft.baseCase.trim(),
    };
    const hasAny = cleaned.state || cleaned.transition || cleaned.baseCase;
    persistNodeProblems(
      node.problems.map((p) =>
        p.id === problemId ? { ...p, dpNotes: hasAny ? cleaned : undefined } : p
      )
    );
    setEditingNotesForId(null);
  };

  const handleAddProblem = () => {
    const title = newTitle.trim();
    if (!title) return;

    const hasNotes =
      newState.trim() || newTransition.trim() || newBaseCase.trim();

    const created: DsaProblem = {
      id: `prob_${generateId()}`,
      title,
      url: normalizeUrl(newUrl),
      solved: newSolved,
      solvedAt: newSolved ? new Date().toISOString() : undefined,
      approaches: newApproaches,
      needsRevision: false,
      dpNotes: hasNotes
        ? {
            state: newState.trim(),
            transition: newTransition.trim(),
            baseCase: newBaseCase.trim(),
          }
        : undefined,
    };

    if (newSolved) {
      playCheckSound();
    }

    persistNodeProblems([...node.problems, created]);

    setNewTitle("");
    setNewUrl("");
    setNewSolved(false);
    setNewApproaches([]);
    setNewState("");
    setNewTransition("");
    setNewBaseCase("");
    setShowNewNotes(false);
    setShowAddForm(false);
  };

  const isComplete = percent >= 100;

  return (
    <div className="max-w-4xl mx-auto fade-in pb-16">
      {/* Full-Screen Top Navigation */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-[#0E151F] border border-[#1B2838] hover:border-[#00F0FF]/50 text-[#8B9EB3] hover:text-[#F8FAFC] transition-colors cursor-pointer flex-shrink-0"
            title={`Back to ${topic.title}`}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-widest font-mono text-[#00F0FF]">
              {topic.title}
            </p>
            <h1 className="text-2xl font-extrabold text-[#F8FAFC] truncate">
              {node.name}
            </h1>
          </div>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2.5 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] text-[#070B10] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer flex-shrink-0 shadow-[0_0_16px_rgba(0,240,255,0.2)]"
        >
          <Plus className="w-4 h-4" />
          Add Problem
        </button>
      </div>

      {/* Progress & Filter Toolbar */}
      <div
        className={`rounded-2xl bg-[#0E151F] border p-5 mb-6 ${
          isComplete
            ? "border-[#00FF9D] shadow-[0_0_18px_rgba(0,255,157,0.18)]"
            : solvedCount > 0
            ? "border-[#00F0FF]/50 shadow-[0_0_16px_rgba(0,240,255,0.12)]"
            : "border-[#1B2838]"
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs uppercase tracking-wider font-mono text-[#8B9EB3]">
            Pattern Mastery
          </span>
          <span
            className={`text-sm font-mono font-bold ${
              isComplete
                ? "text-[#00FF9D]"
                : solvedCount > 0
                ? "text-[#00F0FF]"
                : "text-[#8B9EB3]"
            }`}
          >
            {solvedCount} / {targetCount} ({percent}%)
          </span>
        </div>

        <div className="h-2.5 bg-[#070B10] rounded-full overflow-hidden mb-5">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isComplete
                ? "bg-[#00FF9D]"
                : "bg-gradient-to-r from-[#00F0FF] to-[#00FF9D]"
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setBlindRecall(!blindRecall)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              blindRecall
                ? "bg-[#00F0FF] text-[#070B10] border-[#00F0FF]"
                : "bg-[#070B10] border-[#1B2838] text-[#8B9EB3] hover:text-[#F8FAFC] hover:border-[#273A50]"
            }`}
            title="Blur 3-line DP State Notes so you can test recall from memory"
          >
            {blindRecall ? (
              <EyeOff className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
            Blind Recall {blindRecall ? "ON" : "OFF"}
          </button>

          <button
            onClick={() => setRevisionOnly(!revisionOnly)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              revisionOnly
                ? "bg-[#00FF9D] text-[#070B10] border-[#00FF9D]"
                : "bg-[#070B10] border-[#1B2838] text-[#8B9EB3] hover:text-[#F8FAFC] hover:border-[#273A50]"
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${
                revisionOnly ? "fill-current" : ""
              }`}
            />
            Needs Revision ({revisionCount})
          </button>

          <span className="ml-auto text-xs text-[#5E7187]">
            Showing {visibleProblems.length} of {node.problems.length} logged
          </span>
        </div>
      </div>

      {/* + Add Problem Form */}
      {showAddForm && (
        <div className="rounded-2xl bg-[#0E151F] border border-[#00F0FF]/50 p-5 mb-6 space-y-3.5 fade-in shadow-[0_0_16px_rgba(0,240,255,0.12)]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#00F0FF]">
              New Problem
            </h3>
            <button
              onClick={() => setShowAddForm(false)}
              className="text-xs text-[#8B9EB3] hover:text-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Problem Number & Title (e.g. 198. House Robber)"
              className="w-full bg-[#070B10] border border-[#1B2838] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF]"
              autoFocus
            />

            <input
              type="text"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="LeetCode URL (optional)"
              className="w-full bg-[#070B10] border border-[#1B2838] rounded-xl px-3.5 py-2.5 text-xs text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          {/* Approach Tag Pills */}
          <div>
            <p className="text-[11px] text-[#8B9EB3] mb-1.5">Approach Tags</p>
            <div className="flex flex-wrap gap-1.5">
              {APPROACH_OPTIONS.map((tag) => {
                const active = newApproaches.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setNewApproaches((prev) =>
                        active
                          ? prev.filter((a) => a !== tag)
                          : [...prev, tag]
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer ${
                      active
                        ? APPROACH_STYLES[tag]
                        : "bg-[#070B10] border-[#1B2838] text-[#5E7187] hover:text-[#8B9EB3]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Solved toggle + 3-line DP Notes toggle */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-[#8B9EB3] cursor-pointer">
              <input
                type="checkbox"
                checked={newSolved}
                onChange={(e) => setNewSolved(e.target.checked)}
                className="accent-[#00FF9D]"
              />
              Mark as Solved
            </label>

            <button
              type="button"
              onClick={() => setShowNewNotes(!showNewNotes)}
              className="text-xs text-[#00F0FF] hover:text-[#00D4E3] flex items-center gap-1 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              {showNewNotes ? "Hide DP Notes" : "+ Add 3-Line DP Notes"}
            </button>
          </div>

          {showNewNotes && (
            <div className="space-y-2 pt-2 border-t border-[#1B2838]">
              <input
                type="text"
                value={newState}
                onChange={(e) => setNewState(e.target.value)}
                placeholder="State: e.g. dp[i] = max loot from 0..i"
                className="w-full bg-[#070B10] border border-[#1B2838] rounded-lg px-3 py-2 text-xs font-mono text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF]"
              />
              <input
                type="text"
                value={newTransition}
                onChange={(e) => setNewTransition(e.target.value)}
                placeholder="Transition: e.g. dp[i] = max(nums[i] + dp[i-2], dp[i-1])"
                className="w-full bg-[#070B10] border border-[#1B2838] rounded-lg px-3 py-2 text-xs font-mono text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF]"
              />
              <input
                type="text"
                value={newBaseCase}
                onChange={(e) => setNewBaseCase(e.target.value)}
                placeholder="Base Case: e.g. dp[0] = nums[0]"
                className="w-full bg-[#070B10] border border-[#1B2838] rounded-lg px-3 py-2 text-xs font-mono text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF]"
              />
            </div>
          )}

          <button
            onClick={handleAddProblem}
            disabled={!newTitle.trim()}
            className="w-full py-2.5 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] disabled:opacity-40 text-[#070B10] text-xs font-bold cursor-pointer"
          >
            Save Problem to {node.name}
          </button>
        </div>
      )}

      {/* Problems List */}
      <div className="space-y-3">
        {visibleProblems.map((problem) => {
          const hasNotes = Boolean(
            problem.dpNotes &&
              (problem.dpNotes.state ||
                problem.dpNotes.transition ||
                problem.dpNotes.baseCase)
          );
          const isExpanded =
            expandedNotes[problem.id] ?? (hasNotes && blindRecall);
          const isEditingNotes = editingNotesForId === problem.id;

          return (
            <div
              key={problem.id}
              className={`rounded-2xl border p-4 sm:p-5 transition-all ${
                problem.solved
                  ? "bg-[#0E151F] border-[#00FF9D]/35"
                  : "bg-[#0B1017] border-[#1B2838] hover:border-[#273A50]"
              }`}
            >
              {/* Row Header */}
              <div className="flex items-start gap-3.5">
                <button
                  onClick={() => toggleSolved(problem.id)}
                  className="mt-0.5 flex-shrink-0 cursor-pointer"
                  title={problem.solved ? "Mark unsolved" : "Mark solved"}
                >
                  {problem.solved ? (
                    <CheckCircle2 className="w-5 h-5 text-[#00FF9D] check-pop" />
                  ) : (
                    <Circle className="w-5 h-5 text-[#5E7187] hover:text-[#00F0FF] transition-colors" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm sm:text-base font-semibold text-[#F8FAFC]">
                      {problem.title}
                    </span>
                    {problem.url && (
                      <a
                        href={problem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1 rounded-md text-[#5E7187] hover:text-[#00F0FF] hover:bg-[#141E2B] transition-colors flex-shrink-0"
                        title="Open on LeetCode"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {/* Approach Tags */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                    {APPROACH_OPTIONS.map((tag) => {
                      const active = problem.approaches.includes(tag);
                      return (
                        <button
                          key={tag}
                          onClick={() =>
                            toggleApproachOnProblem(problem.id, tag)
                          }
                          className={`px-2.5 py-0.5 rounded-md border text-[11px] font-semibold transition-all cursor-pointer ${
                            active
                              ? APPROACH_STYLES[tag]
                              : "bg-[#070B10] border-[#1B2838] text-[#5E7187] hover:text-[#8B9EB3]"
                          }`}
                          title={`Toggle ${tag}`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Right Actions: Needs Revision Star, Delete */}
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => toggleRevision(problem.id)}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      problem.needsRevision
                        ? "text-[#00FF9D] bg-[#00FF9D]/10 border border-[#00FF9D]/35"
                        : "text-[#5E7187] hover:text-[#00FF9D] hover:bg-[#141E2B]"
                    }`}
                    title="Toggle Needs Revision"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        problem.needsRevision ? "fill-current" : ""
                      }`}
                    />
                  </button>

                  <button
                    onClick={() => deleteProblem(problem.id)}
                    className="p-1.5 rounded-lg text-[#5E7187] hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                    title="Delete problem"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Collapsible 3-Line DP State Notes Footer */}
              <div className="mt-3.5 pt-3 border-t border-[#1B2838] pl-8">
                <div className="flex items-center justify-between">
                  <button
                    onClick={() =>
                      setExpandedNotes((prev) => ({
                        ...prev,
                        [problem.id]: !isExpanded,
                      }))
                    }
                    className="text-xs font-medium text-[#8B9EB3] hover:text-[#00F0FF] flex items-center gap-1 cursor-pointer"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                    3-Line DP State Notes
                    {hasNotes && blindRecall && (
                      <span className="ml-1 text-[11px] text-[#5E7187]">
                        (hover to peek)
                      </span>
                    )}
                  </button>

                  {!isEditingNotes && (
                    <button
                      onClick={() => startEditNotes(problem)}
                      className="text-xs text-[#5E7187] hover:text-[#00F0FF] flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      {hasNotes ? "Edit" : "Add Notes"}
                    </button>
                  )}
                </div>

                {isExpanded && (
                  <div className="mt-2.5">
                    {isEditingNotes ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={editNotesDraft.state}
                          onChange={(e) =>
                            setEditNotesDraft((d) => ({
                              ...d,
                              state: e.target.value,
                            }))
                          }
                          placeholder="State: dp[i] = ..."
                          className="w-full bg-[#070B10] border border-[#1B2838] rounded-lg px-3 py-2 text-xs font-mono text-[#F8FAFC] focus:outline-none focus:border-[#00F0FF]"
                        />
                        <input
                          type="text"
                          value={editNotesDraft.transition}
                          onChange={(e) =>
                            setEditNotesDraft((d) => ({
                              ...d,
                              transition: e.target.value,
                            }))
                          }
                          placeholder="Transition: dp[i] = ..."
                          className="w-full bg-[#070B10] border border-[#1B2838] rounded-lg px-3 py-2 text-xs font-mono text-[#F8FAFC] focus:outline-none focus:border-[#00F0FF]"
                        />
                        <input
                          type="text"
                          value={editNotesDraft.baseCase}
                          onChange={(e) =>
                            setEditNotesDraft((d) => ({
                              ...d,
                              baseCase: e.target.value,
                            }))
                          }
                          placeholder="Base Case: dp[0] = ..."
                          className="w-full bg-[#070B10] border border-[#1B2838] rounded-lg px-3 py-2 text-xs font-mono text-[#F8FAFC] focus:outline-none focus:border-[#00F0FF]"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => saveEditedNotes(problem.id)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#00F0FF] text-[#070B10] text-xs font-bold cursor-pointer"
                          >
                            Save Notes
                          </button>
                          <button
                            onClick={() => setEditingNotesForId(null)}
                            className="px-2.5 py-1.5 text-xs text-[#8B9EB3] hover:text-[#F8FAFC] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : hasNotes ? (
                      <div
                        className={`rounded-xl bg-[#070B10] border border-[#1B2838] p-3.5 space-y-1.5 text-xs font-mono transition-all duration-200 ${
                          blindRecall
                            ? "blur-sm hover:blur-none select-none cursor-help"
                            : ""
                        }`}
                      >
                        {problem.dpNotes?.state && (
                          <p className="text-[#8B9EB3]">
                            <span className="text-[#00F0FF] font-bold">
                              State:{" "}
                            </span>
                            <span className="text-[#F8FAFC]">
                              {problem.dpNotes.state}
                            </span>
                          </p>
                        )}
                        {problem.dpNotes?.transition && (
                          <p className="text-[#8B9EB3]">
                            <span className="text-[#F8FAFC] font-bold">
                              Transition:{" "}
                            </span>
                            <span className="text-[#F8FAFC]">
                              {problem.dpNotes.transition}
                            </span>
                          </p>
                        )}
                        {problem.dpNotes?.baseCase && (
                          <p className="text-[#8B9EB3]">
                            <span className="text-[#00FF9D] font-bold">
                              Base Case:{" "}
                            </span>
                            <span className="text-[#F8FAFC]">
                              {problem.dpNotes.baseCase}
                            </span>
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-[#5E7187] italic">
                        No state notes added yet. Click &quot;Add Notes&quot; to
                        record State, Transition, and Base Case.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {visibleProblems.length === 0 && (
          <div className="glass rounded-2xl text-center py-14 text-[#8B9EB3]">
            <p className="text-sm font-medium text-[#F8FAFC] mb-1">
              {revisionOnly
                ? "No problems flagged for revision here"
                : `No problems logged in ${node.name} yet`}
            </p>
            <p className="text-xs">
              {revisionOnly
                ? "Star a problem with the ★ icon to review it later."
                : 'Click "+ Add Problem" above to start logging your grind.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
