"use client";

import React, { useEffect } from "react";
import {
  Copy,
  ClipboardPaste,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Paintbrush,
  RotateCcw,
  CornerLeftUp,
  Pencil,
  PackagePlus,
  ExternalLink,
} from "lucide-react";
import type { StudioNode } from "@/lib/studio/types";

interface ContextMenuProps {
  x: number;
  y: number;
  node: StudioNode;
  hasCopiedNode: boolean;
  hasCopiedStyle: boolean;
  hasParent: boolean;
  onClose: () => void;
  onEdit: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onCopyNode: () => void;
  onPasteNode: () => void;
  onCopyStyle: () => void;
  onPasteStyle: () => void;
  onResetStyle: () => void;
  onSaveAsComponent?: () => void;
  onEditMasterComponent?: () => void;
  onToggleHide: () => void;
  onToggleLock: () => void;
  onSelectParent: () => void;
  onDelete: () => void;
}

export function ContextMenu({
  x,
  y,
  node,
  hasCopiedNode,
  hasCopiedStyle,
  hasParent,
  onClose,
  onEdit,
  onRename,
  onDuplicate,
  onCopyNode,
  onPasteNode,
  onCopyStyle,
  onPasteStyle,
  onResetStyle,
  onSaveAsComponent,
  onEditMasterComponent,
  onToggleHide,
  onToggleLock,
  onSelectParent,
  onDelete,
}: ContextMenuProps) {
  useEffect(() => {
    const close = () => onClose();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("click", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const safeLeft = Math.min(x, typeof window !== "undefined" ? window.innerWidth - 230 : x);
  const safeTop = Math.min(y, typeof window !== "undefined" ? window.innerHeight - 360 : y);

  const itemCls =
    "w-full px-3 py-1.5 text-left text-xs flex items-center gap-2 hover:bg-[#F7F5EF] text-[#252525] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

  return (
    <div
      style={{ left: `${Math.max(8, safeLeft)}px`, top: `${Math.max(8, safeTop)}px` }}
      onClick={(e) => e.stopPropagation()}
      className="fixed z-50 w-52 rounded-xl border border-[#252525]/20 bg-white shadow-2xl py-1.5 overflow-hidden"
    >
      <div className="px-3 py-1 border-b border-[#252525]/10 text-[10px] font-bold uppercase tracking-wider text-[#252525]/60 truncate">
        {node.name} ({node.type})
      </div>

      <button type="button" onClick={onEdit} className={itemCls}>
        <Pencil className="w-3.5 h-3.5" /> Edit in Inspector
      </button>
      <button type="button" onClick={onRename} className={itemCls}>
        <Pencil className="w-3.5 h-3.5" /> Rename Element
      </button>
      {hasParent ? (
        <button type="button" onClick={onSelectParent} className={itemCls}>
          <CornerLeftUp className="w-3.5 h-3.5" /> Select Parent
        </button>
      ) : null}

      <div className="my-1 border-t border-[#252525]/10" />

      <button
        type="button"
        disabled={Boolean(node.locked)}
        onClick={onDuplicate}
        className={itemCls}
      >
        <Copy className="w-3.5 h-3.5" /> Duplicate
      </button>
      <button type="button" onClick={onCopyNode} className={itemCls}>
        <Copy className="w-3.5 h-3.5" /> Copy Element
      </button>
      <button
        type="button"
        disabled={!hasCopiedNode || Boolean(node.locked)}
        onClick={onPasteNode}
        className={itemCls}
      >
        <ClipboardPaste className="w-3.5 h-3.5" /> Paste Element
      </button>

      <div className="my-1 border-t border-[#252525]/10" />

      <button type="button" onClick={onCopyStyle} className={itemCls}>
        <Paintbrush className="w-3.5 h-3.5" /> Copy Styles
      </button>
      <button
        type="button"
        disabled={!hasCopiedStyle || Boolean(node.locked)}
        onClick={onPasteStyle}
        className={itemCls}
      >
        <ClipboardPaste className="w-3.5 h-3.5" /> Paste Styles
      </button>
      <button type="button" onClick={onResetStyle} className={itemCls} disabled={Boolean(node.locked)}>
        <RotateCcw className="w-3.5 h-3.5" /> Reset Styling
      </button>

      {node.type === "component-instance" && onEditMasterComponent ? (
        <button type="button" onClick={onEditMasterComponent} className={itemCls}>
          <ExternalLink className="w-3.5 h-3.5" /> Edit Master Component
        </button>
      ) : onSaveAsComponent ? (
        <button type="button" onClick={onSaveAsComponent} className={itemCls}>
          <PackagePlus className="w-3.5 h-3.5" /> Save as Component
        </button>
      ) : null}

      <div className="my-1 border-t border-[#252525]/10" />

      <button type="button" onClick={onToggleHide} className={itemCls}>
        {node.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
        {node.hidden ? "Show Element" : "Hide Element"}
      </button>
      <button type="button" onClick={onToggleLock} className={itemCls}>
        {node.locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
        {node.locked ? "Unlock Element" : "Lock Element"}
      </button>

      <div className="my-1 border-t border-[#252525]/10" />

      <button
        type="button"
        disabled={Boolean(node.locked)}
        onClick={onDelete}
        className="w-full px-3 py-1.5 text-left text-xs flex items-center gap-2 hover:bg-red-50 text-red-600 cursor-pointer disabled:opacity-40"
      >
        <Trash2 className="w-3.5 h-3.5" /> Delete Element
      </button>
    </div>
  );
}
