"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import type { StudioDocument } from "@/lib/studio/types";
import type { RegisteredRuntimeWidget } from "@/lib/plugins-sdk/types";
import { StudioPageRenderer } from "@/components/pages/StudioPageRenderer";

interface GlobalRuntimeProps {
  tokens: {
    colors: Record<string, string>;
    typography: Record<string, unknown>;
    buttons: Record<string, unknown>;
    radii: Record<string, unknown>;
    spacing: Record<string, unknown>;
    customCss?: string;
    customJs?: string;
  };
  pluginRuntime: {
    registeredWidgets: RegisteredRuntimeWidget[];
    frontendCssBlocks: string[];
    frontendJsBlocks: string[];
    activePluginSlugs: string[];
  };
  popups: Array<{
    id: string;
    name: string;
    slug: string;
    pageCss?: string;
    document: StudioDocument | null;
    trigger: {
      type: "delay" | "scroll" | "exit-intent" | "click";
      delaySeconds?: number;
      scrollPercent?: number;
      clickSelector?: string;
      showOncePerSession?: boolean;
    };
  }>;
}

function buildDesignVariablesCss(tokens: GlobalRuntimeProps["tokens"]): string {
  const vars: string[] = [];
  for (const [k, v] of Object.entries(tokens.colors || {})) {
    const kebab = k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
    if (v) vars.push(`--nx-${kebab}: ${v};`);
  }
  if (tokens.buttons?.borderRadiusPx !== undefined) {
    vars.push(`--nx-btn-radius: ${Number(tokens.buttons.borderRadiusPx)}px;`);
  }
  if (tokens.radii?.cardRadiusPx !== undefined) {
    vars.push(`--nx-card-radius: ${Number(tokens.radii.cardRadiusPx)}px;`);
  }
  if (tokens.spacing?.containerMaxWidthPx !== undefined) {
    vars.push(`--nx-container-max: ${Number(tokens.spacing.containerMaxWidthPx)}px;`);
  }
  return `:root {\n  ${vars.join("\n  ")}\n}`;
}

export function GlobalRuntimeInjector({
  tokens,
  pluginRuntime,
  popups,
}: GlobalRuntimeProps) {
  const pathname = usePathname() || "/";
  const isAdminRoute = pathname.startsWith("/admin");

  const [activePopup, setActivePopup] = useState<GlobalRuntimeProps["popups"][number] | null>(null);

  const combinedCss = [
    buildDesignVariablesCss(tokens),
    ...(pluginRuntime.frontendCssBlocks || []),
    tokens.customCss || "",
  ]
    .filter(Boolean)
    .join("\n");

  // Execute global & active plugin JS cleanly ONLY on public routes
  useEffect(() => {
    if (isAdminRoute) return;

    const scripts = [
      ...(pluginRuntime.frontendJsBlocks || []),
      tokens.customJs || "",
    ].filter((s) => s.trim().length > 0);

    for (const code of scripts) {
      try {
        const fn = new Function(code);
        fn();
      } catch (err) {
        console.warn("[Studio Runtime JS Error]:", err);
      }
    }
  }, [isAdminRoute, pathname, pluginRuntime.frontendJsBlocks, tokens.customJs]);

  // Wire Popup triggers cleanly on public routes
  useEffect(() => {
    if (isAdminRoute || popups.length === 0) return;

    const openPopupOnce = (p: GlobalRuntimeProps["popups"][number]) => {
      try {
        if (p.trigger.showOncePerSession !== false) {
          const key = `nx_popup_shown_${p.slug}`;
          if (window.sessionStorage.getItem(key)) return;
          window.sessionStorage.setItem(key, "1");
        }
      } catch {
        // ignore storage errors
      }
      setActivePopup(p);
    };

    const timers: number[] = [];
    for (const p of popups) {
      if (p.trigger.type === "delay") {
        const ms = Math.max(0, Number(p.trigger.delaySeconds ?? 5) * 1000);
        timers.push(window.setTimeout(() => openPopupOnce(p), ms));
      }
    }

    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      if (docH <= 0) return;
      const pct = (window.scrollY / docH) * 100;
      for (const p of popups) {
        if (p.trigger.type === "scroll" && pct >= Number(p.trigger.scrollPercent ?? 50)) {
          openPopupOnce(p);
        }
      }
    };

    const onMouseLeave = (e: MouseEvent) => {
      if (e.clientY > 12) return;
      for (const p of popups) {
        if (p.trigger.type === "exit-intent") {
          openPopupOnce(p);
        }
      }
    };

    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target) return;
      for (const p of popups) {
        if (p.trigger.type === "click" && p.trigger.clickSelector) {
          try {
            if (target.closest(p.trigger.clickSelector)) {
              setActivePopup(p);
            }
          } catch {
            // ignore invalid selector
          }
        }
      }
    };

    const onCustomEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ slug?: string }>).detail;
      const match = detail?.slug
        ? popups.find((p) => p.slug === detail.slug)
        : popups[0];
      if (match) setActivePopup(match);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("click", onDocClick);
    window.addEventListener("nexora:open-popup", onCustomEvent);

    return () => {
      for (const t of timers) window.clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("click", onDocClick);
      window.removeEventListener("nexora:open-popup", onCustomEvent);
    };
  }, [isAdminRoute, pathname, popups]);

  useEffect(() => {
    if (!activePopup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActivePopup(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePopup]);

  return (
    <>
      {!isAdminRoute && combinedCss ? <style id="nx-global-runtime-css">{combinedCss}</style> : null}

      {!isAdminRoute && activePopup && activePopup.document ? (
        <div
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm p-4 flex items-center justify-center overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={activePopup.name}
          onClick={() => setActivePopup(null)}
        >
          <div
            className="relative w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActivePopup(null)}
              aria-label="Close popup"
              className="absolute top-3 right-3 z-20 p-2 rounded-full bg-white text-black shadow hover:bg-[#D5F36A] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <StudioPageRenderer
              document={
                activePopup.pageCss
                  ? {
                      ...activePopup.document,
                      pageSettings: {
                        ...(activePopup.document.pageSettings || {}),
                        pageCss: activePopup.pageCss,
                      },
                    }
                  : activePopup.document
              }
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
