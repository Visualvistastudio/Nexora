"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Search, Sparkles, Star, Check } from "lucide-react";
import { cn } from "@/lib/cn";

export function AccordionWidget({ content }: { content: Record<string, unknown> }) {
  const items = Array.isArray(content.items)
    ? (content.items as Array<{ title?: string; body?: string }>)
    : [
        { title: "What is included in Studio Builder?", body: "Full visual editing, flexbox containers, 3D animations, and extensible plugins." },
        { title: "Can we install custom plugins?", body: "Yes — upload validated Studio ZIP packages or browse the Marketplace." },
      ];
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-2.5">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={idx}
            className="rounded-2xl border border-black/15 bg-white overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="w-full px-5 py-4 flex items-center justify-between text-left font-display font-bold text-black hover:bg-[#F7F5EF]/60 cursor-pointer"
            >
              <span>{item.title || `Accordion Item ${idx + 1}`}</span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 transition-transform duration-200",
                  isOpen ? "rotate-180" : ""
                )}
              />
            </button>
            {isOpen ? (
              <div className="px-5 pb-4 text-sm text-[#252525]/80 leading-relaxed">
                {item.body || ""}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function TabsWidget({ content }: { content: Record<string, unknown> }) {
  const items = Array.isArray(content.items)
    ? (content.items as Array<{ label?: string; content?: string }>)
    : [
        { label: "Overview", content: "Visual architecture designed for conversion speed." },
        { label: "Specs", content: "Full responsive breakpoints and custom CSS/JS isolation." },
        { label: "Delivery", content: "Edge cached HTML with zero-bloat interactive modules." },
      ];
  const [active, setActive] = useState(0);

  return (
    <div className="rounded-2xl border border-black/15 bg-white p-5 space-y-4">
      <div className="flex flex-wrap gap-2 border-b border-black/10 pb-3">
        {items.map((item, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setActive(idx)}
            className={cn(
              "px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer",
              active === idx
                ? "bg-black text-[#D5F36A]"
                : "bg-[#F7F5EF] text-[#252525] hover:bg-black/10"
            )}
          >
            {item.label || `Tab ${idx + 1}`}
          </button>
        ))}
      </div>
      <div className="text-sm text-[#252525]/85 leading-relaxed">
        {items[active]?.content || ""}
      </div>
    </div>
  );
}

export function ProgressBarWidget({ content }: { content: Record<string, unknown> }) {
  const label = String(content.label || "Core Web Vitals Score");
  const pct = Math.min(Math.max(Number(content.percentage ?? 96), 0), 100);
  const barColor = String(content.barColor || "#D5F36A");

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="text-black">{label}</span>
        <span className="font-mono text-black">{pct}%</span>
      </div>
      <div className="w-full h-3 rounded-full bg-black/10 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  );
}

export function CounterWidget({ content }: { content: Record<string, unknown> }) {
  const target = Number(content.targetValue ?? 120);
  const prefix = String(content.prefix || "");
  const suffix = String(content.suffix || "+");
  const label = String(content.label || "Launches Delivered");
  const [val, setVal] = useState(target);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq?.matches) {
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    let ran = false;
    const obs = new IntersectionObserver((entries) => {
      if (ran || !entries[0]?.isIntersecting) return;
      ran = true;
      const start = performance.now();
      const duration = Math.max(Number(content.durationMs ?? 900), 200);
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        setVal(Math.round(target * p));
        if (p < 1) window.requestAnimationFrame(tick);
      };
      window.requestAnimationFrame(tick);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [target, content.durationMs]);

  return (
    <div ref={ref} className="rounded-2xl border border-black/15 bg-white p-6 text-center">
      <div className="font-display text-4xl font-black text-black">
        {prefix}
        {val.toLocaleString()}
        {suffix}
      </div>
      <p className="text-xs font-bold uppercase tracking-wider text-[#252525]/70 mt-2">
        {label}
      </p>
    </div>
  );
}

export function RatingWidget({ content }: { content: Record<string, unknown> }) {
  const rating = Math.min(Math.max(Number(content.rating ?? 5), 0), 5);
  const label = String(content.label || "5.0 Verified Client Rating");
  return (
    <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white border border-black/15">
      <div className="flex items-center gap-0.5 text-amber-500">
        {Array.from({ length: 5 }, (_, i) => (
          <Star
            key={i}
            className={cn("w-4 h-4", i < Math.round(rating) ? "fill-amber-400" : "opacity-30")}
          />
        ))}
      </div>
      <span className="text-xs font-bold text-black">{label}</span>
    </div>
  );
}

export function PricingTableWidget({ content }: { content: Record<string, unknown> }) {
  const tierName = String(content.tierName || "Growth Retainer");
  const price = String(content.price || "$4,500");
  const period = String(content.period || "/ month");
  const badge = String(content.badge || "Popular");
  const highlighted = content.highlighted !== false;
  const features = Array.isArray(content.features)
    ? (content.features as string[])
    : ["Custom Next.js Architecture", "Studio Visual CMS", "SEO & Speed Audits", "Priority Support"];
  const ctaLabel = String(content.ctaLabel || "Start Project");
  const ctaHref = String(content.ctaHref || "#contact");

  return (
    <div
      className={cn(
        "rounded-3xl p-7 border space-y-5",
        highlighted ? "bg-black text-white border-black" : "bg-white text-black border-black/15"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-display text-xl font-bold">{tierName}</h4>
        {badge ? (
          <span className="px-2.5 py-0.5 rounded-full bg-[#D5F36A] text-black text-[10px] font-bold uppercase">
            {badge}
          </span>
        ) : null}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="font-display text-4xl font-black">{price}</span>
        <span className="text-xs opacity-70">{period}</span>
      </div>
      <ul className="space-y-2 text-xs">
        {features.map((feat, i) => (
          <li key={i} className="flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-[#D5F36A] shrink-0" />
            <span>{feat}</span>
          </li>
        ))}
      </ul>
      <a
        href={ctaHref}
        className={cn(
          "block w-full text-center py-3 rounded-full text-xs font-bold transition-colors",
          highlighted
            ? "bg-[#D5F36A] text-black hover:bg-white"
            : "bg-black text-[#D5F36A] hover:bg-[#252525]"
        )}
      >
        {ctaLabel}
      </a>
    </div>
  );
}

export function CountdownWidget({ content }: { content: Record<string, unknown> }) {
  const heading = String(content.heading || "Limited Launch Window");
  const targetIso = String(content.targetIso || "");
  const [parts, setParts] = useState({ d: 12, h: 8, m: 45, s: 30 });

  useEffect(() => {
    const compute = () => {
      const targetMs = targetIso
        ? Date.parse(targetIso)
        : Date.now() + 12 * 86400 * 1000;
      const diff = Math.max(0, (Number.isFinite(targetMs) ? targetMs : Date.now()) - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setParts({ d, h, m, s });
    };
    compute();
    const id = window.setInterval(compute, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  return (
    <div className="rounded-2xl bg-black text-white p-6 text-center space-y-3">
      <p className="text-xs font-bold uppercase tracking-wider text-[#D5F36A]">{heading}</p>
      <div className="flex items-center justify-center gap-3">
        {[
          { k: "Days", v: parts.d },
          { k: "Hours", v: parts.h },
          { k: "Mins", v: parts.m },
          { k: "Secs", v: parts.s },
        ].map((item) => (
          <div
            key={item.k}
            className="min-w-[64px] px-3 py-2 rounded-xl bg-white/10 border border-white/15"
          >
            <div className="font-mono text-2xl font-black text-white">
              {String(item.v).padStart(2, "0")}
            </div>
            <div className="text-[10px] uppercase text-white/60">{item.k}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BreadcrumbsWidget({ content }: { content: Record<string, unknown> }) {
  const currentLabel = String(content.currentLabel || "Current Page");
  const separator = String(content.separator || "/");
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-[#252525]/70 flex items-center gap-2">
      <Link href="/" className="font-semibold text-black hover:underline">
        Home
      </Link>
      <span>{separator}</span>
      <span className="font-bold text-black">{currentLabel}</span>
    </nav>
  );
}

export function SearchBarWidget({ content }: { content: Record<string, unknown> }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const placeholder = String(content.placeholder || "Search services, work, insights...");
  const targetPath = String(content.targetPath || "/insights");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!q.trim()) return;
        router.push(`${targetPath}?q=${encodeURIComponent(q.trim())}`);
      }}
      className="flex items-center gap-2 rounded-full border border-black/20 bg-white p-1.5 pl-4"
    >
      <Search className="w-4 h-4 text-[#252525]/60 shrink-0" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        className="flex-1 text-sm bg-transparent outline-none"
      />
      <button
        type="submit"
        className="px-4 py-2 rounded-full bg-black text-[#D5F36A] text-xs font-bold cursor-pointer"
      >
        Search
      </button>
    </form>
  );
}

export function MarqueeWidget({ content }: { content: Record<string, unknown> }) {
  const items = Array.isArray(content.items)
    ? (content.items as string[])
    : ["NEXT.JS", "STUDIO BUILDER", "3D WEBGL", "CUSTOM PLUGINS", "SEO FIRST"];
  return (
    <div className="w-full overflow-hidden rounded-2xl bg-black text-[#D5F36A] py-3 px-4">
      <div className="flex items-center gap-6 whitespace-nowrap animate-pulse">
        {items.concat(items).map((item, idx) => (
          <span key={idx} className="inline-flex items-center gap-2 text-xs font-black tracking-widest uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{item}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function PopupTriggerWidget({
  content,
  isEditor = false,
}: {
  content: Record<string, unknown>;
  isEditor?: boolean;
}) {
  const label = String(content.label || "Open Special Offer Popup");
  const popupSlug = String(content.popupSlug || "");
  const [editorHint, setEditorHint] = useState(false);

  return (
    <div className="inline-flex flex-col items-start gap-1.5">
      <button
        type="button"
        onClick={() => {
          if (isEditor) {
            setEditorHint(true);
            window.setTimeout(() => setEditorHint(false), 2500);
            return;
          }
          window.dispatchEvent(
            new CustomEvent("nexora:open-popup", { detail: { slug: popupSlug } })
          );
        }}
        className="px-6 py-3 rounded-full bg-black text-[#D5F36A] text-xs font-bold hover:bg-[#252525] transition-colors cursor-pointer"
      >
        {label}
      </button>
      {editorHint ? (
        <span className="text-[11px] font-semibold text-emerald-700">
          Trigger targets popup &ldquo;{popupSlug || "first published"}&rdquo; on live site.
        </span>
      ) : null}
    </div>
  );
}
