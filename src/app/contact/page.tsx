import React from "react";
import type { Metadata } from "next";
import { Mail, Clock, ShieldCheck } from "lucide-react";
import { getSiteSettings } from "@/lib/cms";
import { SectionEntrance, HeadingReveal } from "@/components/motion/MotionPrimitives";
import { ProjectEnquiryWizard } from "@/components/enquiry/ProjectEnquiryWizard";
import { SystemPageWrapper } from "@/components/pages/SystemPageWrapper";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact & Project Enquiry | Nexora",
  description:
    "Start a project or contact Nexora Digital Growth & Creative Agency regarding Shopify development, WordPress builds, Klaviyo email automation, SEO, and paid growth.",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ audience?: string; service?: string }>;
}) {
  const [settings, params] = await Promise.all([
    getSiteSettings(),
    searchParams,
  ]);

  return (
    <SystemPageWrapper slug="contact">
      <section className="bg-[#000000] text-white pt-14 pb-18 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <HeadingReveal immediate>
              <span className="inline-flex px-3.5 py-1.5 rounded-full border border-[#D5F36A]/45 bg-[#D5F36A]/10 text-[#D5F36A] text-xs font-bold uppercase tracking-[0.16em]">
                Start a Project
              </span>
            </HeadingReveal>
            <HeadingReveal immediate delay={0.08}>
              <h1 className="mt-5 font-display text-4xl sm:text-5xl font-bold leading-[1.06]">
                Tell us what you are building — and where growth feels stuck.
              </h1>
            </HeadingReveal>
            <p className="mt-4 text-base sm:text-lg text-white/80 leading-relaxed">
              Our guided 6-step brief takes around two minutes and routes
              directly to our studio team at{" "}
              <a
                href={`mailto:${settings.contactEmail}`}
                className="text-[#D5F36A] underline font-semibold"
              >
                {settings.contactEmail}
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8">
            <ProjectEnquiryWizard
              budgetOptions={settings.budgetOptions}
              timelineOptions={settings.timelineOptions}
              initialAudience={params.audience}
              initialService={params.service}
              notificationEmail={settings.notificationEmail}
            />
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl border border-[#252525]/15 bg-white p-6 space-y-3">
              <div className="w-10 h-10 rounded-full bg-[#000000] text-[#D5F36A] flex items-center justify-center">
                <Mail className="w-5 h-5" />
              </div>
              <h2 className="font-display text-lg font-bold text-[#000000]">
                Direct Email
              </h2>
              <p className="text-sm text-[#252525]/75">
                Prefer reaching out directly? Send your brief or questions to:
              </p>
              <a
                href={`mailto:${settings.contactEmail}`}
                className="inline-block font-semibold text-sm text-[#000000] underline"
              >
                {settings.contactEmail}
              </a>
              {settings.contactPhone ? (
                <p className="text-sm text-[#252525]/80">
                  Phone: {settings.contactPhone}
                </p>
              ) : null}
              {settings.businessAddress ? (
                <p className="text-sm text-[#252525]/80">
                  {settings.businessAddress}
                </p>
              ) : null}
            </div>

            <div className="rounded-2xl border border-[#252525]/15 bg-white p-6 space-y-3">
              <Clock className="w-5 h-5 text-[#000000]" />
              <h2 className="font-display text-lg font-bold text-[#000000]">
                Clear Discovery Process
              </h2>
              <p className="text-sm text-[#252525]/75 leading-relaxed">
                Every enquiry is reviewed personally against your website,
                platform stack, and stated business goal before proposing scope
                or timelines.
              </p>
            </div>

            <div className="rounded-2xl border border-[#252525]/15 bg-[#000000] text-white p-6 space-y-2.5">
              <ShieldCheck className="w-5 h-5 text-[#D5F36A]" />
              <h2 className="font-display text-lg font-bold">
                No Pressure, Configurable Scope
              </h2>
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                We only recommend the website, Shopify, Klaviyo, SEO, or
                advertising components your current business stage warrants.
              </p>
            </div>
          </aside>
        </div>
      </SectionEntrance>
    </SystemPageWrapper>
  );
}
