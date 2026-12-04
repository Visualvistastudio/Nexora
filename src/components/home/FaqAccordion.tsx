"use client";

import React, { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/cn";

export interface FaqAccordionItem {
  id?: string;
  question: string;
  answer: string;
  category?: string;
}

export function FaqAccordion({
  items,
  surface = "ivory",
}: {
  items: FaqAccordionItem[];
  surface?: "white" | "ivory" | "aubergine";
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const prefersReduced = useReducedMotion();
  const isDark = surface === "aubergine";

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.id || item.question}
            className={cn(
              "rounded-2xl border transition-colors",
              isDark
                ? isOpen
                  ? "border-[#D5F36A] bg-white/[0.05]"
                  : "border-white/15 bg-white/[0.02] hover:border-white/35"
                : isOpen
                ? "border-[#000000] bg-white"
                : "border-[#252525]/15 bg-white/80 hover:border-[#000000]/50"
            )}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="w-full flex items-center justify-between gap-4 text-left px-6 py-5 cursor-pointer"
            >
              <div>
                {item.category ? (
                  <span
                    className={cn(
                      "block text-[11px] font-bold uppercase tracking-[0.14em] mb-1",
                      isDark ? "text-[#E7A17B]" : "text-[#000000]/60"
                    )}
                  >
                    {item.category}
                  </span>
                ) : null}
                <span
                  className={cn(
                    "font-display text-base sm:text-lg font-bold",
                    isDark ? "text-white" : "text-[#000000]"
                  )}
                >
                  {item.question}
                </span>
              </div>
              <span
                className={cn(
                  "w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-colors",
                  isDark
                    ? isOpen
                      ? "bg-[#D5F36A] border-[#D5F36A] text-[#000000]"
                      : "border-white/25 text-white"
                    : isOpen
                    ? "bg-[#000000] border-[#000000] text-[#D5F36A]"
                    : "border-[#252525]/25 text-[#252525]"
                )}
              >
                {isOpen ? (
                  <Minus className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
              </span>
            </button>

            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  initial={
                    prefersReduced
                      ? { opacity: 1 }
                      : { height: 0, opacity: 0 }
                  }
                  animate={{ height: "auto", opacity: 1 }}
                  exit={
                    prefersReduced
                      ? { opacity: 0 }
                      : { height: 0, opacity: 0 }
                  }
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div
                    className={cn(
                      "px-6 pb-5 pt-1 text-sm sm:text-base leading-relaxed",
                      isDark ? "text-white/80" : "text-[#252525]/80"
                    )}
                  >
                    {item.answer}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
