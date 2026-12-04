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

  const availableParents = topic.nodes.filter((n) => n.id !== editingNode?.id);

  return (
    <div className="max-w-5xl mx-auto fade-in pb-14">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-[#0E151F] border border-[#1B2838] hover:border-[#00F0FF]/50 text-[#8B9EB3] hover:text-[#F8FAFC] transition-colors cursor-pointer flex-shrink-0"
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
                  className="bg-[#0E151F] border border-[#00F0FF] rounded-lg px-3 py-1 text-base font-bold text-[#F8FAFC] focus:outline-none"
                  autoFocus
                />
                <button
                  onClick={handleSaveTopicTitle}
                  className="px-2.5 py-1 rounded-lg bg-[#00F0FF] text-[#070B10] text-xs font-bold cursor-pointer"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setTopicTitleDraft(topic.title);
                    setEditingTopicTitle(false);
                  }}
                  className="px-2 py-1 text-xs text-[#8B9EB3] hover:text-[#F8FAFC] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-[#F8FAFC] truncate">
                  {topic.title}
                </h1>
                <button
                  onClick={() => {
                    setTopicTitleDraft(topic.title);
                    setEditingTopicTitle(true);
                  }}
                  className="p-1 rounded-lg text-[#5E7187] hover:text-[#00F0FF] hover:bg-[#141E2B] transition-colors cursor-pointer"
                  title="Rename topic"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <p className="text-xs text-[#8B9EB3]">
              Click any pattern node to open full problem view & DP state notes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-shrink-0">
          <div className="px-3 py-2 rounded-xl bg-[#0E151F] border border-[#1B2838] text-xs font-semibold text-[#8B9EB3] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#00FF9D]" />
            <span>
              {stats.solved} / {stats.target}
            </span>
            <span className="text-[#00F0FF] font-bold font-mono">
              ({stats.percent}%)
            </span>
          </div>

          <button
            onClick={openAddNodeModal}
            className="px-4 py-2 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] text-[#070B10] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_0_16px_rgba(0,240,255,0.2)]"
          >
            <Plus className="w-4 h-4" />
            Add Pattern Branch
          </button>
        </div>
      </div>

      {/* Tree Roadmap Canvas */}
      <div className="rounded-3xl bg-[#0B1017]/90 border border-[#1B2838] p-5 sm:p-8 overflow-x-auto">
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
              <filter id="cyanEdgeGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation="2.5"
                  floodColor="#00F0FF"
                  floodOpacity="0.45"
                />
              </filter>
            </defs>
            {edges.map((edge) => {
              const isGlowing = edge.active || edge.highlighted;
              return (
                <g
                  key={edge.id}
                  filter={isGlowing ? "url(#cyanEdgeGlow)" : undefined}
                >
                  <path
                    d={edge.d}
                    fill="none"
                    stroke={isGlowing ? "#00F0FF" : "#1E293B"}
                    strokeWidth={edge.highlighted ? 2.5 : edge.active ? 2.1 : 1.5}
                    strokeDasharray={isGlowing ? undefined : "5 5"}
                    className="transition-all duration-300"
                  />
                  <circle
                    cx={edge.x1}
                    cy={edge.y1}
                    r={3}
                    fill={isGlowing ? "#00F0FF" : "#1E293B"}
                  />
                  <circle
                    cx={edge.x2}
                    cy={edge.y2}
                    r={3}
                    fill={isGlowing ? "#00F0FF" : "#1E293B"}
                  />
                </g>
              );
            })}
          </svg>

          {/* Tier 0: Topic Root Node with subtle Cyber-Cyan radial spotlight */}
          <div className="relative z-10 flex justify-center w-full">
            <div
              className="pointer-events-none absolute -inset-8 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(0, 240, 255, 0.06) 0%, transparent 65%)",
              }}
            />
            <div
              ref={setNodeRef(ROOT_NODE_ID)}
              onMouseEnter={() => setHoveredNodeId(ROOT_NODE_ID)}
              onMouseLeave={() => setHoveredNodeId(null)}
              className="relative w-72 rounded-2xl bg-[#0E151F] border border-[#00F0FF] p-4 shadow-[0_0_16px_rgba(0,240,255,0.15)]"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-widest font-mono font-bold text-[#00F0FF] flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5 text-[#00F0FF]" />
                  Root Topic
                </span>
                <span className="text-xs font-bold font-mono text-[#00FF9D]">
                  {stats.percent}%
                </span>
              </div>
              <h2 className="text-base font-extrabold text-[#F8FAFC] truncate mb-2">
                {topic.title}
              </h2>
              <div className="h-2 bg-[#070B10] rounded-full overflow-hidden mb-1.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#00F0FF] to-[#00FF9D] transition-all duration-500"
                  style={{ width: `${stats.percent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#8B9EB3]">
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
                const isComplete = pct >= 100;
                const isInProgress = pct > 0 && pct < 100;

                // State-based node card classes
                const nodeCardClass = isComplete
                  ? "bg-[#0E151F] border-[#00FF9D] shadow-[0_0_18px_rgba(0,255,157,0.2)] hover:-translate-y-0.5"
                  : isInProgress
                  ? "bg-[#0E151F] border-[#00F0FF] shadow-[0_0_16px_rgba(0,240,255,0.15)] hover:-translate-y-0.5"
                  : "bg-[#0B1017] border-[#16202C] hover:border-[#273A50] hover:bg-[#0E151F]";

                return (
                  <div
                    key={node.id}
                    ref={setNodeRef(node.id)}
                    onClick={() => onOpenNode(node.id)}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    className={`group relative w-52 rounded-2xl p-3.5 cursor-pointer transition-all duration-200 border ${nodeCardClass} ${
                      isSelected ? "scale-[1.02]" : ""
                    }`}
                  >
                    {/* Top row: Pattern name + quick edit/delete */}
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <h3
                        className={`text-sm font-bold leading-snug line-clamp-2 ${
                          isComplete || isInProgress
                            ? "text-[#F8FAFC]"
                            : "text-[#8B9EB3] group-hover:text-[#F8FAFC]"
                        }`}
                      >
                        {node.name}
                      </h3>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditNodeModal(node);
                          }}
                          className="p-1 rounded-md hover:bg-[#141E2B] text-[#8B9EB3] hover:text-[#00F0FF] cursor-pointer"
                          title="Edit pattern branch"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteNode(node);
                          }}
                          className="p-1 rounded-md hover:bg-danger/15 text-[#8B9EB3] hover:text-danger cursor-pointer"
                          title="Delete pattern branch"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* State-Based Progress Bar */}
                    <div
                      className={`h-2 rounded-full overflow-hidden mb-2 ${
                        isComplete || isInProgress
                          ? "bg-[#070B10]"
                          : "bg-[#16202C]"
                      }`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isComplete ? "bg-[#00FF9D]" : "bg-[#00F0FF]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    {/* Footer metrics */}
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={`font-mono font-semibold ${
                          isComplete
                            ? "text-[#00FF9D]"
                            : isInProgress
                            ? "text-[#00F0FF]"
                            : "text-[#5E7187]"
                        }`}
                      >
                        {solved}/{target}
                      </span>

                      <div className="flex items-center gap-2">
                        {isComplete && (
                          <Star
                            className="w-3.5 h-3.5 text-[#00FF9D] fill-current"
                            aria-label="Mastered"
                          />
                        )}
                        {!isComplete && revCount > 0 && (
                          <span
                            className="flex items-center gap-0.5 text-[10px] font-semibold text-[#00F0FF]"
                            title={`${revCount} problem(s) marked Needs Revision`}
                          >
                            <Star className="w-3 h-3 fill-current" />
                            {revCount}
                          </span>
                        )}
                        <span
                          className={`text-[11px] font-mono font-bold ${
                            isComplete
                              ? "text-[#00FF9D]"
                              : isInProgress
                              ? "text-[#00F0FF]"
                              : "text-[#5E7187]"
                          }`}
                        >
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
            <div className="relative z-10 text-center py-8 text-[#8B9EB3]">
              <p className="text-sm mb-3">
                No pattern branches yet under {topic.title}.
              </p>
              <button
                onClick={openAddNodeModal}
                className="px-4 py-2 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] text-[#070B10] text-xs font-bold cursor-pointer"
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
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 fade-in"
          onClick={() => setNodeModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#0E151F] border border-[#1B2838] rounded-2xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-[#00F0FF]" />
                <h2 className="text-base font-bold text-[#F8FAFC]">
                  {editingNode ? "Edit Pattern Branch" : "Add Pattern Branch"}
                </h2>
              </div>
              <button
                onClick={() => setNodeModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#141E2B] text-[#8B9EB3] hover:text-[#F8FAFC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#8B9EB3] mb-1.5">
                  Pattern Name
                </label>
                <input
                  type="text"
                  value={nodeName}
                  onChange={(e) => setNodeName(e.target.value)}
                  placeholder="e.g. Interval DP, Digit DP, Monotonic Stack"
                  className="w-full bg-[#070B10] border border-[#1B2838] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none focus:border-[#00F0FF]"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8B9EB3] mb-1.5">
                  Target Problem Count
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={nodeTarget}
                  onChange={(e) =>
                    setNodeTarget(
                      Math.max(1, parseInt(e.target.value || "1", 10))
                    )
                  }
                  className="w-full bg-[#070B10] border border-[#1B2838] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#00F0FF]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8B9EB3] mb-1.5">
                  Branches From (Parent Nodes)
                </label>
                <div className="max-h-44 overflow-y-auto space-y-1.5 bg-[#070B10] border border-[#1B2838] rounded-xl p-2.5">
                  <label className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-[#0E151F] cursor-pointer text-xs text-[#F8FAFC]">
                    <input
                      type="checkbox"
                      checked={nodeParents.includes(ROOT_NODE_ID)}
                      onChange={() => toggleParentChoice(ROOT_NODE_ID)}
                      className="accent-[#00F0FF]"
                    />
                    <span className="font-semibold text-[#00F0FF]">
                      Root: {topic.title}
                    </span>
                  </label>

                  {availableParents.map((p) => (
                    <label
                      key={p.id}
                      className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-[#0E151F] cursor-pointer text-xs text-[#8B9EB3]"
                    >
                      <input
                        type="checkbox"
                        checked={nodeParents.includes(p.id)}
                        onChange={() => toggleParentChoice(p.id)}
                        className="accent-[#00F0FF]"
                      />
                      <span>{p.name}</span>
                    </label>
                  ))}
                </div>
                <p className="text-[11px] text-[#5E7187] mt-1.5">
                  Curved SVG lines connect automatically from selected parent(s).
                </p>
              </div>
            </div>

            <div className="flex gap-2.5 mt-6">
              <button
                onClick={() => setNodeModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-[#1B2838] hover:border-[#273A50] text-[#8B9EB3] text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveNode}
                disabled={!nodeName.trim()}
                className="flex-1 py-2.5 rounded-xl bg-[#00F0FF] hover:bg-[#00D4E3] disabled:opacity-40 text-[#070B10] text-sm font-bold cursor-pointer"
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
