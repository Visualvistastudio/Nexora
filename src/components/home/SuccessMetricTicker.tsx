"use client";

import React from "react";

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
                  <span className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#000000] whitespace-nowrap">
                    {item.number}
                  </span>
                  <div className="leading-tight">
                    <p className="font-display text-sm sm:text-base font-bold text-[#000000] whitespace-nowrap">
                      {item.label}
                    </p>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#252525]/60 whitespace-nowrap mt-0.5">
                      {item.context}
                    </p>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rotate-45 bg-[#D5F36A] border border-[#000000] shrink-0"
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
                  <span className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#000000] whitespace-nowrap">
                    {item.number}
                  </span>
                  <div className="leading-tight">
                    <p className="font-display text-sm sm:text-base font-bold text-[#000000] whitespace-nowrap">
                      {item.label}
                    </p>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#252525]/60 whitespace-nowrap mt-0.5">
                      {item.context}
                    </p>
                  </div>
                </div>
                <span className="w-2.5 h-2.5 rotate-45 bg-[#D5F36A] border border-[#000000] shrink-0" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
