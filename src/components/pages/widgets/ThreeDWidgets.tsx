"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/cn";

const DynamicThreeObjectViewer = dynamic(
  () => import("./LazyThreeViewers").then((m) => m.ThreeObjectViewerCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="h-[320px] rounded-2xl bg-[#111216] text-[#D5F36A] flex items-center justify-center text-xs font-mono">
        Loading Interactive 3D Viewer...
      </div>
    ),
  }
);

const DynamicThreeScene = dynamic(
  () => import("./LazyThreeViewers").then((m) => m.ThreeSceneCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="h-[380px] rounded-3xl bg-[#0B0C10] text-[#D5F36A] flex items-center justify-center text-xs font-mono">
        Initializing 3D Scene...
      </div>
    ),
  }
);

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)
  );
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);
  return reduced;
}

export function ThreeDScrollExperienceWidget({
  content,
  isEditor = false,
}: {
  content: Record<string, unknown>;
  isEditor?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [progress, setProgress] = useState(0.35);

  const badge = String(content.badge || "3D Scroll Experience");
  const headline = String(content.headline || "Depth That Responds To Every Scroll");
  const subtitle = String(
    content.subtitle ||
      "GPU-accelerated perspective transforms bound smoothly to viewport scroll progress with graceful reduced-motion fallback."
  );
  const maxRotateDeg = Number(content.maxRotateDeg ?? 18);
  const depthPx = Number(content.depthPx ?? 65);
  const stickyMode = content.stickyMode !== false;
  const imageUrl = String(content.imageUrl || "");

  useEffect(() => {
    if (reduced || isEditor) return;
    let raf = 0;
    const updateProgress = () => {
      raf = 0;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const total = Math.max(rect.height + vh, 1);
      const raw = (vh - rect.top) / total;
      setProgress(Math.max(0, Math.min(1, raw)));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateProgress);
    };
    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [reduced, isEditor]);

  const tiltX = reduced ? 0 : (0.5 - progress) * maxRotateDeg;
  const tiltY = reduced ? 0 : (progress - 0.5) * maxRotateDeg * 1.15;
  const zOffset = reduced ? 0 : Math.sin(progress * Math.PI) * depthPx;

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative w-full rounded-3xl bg-[#000000] text-white p-6 md:p-10 overflow-hidden",
        stickyMode && !isEditor ? "min-h-[480px]" : "min-h-[380px]"
      )}
      style={{ perspective: "1200px" }}
    >
      <div
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#D5F36A]/20 blur-3xl transition-transform duration-150"
        style={{
          transform: reduced ? undefined : `translate3d(0, ${(progress - 0.5) * 40}px, 0)`,
        }}
      />

      <div
        className="relative mx-auto max-w-4xl rounded-2xl border border-white/15 bg-gradient-to-br from-[#16181F] to-[#08090C] p-6 md:p-10 shadow-2xl transition-transform duration-150 ease-out"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) translateZ(${zOffset.toFixed(1)}px)`,
        }}
      >
        <span className="inline-flex px-3 py-1 rounded-full bg-[#D5F36A] text-black text-[11px] font-bold uppercase tracking-wider">
          {badge}
        </span>
        <h3 className="font-display text-2xl md:text-4xl font-bold mt-4">{headline}</h3>
        <p className="text-sm text-white/75 mt-3 max-w-2xl leading-relaxed">{subtitle}</p>
        {imageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={imageUrl}
            alt={headline}
            className="mt-5 w-full max-h-60 object-cover rounded-xl border border-white/10"
          />
        ) : null}

        {isEditor ? (
          <div className="mt-6 pt-4 border-t border-white/10 flex items-center gap-3 text-xs">
            <span className="text-white/60">Preview Scroll Scrub:</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-44 accent-[#D5F36A]"
            />
            <span className="font-mono text-[#D5F36A]">{Math.round(progress * 100)}%</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function ThreeDCardWidget({ content }: { content: Record<string, unknown> }) {
  const reduced = useReducedMotion();
  const [rot, setRot] = useState({ x: 0, y: 0, gx: 50, gy: 50 });

  const eyebrow = String(content.eyebrow || "Interactive 3D Card");
  const title = String(content.title || "Spatial Depth Showcase");
  const body = String(
    content.body || "Move your cursor over this card to experience layered Z-axis parallax."
  );
  const badge = String(content.badge || "3D Tilt");
  const maxTilt = Number(content.maxTiltDeg ?? 14);
  const bg = String(content.bgColor || "#000000");
  const fg = String(content.textColor || "#FFFFFF");
  const accent = String(content.accentColor || "#D5F36A");

  return (
    <div style={{ perspective: "1000px" }}>
      <div
        onPointerMove={(e) => {
          if (reduced) return;
          const r = e.currentTarget.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          setRot({
            x: (0.5 - py) * maxTilt * 2,
            y: (px - 0.5) * maxTilt * 2,
            gx: px * 100,
            gy: py * 100,
          });
        }}
        onPointerLeave={() => setRot({ x: 0, y: 0, gx: 50, gy: 50 })}
        className="relative rounded-3xl p-7 border border-white/15 shadow-xl transition-transform duration-200 ease-out overflow-hidden"
        style={{
          backgroundColor: bg,
          color: fg,
          transformStyle: "preserve-3d",
          transform: reduced
            ? undefined
            : `rotateX(${rot.x.toFixed(2)}deg) rotateY(${rot.y.toFixed(2)}deg)`,
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            background: `radial-gradient(circle at ${rot.gx}% ${rot.gy}%, ${accent}55, transparent 60%)`,
          }}
        />
        <div className="relative flex items-center justify-between" style={{ transform: "translateZ(26px)" }}>
          <span className="text-xs font-bold uppercase tracking-wider opacity-75">{eyebrow}</span>
          <span
            className="px-2.5 py-0.5 rounded-full text-[11px] font-bold text-black"
            style={{ backgroundColor: accent }}
          >
            {badge}
          </span>
        </div>
        <h3
          className="relative font-display text-2xl font-bold mt-4"
          style={{ transform: "translateZ(40px)" }}
        >
          {title}
        </h3>
        <p
          className="relative text-sm opacity-80 mt-2.5 leading-relaxed"
          style={{ transform: "translateZ(22px)" }}
        >
          {body}
        </p>
      </div>
    </div>
  );
}

export function ThreeDCarouselWidget({ content }: { content: Record<string, unknown> }) {
  const reduced = useReducedMotion();
  const rawItems = Array.isArray(content.items)
    ? (content.items as Array<{ title?: string; tag?: string; summary?: string }>)
    : [
        { title: "Spatial Commerce", tag: "01", summary: "Interactive product depth showcase." },
        { title: "Immersive Storytelling", tag: "02", summary: "Smooth viewport-linked choreography." },
        { title: "Modular Motion", tag: "03", summary: "GPU composited 3D ring slider." },
      ];
  const [active, setActive] = useState(0);
  const count = Math.max(rawItems.length, 1);

  useEffect(() => {
    if (reduced || content.autoRotate === false || count <= 1) return;
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % count);
    }, 4500);
    return () => window.clearInterval(id);
  }, [reduced, content.autoRotate, count]);

  return (
    <div className="rounded-3xl bg-[#F7F5EF] border border-black/15 p-6 md:p-8">
      <div className="flex items-center justify-between mb-5">
        <p className="text-xs font-bold uppercase tracking-wider text-black/70">
          3D Showcase Carousel
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActive((prev) => (prev - 1 + count) % count)}
            className="p-2 rounded-full bg-white border border-black/15 hover:bg-black hover:text-[#D5F36A] transition-colors cursor-pointer"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActive((prev) => (prev + 1) % count)}
            className="p-2 rounded-full bg-white border border-black/15 hover:bg-black hover:text-[#D5F36A] transition-colors cursor-pointer"
            aria-label="Next slide"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
        style={{ perspective: "1100px" }}
      >
        {rawItems.map((item, idx) => {
          const isCurrent = idx === active % count;
          const rel = idx - (active % count);
          const rotateY = reduced ? 0 : Math.max(-20, Math.min(20, rel * -14));
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setActive(idx)}
              className={cn(
                "text-left rounded-2xl p-5 border transition-all duration-300 cursor-pointer",
                isCurrent
                  ? "bg-black text-white border-black shadow-xl"
                  : "bg-white text-black border-black/15 opacity-80 hover:opacity-100"
              )}
              style={{
                transform: `rotateY(${rotateY}deg) scale(${isCurrent ? 1.02 : 0.96})`,
              }}
            >
              <span
                className={cn(
                  "inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase",
                  isCurrent ? "bg-[#D5F36A] text-black" : "bg-[#F7F5EF] text-black"
                )}
              >
                {item.tag || `0${idx + 1}`}
              </span>
              <h4 className="font-display text-lg font-bold mt-3">{item.title || `Item ${idx + 1}`}</h4>
              <p className={cn("text-xs mt-1.5", isCurrent ? "text-white/75" : "text-[#252525]/70")}>
                {item.summary || ""}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ThreeDObjectViewerWidget({ content }: { content: Record<string, unknown> }) {
  return (
    <div className="space-y-3">
      <DynamicThreeObjectViewer
        modelUrl={String(content.modelUrl || "")}
        shapePreset={
          (content.shapePreset as "icosahedron" | "torus" | "torusKnot" | "cube") ||
          "torusKnot"
        }
        color={String(content.color || "#D5F36A")}
        autoRotate={content.autoRotate !== false}
        heightPx={Number(content.heightPx ?? 360)}
        allowZoom={content.allowZoom !== false}
        wireframe={Boolean(content.wireframe)}
        fallbackImageUrl={String(content.fallbackImageUrl || "")}
      />
      {content.caption ? (
        <p className="text-xs text-[#252525]/70 text-center">{String(content.caption)}</p>
      ) : null}
    </div>
  );
}

export function ThreeDTextWidget({ content }: { content: Record<string, unknown> }) {
  const reduced = useReducedMotion();
  const [tilt, setTilt] = useState({ x: 8, y: -10 });
  const text = String(content.text || "NEXT-GEN 3D STUDIO");
  const color = String(content.color || "#000000");
  const depthColor = String(content.depthColor || "#D5F36A");
  const depth = Math.min(Math.max(Number(content.extrudeDepth ?? 6), 1), 14);
  const shadowLayers = Array.from({ length: depth }, (_, i) => {
    const px = i + 1;
    return `${px}px ${px}px 0 ${depthColor}`;
  }).join(", ");

  return (
    <div
      className="py-6 text-center select-none"
      style={{ perspective: "900px" }}
      onPointerMove={(e) => {
        if (reduced) return;
        const r = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientY - r.top) / r.height - 0.5) * -18;
        const y = ((e.clientX - r.left) / r.width - 0.5) * 22;
        setTilt({ x, y });
      }}
      onPointerLeave={() => setTilt({ x: 8, y: -10 })}
    >
      <div
        className="inline-block font-display text-4xl md:text-6xl font-black tracking-tight transition-transform duration-200"
        style={{
          color,
          textShadow: shadowLayers,
          transform: reduced ? undefined : `rotateX(${tilt.x.toFixed(1)}deg) rotateY(${tilt.y.toFixed(1)}deg)`,
        }}
      >
        {text}
      </div>
    </div>
  );
}

export function ThreeDGalleryWidget({ content }: { content: Record<string, unknown> }) {
  const items = Array.isArray(content.items)
    ? (content.items as Array<{ title?: string; subtitle?: string; imageUrl?: string }>)
    : [
        { title: "Perspective Tile 01", subtitle: "Hover to elevate Z-plane" },
        { title: "Perspective Tile 02", subtitle: "Hardware-accelerated gallery" },
        { title: "Perspective Tile 03", subtitle: "Interactive lightbox ready" },
      ];
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5" style={{ perspective: "1200px" }}>
        {items.map((item, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setPreviewIdx(idx)}
            className="group text-left rounded-2xl border border-black/15 bg-white p-4 shadow-sm hover:shadow-2xl transition-all duration-300 cursor-pointer"
            style={{ transformStyle: "preserve-3d" }}
          >
            <div className="h-44 rounded-xl bg-gradient-to-br from-[#000000] to-[#252525] overflow-hidden flex items-center justify-center group-hover:[transform:translateZ(20px)] transition-transform duration-300">
              {item.imageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={item.imageUrl}
                  alt={item.title || "3D Gallery item"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-mono text-xs text-[#D5F36A]">Z-DEPTH TILE 0{idx + 1}</span>
              )}
            </div>
            <h4 className="font-display font-bold text-black mt-3">
              {item.title || `Item ${idx + 1}`}
            </h4>
            <p className="text-xs text-[#252525]/70 mt-1">{item.subtitle || ""}</p>
          </button>
        ))}
      </div>

      {previewIdx !== null && items[previewIdx] ? (
        <div
          className="fixed inset-0 z-50 bg-black/75 p-4 flex items-center justify-center"
          onClick={() => setPreviewIdx(null)}
        >
          <div
            className="max-w-lg w-full rounded-2xl bg-white p-6 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-display text-lg font-bold text-black">
                {items[previewIdx].title}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewIdx(null)}
                className="p-1.5 rounded-full hover:bg-black/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {items[previewIdx].imageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={items[previewIdx].imageUrl}
                alt={items[previewIdx].title || ""}
                className="w-full max-h-80 object-cover rounded-xl"
              />
            ) : null}
            <p className="text-sm text-[#252525]/80">{items[previewIdx].subtitle}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ThreeDSceneWidget({ content }: { content: Record<string, unknown> }) {
  const headline = String(content.headline || "Ambient 3D Hero Space");
  const subtitle = String(
    content.subtitle || "Interactive particle & geometric WebGL canvas layered behind typography."
  );
  const ctaLabel = String(content.ctaLabel || "Explore Platform");
  const ctaHref = String(content.ctaHref || "#contact");

  return (
    <div className="relative rounded-3xl overflow-hidden">
      <DynamicThreeScene
        scenePreset={
          (content.scenePreset as "orbital-rings" | "particle-field" | "glass-cubes") ||
          "orbital-rings"
        }
        primaryColor={String(content.primaryColor || "#0B0C10")}
        accentColor={String(content.accentColor || "#D5F36A")}
        speed={Number(content.speed ?? 1)}
        heightPx={Number(content.heightPx ?? 400)}
      />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-start justify-end p-8 md:p-10 bg-gradient-to-t from-black/75 via-black/20 to-transparent text-white">
        <h3 className="font-display text-2xl md:text-4xl font-bold">{headline}</h3>
        <p className="text-sm text-white/80 mt-2 max-w-xl">{subtitle}</p>
        {ctaLabel ? (
          <a
            href={ctaHref}
            className="pointer-events-auto mt-4 inline-flex px-5 py-2.5 rounded-full bg-[#D5F36A] text-black text-xs font-bold hover:bg-white transition-colors"
          >
            {ctaLabel}
          </a>
        ) : null}
      </div>
    </div>
  );
}
