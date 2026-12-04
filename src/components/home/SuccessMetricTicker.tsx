"use client";

import React from "react";
import Link from "next/link";
import { ArrowDownRight, ShieldCheck } from "lucide-react";

export interface TickerMetricInput {
  id: string;
  name: string;
  value: string;
  unit: string;
  measurementPeriod: string;
}

interface TickerItem {
  id: string;
  number: string;
  label: string;
  context: string;
  isBenchmark: boolean;
}

const TARGET_BENCHMARK_ITEMS: TickerItem[] = [
  {
    id: "bm-1",
    number: "2–3×",
    label: "Target Conversion Readiness",
    context: "Target Benchmark · Storefront & Funnel CRO",
    isBenchmark: true,
  },
  {
    id: "bm-2",
    number: "5 FLOWS",
    label: "Automated Klaviyo Lifecycle",
    context: "Target Benchmark · Welcome to Win-Back",
    isBenchmark: true,
  },
  {
    id: "bm-3",
    number: "< 2.5s",
    label: "Target Mobile Load Speed",
    context: "Target Benchmark · Core Web Vitals Standard",
    isBenchmark: true,
  },
  {
    id: "bm-4",
    number: "30%+",
    label: "Target Email Revenue Share",
    context: "Target Benchmark · DTC Retention Architecture",
    isBenchmark: true,
  },
  {
    id: "bm-5",
    number: "100%",
    label: "Configurable Growth Scope",
    context: "Target Benchmark · Built Around Priorities",
    isBenchmark: true,
  },
  {
    id: "bm-6",
    number: "24/7",
    label: "Automated Cart & Lead Capture",
    context: "Target Benchmark · Connected Acquisition Systems",
    isBenchmark: true,
  },
];

export function SuccessMetricTicker({
  metrics,
}: {
  metrics: TickerMetricInput[];
}) {
  const hasVerifiedMetrics = metrics.length > 0;

  const items: TickerItem[] = hasVerifiedMetrics
    ? metrics.map((m) => ({
        id: m.id,
        number: `${m.value}${m.unit ? ` ${m.unit}` : ""}`,
        label: m.name,
        context: `Verified Metric · ${m.measurementPeriod}`,
        isBenchmark: false,
      }))
    : TARGET_BENCHMARK_ITEMS;

  // Duplicate list when scrolling continuously; keep at least 6 items per half so track stays wide
  const singleTrack =
    items.length < 4 ? [...items, ...items, ...items] : items;

  return (
    <section
      aria-label={
        hasVerifiedMetrics
          ? "Verified Success Metrics Ticker"
          : "Success Metric Target Benchmarks Ticker"
      }
      className="bg-white text-[#252525] border-b border-[#252525]/15 overflow-hidden"
    >
      {/* Top Status Strip */}
      <div className="border-b border-[#252525]/10 bg-[#F7F5EF]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5">
            <span
              className={
                hasVerifiedMetrics
                  ? "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D5F36A] text-[#24132F] font-bold uppercase tracking-[0.12em] text-[10px]"
                  : "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#24132F] text-[#D5F36A] font-bold uppercase tracking-[0.12em] text-[10px]"
              }
            >
              <ShieldCheck className="w-3 h-3" />
              <span>
                {hasVerifiedMetrics ? "Verified Metrics" : "Target Benchmarks"}
              </span>
            </span>
            <span className="font-semibold text-[#252525]/75">
              {hasVerifiedMetrics
                ? "Verified client outcomes backed by documented baselines"
                : "Studio engineering benchmarks — verified client metrics publish from /admin"}
            </span>
          </div>

          <Link
            href="#success-metrics"
            className="inline-flex items-center gap-1 font-bold text-[#24132F] hover:underline"
          >
            <span>Measurement Policy</span>
            <ArrowDownRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Continuous Bold Ticker */}
      <div className="nexora-marquee-wrapper py-6 sm:py-7">
        <div className="nexora-marquee-track items-center">
          {/* Primary Accessible Track */}
          <div className="flex items-center">
            {singleTrack.map((item, idx) => (
              <div
                key={`primary-${item.id}-${idx}`}
                className="flex items-center shrink-0"
              >
                <div className="px-6 sm:px-9 flex items-center gap-4">
                  <span className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#24132F] whitespace-nowrap">
                    {item.number}
                  </span>
                  <div className="leading-tight">
                    <p className="font-display text-sm sm:text-base font-bold text-[#24132F] whitespace-nowrap">
                      {item.label}
                    </p>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#252525]/60 whitespace-nowrap mt-0.5">
                      {item.context}
                    </p>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rotate-45 bg-[#D5F36A] border border-[#24132F] shrink-0"
                />
              </div>
            ))}
          </div>

          {/* Seamless Duplicate Track for Infinite Loop */}
          <div
            aria-hidden="true"
            className="flex items-center motion-reduce:hidden"
          >
            {singleTrack.map((item, idx) => (
              <div
                key={`dup-${item.id}-${idx}`}
                className="flex items-center shrink-0"
              >
                <div className="px-6 sm:px-9 flex items-center gap-4">
                  <span className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#24132F] whitespace-nowrap">
                    {item.number}
                  </span>
                  <div className="leading-tight">
                    <p className="font-display text-sm sm:text-base font-bold text-[#24132F] whitespace-nowrap">
                      {item.label}
                    </p>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#252525]/60 whitespace-nowrap mt-0.5">
                      {item.context}
                    </p>
                  </div>
                </div>
                <span className="w-2.5 h-2.5 rotate-45 bg-[#D5F36A] border border-[#24132F] shrink-0" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
