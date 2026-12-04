"use client";

import { useState, useMemo, useRef, useLayoutEffect, useCallback } from "react";
import { DsaTopic, PatternNode } from "@/lib/types";
import { ROOT_NODE_ID, getTopicStats } from "@/lib/dsaSeed";
import { saveDsaTopic } from "@/lib/store";
import { generateId } from "@/lib/youtube";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  GitBranch,
  Star,
  CheckCircle2,
  X,
  Sparkles,
} from "lucide-react";

interface DsaTopicTreeViewProps {
  topic: DsaTopic;
  onBack: () => void;
  onUpdate: (topic: DsaTopic) => void;
  onOpenNode: (nodeId: string) => void;
  selectedNodeId: string | null;
}

interface EdgePath {
  id: string;
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  active: boolean;
  highlighted: boolean;
}

export default function DsaTopicTreeView({
  topic,
  onBack,
  onUpdate,
  onOpenNode,
  selectedNodeId,
}: DsaTopicTreeViewProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());

  const [edges, setEdges] = useState<EdgePath[]>([]);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  // Add/Edit Pattern Node Modal state
  const [nodeModalOpen, setNodeModalOpen] = useState(false);
  const [editingNode, setEditingNode] = useState<PatternNode | null>(null);
  const [nodeName, setNodeName] = useState("");
  const [nodeTarget, setNodeTarget] = useState(10);
  const [nodeParents, setNodeParents] = useState<string[]>([ROOT_NODE_ID]);

  // Topic Rename Modal state
  const [editingTopicTitle, setEditingTopicTitle] = useState(false);
  const [topicTitleDraft, setTopicTitleDraft] = useState(topic.title);

  const stats = useMemo(() => getTopicStats(topic), [topic]);

  // Compute topological tiers (Tier 1..N) from parentIds
  const tiers = useMemo(() => {
    const depthMap = new Map<string, number>();
    depthMap.set(ROOT_NODE_ID, 0);

    // Relax depths up to nodes.length times so DAG edges resolve cleanly without infinite loops
    for (let pass = 0; pass < topic.nodes.length + 1; pass++) {
      let changed = false;
      for (const node of topic.nodes) {
        const validParents = (node.parentIds || []).filter(
          (pid) => pid === ROOT_NODE_ID || topic.nodes.some((n) => n.id === pid)
        );
        const parents = validParents.length > 0 ? validParents : [ROOT_NODE_ID];
        let maxParentDepth = 0;
        for (const pid of parents) {
          const pd = depthMap.get(pid);
          if (pd !== undefined && pd > maxParentDepth) {
            maxParentDepth = pd;
          }
        }
        const nextDepth = Math.min(topic.nodes.length, maxParentDepth + 1);
        if (depthMap.get(node.id) !== nextDepth) {
          depthMap.set(node.id, nextDepth);
          changed = true;
        }
      }
      if (!changed) break;
    }

    const grouped = new Map<number, PatternNode[]>();
    for (const node of topic.nodes) {
      const d = depthMap.get(node.id) ?? 1;
      const list = grouped.get(d) || [];
      list.push(node);
      grouped.set(d, list);
    }

    return Array.from(grouped.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, nodes]) => nodes);
  }, [topic.nodes]);

  const setNodeRef = useCallback(
    (id: string) => (el: HTMLDivElement | null) => {
      if (el) {
        nodeRefs.current.set(id, el);
      } else {
        nodeRefs.current.delete(id);
      }
    },
    []
  );

  const computeEdges = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const canvasRect = canvas.getBoundingClientRect();
    const newEdges: EdgePath[] = [];

    for (const node of topic.nodes) {
      const childEl = nodeRefs.current.get(node.id);
      if (!childEl) continue;
      const childRect = childEl.getBoundingClientRect();
      const x2 = childRect.left - canvasRect.left + childRect.width / 2;
      const y2 = childRect.top - canvasRect.top;

      const validParents = (node.parentIds || []).filter(
        (pid) => pid === ROOT_NODE_ID || topic.nodes.some((n) => n.id === pid)
      );
      const parents = validParents.length > 0 ? validParents : [ROOT_NODE_ID];

      const childSolved = node.problems.filter((p) => p.solved).length;
      const isHighlighted =
        hoveredNodeId === node.id || selectedNodeId === node.id;

      for (const pid of parents) {
        const parentEl = nodeRefs.current.get(pid);
        if (!parentEl) continue;
        const parentRect = parentEl.getBoundingClientRect();
        const x1 = parentRect.left - canvasRect.left + parentRect.width / 2;
        const y1 = parentRect.bottom - canvasRect.top;

        const dy = Math.max(24, Math.abs(y2 - y1) * 0.55);
        const d = `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`;

        newEdges.push({
          id: `${pid}->${node.id}`,
          d,
          x1,
          y1,
          x2,
          y2,
          active: childSolved > 0,
          highlighted: isHighlighted || hoveredNodeId === pid,
        });
      }
    }

    setEdges(newEdges);
  }, [topic.nodes, hoveredNodeId, selectedNodeId]);

  useLayoutEffect(() => {
    const raf = requestAnimationFrame(computeEdges);
    const canvas = canvasRef.current;
    let observer: ResizeObserver | null = null;

    if (canvas && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        requestAnimationFrame(computeEdges);
      });
      observer.observe(canvas);
    }

    const handleResize = () => requestAnimationFrame(computeEdges);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, [computeEdges, tiers]);

  const openAddNodeModal = () => {
    setEditingNode(null);
    setNodeName("");
    setNodeTarget(10);
    setNodeParents([ROOT_NODE_ID]);
    setNodeModalOpen(true);
  };

  const openEditNodeModal = (node: PatternNode) => {
    setEditingNode(node);
    setNodeName(node.name);
    setNodeTarget(node.targetCount);
    setNodeParents(
      node.parentIds.length > 0 ? node.parentIds : [ROOT_NODE_ID]
    );
    setNodeModalOpen(true);
  };

  const toggleParentChoice = (id: string) => {
    setNodeParents((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((p) => p !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const handleSaveNode = () => {
    const trimmed = nodeName.trim();
    if (!trimmed) return;
    const cleanTarget = Math.max(1, Number(nodeTarget) || 1);
    const cleanParents = nodeParents.length > 0 ? nodeParents : [ROOT_NODE_ID];

    let updated: DsaTopic;
    if (editingNode) {
      updated = {
        ...topic,
        nodes: topic.nodes.map((n) =>
          n.id === editingNode.id
            ? {
                ...n,
                name: trimmed,
                targetCount: cleanTarget,
                parentIds: cleanParents,
              }
            : n
        ),
      };
    } else {
      const newNode: PatternNode = {
        id: `node_${generateId()}`,
        name: trimmed,
        targetCount: cleanTarget,
        parentIds: cleanParents,
        problems: [],
      };
      updated = {
        ...topic,
        nodes: [...topic.nodes, newNode],
      };
    }

    saveDsaTopic(updated);
    onUpdate(updated);
    setNodeModalOpen(false);
  };

  const handleDeleteNode = (node: PatternNode) => {
    if (
      !confirm(
        `Delete pattern branch "${node.name}"? Child branches will re-attach to its parent.`
      )
    ) {
      return;
    }

    const fallbackParents =
      node.parentIds.length > 0 ? node.parentIds : [ROOT_NODE_ID];

    const updated: DsaTopic = {
      ...topic,
      nodes: topic.nodes
        .filter((n) => n.id !== node.id)
        .map((n) => {
          if (!n.parentIds.includes(node.id)) return n;
          const nextParents = [
            ...new Set([
              ...n.parentIds.filter((pid) => pid !== node.id),
              ...fallbackParents,
            ]),
          ];
          return { ...n, parentIds: nextParents };
        }),
    };

    saveDsaTopic(updated);
    onUpdate(updated);
  };

  const handleSaveTopicTitle = () => {
    const trimmed = topicTitleDraft.trim();
    if (!trimmed) return;
    const updated = { ...topic, title: trimmed };
    saveDsaTopic(updated);
    onUpdate(updated);
    setEditingTopicTitle(false);
  };

  // Nodes eligible as parents when editing (prevent self-parenting)
  const availableParents = topic.nodes.filter((n) => n.id !== editingNode?.id);

  return (
    <div className="max-w-5xl mx-auto fade-in pb-14">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="p-2 rounded-xl hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors cursor-pointer flex-shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            {editingTopicTitle ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={topicTitleDraft}
                  onChange={(e) => setTopicTitleDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSaveTopicTitle()}
                  className="bg-surface border border-accent/50 rounded-lg px-3 py-1 text-base font-bold text-text-primary focus:outline-none"
                  autoFocus
                />
                <button
                  onClick={handleSaveTopicTitle}
                  className="px-2.5 py-1 rounded-lg bg-accent text-white text-xs font-semibold cursor-pointer"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setTopicTitleDraft(topic.title);
                    setEditingTopicTitle(false);
                  }}
                  className="px-2 py-1 text-xs text-text-muted hover:text-text-primary cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-text-primary truncate">
                  {topic.title}
                </h1>
                <button
                  onClick={() => {
                    setTopicTitleDraft(topic.title);
                    setEditingTopicTitle(true);
                  }}
                  className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors cursor-pointer"
                  title="Rename topic"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <p className="text-xs text-text-muted">
              Click any pattern node to log problems, approach tags & DP state notes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-shrink-0">
          <div className="px-3 py-2 rounded-xl bg-surface border border-border text-xs font-semibold text-text-secondary flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>
              {stats.solved} / {stats.target}
            </span>
            <span className="text-emerald-400 font-bold">({stats.percent}%)</span>
          </div>

          <button
            onClick={openAddNodeModal}
            className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-dim text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-accent/20"
          >
            <Plus className="w-4 h-4" />
            Add Pattern Branch
          </button>
        </div>
      </div>

      {/* Tree Roadmap Canvas */}
      <div className="glass rounded-3xl p-5 sm:p-8 border border-border-bright/70 overflow-x-auto">
        <div
          ref={canvasRef}
          className="relative min-w-[640px] flex flex-col items-center gap-14 py-4"
        >
          {/* Curved SVG Connector Layer */}
          <svg
            className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="edgeActiveGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.95" />
              </linearGradient>
            </defs>
            {edges.map((edge) => (
              <g key={edge.id}>
                <path
                  d={edge.d}
                  fill="none"
                  stroke={
                    edge.highlighted
                      ? "#a78bfa"
                      : edge.active
                      ? "url(#edgeActiveGrad)"
                      : "#2a2a3e"
                  }
                  strokeWidth={edge.highlighted ? 2.6 : edge.active ? 2.2 : 1.75}
                  strokeDasharray={edge.active || edge.highlighted ? undefined : "5 5"}
                  className="transition-all duration-300"
                />
                <circle
                  cx={edge.x1}
                  cy={edge.y1}
                  r={3}
                  fill={
                    edge.highlighted
                      ? "#a78bfa"
                      : edge.active
                      ? "#8b5cf6"
                      : "#3a3a52"
                  }
                />
                <circle
                  cx={edge.x2}
                  cy={edge.y2}
                  r={3}
                  fill={
                    edge.highlighted
                      ? "#a78bfa"
                      : edge.active
                      ? "#10b981"
                      : "#3a3a52"
                  }
                />
              </g>
            ))}
          </svg>

          {/* Tier 0: Topic Root Node */}
          <div className="relative z-10 flex justify-center w-full">
            <div
              ref={setNodeRef(ROOT_NODE_ID)}
              onMouseEnter={() => setHoveredNodeId(ROOT_NODE_ID)}
              onMouseLeave={() => setHoveredNodeId(null)}
              className="w-72 rounded-2xl bg-[#151522] border-2 border-accent/60 p-4 shadow-[0_0_30px_rgba(139,92,246,0.18)]"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-widest font-mono font-bold text-purple-300 flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5 text-accent" />
                  Root Topic
                </span>
                <span className="text-xs font-bold text-emerald-400">
                  {stats.percent}%
                </span>
              </div>
              <h2 className="text-base font-extrabold text-text-primary truncate mb-2">
                {topic.title}
              </h2>
              <div className="h-2 bg-background rounded-full overflow-hidden mb-1.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-accent to-emerald-400 transition-all duration-500"
                  style={{ width: `${stats.percent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-text-muted">
                <span>
                  {stats.solved} / {stats.target} solved
                </span>
                <span>{stats.nodeCount} branches</span>
              </div>
            </div>
          </div>

          {/* Pattern Tiers */}
          {tiers.map((tierNodes, tierIdx) => (
            <div
              key={tierIdx}
              className="relative z-10 flex flex-wrap items-stretch justify-center gap-5 w-full"
            >
              {tierNodes.map((node) => {
                const solved = node.problems.filter((p) => p.solved).length;
                const target = Math.max(1, node.targetCount || 1);
                const pct = Math.min(100, Math.round((solved / target) * 100));
                const revCount = node.problems.filter(
                  (p) => p.needsRevision
                ).length;
                const isSelected = selectedNodeId === node.id;
                const isDone = solved >= target;

                return (
                  <div
                    key={node.id}
                    ref={setNodeRef(node.id)}
                    onClick={() => onOpenNode(node.id)}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    className={`group relative w-52 rounded-2xl p-3.5 cursor-pointer transition-all duration-200 border ${
                      isSelected
                        ? "bg-[#1a1a2a] border-accent shadow-[0_0_24px_rgba(139,92,246,0.28)] scale-[1.02]"
                        : isDone
                        ? "bg-[#111c18] border-emerald-500/45 hover:border-emerald-400"
                        : "bg-[#13131d] border-border-bright hover:border-accent/60 hover:-translate-y-0.5"
                    }`}
                  >
                    {/* Top row: Pattern name + quick edit/delete */}
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <h3 className="text-sm font-bold text-text-primary leading-snug line-clamp-2">
                        {node.name}
                      </h3>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditNodeModal(node);
                          }}
                          className="p-1 rounded-md hover:bg-white/10 text-text-muted hover:text-text-primary cursor-pointer"
                          title="Edit pattern branch"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteNode(node);
                          }}
                          className="p-1 rounded-md hover:bg-danger/15 text-text-muted hover:text-danger cursor-pointer"
                          title="Delete pattern branch"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Emerald Horizontal Progress Bar */}
                    <div className="h-2 bg-background rounded-full overflow-hidden mb-2">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    {/* Footer metrics */}
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold text-emerald-400">
                        {solved}/{target}
                      </span>

                      <div className="flex items-center gap-2">
                        {revCount > 0 && (
                          <span
                            className="flex items-center gap-0.5 text-[10px] font-semibold text-amber-400"
                            title={`${revCount} problem(s) marked Needs Revision`}
                          >
                            <Star className="w-3 h-3 fill-current" />
                            {revCount}
                          </span>
                        )}
                        <span className="text-[11px] text-text-muted">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}

          {topic.nodes.length === 0 && (
            <div className="relative z-10 text-center py-8 text-text-muted">
              <p className="text-sm mb-3">
                No pattern branches yet under {topic.title}.
              </p>
              <button
                onClick={openAddNodeModal}
                className="px-4 py-2 rounded-xl bg-accent/15 hover:bg-accent/25 border border-accent/30 text-accent text-xs font-semibold cursor-pointer"
              >
                + Add First Pattern Branch
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Pattern Branch Modal */}
      {nodeModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 fade-in"
          onClick={() => setNodeModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#11121a] border border-border-bright rounded-2xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                <h2 className="text-base font-bold text-text-primary">
                  {editingNode ? "Edit Pattern Branch" : "Add Pattern Branch"}
                </h2>
              </div>
              <button
                onClick={() => setNodeModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-surface-hover text-text-muted hover:text-text-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">
                  Pattern Name
                </label>
                <input
                  type="text"
                  value={nodeName}
                  onChange={(e) => setNodeName(e.target.value)}
                  placeholder="e.g. Interval DP, Digit DP, Monotonic Stack"
                  className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/60"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">
                  Target Problem Count
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={nodeTarget}
                  onChange={(e) =>
                    setNodeTarget(Math.max(1, parseInt(e.target.value || "1", 10)))
                  }
                  className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent/60"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">
                  Branches From (Parent Nodes)
                </label>
                <div className="max-h-44 overflow-y-auto space-y-1.5 bg-background border border-border rounded-xl p-2.5">
                  <label className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-surface-hover cursor-pointer text-xs text-text-primary">
                    <input
                      type="checkbox"
                      checked={nodeParents.includes(ROOT_NODE_ID)}
                      onChange={() => toggleParentChoice(ROOT_NODE_ID)}
                      className="accent-accent"
                    />
                    <span className="font-semibold text-purple-300">
                      Root: {topic.title}
                    </span>
                  </label>

                  {availableParents.map((p) => (
                    <label
                      key={p.id}
                      className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-surface-hover cursor-pointer text-xs text-text-secondary"
                    >
                      <input
                        type="checkbox"
                        checked={nodeParents.includes(p.id)}
                        onChange={() => toggleParentChoice(p.id)}
                        className="accent-accent"
                      />
                      <span>{p.name}</span>
                    </label>
                  ))}
                </div>
                <p className="text-[11px] text-text-muted mt-1.5">
                  Curved SVG lines connect automatically from selected parent(s).
                </p>
              </div>
            </div>

            <div className="flex gap-2.5 mt-6">
              <button
                onClick={() => setNodeModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-border hover:border-border-bright text-text-secondary text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveNode}
                disabled={!nodeName.trim()}
                className="flex-1 py-2.5 rounded-xl bg-accent hover:bg-accent-dim disabled:opacity-40 text-white text-sm font-semibold cursor-pointer"
              >
                {editingNode ? "Save Changes" : "Add Branch"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
