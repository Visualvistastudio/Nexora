"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Play, Pause } from "lucide-react";
import { cn } from "@/lib/cn";
import type {
  StudioAdvancedProps,
  StudioTextAnimationType,
  StudioTextSegment,
} from "@/lib/studio/types";

function useReducedMotionFlag(): boolean {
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

export function ContainerEffectWrapper({
  childrenNodes,
  advanced,
  isEditor = false,
}: {
  childrenNodes: React.ReactNode[];
  advanced?: StudioAdvancedProps;
  isEditor?: boolean;
}) {
  const effect = advanced?.containerEffect || "none";
  const reduced = useReducedMotionFlag();
  const [editorPreviewPlaying, setEditorPreviewPlaying] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);

  const count = childrenNodes.length;
  const speedSec = Math.max(6, Math.min(120, Number(advanced?.effectSpeedSeconds ?? 26)));
  const gapPx = Math.max(8, Math.min(80, Number(advanced?.effectGapPx ?? 24)));
  const perView = Math.max(1, Math.min(4, Number(advanced?.effectItemsPerView ?? 3)));
  const maxSlide =
    effect === "carousel"
      ? Math.max(0, count - Math.min(perView, Math.max(count, 1)))
      : Math.max(0, count - 1);
  const autoPlay = Boolean(advanced?.effectAutoPlay);

  useEffect(() => {
    if (
      (effect !== "carousel" && effect !== "peek-slider") ||
      !autoPlay ||
      reduced ||
      count <= 1 ||
      (isEditor && !editorPreviewPlaying)
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev >= maxSlide ? 0 : prev + 1));
    }, Math.max(1500, speedSec * 200));
    return () => window.clearInterval(id);
  }, [effect, autoPlay, reduced, count, isEditor, editorPreviewPlaying, maxSlide, speedSec]);

  if (effect === "none" || count === 0) {
    return <>{childrenNodes}</>;
  }

  if (effect === "ticker") {
    const shouldAnimate = !reduced && (!isEditor || editorPreviewPlaying);
    const repeatMultiplier = count < 4 ? [0, 1, 2] : [0];
    const animName =
      advanced?.effectDirection === "right" ? "nx-ticker-right" : "nx-ticker-left";

    return (
      <div className="space-y-2.5 w-full overflow-hidden">
        {isEditor ? (
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-black/90 text-white text-[11px]">
            <span className="font-bold text-[#D5F36A]">
              Ticker Effect Enabled ({count} items · {speedSec}s)
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setEditorPreviewPlaying((v) => !v);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 hover:bg-[#D5F36A] hover:text-black font-bold cursor-pointer"
            >
              {editorPreviewPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{editorPreviewPlaying ? "Pause to Edit Children" : "Preview Ticker"}</span>
            </button>
          </div>
        ) : null}

        {isEditor && !editorPreviewPlaying ? (
          <div
            className="grid grid-cols-1 md:grid-cols-3"
            style={{ gap: `${gapPx}px` }}
          >
            {childrenNodes}
          </div>
        ) : (
          <div className="nx-container-ticker-wrapper w-full overflow-hidden py-1">
            <div
              className={cn(
                "nx-container-ticker-track flex items-stretch w-max",
                advanced?.effectPauseOnHover !== false && "nx-container-ticker-track-pauseable"
              )}
              style={{
                gap: `${gapPx}px`,
                animation: shouldAnimate ? `${animName} ${speedSec}s linear infinite` : undefined,
              }}
            >
              {/* Primary Track */}
              <div className="flex items-stretch shrink-0" style={{ gap: `${gapPx}px` }}>
                {repeatMultiplier.map((copy) =>
                  childrenNodes.map((child, idx) => (
                    <div
                      key={`t1-${copy}-${idx}`}
                      className="shrink-0 min-w-[240px] sm:min-w-[280px] max-w-[360px]"
                    >
                      {child}
                    </div>
                  ))
                )}
              </div>
              {/* Duplicate Track for seamless loop */}
              <div
                aria-hidden="true"
                className="flex items-stretch shrink-0 motion-reduce:hidden"
                style={{ gap: `${gapPx}px` }}
              >
                {repeatMultiplier.map((copy) =>
                  childrenNodes.map((child, idx) => (
                    <div
                      key={`t2-${copy}-${idx}`}
                      className="shrink-0 min-w-[240px] sm:min-w-[280px] max-w-[360px]"
                    >
                      {child}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Carousel or Peek Slider
  const showArrows = advanced?.effectShowArrows !== false;
  const showDots = advanced?.effectShowDots !== false;
  const effectivePerView =
    effect === "peek-slider" ? Math.min(perView, 3) : Math.min(perView, Math.max(count, 1));
  const basisNum =
    effect === "peek-slider"
      ? Math.max(40, 86 / effectivePerView)
      : 100 / effectivePerView;
  const basisPct = `${basisNum}%`;
  const activeIdx = Math.min(slideIdx, maxSlide);
  const slidePositions = Math.max(1, maxSlide + 1);

  return (
    <div className="w-full space-y-4">
      {isEditor ? (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-black/90 text-white text-[11px]">
          <span className="font-bold text-[#D5F36A]">
            {effect === "peek-slider" ? "Peek Slider" : "Carousel"} ({perView} per view)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSlideIdx((p) => (p <= 0 ? maxSlide : p - 1));
              }}
              className="p-1 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-[10px]">
              {activeIdx + 1}/{slidePositions}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSlideIdx((p) => (p >= maxSlide ? 0 : p + 1));
              }}
              className="p-1 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="relative overflow-hidden">
        <div
          className="flex items-stretch transition-transform duration-500 ease-out"
          style={{
            marginInline: `-${gapPx / 2}px`,
            transform: `translate3d(-${activeIdx * basisNum}%, 0, 0)`,
          }}
        >
          {childrenNodes.map((child, idx) => (
            <div
              key={`slide-${idx}`}
              className="shrink-0 min-w-0"
              style={{
                flexBasis: basisPct,
                maxWidth: basisPct,
                paddingInline: `${gapPx / 2}px`,
              }}
            >
              {child}
            </div>
          ))}
        </div>

        {showArrows && !isEditor && maxSlide > 0 ? (
          <div className="mt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              aria-label="Previous item"
              onClick={() => setSlideIdx((p) => (p <= 0 ? maxSlide : p - 1))}
              className="w-9 h-9 rounded-full border border-current/25 bg-white text-black flex items-center justify-center hover:bg-[#D5F36A] hover:border-black transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next item"
              onClick={() => setSlideIdx((p) => (p >= maxSlide ? 0 : p + 1))}
              className="w-9 h-9 rounded-full border border-current/25 bg-white text-black flex items-center justify-center hover:bg-[#D5F36A] hover:border-black transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : null}
      </div>

      {showDots && maxSlide > 0 ? (
        <div className="flex items-center justify-center gap-2 pt-1">
          {Array.from({ length: slidePositions }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Go to slide ${idx + 1}`}
              onClick={() => setSlideIdx(idx)}
              className={cn(
                "h-2 rounded-full transition-all cursor-pointer",
                idx === activeIdx ? "w-6 bg-[#D5F36A] ring-1 ring-black/30" : "w-2 bg-current/30"
              )}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

const SEGMENT_FONT_CLASS: Record<NonNullable<StudioTextSegment["fontFamily"]>, string> = {
  inherit: "",
  display: "font-display",
  sans: "font-sans",
  accent: "font-accent text-[1.15em]",
  mono: "font-mono tracking-tight",
};

export function RichAnimatedTextRenderer({
  plainText,
  segments,
  useRichSegments,
  animation = "none",
  rotateWordsRaw = "",
  durationMs = 700,
  isDarkContext = false,
}: {
  plainText: string;
  segments?: StudioTextSegment[];
  useRichSegments?: boolean;
  animation?: StudioTextAnimationType;
  rotateWordsRaw?: string;
  durationMs?: number;
  isDarkContext?: boolean;
}) {
  const reduced = useReducedMotionFlag();
  const rotateList = rotateWordsRaw
    .split(",")
    .map((w) => w.trim())
    .filter(Boolean);
  const [rotIdx, setRotIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(plainText.length);

  useEffect(() => {
    if (reduced || animation !== "word-rotate" || rotateList.length <= 1) return;
    const id = window.setInterval(() => {
      setRotIdx((p) => (p + 1) % rotateList.length);
    }, Math.max(1400, durationMs * 2.5));
    return () => window.clearInterval(id);
  }, [reduced, animation, rotateList.length, durationMs]);

  useEffect(() => {
    if (reduced || animation !== "typewriter") return;
    let i = 0;
    const total = plainText.length;
    if (total === 0) return;
    const stepMs = Math.max(18, Math.floor(Math.max(durationMs, 600) / Math.max(total, 1)));
    const id = window.setInterval(() => {
      i += 1;
      setTypedLen(i);
      if (i >= total) window.clearInterval(id);
    }, stepMs);
    return () => window.clearInterval(id);
  }, [reduced, animation, plainText, durationMs]);

  const renderAnimatedWordOrSegment = (text: string, idx: number, seg?: StudioTextSegment) => {
    const activeAnim = !reduced ? animation : "none";
    const fontCls = seg?.fontFamily ? SEGMENT_FONT_CLASS[seg.fontFamily] || "" : "";
    const styleObj: React.CSSProperties = {
      ...(seg?.color ? { color: seg.color } : {}),
      ...(seg?.highlightBg
        ? {
            backgroundColor: seg.highlightBg,
            padding: "0.05em 0.3em",
            borderRadius: "0.3em",
          }
        : {}),
      ...(activeAnim === "gradient-sweep" && (seg?.animate !== false)
        ? {
            backgroundImage: isDarkContext
              ? "linear-gradient(90deg, #FFFFFF, #D5F36A, #E7A17B, #FFFFFF)"
              : "linear-gradient(90deg, #000000, #3F6212, #E7A17B, #000000)",
            backgroundSize: "240% auto",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            animation: `nx-gradient-sweep ${Math.max(2200, durationMs * 4)}ms linear infinite`,
          }
        : {}),
      ...(activeAnim === "highlight-draw" && seg?.animate !== false
        ? {
            boxShadow: `inset 0 -0.35em 0 ${seg?.highlightBg || "#D5F36A"}`,
          }
        : {}),
    };

    const classStr = cn(
      fontCls,
      seg?.bold && "font-extrabold",
      seg?.italic && "italic",
      seg?.underline && "underline decoration-2 underline-offset-4",
      activeAnim === "word-rotate" && seg?.animate && "inline-block transition-all duration-300",
      activeAnim === "letter-wave" && (seg?.animate !== false) && "inline-block"
    );

    if (activeAnim === "word-rotate" && rotateList.length > 0 && seg?.animate) {
      return (
        <span key={idx} className={classStr} style={styleObj}>
          {rotateList[rotIdx % rotateList.length]}
        </span>
      );
    }

    if (activeAnim === "fade-up-words" && (!useRichSegments || seg?.animate !== false)) {
      const words = text.split(/(\s+)/);
      return (
        <span key={idx} className={classStr} style={styleObj}>
          {words.map((w, wIdx) =>
            /^\s+$/.test(w) ? (
              w
            ) : (
              <span
                key={wIdx}
                style={{
                  display: "inline-block",
                  animation: `nx-fade-up-word ${Math.max(450, durationMs)}ms cubic-bezier(0.22, 1, 0.36, 1) ${Math.min(wIdx * 45, 700)}ms both`,
                }}
              >
                {w}
              </span>
            )
          )}
        </span>
      );
    }

    if (activeAnim === "blur-reveal" && (!useRichSegments || seg?.animate !== false)) {
      return (
        <span
          key={idx}
          className={classStr}
          style={{
            ...styleObj,
            display: "inline-block",
            animation: `nx-blur-reveal ${Math.max(500, durationMs)}ms ease-out both`,
          }}
        >
          {text}
        </span>
      );
    }

    if (activeAnim === "letter-wave" && (!useRichSegments || seg?.animate)) {
      return (
        <span key={idx} className={classStr} style={styleObj}>
          {Array.from(text).map((ch, cIdx) => (
            <span
              key={cIdx}
              style={{
                display: "inline-block",
                animation: `nx-letter-wave ${Math.max(1200, durationMs * 2)}ms ease-in-out ${cIdx * 55}ms infinite`,
              }}
            >
              {ch === " " ? "\u00A0" : ch}
            </span>
          ))}
        </span>
      );
    }

    return (
      <span key={idx} className={classStr} style={styleObj}>
        {text}
      </span>
    );
  };

  if (useRichSegments && Array.isArray(segments) && segments.length > 0) {
    return <>{segments.map((seg, idx) => renderAnimatedWordOrSegment(seg.text, idx, seg))}</>;
  }

  if (animation === "typewriter" && !reduced) {
    return (
      <span>
        {plainText.slice(0, typedLen)}
        <span className="inline-block w-[2px] h-[0.95em] bg-current ml-0.5 animate-pulse align-middle" />
      </span>
    );
  }

  if (animation === "word-rotate" && rotateList.length > 0 && !reduced) {
    return (
      <>
        <span>{plainText} </span>
        <span className="font-accent text-[#D5F36A] bg-black px-2.5 py-0.5 rounded-lg inline-block">
          {rotateList[rotIdx % rotateList.length]}
        </span>
      </>
    );
  }

  if (animation !== "none" && !reduced) {
    return <>{renderAnimatedWordOrSegment(plainText, 0)}</>;
  }

  return <>{plainText}</>;
}
