"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  CheckCircle2,
  AlertCircle,
  Menu as MenuIcon,
  Layers,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { parseJson } from "@/lib/json";
import { makeNodeId } from "@/lib/studio/tree";
import type { RawNavMenuRow } from "@/components/admin/studio/ThemeChromeBuilder";
import type { MegaMenuColumn, NavMenuItem } from "@/lib/studio/theme-types";

export function MenuManagerPanel({
  menus,
  onRefresh,
}: {
  menus: RawNavMenuRow[];
  onRefresh: () => Promise<void>;
}) {
  const [selectedMenuId, setSelectedMenuId] = useState<string>(
    menus[0]?.id || ""
  );
  const currentMenu = useMemo(
    () => menus.find((m) => m.id === selectedMenuId) || menus[0] || null,
    [menus, selectedMenuId]
  );

  const [loadedMenuId, setLoadedMenuId] = useState("");
  const [menuName, setMenuName] = useState("");
  const [menuLocation, setMenuLocation] = useState("HEADER");
  const [items, setItems] = useState<NavMenuItem[]>([]);
  const [expandedItemIds, setExpandedItemIds] = useState<Set<string>>(new Set());

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  if (currentMenu && currentMenu.id !== loadedMenuId) {
    setLoadedMenuId(currentMenu.id);
    setMenuName(currentMenu.name);
    setMenuLocation(currentMenu.location);
    setItems(parseJson<NavMenuItem[]>(currentMenu.itemsJson, []));
  }

  const toggleExpand = (id: string) => {
    setExpandedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSaveMenu = async () => {
    if (!currentMenu || saving) return;
    setSaving(true);
    setNotice("");
    setError("");
    try {
      const res = await fetch("/api/admin/menus", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: currentMenu.id,
          name: menuName,
          location: menuLocation,
          items,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not save menu.");
        return;
      }
      await onRefresh();
      setNotice(`Saved "${menuName}" navigation structure cleanly.`);
    } catch {
      setError("Network error while saving menu.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateMenu = async () => {
    const name = window.prompt("New Menu Name:", "Footer Resources Menu");
    if (!name?.trim()) return;
    const res = await fetch("/api/admin/menus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        location: "CUSTOM",
        items: [{ id: makeNodeId("nav"), label: "Home", href: "/" }],
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Failed creating menu.");
      return;
    }
    await onRefresh();
    if (data?.menu?.id) {
      setLoadedMenuId("");
      setSelectedMenuId(data.menu.id);
    }
  };

  const updateItem = (idx: number, patch: Partial<NavMenuItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [picked] = next.splice(idx, 1);
    next.splice(target, 0, picked);
    setItems(next);
  };

  const addTopLevelItem = () => {
    const newItem: NavMenuItem = {
      id: makeNodeId("nav"),
      label: "New Link",
      href: "/services",
    };
    setItems([...items, newItem]);
    setExpandedItemIds((prev) => new Set(prev).add(newItem.id));
  };

  const addChildItem = (idx: number) => {
    const child: NavMenuItem = {
      id: makeNodeId("sub"),
      label: "Dropdown Item",
      description: "Optional subtitle for navigation card",
      href: "/services",
    };
    const next = [...items];
    next[idx] = {
      ...next[idx],
      children: [...(next[idx].children || []), child],
    };
    setItems(next);
    setExpandedItemIds((prev) => new Set(prev).add(next[idx].id));
  };

  const addMegaColumn = (idx: number) => {
    const col: MegaMenuColumn = {
      id: makeNodeId("mcol"),
      heading: "Featured Services",
      links: [
        {
          id: makeNodeId("mlk"),
          label: "Shopify Development",
          description: "High-converting e-commerce builds",
          href: "/services/shopify-development",
        },
      ],
    };
    const next = [...items];
    next[idx] = {
      ...next[idx],
      isMegaMenu: true,
      megaColumns: [...(next[idx].megaColumns || []), col],
    };
    setItems(next);
    setExpandedItemIds((prev) => new Set(prev).add(next[idx].id));
  };

  const inputCls =
    "w-full px-2.5 py-1.5 rounded-lg border border-[#252525]/20 text-xs bg-white text-[#252525]";

  return (
    <div className="space-y-6">
      {notice ? (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}
      {error ? (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="bg-white rounded-2xl border border-[#252525]/15 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#000000]">
            <MenuIcon className="w-4 h-4" /> Navigation Menus:
          </span>
          {menus.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setLoadedMenuId("");
                setSelectedMenuId(m.id);
              }}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer",
                currentMenu?.id === m.id
                  ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                  : "bg-[#F7F5EF] text-[#252525] border-[#252525]/15"
              )}
            >
              {m.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleCreateMenu}
          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-[#252525]/25 text-xs font-bold hover:border-[#000000] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> New Menu
        </button>
      </div>

      {currentMenu ? (
        <div className="bg-white rounded-2xl border border-[#252525]/15 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#252525]/10">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-xl">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#252525]/60 mb-1">
                  Menu Name
                </label>
                <input
                  value={menuName}
                  onChange={(e) => setMenuName(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#252525]/60 mb-1">
                  Slug (for Header/Footer binding)
                </label>
                <input
                  readOnly
                  value={currentMenu.slug}
                  className={cn(inputCls, "bg-[#F7F5EF] font-mono")}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={addTopLevelItem}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#252525]/25 text-xs font-bold hover:border-[#000000] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Menu Item
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveMenu}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold hover:bg-[#1A1A1A] cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? "Saving..." : "Save Menu Changes"}</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {items.map((item, idx) => {
              const expanded = expandedItemIds.has(item.id);
              const subCount = (item.children || []).length;
              const megaColCount = (item.megaColumns || []).length;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#252525]/15 bg-[#F7F5EF] overflow-hidden"
                >
                  <div className="p-3.5 flex flex-wrap items-center justify-between gap-2 bg-white">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleExpand(item.id)}
                        className="p-1 rounded hover:bg-[#F7F5EF] cursor-pointer"
                      >
                        <ChevronRight
                          className={cn(
                            "w-4 h-4 transition-transform",
                            expanded && "rotate-90"
                          )}
                        />
                      </button>
                      <span className="font-display font-bold text-sm text-[#000000]">
                        {item.label}
                      </span>
                      <span className="text-[11px] font-mono text-[#252525]/60 truncate">
                        {item.href}
                      </span>
                      {subCount > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#000000] text-[#D5F36A] text-[10px] font-bold">
                          Dropdown ({subCount})
                        </span>
                      ) : null}
                      {item.isMegaMenu ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#D5F36A] text-[#000000] text-[10px] font-bold">
                          Mega Menu ({megaColCount} cols)
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => addChildItem(idx)}
                        className="px-2.5 py-1 rounded-lg border border-[#252525]/20 text-[11px] font-semibold hover:border-[#000000] cursor-pointer"
                      >
                        + Dropdown Child
                      </button>
                      <button
                        type="button"
                        onClick={() => addMegaColumn(idx)}
                        className="px-2.5 py-1 rounded-lg border border-[#252525]/20 text-[11px] font-semibold hover:border-[#000000] cursor-pointer inline-flex items-center gap-1"
                      >
                        <Layers className="w-3 h-3" /> + Mega Column
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveItem(idx, -1)}
                        className="p-1.5 rounded border border-[#252525]/15 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === items.length - 1}
                        onClick={() => moveItem(idx, 1)}
                        className="p-1.5 rounded border border-[#252525]/15 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {expanded ? (
                    <div className="p-4 border-t border-[#252525]/10 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#252525]/60 mb-1">
                            Label
                          </label>
                          <input
                            value={item.label}
                            onChange={(e) => updateItem(idx, { label: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#252525]/60 mb-1">
                            Destination URL
                          </label>
                          <input
                            value={item.href}
                            onChange={(e) => updateItem(idx, { href: e.target.value })}
                            className={cn(inputCls, "font-mono")}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#252525]/60 mb-1">
                            Badge (opt.)
                          </label>
                          <input
                            value={item.badge || ""}
                            onChange={(e) => updateItem(idx, { badge: e.target.value })}
                            placeholder="New / Hot"
                            className={inputCls}
                          />
                        </div>
                        <div className="flex items-end gap-3 pb-1">
                          <label className="flex items-center gap-1.5 text-xs">
                            <input
                              type="checkbox"
                              checked={Boolean(item.openInNewTab)}
                              onChange={(e) =>
                                updateItem(idx, { openInNewTab: e.target.checked })
                              }
                            />
                            <span>New tab</span>
                          </label>
                          <label className="flex items-center gap-1.5 text-xs">
                            <input
                              type="checkbox"
                              checked={Boolean(item.hidden)}
                              onChange={(e) =>
                                updateItem(idx, { hidden: e.target.checked })
                              }
                            />
                            <span>Hidden</span>
                          </label>
                        </div>
                      </div>

                      {/* Nested Dropdown Children */}
                      {(item.children || []).length > 0 ? (
                        <div className="pl-4 border-l-2 border-[#000000]/20 space-y-2">
                          <p className="text-[10px] font-bold uppercase text-[#000000]">
                            Dropdown Sub-Menu Items
                          </p>
                          {(item.children || []).map((child, cIdx) => (
                            <div
                              key={child.id}
                              className="p-2.5 rounded-lg bg-white border border-[#252525]/15 grid grid-cols-1 sm:grid-cols-4 gap-2 items-center"
                            >
                              <input
                                value={child.label}
                                onChange={(e) => {
                                  const nextKids = [...(item.children || [])];
                                  nextKids[cIdx] = { ...child, label: e.target.value };
                                  updateItem(idx, { children: nextKids });
                                }}
                                placeholder="Submenu label"
                                className={inputCls}
                              />
                              <input
                                value={child.href}
                                onChange={(e) => {
                                  const nextKids = [...(item.children || [])];
                                  nextKids[cIdx] = { ...child, href: e.target.value };
                                  updateItem(idx, { children: nextKids });
                                }}
                                placeholder="/solutions/..."
                                className={cn(inputCls, "font-mono")}
                              />
                              <input
                                value={child.description || ""}
                                onChange={(e) => {
                                  const nextKids = [...(item.children || [])];
                                  nextKids[cIdx] = {
                                    ...child,
                                    description: e.target.value,
                                  };
                                  updateItem(idx, { children: nextKids });
                                }}
                                placeholder="Short subtitle"
                                className={inputCls}
                              />
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextKids = (item.children || []).filter(
                                      (_, i) => i !== cIdx
                                    );
                                    updateItem(idx, { children: nextKids });
                                  }}
                                  className="px-2.5 py-1 text-[11px] text-red-600 hover:underline cursor-pointer"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      {/* Mega Menu Columns Editor */}
                      {item.isMegaMenu && (item.megaColumns || []).length > 0 ? (
                        <div className="pl-4 border-l-2 border-[#D5F36A] space-y-2.5">
                          <div className="flex items-center justify-between">
                            <p className="text-[10px] font-bold uppercase text-[#000000]">
                              Mega Menu Visual Columns
                            </p>
                            <label className="text-[11px] flex items-center gap-1.5">
                              <span>Open trigger:</span>
                              <select
                                value={item.megaOpenTrigger || "hover"}
                                onChange={(e) =>
                                  updateItem(idx, {
                                    megaOpenTrigger: e.target.value as "hover" | "click",
                                  })
                                }
                                className="px-2 py-0.5 rounded border border-[#252525]/20 bg-white text-[11px]"
                              >
                                <option value="hover">Hover</option>
                                <option value="click">Click</option>
                              </select>
                            </label>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {(item.megaColumns || []).map((col, colIdx) => (
                              <div
                                key={col.id}
                                className="p-3 rounded-xl bg-white border border-[#252525]/15 space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <input
                                    value={col.heading}
                                    onChange={(e) => {
                                      const cols = [...(item.megaColumns || [])];
                                      cols[colIdx] = {
                                        ...col,
                                        heading: e.target.value,
                                      };
                                      updateItem(idx, { megaColumns: cols });
                                    }}
                                    className="font-bold text-xs px-2 py-1 rounded border border-[#252525]/20 flex-1"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const cols = (item.megaColumns || []).filter(
                                        (_, i) => i !== colIdx
                                      );
                                      updateItem(idx, {
                                        megaColumns: cols,
                                        isMegaMenu: cols.length > 0,
                                      });
                                    }}
                                    className="text-red-600 text-[11px] cursor-pointer"
                                  >
                                    Remove Col
                                  </button>
                                </div>
                                {col.links.map((lk, lIdx) => (
                                  <div key={lk.id} className="flex gap-1 items-center">
                                    <input
                                      value={lk.label}
                                      onChange={(e) => {
                                        const cols = [...(item.megaColumns || [])];
                                        const links = [...col.links];
                                        links[lIdx] = { ...lk, label: e.target.value };
                                        cols[colIdx] = { ...col, links };
                                        updateItem(idx, { megaColumns: cols });
                                      }}
                                      placeholder="Link label"
                                      className="px-2 py-1 rounded border border-[#252525]/15 text-[11px] flex-1"
                                    />
                                    <input
                                      value={lk.href}
                                      onChange={(e) => {
                                        const cols = [...(item.megaColumns || [])];
                                        const links = [...col.links];
                                        links[lIdx] = { ...lk, href: e.target.value };
                                        cols[colIdx] = { ...col, links };
                                        updateItem(idx, { megaColumns: cols });
                                      }}
                                      placeholder="/href"
                                      className="px-2 py-1 rounded border border-[#252525]/15 text-[11px] font-mono flex-1"
                                    />
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() => {
                                    const cols = [...(item.megaColumns || [])];
                                    cols[colIdx] = {
                                      ...col,
                                      links: [
                                        ...col.links,
                                        {
                                          id: makeNodeId("mlk"),
                                          label: "New Link",
                                          href: "/services",
                                        },
                                      ],
                                    };
                                    updateItem(idx, { megaColumns: cols });
                                  }}
                                  className="text-[10px] font-bold text-[#000000] hover:underline cursor-pointer"
                                >
                                  + Add Link
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
