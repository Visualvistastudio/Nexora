"use client";

const CONSENT_KEY = "nexora_cookie_consent";
const SESSION_KEY = "nexora_session_id";

export type ConsentPreference = "all" | "essential" | null;

export function getCookieConsent(): ConsentPreference {
  if (typeof window === "undefined") return null;
  const val = window.localStorage.getItem(CONSENT_KEY);
  if (val === "all" || val === "essential") return val;
  return null;
}

export function setCookieConsent(pref: "all" | "essential") {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CONSENT_KEY, pref);
}

function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let id = window.sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = Math.random().toString(36).slice(2, 12);
    window.sessionStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export interface TrackEventOptions {
  eventName: string;
  path?: string;
  audience?: string;
  label?: string;
  metadata?: Record<string, unknown>;
}

export function trackEvent({
  eventName,
  path,
  audience = "",
  label = "",
  metadata = {},
}: TrackEventOptions) {
  if (typeof window === "undefined") return;

  const currentPath = path || window.location.pathname;
  const consent = getCookieConsent();

  // Forward to GA4 if configured and non-essential consent granted
  const win = window as unknown as {
    gtag?: (...args: unknown[]) => void;
  };
  if (consent === "all" && typeof win.gtag === "function") {
    win.gtag("event", eventName, {
      page_path: currentPath,
      audience,
      event_label: label,
      ...metadata,
    });
  }

  // Send privacy-conscious first-party event to CMS telemetry API
  // Note: Strictly anonymous session id; respects essential-only preference by skipping non-essential interaction events
  const essentialEvents = new Set([
    "form_started",
    "form_step_completed",
    "form_validation_error",
    "form_submitted",
    "form_completed",
    "lead_magnet_download",
  ]);
  if (consent === "essential" && !essentialEvents.has(eventName)) {
    return;
  }

  const payload = JSON.stringify({
    eventName,
    path: currentPath,
    audience,
    label,
    metadata,
    sessionId: consent === "all" ? getSessionId() : "",
  });

  if (navigator.sendBeacon) {
    const blob = new Blob([payload], { type: "application/json" });
    navigator.sendBeacon("/api/analytics", blob);
  } else {
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => undefined);
  }
}
