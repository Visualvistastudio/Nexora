"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Copy,
  Trash2,
  Search,
  Layers,
  Pencil,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { isContainerNodeType } from "@/lib/studio/tree";
import type { StudioNode } from "@/lib/studio/types";

interface StructureNavigatorProps {
  root: StudioNode[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  onRenameNode: (nodeId: string, name: string) => void;
  onToggleHidden: (nodeId: string) => void;
  onToggleLocked: (nodeId: string) => void;
  onDuplicateNode: (nodeId: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onMoveNode: (
    sourceId: string,
    targetParentId: string | null,
    targetIndex: number | null
  ) => void;
}

function matchesSearch(node: StudioNode, q: string): boolean {
  if (!q) return true;
  if (
    node.name.toLowerCase().includes(q) ||
    node.type.toLowerCase().includes(q)
  ) {
    return true;
  }
  return (node.children || []).some((child) => matchesSearch(child, q));
}

export function StructureNavigator({
  root,
  selectedNodeId,
  onSelectNode,
  onRenameNode,
  onToggleHidden,
  onToggleLocked,
  onDuplicateNode,
  onDeleteNode,
  onMoveNode,
}: StructureNavigatorProps) {
  const [query, setQuery] = useState("");
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const totalCount = useMemo(() => {
    let count = 0;
    const walk = (list: StudioNode[]) => {
      for (const n of list) {
        count += 1;
        if (n.children?.length) walk(n.children);
      }
    };
    walk(root);
    return count;
  }, [root]);

  const renderTree = (
    nodes: StudioNode[],
    parentId: string | null,
    depth: number
  ) => {
    return nodes
      .filter((node) => matchesSearch(node, normalizedQuery))
      .map((node, index) => {
        const hasChildren = (node.children || []).length > 0;
        const isCollapsed = collapsedIds.has(node.id) && !normalizedQuery;
        const isSelected = selectedNodeId === node.id;
        const isContainer = isContainerNodeType(node.type);

        return (
          <div key={node.id}>
            <div
              draggable={!node.locked}
              onDragStart={(e) => {
                if (node.locked) return;
                e.stopPropagation();
                e.dataTransfer.setData("text/studio-nav-id", node.id);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDropTargetId(node.id);
              }}
              onDragLeave={() => {
                if (dropTargetId === node.id) setDropTargetId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDropTargetId(null);
                const sourceId = e.dataTransfer.getData("text/studio-nav-id");
                if (!sourceId || sourceId === node.id) return;
                if (isContainer) {
                  onMoveNode(sourceId, node.id, null);
                } else {
                  onMoveNode(sourceId, parentId, index);
                }
              }}
              onClick={() => onSelectNode(node.id)}
              style={{ paddingLeft: `${6 + depth * 9}px` }}
              className={cn(
                "group flex items-center justify-between gap-1 py-1.5 pr-1.5 rounded-lg text-xs cursor-pointer transition-colors",
                isSelected
                  ? "bg-[#000000] text-[#D5F36A]"
                  : "hover:bg-[#F7F5EF] text-[#252525]",
                dropTargetId === node.id && "ring-1 ring-[#3B82F6]",
                node.hidden && "opacity-50"
              )}
            >
              <div className="flex items-center gap-1 min-w-0 flex-1">
                {hasChildren ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleCollapse(node.id);
                    }}
                    className="p-0.5 rounded hover:bg-black/10 shrink-0 cursor-pointer"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                ) : (
                  <span className="w-3.5 shrink-0" />
                )}

                {renamingId === node.id ? (
                  <input
                    autoFocus
                    value={renameDraft}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        onRenameNode(node.id, renameDraft.trim() || node.name);
                        setRenamingId(null);
                      } else if (e.key === "Escape") {
                        setRenamingId(null);
                      }
                    }}
                    onBlur={() => {
                      onRenameNode(node.id, renameDraft.trim() || node.name);
                      setRenamingId(null);
                    }}
                    className="w-full px-1.5 py-0.5 rounded bg-white text-[#000000] text-[11px] border border-[#D5F36A] outline-none"
                  />
                ) : (
                  <span
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setRenamingId(node.id);
                      setRenameDraft(node.name);
                    }}
                    className={cn(
                      "truncate font-medium",
                      isSelected ? "text-[#D5F36A]" : "text-[#252525]"
                    )}
                  >
                    {node.name}
                  </span>
                )}
                <span
                  className={cn(
                    "text-[9px] uppercase px-1.5 py-0.5 rounded shrink-0",
                    isSelected
                      ? "bg-white/15 text-white"
                      : "bg-[#252525]/10 text-[#252525]/60"
                  )}
                >
                  {node.type}
                </span>
              </div>

              <div
                className={cn(
                  "items-center gap-0.5 shrink-0",
                  isSelected ? "flex" : "hidden group-hover:flex"
                )}
              >
                <button
                  type="button"
                  title="Rename"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRenamingId(node.id);
                    setRenameDraft(node.name);
                  }}
                  className="p-1 rounded hover:bg-black/15 cursor-pointer"
                >
                  <Pencil className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  title={node.hidden ? "Show element" : "Hide element"}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleHidden(node.id);
                  }}
                  className="p-1 rounded hover:bg-black/15 cursor-pointer"
                >
                  {node.hidden ? (
                    <EyeOff className="w-2.5 h-2.5 text-amber-500" />
                  ) : (
                    <Eye className="w-2.5 h-2.5" />
                  )}
                </button>
                <button
                  type="button"
                  title={node.locked ? "Unlock element" : "Lock element"}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleLocked(node.id);
                  }}
                  className="p-1 rounded hover:bg-black/15 cursor-pointer"
                >
                  {node.locked ? (
                    <Lock className="w-2.5 h-2.5 text-amber-500" />
                  ) : (
                    <Unlock className="w-2.5 h-2.5" />
                  )}
                </button>
                {!node.locked ? (
                  <>
                    <button
                      type="button"
                      title="Duplicate"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicateNode(node.id);
                      }}
                      className="p-1 rounded hover:bg-black/15 cursor-pointer"
                    >
                      <Copy className="w-2.5 h-2.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteNode(node.id);
                      }}
                      className="p-1 rounded hover:bg-red-500 hover:text-white cursor-pointer"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </>
                ) : null}
              </div>
            </div>

            {hasChildren && !isCollapsed
              ? renderTree(node.children, node.id, depth + 1)
              : null}
          </div>
        );
      });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-[#252525]/70">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#000000]">
          <Layers className="w-3.5 h-3.5" /> Page Structure ({totalCount} nodes)
        </span>
        <span>Drag to reorder</span>
      </div>

      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[#252525]/45 absolute left-2.5 top-2.5" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search elements by name..."
          className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#252525]/15 text-xs bg-white focus:outline-none focus:border-[#000000]"
        />
      </div>

      <div className="space-y-0.5 max-h-[64vh] overflow-y-auto pr-1">
        {root.length === 0 ? (
          <p className="text-xs text-[#252525]/60 p-3 text-center">
            No sections yet. Add a section to begin.
          </p>
        ) : (
          renderTree(root, null, 0)
        )}
      </div>
    </div>
  );
}
