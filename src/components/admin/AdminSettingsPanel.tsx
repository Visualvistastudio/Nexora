"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Save } from "lucide-react";
import { parseJson, parseStringArray } from "@/lib/json";

interface SettingsRow {
  agencyName: string;
  tagline: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementHref: string;
  contactEmail: string;
  notificationEmail: string;
  contactPhone: string;
  businessAddress: string;
  footerDescription: string;
  socialLinks: string;
  budgetOptions: string;
  timelineOptions: string;
  defaultSeoTitle: string;
  defaultSeoDescription: string;
  aboutStoryContent: string;
  privacyPolicyContent: string;
  termsContent: string;
  cookiePolicyContent: string;
}

export function AdminSettingsPanel({
  settings,
  onRefresh,
}: {
  settings: SettingsRow | null;
  onRefresh: () => Promise<void>;
}) {
  const initialSocial = parseJson<{ linkedin?: string; instagram?: string; x?: string }>(
    settings?.socialLinks,
    {}
  );

  const [form, setForm] = useState({
    agencyName: settings?.agencyName || "Nexora",
    tagline: settings?.tagline || "",
    heroEyebrow: settings?.heroEyebrow || "",
    heroHeadline: settings?.heroHeadline || "",
    heroSubheadline: settings?.heroSubheadline || "",
    primaryCtaLabel: settings?.primaryCtaLabel || "",
    secondaryCtaLabel: settings?.secondaryCtaLabel || "",
    announcementEnabled: Boolean(settings?.announcementEnabled),
    announcementText: settings?.announcementText || "",
    announcementHref: settings?.announcementHref || "",
    contactEmail: settings?.contactEmail || "stackcodesign@gmail.com",
    notificationEmail: settings?.notificationEmail || "stackcodesign@gmail.com",
    contactPhone: settings?.contactPhone || "",
    businessAddress: settings?.businessAddress || "",
    footerDescription: settings?.footerDescription || "",
    linkedin: initialSocial.linkedin || "",
    instagram: initialSocial.instagram || "",
    x: initialSocial.x || "",
    budgetOptionsText: parseStringArray(settings?.budgetOptions).join("\n"),
    timelineOptionsText: parseStringArray(settings?.timelineOptions).join("\n"),
    defaultSeoTitle: settings?.defaultSeoTitle || "",
    defaultSeoDescription: settings?.defaultSeoDescription || "",
    aboutStoryContent: settings?.aboutStoryContent || "",
    privacyPolicyContent: settings?.privacyPolicyContent || "",
    termsContent: settings?.termsContent || "",
    cookiePolicyContent: settings?.cookiePolicyContent || "",
  });

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agencyName: form.agencyName,
          tagline: form.tagline,
          heroEyebrow: form.heroEyebrow,
          heroHeadline: form.heroHeadline,
          heroSubheadline: form.heroSubheadline,
          primaryCtaLabel: form.primaryCtaLabel,
          secondaryCtaLabel: form.secondaryCtaLabel,
          announcementEnabled: form.announcementEnabled,
          announcementText: form.announcementText,
          announcementHref: form.announcementHref,
          contactEmail: form.contactEmail,
          notificationEmail: form.notificationEmail,
          contactPhone: form.contactPhone,
          businessAddress: form.businessAddress,
          footerDescription: form.footerDescription,
          socialLinks: {
            linkedin: form.linkedin,
            instagram: form.instagram,
            x: form.x,
          },
          budgetOptions: form.budgetOptionsText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          timelineOptions: form.timelineOptionsText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          defaultSeoTitle: form.defaultSeoTitle,
          defaultSeoDescription: form.defaultSeoDescription,
          aboutStoryContent: form.aboutStoryContent,
          privacyPolicyContent: form.privacyPolicyContent,
          termsContent: form.termsContent,
          cookiePolicyContent: form.cookiePolicyContent,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not save global settings.");
        return;
      }
      await onRefresh();
      setSavedMsg("Global settings updated across the website.");
    } catch {
      setErrorMsg("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="rounded-2xl border border-[#252525]/15 bg-white p-6 space-y-5">
        <h3 className="font-display text-xl font-bold text-[#000000]">
          Brand, Hero &amp; Contact Routing
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block font-semibold mb-1">Agency Name</label>
            <input
              value={form.agencyName}
              onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Tagline</label>
            <input
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Public Contact Email
            </label>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) =>
                setForm({ ...form, contactEmail: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Enquiry Notification Destination Email
            </label>
            <input
              type="email"
              value={form.notificationEmail}
              onChange={(e) =>
                setForm({ ...form, notificationEmail: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Phone (optional)</label>
            <input
              value={form.contactPhone}
              onChange={(e) =>
                setForm({ ...form, contactPhone: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Business Address (optional)
            </label>
            <input
              value={form.businessAddress}
              onChange={(e) =>
                setForm({ ...form, businessAddress: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold mb-1">Hero Headline</label>
            <input
              value={form.heroHeadline}
              onChange={(e) =>
                setForm({ ...form, heroHeadline: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold mb-1">Hero Subheadline</label>
            <textarea
              rows={2}
              value={form.heroSubheadline}
              onChange={(e) =>
                setForm({ ...form, heroSubheadline: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Primary CTA Label</label>
            <input
              value={form.primaryCtaLabel}
              onChange={(e) =>
                setForm({ ...form, primaryCtaLabel: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Secondary CTA Label
            </label>
            <input
              value={form.secondaryCtaLabel}
              onChange={(e) =>
                setForm({ ...form, secondaryCtaLabel: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#252525]/15 bg-white p-6 space-y-5">
        <h3 className="font-display text-xl font-bold text-[#000000]">
          Configurable Enquiry Options, Announcement &amp; Socials
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block font-semibold mb-1">
              Budget / Scope Options (one per line)
            </label>
            <textarea
              rows={5}
              value={form.budgetOptionsText}
              onChange={(e) =>
                setForm({ ...form, budgetOptionsText: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Preferred Timeline Options (one per line)
            </label>
            <textarea
              rows={5}
              value={form.timelineOptionsText}
              onChange={(e) =>
                setForm({ ...form, timelineOptionsText: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">LinkedIn URL</label>
            <input
              value={form.linkedin}
              onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
              placeholder="https://linkedin.com/company/..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Instagram URL</label>
            <input
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              placeholder="https://instagram.com/..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div className="md:col-span-2 flex items-center gap-3 pt-2">
            <input
              id="annEnabled"
              type="checkbox"
              checked={form.announcementEnabled}
              onChange={(e) =>
                setForm({ ...form, announcementEnabled: e.target.checked })
              }
            />
            <label htmlFor="annEnabled" className="font-semibold">
              Enable Site-Wide Announcement Bar
            </label>
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Announcement Text
            </label>
            <input
              value={form.announcementText}
              onChange={(e) =>
                setForm({ ...form, announcementText: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Announcement Link (optional)
            </label>
            <input
              value={form.announcementHref}
              onChange={(e) =>
                setForm({ ...form, announcementHref: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#252525]/15 bg-white p-6 space-y-4 text-sm">
        <h3 className="font-display text-xl font-bold text-[#000000]">
          About Story, SEO Defaults &amp; Legal Documents
        </h3>
        <div>
          <label className="block font-semibold mb-1">Default SEO Title</label>
          <input
            value={form.defaultSeoTitle}
            onChange={(e) =>
              setForm({ ...form, defaultSeoTitle: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">
            Default SEO Description
          </label>
          <textarea
            rows={2}
            value={form.defaultSeoDescription}
            onChange={(e) =>
              setForm({ ...form, defaultSeoDescription: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">
            About Page Story Copy
          </label>
          <textarea
            rows={5}
            value={form.aboutStoryContent}
            onChange={(e) =>
              setForm({ ...form, aboutStoryContent: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Privacy Policy</label>
          <textarea
            rows={5}
            value={form.privacyPolicyContent}
            onChange={(e) =>
              setForm({ ...form, privacyPolicyContent: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">
            Terms &amp; Conditions
          </label>
          <textarea
            rows={5}
            value={form.termsContent}
            onChange={(e) => setForm({ ...form, termsContent: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Cookie Policy</label>
          <textarea
            rows={4}
            value={form.cookiePolicyContent}
            onChange={(e) =>
              setForm({ ...form, cookiePolicyContent: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="text-sm font-medium flex items-center gap-1.5">
          {errorMsg ? (
            <span className="text-red-700 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </span>
          ) : savedMsg ? (
            <span className="text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{savedMsg}</span>
            </span>
          ) : null}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#000000] text-[#D5F36A] text-sm font-bold cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving..." : "Save Global Settings"}</span>
        </button>
      </div>
    </form>
  );
}
