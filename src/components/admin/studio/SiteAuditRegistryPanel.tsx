"use client";

import React from "react";
import { CheckCircle2, Lock, Shield, Wand2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { WEBSITE_ROUTE_INVENTORY } from "@/lib/studio/universal-registry";

export interface AuditLogRow {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export function SiteAuditRegistryPanel({
  auditLogs = [],
  userRole = "ADMIN",
  onOpenPageSlug,
}: {
  auditLogs?: AuditLogRow[];
  userRole?: string;
  onOpenPageSlug?: (slug: string) => void;
}) {
  const totalRoutes = WEBSITE_ROUTE_INVENTORY.length;
  const bothCount = WEBSITE_ROUTE_INVENTORY.filter((r) => r.editability === "BOTH").length;
  const studioCount = WEBSITE_ROUTE_INVENTORY.filter(
    (r) => r.editability === "STUDIO_BUILDER"
  ).length;
  const protectedCount = WEBSITE_ROUTE_INVENTORY.filter(
    (r) => r.editability === "SYSTEM_PROTECTED"
  ).length;

  return (
    <div className="space-y-6">
      {/* Phase 1 Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[#000000] text-white">
          <p className="text-[11px] font-bold uppercase tracking-wider text-white/60">
            Total Website Route Patterns
          </p>
          <p className="font-display text-3xl font-bold text-[#D5F36A] mt-1">
            {totalRoutes}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#252525]/15">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#252525]/60">
            Dual-Mode Editable (Studio + CMS)
          </p>
          <p className="font-display text-3xl font-bold text-[#000000] mt-1">
            {bothCount}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#252525]/15">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#252525]/60">
            Studio Visual Builder Exclusive
          </p>
          <p className="font-display text-3xl font-bold text-[#000000] mt-1">
            {studioCount}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#252525]/15">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#252525]/60">
            Protected Security Boundaries
          </p>
          <p className="font-display text-3xl font-bold text-[#252525] mt-1">
            {protectedCount}
          </p>
        </div>
      </div>

      {/* Universal Route Editability Inventory Table */}
      <div className="rounded-2xl bg-white border border-[#252525]/15 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#252525]/10 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-black">
              Universal Route & Editability Registry
            </h3>
            <p className="text-xs text-[#252525]/70">
              Complete live mapping of every public route, dynamic single template, archive, search, and custom collection.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-black text-[#D5F36A] text-[10px] font-bold uppercase">
            Your Role: {userRole}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F7F5EF] border-b border-[#252525]/10 text-[10px] font-bold uppercase tracking-wider text-[#252525]/70">
                <th className="py-3 px-4">Route Pattern</th>
                <th className="py-3 px-4">Classification</th>
                <th className="py-3 px-4">Editability Mode</th>
                <th className="py-3 px-4">Template / Architecture</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#252525]/10">
              {WEBSITE_ROUTE_INVENTORY.map((route) => (
                <tr key={route.slug} className="hover:bg-[#F7F5EF]/50">
                  <td className="py-3 px-4 font-mono font-semibold text-black">
                    {route.routePattern}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-[#252525]">
                      {route.title}
                    </span>
                    <p className="text-[11px] text-[#252525]/60">{route.notes}</p>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase",
                        route.editability === "BOTH"
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : route.editability === "STUDIO_BUILDER"
                            ? "bg-[#D5F36A] text-black"
                            : "bg-neutral-100 text-neutral-700 border border-neutral-300"
                      )}
                    >
                      {route.editability === "SYSTEM_PROTECTED" ? (
                        <Lock className="w-2.5 h-2.5" />
                      ) : (
                        <CheckCircle2 className="w-2.5 h-2.5" />
                      )}
                      <span>
                        {route.editability === "BOTH"
                          ? "Studio + Form CMS"
                          : route.editability === "STUDIO_BUILDER"
                            ? "Studio Builder"
                            : "System Protected"}
                      </span>
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-[#252525]/75">
                    {route.templateType || route.renderingComponent}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {route.editability !== "SYSTEM_PROTECTED" &&
                    route.kind === "STATIC_PAGE" &&
                    onOpenPageSlug ? (
                      <button
                        type="button"
                        onClick={() => onOpenPageSlug(route.slug)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-black text-[#D5F36A] text-[10px] font-bold cursor-pointer"
                      >
                        <Wand2 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Governance Audit Log */}
      <div className="rounded-2xl bg-white border border-[#252525]/15 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#252525]/10 flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#000000]" />
          <h3 className="font-display text-base font-bold text-black">
            Builder Governance & Audit Log
          </h3>
        </div>
        {auditLogs.length === 0 ? (
          <p className="p-6 text-xs text-[#252525]/65">
            {userRole === "EDITOR"
              ? "Detailed audit logs are restricted to Owners and Administrators."
              : "No builder changes recorded yet."}
          </p>
        ) : (
          <div className="divide-y divide-[#252525]/10 max-h-[380px] overflow-y-auto">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                      log.action === "PERMISSION_DENIED" || log.action === "DELETE"
                        ? "bg-red-50 text-red-700 border border-red-200"
                        : log.action === "PUBLISH"
                          ? "bg-[#D5F36A] text-black"
                          : "bg-black/5 text-black"
                    )}
                  >
                    {log.action}
                  </span>
                  <span className="font-semibold text-black">{log.summary}</span>
                </div>
                <span className="text-[11px] text-[#252525]/60 font-mono">
                  {log.actorEmail} ({log.actorRole}) ·{" "}
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
