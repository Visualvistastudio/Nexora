"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Download,
  FileArchive,
  Play,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { ZipValidationReport } from "@/lib/plugins-sdk/types";

export function PluginUploadAndSdkPanel({
  mode,
  onRefresh,
  onJumpToInstalled,
}: {
  mode: "upload" | "sdk";
  onRefresh: () => Promise<void>;
  onJumpToInstalled: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dryRunOnly, setDryRunOnly] = useState(false);
  const [autoInstall, setAutoInstall] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [report, setReport] = useState<ZipValidationReport | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleUploadFile = async (file: File, forceDryRun = dryRunOnly) => {
    setSelectedFile(file);
    setUploading(true);
    setError("");
    setNotice("");
    setReport(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("dryRun", forceDryRun ? "true" : "false");
      fd.append("autoInstall", autoInstall && !forceDryRun ? "true" : "false");
      fd.append("isPrivate", "true");

      const res = await fetch("/api/admin/plugins/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json().catch(() => ({}));
      if (json.report) setReport(json.report);

      if (!res.ok) {
        setError(json.error || "ZIP package validation failed.");
        return;
      }

      if (forceDryRun) {
        setNotice("Test Sandbox Dry-Run completed without modifying website plugins.");
      } else if (json.report?.packageKind === "WORDPRESS_PHP") {
        setNotice("WordPress PHP plugin scanned — marked Incompatible (PHP runtime absent; activation blocked).");
      } else {
        setNotice(
          `Validated & installed "${json.report?.manifest?.name}" v${json.report?.manifest?.version}. Activate it in Installed Plugins.`
        );
        await onRefresh();
      }
    } catch {
      setError("Network error while inspecting plugin archive.");
    } finally {
      setUploading(false);
    }
  };

  const downloadSampleZip = async (sample: string, filename: string) => {
    const res = await fetch(`/api/admin/marketplace?downloadSample=${encodeURIComponent(sample)}`);
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (mode === "sdk") {
    return (
      <div className="space-y-6">
        <div className="p-6 rounded-3xl bg-[#000000] text-white space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#D5F36A]">
            Studio Builder Plugin SDK v1.0
          </p>
          <h3 className="font-display text-2xl font-bold">
            Build, Package, Test &amp; Distribute Native Plugins
          </h3>
          <p className="text-xs sm:text-sm text-white/75 max-w-3xl leading-relaxed">
            Develop custom plugins independently without modifying Nexora core files. Every valid plugin ZIP declares a <code className="text-[#D5F36A]">manifest.json</code> registering widget categories, widgets, inspector controls across Content/Style/Motion/Advanced tabs, keyframes, and scoped CSS/JS.
          </p>
          <div className="pt-2 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => void downloadSampleZip("starter", "starter-studio-plugin.zip")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D5F36A] text-black text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Starter SDK (.zip)</span>
            </button>
            <button
              type="button"
              onClick={() => void downloadSampleZip("ea-3d-v1", "ea-3d-custom-pack-v1.0.0.zip")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 text-white text-xs font-bold hover:bg-white/20 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Sample EA 3D Pack v1.0.0 (.zip)</span>
            </button>
            <button
              type="button"
              onClick={() => void downloadSampleZip("ea-3d-v1.1", "ea-3d-custom-pack-v1.1.0.zip")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 text-white text-xs font-bold hover:bg-white/20 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Sample EA 3D Update v1.1.0 (.zip)</span>
            </button>
            <button
              type="button"
              onClick={() => void downloadSampleZip("wp-sample", "wp-sample-plugin.zip")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/25 text-white text-xs font-semibold hover:border-[#D5F36A] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Test WP PHP ZIP (Compatibility Check)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="p-5 rounded-2xl bg-white border border-black/15 space-y-3">
            <div className="flex items-center gap-2 font-display text-base font-bold text-black">
              <FileArchive className="w-4 h-4" />
              <span>Standard Package Structure</span>
            </div>
            <pre className="p-4 rounded-xl bg-[#F7F5EF] border border-black/10 font-mono text-[11px] overflow-x-auto text-black">
{`my-studio-plugin.zip
├── manifest.json          # Required SDK v1.0 manifest
├── widgets/
│   └── custom-card.json   # Optional external widget specs
├── styles/
│   └── plugin.css         # Scoped plugin styles
├── scripts/
│   └── frontend.js        # Capability-gated client script
└── README.md              # Developer & admin documentation`}
            </pre>
            <div className="space-y-1.5 text-[#252525]/80">
              <p><strong>Available Permissions:</strong></p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li><code>widgets:register</code> — Add custom widgets &amp; categories</li>
                <li><code>controls:register</code> — Add Inspector tabs/controls</li>
                <li><code>content:read</code> / <code>content:write</code> — Access CMS data</li>
                <li><code>scripts:frontend</code> — Elevated (requires ADMIN/OWNER approval)</li>
                <li><code>apis:external</code> — Elevated (external HTTP/SMTP webhooks)</li>
              </ul>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-black/15 space-y-3">
            <div className="flex items-center gap-2 font-display text-base font-bold text-black">
              <Code2 className="w-4 h-4" />
              <span>Sample manifest.json Schema</span>
            </div>
            <pre className="p-4 rounded-xl bg-[#0A0A0A] text-[#D5F36A] font-mono text-[11px] overflow-x-auto">
{`{
  "sdkVersion": "1.0",
  "slug": "ea-3d-custom-pack",
  "name": "EA 3D Custom Showcase",
  "version": "1.0.0",
  "author": "Your Studio",
  "category": "3D and Interactive Experiences",
  "minStudioVersion": "2.0.0",
  "permissions": ["widgets:register", "controls:register"],
  "widgetCategories": ["EA 3D Extensions"],
  "widgets": [{
    "type": "ea-custom-depth-card",
    "label": "EA Custom 3D Card",
    "category": "EA 3D Extensions",
    "controls": [
      { "key": "headline", "label": "Headline", "tab": "content", "type": "text", "defaultValue": "3D Title" }
    ],
    "templateHtml": "<div class='p-6 bg-black text-white rounded-2xl'>{{headline}}</div>"
  }]
}`}
            </pre>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Drag & Drop ZIP Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleUploadFile(f);
        }}
        className={cn(
          "p-8 rounded-3xl border-2 border-dashed text-center space-y-4 transition-colors",
          dragging
            ? "border-[#D5F36A] bg-[#D5F36A]/10"
            : "border-black/20 bg-white"
        )}
      >
        <div className="w-12 h-12 rounded-2xl bg-black text-[#D5F36A] mx-auto flex items-center justify-center">
          <Upload className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-black">
            Upload Custom Studio Plugin (.zip) or Inspect WordPress Package
          </h3>
          <p className="text-xs text-[#252525]/70 max-w-xl mx-auto">
            Every uploaded ZIP goes through PK signature checks, path traversal prevention, JS static security scanning, SemVer compatibility verification, and WordPress PHP detection.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-4 text-xs">
          <label className="inline-flex items-center gap-1.5 font-semibold text-black">
            <input
              type="checkbox"
              checked={dryRunOnly}
              onChange={(e) => setDryRunOnly(e.target.checked)}
            />
            <span>Sandbox Dry-Run Test Only (do not install yet)</span>
          </label>
          <label className="inline-flex items-center gap-1.5 font-semibold text-black">
            <input
              type="checkbox"
              disabled={dryRunOnly}
              checked={autoInstall}
              onChange={(e) => setAutoInstall(e.target.checked)}
            />
            <span>Stage Installed Plugin (inactive until reviewed &amp; activated)</span>
          </label>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-black text-[#D5F36A] text-xs font-bold cursor-pointer">
            <FileArchive className="w-4 h-4" />
            <span>{uploading ? "Scanning Archive..." : "Choose .zip File"}</span>
            <input
              type="file"
              accept=".zip"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUploadFile(f);
              }}
            />
          </label>
          {selectedFile ? (
            <button
              type="button"
              disabled={uploading}
              onClick={() => handleUploadFile(selectedFile, false)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-black/20 text-xs font-bold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Install Scanned Package</span>
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold">
            <CheckCircle2 className="w-4 h-4" />
            {notice}
          </span>
          <button
            type="button"
            onClick={onJumpToInstalled}
            className="px-3 py-1 rounded-full bg-emerald-800 text-white font-bold cursor-pointer"
          >
            Go to Installed Plugins &rarr;
          </button>
        </div>
      ) : null}

      {/* Validation & Security Report Card */}
      {report ? (
        <div className="p-6 rounded-3xl bg-white border border-black/15 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-black" />
              <h4 className="font-display text-base font-bold text-black">
                Package Inspection Report
              </h4>
            </div>
            <span
              className={cn(
                "px-3 py-1 rounded-full text-[10px] font-bold uppercase",
                report.compatibilityStatus === "COMPATIBLE"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-red-100 text-red-800"
              )}
            >
              {report.compatibilityStatus}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F7F5EF] p-3.5 rounded-xl">
            <div>
              <span className="text-[#252525]/60 block">Package Kind</span>
              <strong className="text-black">{report.packageKind}</strong>
            </div>
            <div>
              <span className="text-[#252525]/60 block">Security Scan</span>
              <strong className="text-black">
                {report.securityScan.passed ? "Passed (0 threats)" : "Blocked"}
              </strong>
            </div>
            <div>
              <span className="text-[#252525]/60 block">Files / Bytes</span>
              <strong className="text-black">
                {report.fileCount} / {Math.round(report.totalBytes / 1024)} KB
              </strong>
            </div>
            <div>
              <span className="text-[#252525]/60 block">SHA-256</span>
              <strong className="font-mono text-black">{report.sha256.slice(0, 14)}...</strong>
            </div>
          </div>

          {report.wpInspection ? (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <span>WordPress PHP Plugin Detected: {report.wpInspection.pluginName}</span>
              </div>
              <p>{report.wpInspection.description}</p>
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <span>Version: <strong>{report.wpInspection.version}</strong></span>
                <span>Requires PHP: <strong>{report.wpInspection.requiresPhp}</strong></span>
                <span>PHP Files: <strong>{report.wpInspection.detectedPhpFiles.join(", ")}</strong></span>
                <span>WP APIs: <strong>{report.wpInspection.detectedWpApis.join(", ") || "WP Hooks"}</strong></span>
              </div>
            </div>
          ) : null}

          {report.manifest ? (
            <div className="space-y-2">
              <p>
                <strong>Plugin:</strong> {report.manifest.name} (<code>{report.manifest.slug}</code> v{report.manifest.version}) by {report.manifest.author}
              </p>
              <p>
                <strong>Permissions Requested:</strong>{" "}
                {report.manifest.permissions.join(", ") || "None"}
              </p>
              <p>
                <strong>Registered Widgets:</strong>{" "}
                {report.manifest.widgets?.map((w) => w.label).join(", ") || "None"}
              </p>
            </div>
          ) : null}

          {report.errors.length > 0 ? (
            <ul className="list-disc pl-5 text-red-700 space-y-1">
              {report.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
