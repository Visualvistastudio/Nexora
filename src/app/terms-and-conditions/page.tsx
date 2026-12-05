import React from "react";
import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/cms";
import { SectionEntrance } from "@/components/motion/MotionPrimitives";
import { AgencyButton } from "@/components/ui/SitePrimitives";
import { SystemPageWrapper } from "@/components/pages/SystemPageWrapper";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms & Conditions | Nexora",
  description: "Terms and conditions governing use of the Nexora website and digital resources.",
};

export default async function TermsPage() {
  const settings = await getSiteSettings();
  const sections = settings.termsContent
    .split(/\r?\n\r?\n/)
    .filter((s) => s.trim().length > 0);

  return (
    <SystemPageWrapper slug="terms-and-conditions">
      <section className="bg-[#000000] text-white py-16 border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#D5F36A]">
            Legal Information
          </span>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl font-bold">
            Terms &amp; Conditions
          </h1>
          <p className="mt-3 text-sm text-white/70">
            Agency contact: {settings.contactEmail}
          </p>
        </div>
      </section>

      <SectionEntrance surface="white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 text-base leading-relaxed text-[#252525]/85">
          {sections.map((block, idx) => (
            <p key={idx} className="whitespace-pre-line">
              {block}
            </p>
          ))}
          <div className="pt-8 border-t border-[#252525]/15">
            <AgencyButton href="/start-a-project" variant="aubergine">
              Start a Project
            </AgencyButton>
          </div>
        </div>
      </SectionEntrance>
    </SystemPageWrapper>
  );
}
