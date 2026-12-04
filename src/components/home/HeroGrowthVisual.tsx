"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ShoppingBag,
  Globe,
  Mail,
  TrendingUp,
  Target,
  ArrowRight,
} from "lucide-react";

const NODES = [
  {
    id: "strategy",
    label: "01 / Strategy",
    title: "Positioning & Conversion Funnel",
    icon: Target,
    accent: "#D5F36A",
  },
  {
    id: "storefront",
    label: "02 / Build",
    title: "Shopify & WordPress Architecture",
    icon: ShoppingBag,
    accent: "#E7A17B",
  },
  {
    id: "retention",
    label: "03 / Lifecycle",
    title: "Klaviyo Email Automation",
    icon: Mail,
    accent: "#D5F36A",
  },
  {
    id: "acquisition",
    label: "04 / Demand",
    title: "Meta, Google & Technical SEO",
    icon: TrendingUp,
    accent: "#FFFFFF",
  },
];

export function HeroGrowthVisual() {
  const prefersReduced = useReducedMotion();

  return (
    <div className="relative rounded-3xl border border-white/15 bg-white/[0.04] p-6 sm:p-8 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-white/15 pb-4 mb-6">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D5F36A]" />
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-white/80">
            Connected Growth System
          </span>
        </div>
        <span className="font-accent text-lg text-[#E7A17B]">
          Everything aligned
        </span>
      </div>

      {/* Central Flow Architecture */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {NODES.map((node, index) => {
          const Icon = node.icon;
          return (
            <motion.div
              key={node.id}
              initial={
                prefersReduced ? false : { opacity: 0, y: 16 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.5,
                delay: 0.15 + index * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={prefersReduced ? undefined : { y: -3 }}
              className="rounded-2xl border border-white/15 bg-[#000000]/80 p-4 hover:border-[#D5F36A]/70 transition-colors"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-white/60">
                  {node.label}
                </span>
                <span
                  className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center"
                  style={{ color: node.accent }}
                >
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <p className="font-display text-sm sm:text-base font-bold text-white leading-snug">
                {node.title}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Dual Audience Outcome Strip */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.48 }}
        className="mt-5 rounded-2xl border border-[#D5F36A]/40 bg-[#D5F36A]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#D5F36A] text-[#000000] flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#D5F36A]">
              Unified Outcomes
            </p>
            <p className="text-xs sm:text-sm text-white/85">
              Storefront conversion + qualified B2B pipeline
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D5F36A] shrink-0">
          <span>2 Dedicated Pathways</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </motion.div>
    </div>
  );
}
