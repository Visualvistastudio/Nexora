"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Download,
  ExternalLink,
  Layers,
  Lock,
  Plug,
  Power,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { parseJson } from "@/lib/json";
import {
  PLUGIN_MARKETPLACE_CATEGORIES,
  PLUGIN_PERMISSION_INFO,
  type PluginPermission,
  type StudioPluginManifest,
  type WordPressPluginInspection,
} from "@/lib/plugins-sdk/types";

export interface CatalogPluginRow {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  developerName: string;
  developerSlug: string;
  category: string;
  iconName?: string;
  screenshotsJson?: string;
  docsMarkdown?: string;
  supportUrl?: string;
  homepageUrl?: string;
  pricingTier: string;
  priceLabel: string;
  minStudioVersion: string;
  testedUpToVersion?: string;
  isFeatured: boolean;
  isRecommended: boolean;
  isBuiltIn: boolean;
  isPrivate: boolean;
  isPublished: boolean;
}

export interface PluginVersionRow {
  id: string;
  pluginSlug: string;
  version: string;
  changelog: string;
  manifestJson: string;
  dependenciesJson: string;
  permissionsJson: string;
  wpMetadataJson?: string;
  compatibilityStatus: string;
  compatibilityNotes: string;
  sourceType: string;
  packageSha256?: string;
  createdAt?: string;
}

export interface PluginInstallationRow {
  id: string;
  siteId: string;
  pluginSlug: string;
  installedVersion: string;
  previousVersion: string;
  status: string;
  configJson: string;
  approvedPermissionsJson: string;
  preserveDataOnUninstall: boolean;
  activatedAt?: string | null;
}

