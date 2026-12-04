import React from "react";
import Link from "next/link";
import { Mail, ArrowUpRight, Lock } from "lucide-react";
import { NexoraLogo } from "@/components/layout/SiteHeader";
import type { ParsedSiteSettings } from "@/lib/cms";

export function SiteFooter({ settings }: { settings: ParsedSiteSettings }) {
  const socialEntries = Object.entries(settings.socialLinks || {}).filter(
    ([, url]) => Boolean(url && url.trim().length > 0)
  );

  return (
    <footer className="bg-[#000000] text-white border-t border-white/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <Link href="/" className="inline-block">
              <NexoraLogo light />
            </Link>
            <p className="text-sm leading-relaxed text-white/75 max-w-sm">
              {settings.footerDescription}
            </p>
            <div className="pt-1 space-y-2 text-sm">
              <a
                href={`mailto:${settings.contactEmail}`}
                className="inline-flex items-center gap-2 text-[#D5F36A] hover:underline"
              >
                <Mail className="w-4 h-4" />
                <span>{settings.contactEmail}</span>
              </a>
              {settings.contactPhone ? (
                <p className="text-white/70">{settings.contactPhone}</p>
              ) : null}
              {settings.businessAddress ? (
                <p className="text-white/70">{settings.businessAddress}</p>
              ) : null}
            </div>
            {socialEntries.length > 0 ? (
              <div className="flex flex-wrap gap-3 pt-2">
                {socialEntries.map(([network, url]) => (
                  <a
                    key={network}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 rounded-full border border-white/20 text-xs uppercase tracking-wider text-white/80 hover:border-[#D5F36A] hover:text-[#D5F36A] transition-colors"
                  >
                    {network}
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          {/* Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#D5F36A]">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link href="/work" className="hover:text-white transition-colors">
                  Our Work
                </Link>
              </li>
              <li>
                <Link
                  href="/testimonials"
                  className="hover:text-white transition-colors"
                >
                  Testimonials
                </Link>
              </li>
              <li>
                <Link href="/insights" className="hover:text-white transition-colors">
                  Insights
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Solutions & Core Services */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#D5F36A]">
              Solutions &amp; Services
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <Link
                  href="/solutions/ecommerce-growth"
                  className="hover:text-white transition-colors"
                >
                  E-commerce Growth
                </Link>
              </li>
              <li>
                <Link
                  href="/solutions/business-growth"
                  className="hover:text-white transition-colors"
                >
                  Business Growth
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-white transition-colors">
                  All Agency Services
                </Link>
              </li>
              <li>
                <Link
                  href="/services/shopify-development"
                  className="hover:text-white transition-colors"
                >
                  Shopify Development
                </Link>
              </li>
              <li>
                <Link
                  href="/services/klaviyo-automation"
                  className="hover:text-white transition-colors"
                >
                  Klaviyo Automation
                </Link>
              </li>
              <li>
                <Link
                  href="/services/wordpress-development"
                  className="hover:text-white transition-colors"
                >
                  WordPress Development
                </Link>
              </li>
            </ul>
          </div>

          {/* CTA Card */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-6 space-y-4">
              <p className="font-accent text-xl text-[#E7A17B]">
                Let&apos;s map your next stage
              </p>
              <p className="font-display text-lg font-bold leading-snug">
                Start a project tailored to your business goals.
              </p>
              <Link
                href="/start-a-project"
                className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-full bg-[#D5F36A] text-[#000000] text-sm font-bold hover:bg-white transition-colors"
              >
                <span>Start a Project</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/60">
          <p>
            &copy; {new Date().getFullYear()} {settings.agencyName}. All rights
            reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link
              href="/terms-and-conditions"
              className="hover:text-white transition-colors"
            >
              Terms &amp; Conditions
            </Link>
            <Link href="/cookie-policy" className="hover:text-white transition-colors">
              Cookie Policy
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 hover:text-[#D5F36A] transition-colors"
            >
              <Lock className="w-3 h-3" />
              <span>CMS</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
