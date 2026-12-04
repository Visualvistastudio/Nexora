"use client";

import React, { useMemo, useState } from "react";
import { AlertCircle, Download, Search, Trash2, CheckCircle2 } from "lucide-react";
import { ENQUIRY_STATUSES, ENQUIRY_STATUS_LABELS } from "@/lib/constants";
import { parseJson, parseStringArray } from "@/lib/json";
import { cn } from "@/lib/cn";

export interface EnquiryRecord {
  id: string;
  referenceCode: string;
  fullName: string;
  email: string;
  company: string;
  websiteUrl: string;
  phone: string;
  businessType: string;
  businessStage: string;
  industry: string;
  mainChallenge: string;
  servicesRequested: string;
  conditionalDetails: string;
  projectDescription: string;
  desiredOutcome: string;
  budgetRange: string;
  preferredTimeline: string;
  status: string;
  internalNotes: string;
  emailDeliveryStatus: string;
  emailDeliveryDetail: string;
  createdAt: string;
}

export function AdminEnquiriesPanel({
  enquiries,
  onRefresh,
}: {
  enquiries: EnquiryRecord[];
  onRefresh: () => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [serviceFilter, setServiceFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    enquiries[0]?.id || null
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const allServices = useMemo(() => {
    const set = new Set<string>();
    enquiries.forEach((e) =>
      parseStringArray(e.servicesRequested).forEach((s) => set.add(s))
    );
    return ["ALL", ...Array.from(set)];
  }, [enquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
      const svcs = parseStringArray(e.servicesRequested);
      if (serviceFilter !== "ALL" && !svcs.includes(serviceFilter)) return false;
      if (
        q &&
        !e.fullName.toLowerCase().includes(q) &&
        !e.email.toLowerCase().includes(q) &&
        !e.company.toLowerCase().includes(q) &&
        !e.referenceCode.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [enquiries, statusFilter, serviceFilter, search]);

  const selected = useMemo(
    () => filtered.find((e) => e.id === selectedId) || filtered[0] || null,
    [filtered, selectedId]
  );

  const [notesDraftById, setNotesDraftById] = useState<Record<string, string>>({});
  const notesDraft = selected
    ? notesDraftById[selected.id] ?? selected.internalNotes ?? ""
    : "";

  const updateEnquiry = async (
    id: string,
    patch: { status?: string; internalNotes?: string }
  ) => {
    setSaving(true);
    setFeedback("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not update enquiry.");
        return;
      }
      await onRefresh();
      setFeedback("Enquiry updated.");
    } catch {
      setErrorMsg("Network error while updating enquiry.");
    } finally {
      setSaving(false);
    }
  };

  const deleteEnquiry = async (id: string) => {
    if (!confirm("Delete this enquiry permanently?")) return;
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/admin/enquiries?id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not delete enquiry.");
        return;
      }
      await onRefresh();
    } catch {
      setErrorMsg("Network error while deleting enquiry.");
    }
  };

  return (
    <div className="space-y-6">
      {errorMsg ? (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#252525]/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, company, ref..."
              className="pl-9 pr-4 py-2 rounded-xl border border-[#252525]/20 bg-white text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#252525]/20 bg-white text-sm"
          >
            <option value="ALL">All Statuses</option>
            {ENQUIRY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {ENQUIRY_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#252525]/20 bg-white text-sm"
          >
            {allServices.map((s) => (
              <option key={s} value={s}>
                {s === "ALL" ? "All Services" : s}
              </option>
            ))}
          </select>
        </div>

        <a
          href={`/api/admin/enquiries/export?status=${statusFilter}`}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold w-fit"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </a>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#252525]/15 bg-white p-10 text-center text-sm text-[#252525]/70">
          No enquiries match the active filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={cn(
                  "w-full text-left rounded-2xl border p-4 transition-colors cursor-pointer",
                  selected?.id === item.id
                    ? "bg-[#000000] text-white border-[#000000]"
                    : "bg-white text-[#252525] border-[#252525]/15 hover:border-[#000000]"
                )}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className={cn(
                      "text-[11px] font-bold uppercase tracking-wider",
                      selected?.id === item.id
                        ? "text-[#D5F36A]"
                        : "text-[#000000]/65"
                    )}
                  >
                    {item.referenceCode}
                  </span>
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase",
                      selected?.id === item.id
                        ? "bg-white/15 text-white"
                        : "bg-[#F7F5EF] text-[#000000]"
                    )}
                  >
                    {ENQUIRY_STATUS_LABELS[item.status] || item.status}
                  </span>
                </div>
                <p className="font-display font-bold text-base">
                  {item.company}
                </p>
                <p
                  className={cn(
                    "text-xs mt-0.5",
                    selected?.id === item.id ? "text-white/75" : "text-[#252525]/70"
                  )}
                >
                  {item.fullName} • {item.businessType}
                </p>
              </button>
            ))}
          </div>

          {selected ? (
            <div className="lg:col-span-7 rounded-2xl border border-[#252525]/15 bg-white p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#252525]/10">
                <div>
                  <span className="text-xs font-bold text-[#000000]/65">
                    {selected.referenceCode} •{" "}
                    {new Date(selected.createdAt).toLocaleString()}
                  </span>
                  <h3 className="font-display text-2xl font-bold text-[#000000]">
                    {selected.company}
                  </h3>
                  <p className="text-sm text-[#252525]/80">
                    {selected.fullName} —{" "}
                    <a
                      href={`mailto:${selected.email}`}
                      className="underline text-[#000000]"
                    >
                      {selected.email}
                    </a>
                    {selected.phone ? ` • ${selected.phone}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={selected.status}
                    disabled={saving}
                    onChange={(e) =>
                      updateEnquiry(selected.id, { status: e.target.value })
                    }
                    className="px-3 py-2 rounded-xl border border-[#252525]/25 text-xs font-bold bg-[#F7F5EF]"
                  >
                    {ENQUIRY_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {ENQUIRY_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label="Delete enquiry"
                    onClick={() => deleteEnquiry(selected.id)}
                    className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-3.5 rounded-xl bg-[#F7F5EF]">
                  <p className="text-[11px] font-bold uppercase text-[#000000]/60">
                    Business &amp; Stage
                  </p>
                  <p className="font-semibold text-[#000000] mt-1">
                    {selected.businessType} • {selected.businessStage || "—"}
                  </p>
                  <p className="text-xs text-[#252525]/70 mt-0.5">
                    Industry: {selected.industry || "—"}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F7F5EF]">
                  <p className="text-[11px] font-bold uppercase text-[#000000]/60">
                    Budget &amp; Timeline
                  </p>
                  <p className="font-semibold text-[#000000] mt-1">
                    {selected.budgetRange || "—"}
                  </p>
                  <p className="text-xs text-[#252525]/70 mt-0.5">
                    Timeline: {selected.preferredTimeline || "—"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase text-[#000000]/60 mb-1.5">
                  Challenge &amp; Services Requested
                </p>
                <p className="text-sm font-semibold text-[#000000] mb-2">
                  Primary Challenge: {selected.mainChallenge}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {parseStringArray(selected.servicesRequested).map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-semibold"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase text-[#000000]/60 mb-1">
                  Project Description
                </p>
                <p className="text-sm text-[#252525]/85 whitespace-pre-line bg-[#F7F5EF] p-4 rounded-xl">
                  {selected.projectDescription}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold uppercase text-[#000000]/60 mb-1">
                  Desired Outcome
                </p>
                <p className="text-sm text-[#252525]/85">
                  {selected.desiredOutcome}
                </p>
              </div>

              {Object.keys(
                parseJson<Record<string, string>>(selected.conditionalDetails, {})
              ).length > 0 ? (
                <div>
                  <p className="text-xs font-bold uppercase text-[#000000]/60 mb-2">
                    Conditional Pathway Details
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {Object.entries(
                      parseJson<Record<string, string>>(
                        selected.conditionalDetails,
                        {}
                      )
                    )
                      .filter(([, v]) => Boolean(v))
                      .map(([k, v]) => (
                        <div key={k} className="p-2.5 rounded-lg bg-[#F7F5EF]">
                          <span className="font-bold text-[#000000]">{k}: </span>
                          <span>{v}</span>
                        </div>
                      ))}
                  </div>
                </div>
              ) : null}

              <div className="p-3.5 rounded-xl border border-[#252525]/15 text-xs">
                <span className="font-bold text-[#000000]">
                  Email Notification Status:{" "}
                </span>
                <span>{selected.emailDeliveryStatus}</span>
                {selected.emailDeliveryDetail ? (
                  <p className="text-[#252525]/70 mt-1">
                    {selected.emailDeliveryDetail}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2 pt-2 border-t border-[#252525]/10">
                <label className="block text-xs font-bold uppercase text-[#000000]/70">
                  Internal Notes
                </label>
                <textarea
                  rows={3}
                  value={notesDraft}
                  onChange={(e) =>
                    setNotesDraftById((prev) => ({
                      ...prev,
                      [selected.id]: e.target.value,
                    }))
                  }
                  placeholder="Record discovery notes, proposal status, or follow-up dates..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm"
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                    {feedback ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{feedback}</span>
                      </>
                    ) : null}
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      updateEnquiry(selected.id, { internalNotes: notesDraft })
                    }
                    className="px-5 py-2 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold cursor-pointer"
                  >
                    Save Notes
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