export function PluginMarketplaceBrowser({
  catalog,
  versions,
  installations,
  mode,
  onOpenConfigure,
  onRefresh,
}: {
  catalog: CatalogPluginRow[];
  versions: PluginVersionRow[];
  installations: PluginInstallationRow[];
  mode: "marketplace" | "installed";
  onOpenConfigure: (pluginSlug: string) => void;
  onRefresh: () => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [filterSlice, setFilterSlice] = useState<
    "all" | "featured" | "recommended" | "free" | "premium" | "uploaded" | "wp"
  >("all");
  const [detailSlug, setDetailSlug] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<"overview" | "changelog" | "docs" | "permissions">("overview");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [bulkOp, setBulkOp] = useState<"activate" | "deactivate" | "uninstall">("deactivate");
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Permission Review Dialog before elevated activation
  const [pendingApprove, setPendingApprove] = useState<{
    slug: string;
    name: string;
    permissions: Array<{ key: PluginPermission; label: string; description: string; risk: string }>;
  } | null>(null);

  // Safe Uninstall Prompt with Data Preservation toggle
  const [uninstallConfirm, setUninstallConfirm] = useState<{
    slug: string;
    name: string;
    preserveData: boolean;
  } | null>(null);

  const instMap = useMemo(() => {
    const m = new Map<string, PluginInstallationRow>();
    for (const i of installations) m.set(i.pluginSlug, i);
    return m;
  }, [installations]);

  const versionsBySlug = useMemo(() => {
    const m = new Map<string, PluginVersionRow[]>();
    for (const v of versions) {
      if (!m.has(v.pluginSlug)) m.set(v.pluginSlug, []);
      m.get(v.pluginSlug)!.push(v);
    }
    return m;
  }, [versions]);

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((item) => {
      const inst = instMap.get(item.slug);
      const itemVersions = versionsBySlug.get(item.slug) || [];
      const latestVer = itemVersions[0];

      if (mode === "installed" && !inst && latestVer?.compatibilityStatus !== "WP_INCOMPATIBLE") {
        return false;
      }
      if (selectedCategory !== "ALL" && item.category !== selectedCategory) {
        return false;
      }
      if (filterSlice === "featured" && !item.isFeatured) return false;
      if (filterSlice === "recommended" && !item.isRecommended) return false;
      if (filterSlice === "free" && item.pricingTier !== "FREE") return false;
      if (filterSlice === "premium" && item.pricingTier !== "PREMIUM") return false;
      if (
        filterSlice === "uploaded" &&
        !itemVersions.some((v) => v.sourceType === "UPLOADED_ZIP")
      ) {
        return false;
      }
      if (
        filterSlice === "wp" &&
        latestVer?.compatibilityStatus !== "WP_INCOMPATIBLE"
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.tagline} ${item.description} ${item.developerName} ${item.category} ${item.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catalog, instMap, versionsBySlug, mode, selectedCategory, filterSlice, query]);

  const runLifecycle = async (payload: Record<string, unknown>, label: string) => {
    setBusySlug(String(payload.pluginSlug || "bulk"));
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/plugins/lifecycle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 202 && json.requiresPermissionApproval) {
        const item = catalog.find((c) => c.slug === payload.pluginSlug);
        setPendingApprove({
          slug: String(payload.pluginSlug),
          name: item?.name || String(payload.pluginSlug),
          permissions: json.elevatedPermissions || [],
        });
        return;
      }
      if (!res.ok) {
        setError(json.error || `Failed: ${label}`);
        return;
      }
      setNotice(label);
      setPendingApprove(null);
      setUninstallConfirm(null);
      setSelectedSlugs([]);
      await onRefresh();
    } catch {
      setError(`Network error executing ${label}.`);
    } finally {
      setBusySlug(null);
    }
  };

  const activeDetailItem = detailSlug
    ? catalog.find((c) => c.slug === detailSlug) || null
    : null;
  const activeDetailVersions = activeDetailItem
    ? versionsBySlug.get(activeDetailItem.slug) || []
    : [];
  const activeDetailInst = activeDetailItem
    ? instMap.get(activeDetailItem.slug) || null
    : null;

  return (
    <div className="space-y-5">
      {error ? (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : null}
      {notice ? (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* Search & Discovery Header */}
      <div className="p-4 rounded-2xl bg-white border border-[#252525]/15 space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-black/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search plugins by name, widget, 3D, SEO, developer, keyword..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#252525]/15 text-xs bg-[#F7F5EF] focus:bg-white focus:outline-none focus:border-black"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#252525]/15 text-xs font-semibold bg-white"
          >
            <option value="ALL">All Categories ({PLUGIN_MARKETPLACE_CATEGORIES.length + 1})</option>
            <option value="Email">Email</option>
            {PLUGIN_MARKETPLACE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: mode === "installed" ? "All Installed" : "All Directory" },
              { id: "featured", label: "Featured" },
              { id: "recommended", label: "Recommended" },
              { id: "free", label: "Free" },
              { id: "premium", label: "Premium" },
              { id: "uploaded", label: "Uploaded ZIPs" },
              { id: "wp", label: "WordPress Packages" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterSlice(tab.id)}
              className={cn(
                "px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors",
                filterSlice === tab.id
                  ? "bg-black text-[#D5F36A]"
                  : "bg-[#F7F5EF] text-[#252525]/80 hover:bg-black/10"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Bulk Actions when in Installed view */}
        {mode === "installed" && selectedSlugs.length > 0 ? (
          <div className="pt-2 border-t border-black/10 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-black">{selectedSlugs.length} selected:</span>
            <select
              value={bulkOp}
              onChange={(e) => setBulkOp(e.target.value as typeof bulkOp)}
              className="px-2.5 py-1.5 rounded-lg border border-black/15 bg-white font-semibold"
            >
              <option value="activate">Activate Selected</option>
              <option value="deactivate">Deactivate Selected</option>
              <option value="uninstall">Uninstall Selected</option>
            </select>
            <button
              type="button"
              onClick={() =>
                runLifecycle(
                  {
                    action: "bulk",
                    bulkAction: bulkOp,
                    pluginSlugs: selectedSlugs,
                    approvePermissions: true,
                    preserveData: true,
                  },
                  `Applied bulk ${bulkOp} to ${selectedSlugs.length} plugin(s)`
                )
              }
              className="px-3.5 py-1.5 rounded-lg bg-black text-[#D5F36A] font-bold cursor-pointer"
            >
              Apply Bulk Action
            </button>
          </div>
        ) : null}
      </div>

      {/* Plugin Cards Grid */}
      {filteredList.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white border border-black/15 text-center text-sm text-[#252525]/70">
          No plugins match the current search or category filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredList.map((plugin) => {
            const inst = instMap.get(plugin.slug);
            const itemVersions = versionsBySlug.get(plugin.slug) || [];
            const latestVer = itemVersions[0];
            const isWpIncompatible = latestVer?.compatibilityStatus === "WP_INCOMPATIBLE";
            const isIncompatible = latestVer?.compatibilityStatus === "INCOMPATIBLE";
            const updateAvailable =
              Boolean(inst && latestVer && inst.installedVersion !== latestVer.version && latestVer.compatibilityStatus === "COMPATIBLE");
            const isActive = inst?.status === "ACTIVE";
            const isBusy = busySlug === plugin.slug;
            const parsedManifest = latestVer
              ? parseJson<StudioPluginManifest | null>(latestVer.manifestJson, null)
              : null;

            return (
              <div
                key={plugin.id}
                className="p-5 rounded-2xl bg-white border border-[#252525]/15 hover:border-black/40 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {mode === "installed" && inst && !plugin.isBuiltIn ? (
                        <input
                          type="checkbox"
                          checked={selectedSlugs.includes(plugin.slug)}
                          onChange={(e) =>
                            setSelectedSlugs((prev) =>
                              e.target.checked
                                ? [...prev, plugin.slug]
                                : prev.filter((s) => s !== plugin.slug)
                            )
                          }
                          className="mt-1.5"
                        />
                      ) : null}
                      <div className="w-10 h-10 rounded-xl bg-black text-[#D5F36A] flex items-center justify-center shrink-0">
                        {plugin.iconName === "box" ? (
                          <Box className="w-5 h-5" />
                        ) : (
                          <Plug className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="font-display text-base font-bold text-black">
                            {plugin.name}
                          </h3>
                          {plugin.isBuiltIn ? (
                            <span className="px-2 py-0.5 rounded-full bg-black text-[#D5F36A] text-[9px] font-bold uppercase">
                              Built-In
                            </span>
                          ) : null}
                          {plugin.isFeatured ? (
                            <span className="px-2 py-0.5 rounded-full bg-[#D5F36A] text-black text-[9px] font-bold uppercase inline-flex items-center gap-0.5">
                              <Sparkles className="w-2.5 h-2.5" />
                              Featured
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[11px] text-[#252525]/65">
                          By <strong>{plugin.developerName}</strong> · v{inst?.installedVersion || latestVer?.version || "1.0.0"} · {plugin.category} · {plugin.priceLabel}
                        </p>
                      </div>
                    </div>

                    {/* Authentic Status Badge */}
                    <div>
                      {isWpIncompatible ? (
                        <span className="px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold uppercase">
                          WP PHP Incompatible
                        </span>
                      ) : isIncompatible ? (
                        <span className="px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold uppercase">
                          Incompatible
                        </span>
                      ) : isActive ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold uppercase">
                          Active
                        </span>
                      ) : inst ? (
                        <span className="px-2.5 py-1 rounded-full bg-neutral-100 border border-neutral-300 text-neutral-700 text-[10px] font-bold uppercase">
                          Inactive
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-[#F7F5EF] border border-black/15 text-black text-[10px] font-bold uppercase">
                          Available
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-[#252525]/80 leading-relaxed">
                    {plugin.tagline || plugin.description}
                  </p>

                  {parsedManifest?.widgets?.length ? (
                    <div className="flex flex-wrap gap-1">
                      {parsedManifest.widgets.map((w) => (
                        <span
                          key={w.type}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F7F5EF] border border-black/10 text-[10px] font-semibold text-black"
                        >
                          <Layers className="w-2.5 h-2.5" />
                          <span>Widget: {w.label}</span>
                        </span>
                      ))}
                    </div>
                  ) : null}

                  {updateAvailable && inst && latestVer ? (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-center justify-between gap-2">
                      <span>Update available: v{inst.installedVersion} &rarr; v{latestVer.version}</span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runLifecycle(
                            { action: "update", pluginSlug: plugin.slug, version: latestVer.version },
                            `Updated "${plugin.name}" cleanly to v${latestVer.version}`
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-amber-900 text-white font-bold cursor-pointer"
                      >
                        Update Now
                      </button>
                    </div>
                  ) : null}
                </div>

                {/* Action Row */}
                <div className="pt-3 border-t border-black/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setDetailSlug(plugin.slug);
                      setDetailTab("overview");
                    }}
                    className="font-bold text-black underline cursor-pointer"
                  >
                    More Details &amp; Changelog
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {isWpIncompatible || isIncompatible ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 text-red-700 text-[11px] font-bold">
                        <Lock className="w-3 h-3" />
                        <span>Cannot Activate</span>
                      </span>
                    ) : !inst ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runLifecycle(
                            { action: "install", pluginSlug: plugin.slug },
                            `Installed "${plugin.name}" (click Activate to enable its functionality)`
                          )
                        }
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-black text-[#D5F36A] font-bold cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{isBusy ? "Installing..." : "Install"}</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runLifecycle(
                              { action: isActive ? "deactivate" : "activate", pluginSlug: plugin.slug },
                              isActive
                                ? `Deactivated "${plugin.name}" (content & configs preserved)`
                                : `Activated "${plugin.name}" — features now live!`
                            )
                          }
                          className={cn(
                            "inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full font-bold cursor-pointer disabled:opacity-50",
                            isActive
                              ? "border border-black/20 text-black hover:bg-neutral-100"
                              : "bg-[#D5F36A] text-black hover:bg-black hover:text-[#D5F36A]"
                          )}
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>{isActive ? "Deactivate" : "Activate"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenConfigure(plugin.slug)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-black/15 font-semibold hover:border-black cursor-pointer"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Configure</span>
                        </button>

                        {inst.previousVersion ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            title={`Rollback to v${inst.previousVersion}`}
                            onClick={() =>
                              runLifecycle(
                                { action: "rollback", pluginSlug: plugin.slug },
                                `Rolled back "${plugin.name}" to v${inst.previousVersion}`
                              )
                            }
                            className="p-1.5 rounded-xl border border-black/15 hover:border-black cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        ) : null}

                        {!plugin.isBuiltIn ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              setUninstallConfirm({
                                slug: plugin.slug,
                                name: plugin.name,
                                preserveData: true,
                              })
                            }
                            className="p-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Uninstall plugin"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Plugin Detail Modal */}
      {activeDetailItem ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-black/15">
            <div className="p-5 bg-black text-white flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#D5F36A]">
                  {activeDetailItem.category} · {activeDetailItem.priceLabel}
                </p>
                <h3 className="font-display text-xl font-bold mt-0.5">
                  {activeDetailItem.name}
                </h3>
                <p className="text-xs text-white/70">
                  By {activeDetailItem.developerName} · Requires Studio &gt;= v{activeDetailItem.minStudioVersion}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailSlug(null)}
                className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-1 px-5 pt-3 border-b border-black/10 bg-[#F7F5EF]">
              {(["overview", "permissions", "changelog", "docs"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDetailTab(t)}
                  className={cn(
                    "px-3.5 py-2 text-xs font-bold uppercase border-b-2 cursor-pointer",
                    detailTab === t
                      ? "border-black text-black"
                      : "border-transparent text-[#252525]/60"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs leading-relaxed">
              {detailTab === "overview" ? (
                <>
                  <p className="text-sm text-[#252525]">{activeDetailItem.description}</p>
                  {activeDetailVersions[0]?.compatibilityStatus === "WP_INCOMPATIBLE" ? (
                    <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 space-y-2">
                      <p className="font-bold">WordPress PHP Incompatibility Report</p>
                      <p>{activeDetailVersions[0].compatibilityNotes}</p>
                      {(() => {
                        const wp = parseJson<WordPressPluginInspection | null>(
                          activeDetailVersions[0].wpMetadataJson || "",
                          null
                        );
                        if (!wp) return null;
                        return (
                          <ul className="list-disc pl-4 space-y-1">
                            <li>PHP Requirement: {wp.requiresPhp || "Unknown"}</li>
                            <li>WordPress Core: {wp.requiresWp || "Unknown"}</li>
                            <li>PHP Files Detected: {wp.detectedPhpFiles.join(", ")}</li>
                            <li>WordPress APIs: {wp.detectedWpApis.join(", ") || "PHP Hooks"}</li>
                          </ul>
                        );
                      })()}
                    </div>
                  ) : null}
                  {parseJson<string[]>(activeDetailItem.screenshotsJson || "[]", []).length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {parseJson<string[]>(activeDetailItem.screenshotsJson || "[]", []).map(
                        (src) => (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            key={src}
                            src={src}
                            alt={activeDetailItem.name}
                            className="w-full h-36 object-cover rounded-xl border border-black/10"
                          />
                        )
                      )}
                    </div>
                  ) : null}
                </>
              ) : null}

              {detailTab === "permissions" ? (
                <div className="space-y-2.5">
                  {parseJson<PluginPermission[]>(
                    activeDetailVersions[0]?.permissionsJson || "[]",
                    []
                  ).map((perm) => {
                    const info = PLUGIN_PERMISSION_INFO[perm];
                    return (
                      <div
                        key={perm}
                        className="p-3 rounded-xl bg-[#F7F5EF] border border-black/10 flex items-start justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-black">{info?.label || perm}</p>
                          <p className="text-[#252525]/75">{info?.description}</p>
                        </div>
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                            info?.risk === "elevated"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-emerald-100 text-emerald-800"
                          )}
                        >
                          {info?.risk || "standard"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {detailTab === "changelog" ? (
                <div className="space-y-3">
                  {activeDetailVersions.map((ver) => (
                    <div
                      key={ver.id}
                      className="p-3.5 rounded-xl bg-[#F7F5EF] border border-black/10 space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-black">
                        <span>Version {ver.version}</span>
                        <span className="font-mono text-[10px] opacity-60">
                          {ver.packageSha256?.slice(0, 12)}
                        </span>
                      </div>
                      <p>{ver.changelog}</p>
                    </div>
                  ))}
                </div>
              ) : null}

              {detailTab === "docs" ? (
                <div className="space-y-3">
                  <pre className="whitespace-pre-wrap font-sans text-xs bg-[#F7F5EF] p-4 rounded-xl border border-black/10">
                    {activeDetailItem.docsMarkdown || "No additional documentation provided."}
                  </pre>
                  {activeDetailItem.supportUrl ? (
                    <a
                      href={activeDetailItem.supportUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold underline"
                    >
                      <span>Developer Support</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="p-4 border-t border-black/10 bg-[#F7F5EF] flex items-center justify-end gap-2">
              {!activeDetailInst && activeDetailVersions[0]?.compatibilityStatus === "COMPATIBLE" ? (
                <button
                  type="button"
                  onClick={() =>
                    runLifecycle(
                      { action: "install", pluginSlug: activeDetailItem.slug },
                      `Installed "${activeDetailItem.name}"`
                    )
                  }
                  className="px-4 py-2 rounded-full bg-black text-[#D5F36A] text-xs font-bold cursor-pointer"
                >
                  Install Plugin
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setDetailSlug(null)}
                className="px-4 py-2 rounded-full border border-black/20 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Permission Approval Confirmation Gate */}
      {pendingApprove ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-black/15 shadow-2xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-lg font-bold text-black">
                  Review Plugin Permissions
                </h3>
                <p className="text-xs text-[#252525]/75 mt-1">
                  <strong>{pendingApprove.name}</strong> requests the following capabilities before activation:
                </p>
              </div>
            </div>
            <div className="space-y-2">
              {pendingApprove.permissions.map((p) => (
                <div key={p.key} className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
                  <p className="font-bold text-amber-950">{p.label}</p>
                  <p className="text-amber-900/80">{p.description}</p>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingApprove(null)}
                className="px-4 py-2 rounded-xl border border-black/15 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  runLifecycle(
                    {
                      action: "activate",
                      pluginSlug: pendingApprove.slug,
                      approvePermissions: true,
                    },
                    `Approved permissions & activated "${pendingApprove.name}"`
                  )
                }
                className="px-4 py-2 rounded-xl bg-black text-[#D5F36A] text-xs font-bold cursor-pointer"
              >
                Approve &amp; Activate
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Uninstall Impact Warning */}
      {uninstallConfirm ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-black/15 shadow-2xl text-xs">
            <h3 className="font-display text-lg font-bold text-black">
              Uninstall {uninstallConfirm.name}?
            </h3>
            <p className="text-[#252525]/80 leading-relaxed">
              Deactivating or uninstalling removes active widget registrations and front-end scripts. Existing pages containing widgets from this plugin keep their configuration as placeholders so nothing is lost silently.
            </p>
            <label className="flex items-center gap-2 font-semibold text-black">
              <input
                type="checkbox"
                checked={uninstallConfirm.preserveData}
                onChange={(e) =>
                  setUninstallConfirm({
                    ...uninstallConfirm,
                    preserveData: e.target.checked,
                  })
                }
              />
              <span>Preserve plugin settings &amp; configuration data</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUninstallConfirm(null)}
                className="px-4 py-2 rounded-xl border border-black/15 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  runLifecycle(
                    {
                      action: "uninstall",
                      pluginSlug: uninstallConfirm.slug,
                      preserveData: uninstallConfirm.preserveData,
                    },
                    `Uninstalled "${uninstallConfirm.name}" cleanly`
                  )
                }
                className="px-4 py-2 rounded-xl bg-red-600 text-white font-bold cursor-pointer"
              >
                Confirm Uninstall
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
