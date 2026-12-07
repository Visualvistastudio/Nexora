"use client";

import React, { useMemo, useState } from "react";
import {
  Plug,
  Settings,
  Plus,
  CheckCircle2,
  AlertCircle,
  Send,
  Trash2,
  ArrowLeft,
  Power,
  Mail,
  Store,
  Upload,
  Code2,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { parseJson } from "@/lib/json";
import type { SafeCmsPlugin } from "@/lib/plugins";
import {
  PluginMarketplaceBrowser,
  type CatalogPluginRow,
  type PluginInstallationRow,
  type PluginVersionRow,
} from "@/components/admin/plugins/PluginMarketplaceBrowser";
import { PluginUploadAndSdkPanel } from "@/components/admin/plugins/PluginUploadAndSdkPanel";
import {
  PLUGIN_MARKETPLACE_CATEGORIES,
  type PluginControlField,
  type StudioPluginManifest,
} from "@/lib/plugins-sdk/types";

const MAIL_PRESETS = [
  {
    id: "gmail" as const,
    name: "Gmail Free SMTP",
    subtitle: "500/day free via Google App Password",
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
  },
  {
    id: "brevo" as const,
    name: "Brevo Free SMTP",
    subtitle: "300/day free transactional relay",
    host: "smtp-relay.brevo.com",
    port: 587,
    secure: false,
  },
  {
    id: "resend" as const,
    name: "Resend API",
    subtitle: "3,000/month HTTP mail API",
    host: "smtp.resend.com",
    port: 465,
    secure: true,
  },
  {
    id: "custom" as const,
    name: "Other SMTP",
    subtitle: "Any SMTP server (Zoho, Mailgun, etc.)",
    host: "",
    port: 587,
    secure: false,
  },
];

export interface PluginsWorkspaceStateProp {
  catalog: CatalogPluginRow[];
  versions: PluginVersionRow[];
  installations: PluginInstallationRow[];
  extensions?: Array<Record<string, unknown>>;
}

export function AdminPluginsPanel({
  plugins,
  marketplaceState,
  dbConnected = true,
  onRefresh,
}: {
  plugins: SafeCmsPlugin[];
  marketplaceState?: PluginsWorkspaceStateProp;
  dbConnected?: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [subView, setSubView] = useState<
    "installed" | "marketplace" | "upload" | "sdk" | "admin" | "add" | "configure"
  >("installed");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  // Marketplace Catalog Admin creation state
  const [newCatalogName, setNewCatalogName] = useState("");
  const [newCatalogSlug, setNewCatalogSlug] = useState("");
  const [newCatalogTagline, setNewCatalogTagline] = useState("");
  const [newCatalogCategory, setNewCatalogCategory] = useState<string>(
    PLUGIN_MARKETPLACE_CATEGORIES[0]
  );
  const [newCatalogTier, setNewCatalogTier] = useState<"FREE" | "PREMIUM">("FREE");
  const [newCatalogPrice, setNewCatalogPrice] = useState("Free");
  const [newCatalogPrivate, setNewCatalogPrivate] = useState(false);
  const [savingCatalog, setSavingCatalog] = useState(false);

  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [notice, setNotice] = useState("");

  // SMTP Mailer form state initialized cleanly when opening settings
  const [smtpPreset, setSmtpPreset] = useState<
    "gmail" | "brevo" | "resend" | "custom"
  >("gmail");
  const [smtpHost, setSmtpHost] = useState("smtp.gmail.com");
  const [smtpPort, setSmtpPort] = useState(465);
  const [smtpSecure, setSmtpSecure] = useState(true);
  const [smtpUser, setSmtpUser] = useState("stackcodesign@gmail.com");
  const [smtpPassInput, setSmtpPassInput] = useState("");
  const [clearSmtpPass, setClearSmtpPass] = useState(false);
  const [resendKeyInput, setResendKeyInput] = useState("");
  const [clearResendKey, setClearResendKey] = useState(false);
  const [fromName, setFromName] = useState("Nexora Studio");
  const [fromEmail, setFromEmail] = useState("stackcodesign@gmail.com");
  const [destinationEmail, setDestinationEmail] = useState(
    "stackcodesign@gmail.com"
  );
  const [savingConfig, setSavingConfig] = useState(false);

  // Integrated Email Test widget
  const [testToEmail, setTestToEmail] = useState("stackcodesign@gmail.com");
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Generic plugin JSON config state (Analytics / SEO / Custom)
  const [genericConfigDraft, setGenericConfigDraft] = useState<
    Record<string, unknown>
  >({});

  // Install Custom Plugin form
  const [customName, setCustomName] = useState("");
  const [customDesc, setCustomDesc] = useState("");
  const [customCategory, setCustomCategory] = useState<
    "CUSTOM" | "ANALYTICS" | "SEO" | "EMAIL"
  >("CUSTOM");
  const [customVersion, setCustomVersion] = useState("1.0.0");
  const [installingCustom, setInstallingCustom] = useState(false);

  const activePlugin =
    plugins.find((p) => p.slug === selectedSlug) || null;
  const selectedInstall = useMemo(
    () =>
      marketplaceState?.installations.find((i) => i.pluginSlug === selectedSlug) ||
      null,
    [marketplaceState, selectedSlug]
  );
  const selectedCatalog = useMemo(
    () =>
      marketplaceState?.catalog.find((c) => c.slug === selectedSlug) || null,
    [marketplaceState, selectedSlug]
  );
  const selectedManifest = useMemo<StudioPluginManifest | null>(() => {
    if (!marketplaceState || !selectedSlug) return null;
    const ver =
      marketplaceState.versions.find(
        (v) =>
          v.pluginSlug === selectedSlug &&
          (!selectedInstall || v.version === selectedInstall.installedVersion)
      ) || marketplaceState.versions.find((v) => v.pluginSlug === selectedSlug);
    return ver ? parseJson<StudioPluginManifest | null>(ver.manifestJson, null) : null;
  }, [marketplaceState, selectedSlug, selectedInstall]);

  const openPluginBySlug = (slug: string) => {
    const legacyMatch = plugins.find((p) => p.slug === slug);
    if (legacyMatch) {
      openPluginSettings(legacyMatch);
      return;
    }
    setErrorMsg("");
    setNotice("");
    setTestResult(null);
    setSelectedSlug(slug);
    const inst = marketplaceState?.installations.find((i) => i.pluginSlug === slug);
    const ver =
      marketplaceState?.versions.find(
        (v) => v.pluginSlug === slug && (!inst || v.version === inst.installedVersion)
      ) || marketplaceState?.versions.find((v) => v.pluginSlug === slug);
    const manifest = ver
      ? parseJson<StudioPluginManifest | null>(ver.manifestJson, null)
      : null;
    const savedConfig = inst
      ? parseJson<Record<string, unknown>>(inst.configJson, {})
      : {};
    const defaults: Record<string, unknown> = {};
    for (const f of manifest?.globalSettingsSchema || []) {
      defaults[f.key] = f.defaultValue;
    }
    setGenericConfigDraft({ ...defaults, ...savedConfig });
    setSubView("configure");
  };

  const openPluginSettings = (plugin: SafeCmsPlugin) => {
    setErrorMsg("");
    setNotice("");
    setTestResult(null);
    setSelectedSlug(plugin.slug);

    if (plugin.slug === "nexora-smtp") {
      const cfg = plugin.config || {};
      const preset = String(cfg.providerPreset || "gmail") as
        | "gmail"
        | "brevo"
        | "resend"
        | "custom";
      setSmtpPreset(preset);
      setSmtpHost(String(cfg.smtpHost || "smtp.gmail.com"));
      setSmtpPort(Number(cfg.smtpPort || 465));
      setSmtpSecure(cfg.smtpSecure !== false);
      setSmtpUser(String(cfg.smtpUser || "stackcodesign@gmail.com"));
      setFromName(String(cfg.fromName || "Nexora Studio"));
      setFromEmail(String(cfg.fromEmail || "stackcodesign@gmail.com"));
      setDestinationEmail(
        String(cfg.destinationEmail || "stackcodesign@gmail.com")
      );
      setTestToEmail(String(cfg.destinationEmail || "stackcodesign@gmail.com"));
      setSmtpPassInput("");
      setClearSmtpPass(false);
      setResendKeyInput("");
      setClearResendKey(false);
    } else {
      setGenericConfigDraft({ ...(plugin.config || {}) });
    }

    setSubView("configure");
  };

  const handleTogglePlugin = async (plugin: SafeCmsPlugin) => {
    setBusySlug(plugin.slug);
    setErrorMsg("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/plugins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: plugin.id, enabled: !plugin.enabled }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not toggle plugin status.");
        return;
      }
      setNotice(
        `${plugin.name} ${!plugin.enabled ? "activated" : "deactivated"}.`
      );
      await onRefresh();
    } catch {
      setErrorMsg("Network error updating plugin.");
    } finally {
      setBusySlug(null);
    }
  };

  const handleSaveSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlugin || savingConfig) return;
    setSavingConfig(true);
    setErrorMsg("");
    setNotice("");

    try {
      const res = await fetch("/api/admin/plugins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activePlugin.id,
          enabled: true,
          config: {
            providerPreset: smtpPreset,
            smtpHost,
            smtpPort: Number(smtpPort),
            smtpSecure,
            smtpUser,
            smtpPass: smtpPassInput,
            clearSmtpPass,
            fromName,
            fromEmail,
            destinationEmail,
            resendApiKey: resendKeyInput,
            clearResendApiKey: clearResendKey,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save SMTP plugin settings.");
        return;
      }
      setSmtpPassInput("");
      setClearSmtpPass(false);
      setResendKeyInput("");
      setClearResendKey(false);
      setNotice("WP-Style Mail SMTP settings saved & activated cleanly.");
      await onRefresh();
    } catch {
      setErrorMsg("Network error saving SMTP plugin.");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSendTestEmail = async () => {
    setSendingTest(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: testToEmail }),
      });
      const json = await res.json().catch(() => ({}));
      setTestResult({
        ok: res.ok,
        message: json?.result?.detail || "Email test finished.",
      });
    } catch {
      setTestResult({
        ok: false,
        message: "Network error sending test email.",
      });
    } finally {
      setSendingTest(false);
    }
  };

  const handleSaveGenericConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlug || savingConfig) return;
    setSavingConfig(true);
    setErrorMsg("");
    setNotice("");
    try {
      if (activePlugin) {
        const res = await fetch("/api/admin/plugins", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: activePlugin.id,
            config: genericConfigDraft,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setErrorMsg(data.error || "Could not save plugin settings.");
          return;
        }
      }

      if (selectedInstall) {
        const lcRes = await fetch("/api/admin/plugins/lifecycle", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "configure",
            pluginSlug: selectedSlug,
            config: genericConfigDraft,
          }),
        });
        const lcData = await lcRes.json().catch(() => ({}));
        if (!lcRes.ok) {
          setErrorMsg(lcData.error || "Could not save plugin settings.");
          return;
        }
      }

      setNotice(`${activePlugin?.name || selectedCatalog?.name || selectedSlug} settings saved.`);
      await onRefresh();
    } catch {
      setErrorMsg("Network error saving plugin settings.");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCreateCatalogListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatalogName.trim() || savingCatalog) return;
    setSavingCatalog(true);
    setErrorMsg("");
    setNotice("");
    try {
      const slug = (newCatalogSlug || newCatalogName)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-|-$/g, "");
      const res = await fetch("/api/admin/marketplace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          name: newCatalogName.trim(),
          tagline: newCatalogTagline.trim(),
          description: newCatalogTagline.trim() || `${newCatalogName.trim()} Studio plugin`,
          category: newCatalogCategory,
          pricingTier: newCatalogTier,
          priceLabel: newCatalogTier === "FREE" ? "Free" : newCatalogPrice || "$29",
          isPrivate: newCatalogPrivate,
          isPublished: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Failed creating marketplace entry.");
        return;
      }
      setNewCatalogName("");
      setNewCatalogSlug("");
      setNewCatalogTagline("");
      setNotice("Marketplace catalog entry added.");
      await onRefresh();
    } finally {
      setSavingCatalog(false);
    }
  };

  const handleToggleCatalogFlag = async (
    item: CatalogPluginRow,
    patch: Partial<CatalogPluginRow>
  ) => {
    setErrorMsg("");
    const res = await fetch("/api/admin/marketplace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, ...patch }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.error || "Failed updating catalog listing.");
      return;
    }
    await onRefresh();
  };

  const handleDeleteCatalogItem = async (item: CatalogPluginRow) => {
    if (!confirm(`Delete marketplace listing "${item.name}"?`)) return;
    const res = await fetch(`/api/admin/marketplace?id=${encodeURIComponent(item.id)}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.error || "Failed deleting catalog entry.");
      return;
    }
    setNotice(`Deleted catalog listing "${item.name}".`);
    await onRefresh();
  };

  const handleInstallCustomPlugin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (installingCustom) return;
    setInstallingCustom(true);
    setErrorMsg("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/plugins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: customName,
          description: customDesc,
          category: customCategory,
          version: customVersion,
          enabled: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not install custom plugin.");
        return;
      }
      setCustomName("");
      setCustomDesc("");
      setNotice("Custom plugin installed and activated.");
      setSubView("installed");
      await onRefresh();
    } catch {
      setErrorMsg("Network error installing custom plugin.");
    } finally {
      setInstallingCustom(false);
    }
  };

  const handleUninstallPlugin = async (plugin: SafeCmsPlugin) => {
    if (!confirm(`Uninstall "${plugin.name}" permanently?`)) return;
    setBusySlug(plugin.slug);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/admin/plugins?id=${encodeURIComponent(plugin.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not uninstall plugin.");
        return;
      }
      setNotice(`Removed "${plugin.name}".`);
      await onRefresh();
    } catch {
      setErrorMsg("Network error removing plugin.");
    } finally {
      setBusySlug(null);
    }
  };

  const smtpPlugin = plugins.find((p) => p.slug === "nexora-smtp");

  return (
    <div className="space-y-6">
      {errorMsg ? (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {notice ? (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* WordPress + Studio Marketplace Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSubView("installed");
              setSelectedSlug(null);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer",
              subView === "installed"
                ? "bg-[#000000] text-[#D5F36A]"
                : "bg-white border border-[#252525]/20 text-[#252525]"
            )}
          >
            <Plug className="w-3.5 h-3.5" />
            <span>
              Installed ({marketplaceState ? marketplaceState.installations.length : plugins.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubView("marketplace");
              setSelectedSlug(null);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer",
              subView === "marketplace"
                ? "bg-[#000000] text-[#D5F36A]"
                : "bg-white border border-[#252525]/20 text-[#252525]"
            )}
          >
            <Store className="w-3.5 h-3.5" />
            <span>
              Marketplace ({marketplaceState ? marketplaceState.catalog.length : 0})
            </span>
          </button>

          <button
            type="button"
            disabled={!dbConnected}
            onClick={() => {
              setSubView("upload");
              setSelectedSlug(null);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer disabled:opacity-50",
              subView === "upload"
                ? "bg-[#000000] text-[#D5F36A]"
                : "bg-white border border-[#252525]/20 text-[#252525]"
            )}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload ZIP</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubView("sdk");
              setSelectedSlug(null);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer",
              subView === "sdk"
                ? "bg-[#000000] text-[#D5F36A]"
                : "bg-white border border-[#252525]/20 text-[#252525]"
            )}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Developer SDK</span>
          </button>

          <button
            type="button"
            disabled={!dbConnected}
            onClick={() => {
              setSubView("admin");
              setSelectedSlug(null);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer disabled:opacity-50",
              subView === "admin"
                ? "bg-[#000000] text-[#D5F36A]"
                : "bg-white border border-[#252525]/20 text-[#252525]"
            )}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Catalog Admin</span>
          </button>

          <button
            type="button"
            disabled={!dbConnected}
            onClick={() => {
              setSubView("add");
              setSelectedSlug(null);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer disabled:opacity-50",
              subView === "add"
                ? "bg-[#000000] text-[#D5F36A]"
                : "bg-white border border-[#252525]/20 text-[#252525]"
            )}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Quick Register</span>
          </button>
        </div>

        {smtpPlugin && (subView === "installed" || subView === "marketplace") ? (
          <button
            type="button"
            onClick={() => openPluginSettings(smtpPlugin)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D5F36A] text-[#000000] text-xs font-bold hover:bg-[#000000] hover:text-[#D5F36A] transition-colors cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Configure Mail SMTP</span>
          </button>
        ) : null}
      </div>

      {/* Subview: Marketplace Directory */}
      {subView === "marketplace" ? (
        marketplaceState ? (
          <PluginMarketplaceBrowser
            mode="marketplace"
            catalog={marketplaceState.catalog}
            versions={marketplaceState.versions}
            installations={marketplaceState.installations}
            onOpenConfigure={openPluginBySlug}
            onRefresh={onRefresh}
          />
        ) : (
          <div className="rounded-2xl border border-black/15 bg-white p-6 text-sm text-[#252525]/70">
            Connect a database to browse and install plugins from the Marketplace Directory.
          </div>
        )
      ) : null}

      {/* Subview: Upload Plugin ZIP */}
      {subView === "upload" ? (
        <PluginUploadAndSdkPanel
          mode="upload"
          onRefresh={onRefresh}
          onJumpToInstalled={() => setSubView("installed")}
        />
      ) : null}

      {/* Subview: Developer SDK & Reference */}
      {subView === "sdk" ? (
        <PluginUploadAndSdkPanel
          mode="sdk"
          onRefresh={onRefresh}
          onJumpToInstalled={() => setSubView("installed")}
        />
      ) : null}

      {/* Subview: Marketplace Catalog Administration */}
      {subView === "admin" ? (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateCatalogListing}
            className="rounded-2xl border border-black/15 bg-white p-6 space-y-4 max-w-3xl"
          >
            <div>
              <h3 className="font-display text-lg font-bold text-black">
                Add Marketplace Catalog Entry
              </h3>
              <p className="text-xs text-[#252525]/70 mt-0.5">
                Create a curated or private organizational plugin listing, or toggle visibility/featured flags on existing plugins.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={newCatalogName}
                onChange={(e) => setNewCatalogName(e.target.value)}
                placeholder="Plugin Display Name *"
                className="px-3.5 py-2.5 rounded-xl border border-black/20 text-sm"
              />
              <input
                value={newCatalogSlug}
                onChange={(e) => setNewCatalogSlug(e.target.value)}
                placeholder="Slug (auto-generated if blank)"
                className="px-3.5 py-2.5 rounded-xl border border-black/20 text-sm font-mono"
              />
              <select
                value={newCatalogCategory}
                onChange={(e) => setNewCatalogCategory(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-black/20 text-sm bg-white"
              >
                {PLUGIN_MARKETPLACE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <select
                  value={newCatalogTier}
                  onChange={(e) =>
                    setNewCatalogTier(e.target.value as "FREE" | "PREMIUM")
                  }
                  className="px-3 py-2.5 rounded-xl border border-black/20 text-sm bg-white"
                >
                  <option value="FREE">Free</option>
                  <option value="PREMIUM">Premium</option>
                </select>
                {newCatalogTier === "PREMIUM" ? (
                  <input
                    value={newCatalogPrice}
                    onChange={(e) => setNewCatalogPrice(e.target.value)}
                    placeholder="$29/site"
                    className="flex-1 px-3 py-2.5 rounded-xl border border-black/20 text-sm"
                  />
                ) : null}
              </div>
            </div>
            <input
              value={newCatalogTagline}
              onChange={(e) => setNewCatalogTagline(e.target.value)}
              placeholder="Concise tagline & summary"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/20 text-sm"
            />
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={newCatalogPrivate}
                onChange={(e) => setNewCatalogPrivate(e.target.checked)}
              />
              <span>Private / Organization-only listing</span>
            </label>
            <div>
              <button
                type="submit"
                disabled={savingCatalog}
                className="px-5 py-2.5 rounded-full bg-black text-[#D5F36A] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {savingCatalog ? "Saving..." : "Publish Catalog Listing"}
              </button>
            </div>
          </form>

          {marketplaceState ? (
            <div className="rounded-2xl border border-black/15 bg-white overflow-hidden">
              <div className="p-4 border-b border-black/10 font-bold text-sm text-black">
                Manage Marketplace Listings ({marketplaceState.catalog.length})
              </div>
              <div className="divide-y divide-black/10">
                {marketplaceState.catalog.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-black">{item.name}</p>
                      <p className="text-[#252525]/65">
                        {item.slug} · {item.category} · {item.priceLabel}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleCatalogFlag(item, { isFeatured: !item.isFeatured })
                        }
                        className={cn(
                          "px-2.5 py-1 rounded-full font-bold border cursor-pointer",
                          item.isFeatured
                            ? "bg-[#D5F36A] border-black text-black"
                            : "bg-white border-black/20 text-[#252525]"
                        )}
                      >
                        {item.isFeatured ? "Featured" : "Feature"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleCatalogFlag(item, { isPrivate: !item.isPrivate })
                        }
                        className={cn(
                          "px-2.5 py-1 rounded-full font-bold border cursor-pointer",
                          item.isPrivate
                            ? "bg-amber-100 border-amber-300 text-amber-900"
                            : "bg-white border-black/20 text-[#252525]"
                        )}
                      >
                        {item.isPrivate ? "Private" : "Public"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleCatalogFlag(item, { isPublished: !item.isPublished })
                        }
                        className="px-2.5 py-1 rounded-full font-bold border border-black/20 bg-white cursor-pointer"
                      >
                        {item.isPublished ? "Published" : "Hidden"}
                      </button>
                      {!item.isBuiltIn ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteCatalogItem(item)}
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete catalog entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Subview 1: Installed Plugins (Marketplace Lifecycle View when available, else Legacy Fallback) */}
      {subView === "installed" && marketplaceState && marketplaceState.catalog.length > 0 ? (
        <PluginMarketplaceBrowser
          mode="installed"
          catalog={marketplaceState.catalog}
          versions={marketplaceState.versions}
          installations={marketplaceState.installations}
          onOpenConfigure={openPluginBySlug}
          onRefresh={onRefresh}
        />
      ) : null}

      {subView === "installed" && (!marketplaceState || marketplaceState.catalog.length === 0) ? (
        <div className="rounded-2xl border border-[#252525]/15 bg-white overflow-hidden">
          <div className="p-5 border-b border-[#252525]/10">
            <h3 className="font-display text-lg font-bold text-[#000000] flex items-center gap-2">
              <Plug className="w-5 h-5" />
              <span>WordPress-Style Plugins Directory</span>
            </h3>
            <p className="text-xs text-[#252525]/65 mt-0.5">
              Activate, deactivate, or configure Email SMTP, Elementor Builder,
              Analytics, and custom extensions without touching code.
            </p>
          </div>

          {plugins.length === 0 ? (
            <p className="p-6 text-sm text-[#252525]/65">
              Connect a database to persist plugin settings.
            </p>
          ) : (
            <div className="divide-y divide-[#252525]/10">
              {plugins.map((plugin) => {
                const isBusy = busySlug === plugin.slug;
                const smtpConfigured =
                  plugin.slug === "nexora-smtp" &&
                  (plugin.secretFlags.hasSmtpPass ||
                    plugin.secretFlags.hasResendApiKey);

                return (
                  <div
                    key={plugin.id}
                    className={cn(
                      "p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-l-4",
                      plugin.enabled
                        ? "border-l-[#000000] bg-white"
                        : "border-l-transparent bg-[#F7F5EF]/45"
                    )}
                  >
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-base font-bold text-[#000000]">
                          {plugin.name}
                        </span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#F7F5EF] border border-[#252525]/15">
                          v{plugin.version} · {plugin.category}
                        </span>
                        <span
                          className={cn(
                            "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full",
                            plugin.enabled
                              ? "bg-[#D5F36A] text-[#000000]"
                              : "bg-neutral-200 text-neutral-700"
                          )}
                        >
                          {plugin.enabled ? "Active" : "Inactive"}
                        </span>
                        {plugin.slug === "nexora-smtp" ? (
                          <span
                            className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded-full",
                              smtpConfigured
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            )}
                          >
                            {smtpConfigured
                              ? "SMTP Credentials Saved"
                              : "Setup Required"}
                          </span>
                        ) : null}
                      </div>

                      <p className="text-xs sm:text-sm text-[#252525]/75 leading-relaxed">
                        {plugin.description}
                      </p>
                      <p className="text-[11px] text-[#252525]/55">
                        By {plugin.author}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleTogglePlugin(plugin)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#252525]/20 text-xs font-bold hover:border-[#000000] cursor-pointer"
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>{plugin.enabled ? "Deactivate" : "Activate"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openPluginSettings(plugin)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#000000] text-[#D5F36A] text-xs font-bold hover:bg-[#1A1A1A] cursor-pointer"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        <span>Settings</span>
                      </button>

                      {!plugin.isBuiltIn ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleUninstallPlugin(plugin)}
                          className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* Subview 2: Add Custom Plugin */}
      {subView === "add" ? (
        <form
          onSubmit={handleInstallCustomPlugin}
          className="rounded-2xl border border-[#252525]/15 bg-white p-6 space-y-5 max-w-2xl"
        >
          <div>
            <h3 className="font-display text-lg font-bold text-[#000000]">
              Add Custom Plugin
            </h3>
            <p className="text-xs text-[#252525]/70 mt-1">
              Register a custom integration, webhook note, or site utility
              plugin cleanly in your dashboard.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">
                Plugin Name *
              </label>
              <input
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Meta Conversions Helper"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Category</label>
              <select
                value={customCategory}
                onChange={(e) =>
                  setCustomCategory(
                    e.target.value as "CUSTOM" | "ANALYTICS" | "SEO" | "EMAIL"
                  )
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[#252525]/20 bg-white text-sm"
              >
                <option value="CUSTOM">CUSTOM</option>
                <option value="ANALYTICS">ANALYTICS</option>
                <option value="SEO">SEO</option>
                <option value="EMAIL">EMAIL</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Version</label>
            <input
              value={customVersion}
              onChange={(e) => setCustomVersion(e.target.value)}
              className="w-40 px-3.5 py-2 rounded-xl border border-[#252525]/20 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={customDesc}
              onChange={(e) => setCustomDesc(e.target.value)}
              placeholder="What does this plugin connect or automate?"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={installingCustom}
            className="px-6 py-2.5 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold cursor-pointer"
          >
            {installingCustom ? "Installing..." : "Install & Activate Plugin"}
          </button>
        </form>
      ) : null}

      {/* Subview 3: Plugin Settings (Including WordPress-Style Mail SMTP Wizard) */}
      {subView === "configure" && (activePlugin || selectedInstall || selectedCatalog) ? (
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => {
              setSubView("installed");
              setSelectedSlug(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#000000] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Installed Plugins</span>
          </button>

          {selectedSlug === "nexora-smtp" && activePlugin ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSaveSmtp}
                className="lg:col-span-8 rounded-2xl border border-[#252525]/15 bg-white p-6 space-y-6"
              >
                <div>
                  <h3 className="font-display text-xl font-bold text-[#000000]">
                    WP Mail SMTP Style Setup — Free Email Delivery
                  </h3>
                  <p className="text-xs sm:text-sm text-[#252525]/70 mt-1">
                    Pick a free mailer preset below, paste your App Password /
                    API key, save settings, and test live email delivery
                    immediately—no code or hosting console needed.
                  </p>
                </div>

                {/* 1. Mailer Provider Selector */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#252525]/75 mb-2.5">
                    1. Select Free Mailer Provider
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {MAIL_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setSmtpPreset(preset.id);
                          if (preset.host) setSmtpHost(preset.host);
                          setSmtpPort(preset.port);
                          setSmtpSecure(preset.secure);
                        }}
                        className={cn(
                          "p-4 rounded-xl border text-left transition-all cursor-pointer",
                          smtpPreset === preset.id
                            ? "border-[#000000] bg-[#F7F5EF] ring-2 ring-[#000000]"
                            : "border-[#252525]/15 hover:border-[#000000]"
                        )}
                      >
                        <p className="font-display font-bold text-sm text-[#000000]">
                          {preset.name}
                        </p>
                        <p className="text-xs text-[#252525]/70 mt-0.5">
                          {preset.subtitle}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {smtpPreset === "gmail" ? (
                  <div className="p-4 rounded-xl bg-[#F7F5EF] border border-[#252525]/15 text-xs space-y-1.5">
                    <p className="font-bold text-[#000000]">
                      Free Gmail Setup (30 seconds):
                    </p>
                    <p>
                      1. Ensure 2-Step Verification is enabled on your Gmail
                      account.
                    </p>
                    <p>
                      2. Visit{" "}
                      <strong className="font-mono">
                        myaccount.google.com/apppasswords
                      </strong>
                      , generate a 16-character App Password, and paste it into
                      <strong> SMTP Password</strong> below (spaces are stripped
                      automatically).
                    </p>
                  </div>
                ) : null}

                {/* 2. Sender & Notification Recipient */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      From Name
                    </label>
                    <input
                      value={fromName}
                      onChange={(e) => setFromName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      From Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={fromEmail}
                      onChange={(e) => setFromEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold mb-1">
                      Enquiry Notification Recipient Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={destinationEmail}
                      onChange={(e) => setDestinationEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm"
                    />
                  </div>
                </div>

                {/* 3. Credentials */}
                {smtpPreset !== "resend" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#252525]/10">
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        SMTP Host
                      </label>
                      <input
                        value={smtpHost}
                        onChange={(e) => setSmtpHost(e.target.value)}
                        placeholder="smtp.gmail.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm font-mono"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          SMTP Port
                        </label>
                        <input
                          type="number"
                          value={smtpPort}
                          onChange={(e) => setSmtpPort(Number(e.target.value))}
                          className="w-full px-3 py-2.5 rounded-xl border border-[#252525]/20 text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Encryption
                        </label>
                        <select
                          value={smtpSecure ? "ssl" : "starttls"}
                          onChange={(e) =>
                            setSmtpSecure(e.target.value === "ssl")
                          }
                          className="w-full px-2.5 py-2.5 rounded-xl border border-[#252525]/20 bg-white text-xs font-bold"
                        >
                          <option value="ssl">SSL/TLS (465)</option>
                          <option value="starttls">STARTTLS (587)</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        SMTP Username
                      </label>
                      <input
                        value={smtpUser}
                        onChange={(e) => setSmtpUser(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        SMTP Password / App Password
                      </label>
                      <input
                        type="password"
                        value={smtpPassInput}
                        onChange={(e) => {
                          setSmtpPassInput(e.target.value);
                          setClearSmtpPass(false);
                        }}
                        placeholder={
                          activePlugin.secretFlags.hasSmtpPass
                            ? "•••••••• (saved — leave blank to keep)"
                            : "16-char Gmail App Password"
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm font-mono"
                      />
                      {activePlugin.secretFlags.hasSmtpPass ? (
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-[#252525]/70 mt-1.5">
                          <input
                            type="checkbox"
                            checked={clearSmtpPass}
                            onChange={(e) => setClearSmtpPass(e.target.checked)}
                          />
                          <span>Clear saved password</span>
                        </label>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-[#252525]/10">
                    <label className="block text-xs font-bold mb-1">
                      Resend API Key
                    </label>
                    <input
                      type="password"
                      value={resendKeyInput}
                      onChange={(e) => {
                        setResendKeyInput(e.target.value);
                        setClearResendKey(false);
                      }}
                      placeholder={
                        activePlugin.secretFlags.hasResendApiKey
                          ? "•••••••• (saved — leave blank to keep)"
                          : "re_..."
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm font-mono"
                    />
                  </div>
                )}

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingConfig}
                    className="px-6 py-3 rounded-full bg-[#000000] text-[#D5F36A] text-sm font-bold hover:bg-[#1A1A1A] cursor-pointer disabled:opacity-60"
                  >
                    {savingConfig
                      ? "Saving..."
                      : "Save & Activate SMTP Settings"}
                  </button>
                </div>
              </form>

              {/* WordPress WP Mail SMTP Style Email Test Side Card */}
              <div className="lg:col-span-4 rounded-2xl border border-[#252525]/15 bg-white p-6 space-y-4 h-fit">
                <div className="flex items-center gap-2">
                  <Send className="w-4 h-4 text-[#000000]" />
                  <h4 className="font-display text-base font-bold text-[#000000]">
                    Email Test
                  </h4>
                </div>
                <p className="text-xs text-[#252525]/75 leading-relaxed">
                  After saving your SMTP settings on the left, send a test email
                  to verify live inbox delivery.
                </p>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Send Test Email To
                  </label>
                  <input
                    type="email"
                    value={testToEmail}
                    onChange={(e) => setTestToEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 text-sm"
                  />
                </div>
                <button
                  type="button"
                  disabled={sendingTest}
                  onClick={handleSendTestEmail}
                  className="w-full py-2.5 rounded-full bg-[#D5F36A] text-[#000000] text-xs font-bold hover:bg-[#000000] hover:text-[#D5F36A] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {sendingTest ? "Sending Test Email..." : "Send Test Email"}
                </button>
                {testResult ? (
                  <div
                    className={cn(
                      "p-3 rounded-xl text-xs border",
                      testResult.ok
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : "bg-red-50 border-red-200 text-red-700"
                    )}
                  >
                    {testResult.message}
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSaveGenericConfig}
              className="rounded-2xl border border-[#252525]/15 bg-white p-6 space-y-4 max-w-2xl"
            >
              <h3 className="font-display text-lg font-bold text-[#000000]">
                {activePlugin?.name || selectedCatalog?.name || selectedSlug} — Settings
              </h3>
              <p className="text-xs text-[#252525]/70">
                {activePlugin?.description ||
                  selectedCatalog?.description ||
                  "Configure plugin runtime options."}
              </p>

              {(selectedManifest?.globalSettingsSchema || []).map((field: PluginControlField) => {
                const val = genericConfigDraft[field.key] ?? field.defaultValue;
                return (
                  <div key={field.key}>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#252525]/75 mb-1">
                      {field.label}
                    </label>
                    {field.type === "toggle" ? (
                      <label className="inline-flex items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={Boolean(val)}
                          onChange={(e) =>
                            setGenericConfigDraft((prev) => ({
                              ...prev,
                              [field.key]: e.target.checked,
                            }))
                          }
                        />
                        <span>{field.helpText || "Enabled"}</span>
                      </label>
                    ) : field.type === "select" ? (
                      <select
                        value={String(val ?? "")}
                        onChange={(e) =>
                          setGenericConfigDraft((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-[#252525]/20 text-sm bg-white"
                      >
                        {(field.options || []).map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type === "number" ? "number" : "text"}
                        value={String(val ?? "")}
                        onChange={(e) =>
                          setGenericConfigDraft((prev) => ({
                            ...prev,
                            [field.key]:
                              field.type === "number" ? Number(e.target.value) : e.target.value,
                          }))
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-[#252525]/20 text-sm"
                      />
                    )}
                  </div>
                );
              })}

              {Object.keys(genericConfigDraft).length === 0 &&
              (selectedManifest?.globalSettingsSchema || []).length === 0 ? (
                <p className="text-xs text-[#252525]/60 py-2">
                  This plugin runs automatically when active with no extra configuration fields.
                </p>
              ) : (
                Object.entries(genericConfigDraft)
                  .filter(
                    ([k]) =>
                      !(selectedManifest?.globalSettingsSchema || []).some(
                        (f) => f.key === k
                      )
                  )
                  .map(([key, value]) => (
                    <div key={key}>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#252525]/75 mb-1">
                        {key}
                      </label>
                      {typeof value === "boolean" ? (
                        <label className="inline-flex items-center gap-2 text-xs font-semibold">
                          <input
                            type="checkbox"
                            checked={value}
                            onChange={(e) =>
                              setGenericConfigDraft((prev) => ({
                                ...prev,
                                [key]: e.target.checked,
                              }))
                            }
                          />
                          <span>Enabled</span>
                        </label>
                      ) : (
                        <input
                          value={String(value ?? "")}
                          onChange={(e) =>
                            setGenericConfigDraft((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                            }))
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-[#252525]/20 text-sm"
                        />
                      )}
                    </div>
                  ))
              )}

              <button
                type="submit"
                disabled={savingConfig}
                className="px-6 py-2.5 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold cursor-pointer"
              >
                {savingConfig ? "Saving..." : "Save Plugin Settings"}
              </button>
            </form>
          )}
        </div>
      ) : null}
    </div>
  );
}
