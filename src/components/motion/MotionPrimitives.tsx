"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  MotionConfig,
  motion,
  useInView,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import { cn } from "@/lib/cn";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
  duration?: number;
}

export function ScrollReveal({
  children,
  className,
  delay = 0,
  yOffset = 24,
  duration = 0.6,
}: ScrollRevealProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration, delay, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.09,
    },
  },
};

export function StaggerGroup({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.05 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 22 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.55,
      ease: EASE_OUT,
    },
  },
};

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div variants={staggerItemVariants} className={className}>
      {children}
    </motion.div>
  );
}

export function HeadingReveal({
  children,
  className,
  delay = 0,
  immediate = false,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (immediate) {
    return (
      <div className="overflow-hidden">
        <motion.div
          initial={{ y: "28%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          transition={{ duration: 0.65, delay, ease: EASE_OUT }}
          className={className}
        >
          {children}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden">
      <motion.div
        initial={{ y: "28%", opacity: 0 }}
        whileInView={{ y: "0%", opacity: 1 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.65, delay, ease: EASE_OUT }}
        className={className}
      >
        {children}
      </motion.div>
    </div>
  );
}

export function ImageReveal({
  children,
  className,
  delay = 0.05,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ clipPath: "inset(6% 0% 0% 0%)", opacity: 0, scale: 1.03 }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.72, delay, ease: EASE_OUT }}
      className={cn("overflow-hidden", className)}
    >
      {children}
    </motion.div>
  );
}

interface InteractiveBorderProps {
  children: React.ReactNode;
  className?: string;
  surface?: "light" | "ivory" | "aubergine";
  highlightColor?: "lime" | "coral" | "aubergine";
}

export function InteractiveBorder({
  children,
  className,
  surface = "light",
  highlightColor = "lime",
}: InteractiveBorderProps) {
  const prefersReduced = useReducedMotion();

  const surfaceStyles = {
    light:
      "bg-white border border-[#252525]/15 text-[#252525] hover:border-[#000000]",
    ivory:
      "bg-[#F7F5EF] border border-[#252525]/15 text-[#252525] hover:border-[#000000]",
    aubergine:
      "bg-[#000000] border border-white/15 text-white hover:border-[#D5F36A]",
  }[surface];

  const accentHover =
    highlightColor === "coral" && surface === "aubergine"
      ? "hover:border-[#E7A17B]"
      : highlightColor === "lime" && surface !== "aubergine"
      ? "hover:shadow-[0_0_0_1px_#000000]"
      : "";

  return (
    <motion.div
      whileHover={prefersReduced ? undefined : { y: -4 }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
      className={cn(
        "rounded-2xl transition-colors duration-300",
        surfaceStyles,
        accentHover,
        className
      )}
    >
      {children}
    </motion.div>
  );
}

export function CardHover({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      whileHover={prefersReduced ? undefined : { y: -3 }}
      transition={{ duration: 0.22, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedButton({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.span
      whileHover={prefersReduced ? undefined : { y: -1 }}
      whileTap={prefersReduced ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.18, ease: EASE_OUT }}
      className={cn("inline-flex", className)}
    >
      {children}
    </motion.span>
  );
}

export function PageTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0.92, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SectionEntrance({
  children,
  className,
  surface = "white",
  id,
}: {
  children: React.ReactNode;
  className?: string;
  surface?: "white" | "ivory" | "aubergine";
  id?: string;
}) {
  const bg = {
    white: "bg-white text-[#252525] surface-light",
    ivory: "bg-[#F7F5EF] text-[#252525] surface-ivory",
    aubergine: "bg-[#000000] text-white",
  }[surface];

  return (
    <section id={id} className={cn("py-20 md:py-28", bg, className)}>
      {children}
    </section>
  );
}

export interface ProcessStepItem {
  step: string;
  title: string;
  description: string;
}

export function ProcessTimeline({
  steps,
  surface = "white",
}: {
  steps: ProcessStepItem[];
  surface?: "white" | "ivory" | "aubergine";
}) {
  const isDark = surface === "aubergine";
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className={cn(
          "hidden lg:block absolute top-8 left-0 right-0 h-px",
          isDark ? "bg-white/15" : "bg-[#252525]/15"
        )}
      />
      <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {steps.map((item) => (
          <StaggerItem key={item.step}>
            <div
              className={cn(
                "relative h-full rounded-2xl border p-6 transition-colors duration-300",
                isDark
                  ? "bg-white/[0.03] border-white/15 hover:border-[#D5F36A]"
                  : "bg-white border-[#252525]/15 hover:border-[#000000]"
              )}
            >
              <div className="flex items-center justify-between mb-6">
                <span
                  className={cn(
                    "inline-flex items-center justify-center w-10 h-10 rounded-full font-display text-sm font-bold border",
                    isDark
                      ? "bg-[#000000] border-[#D5F36A] text-[#D5F36A]"
                      : "bg-[#000000] border-[#000000] text-[#D5F36A]"
                  )}
                >
                  {item.step}
                </span>
                <span
                  className={cn(
                    "font-accent text-lg",
                    isDark ? "text-[#E7A17B]" : "text-[#000000]/70"
                  )}
                >
                  Stage {item.step}
                </span>
              </div>
              <h3 className="font-display text-xl font-bold mb-3">
                {item.title}
              </h3>
              <p
                className={cn(
                  "text-sm leading-relaxed",
                  isDark ? "text-white/75" : "text-[#252525]/75"
                )}
              >
                {item.description}
              </p>
            </div>
          </StaggerItem>
        ))}
      </StaggerGroup>
    </div>
  );
}

export function AnimatedMetric({
  value,
  unit,
}: {
  value: string;
  unit?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const prefersReduced = useReducedMotion();

  const match = value.trim().match(/^([^0-9.-]*)([0-9]+(?:\.[0-9]+)?)(.*)$/);
  const prefix = match?.[1] ?? "";
  const numericStr = match?.[2] ?? "";
  const suffix = match?.[3] ?? "";
  const numericTarget = numericStr ? parseFloat(numericStr) : null;
  const decimals = numericStr.includes(".") ? numericStr.split(".")[1].length : 0;

  const [displayNum, setDisplayNum] = useState<number>(numericTarget ?? 0);

  useEffect(() => {
    if (!inView || numericTarget === null || prefersReduced) {
      return;
    }

    let frame = 0;
    const totalFrames = 36;

    const tick = () => {
      frame += 1;
      const progress = 1 - Math.pow(1 - frame / totalFrames, 3);
      const next = numericTarget * progress;
      setDisplayNum(Number(next.toFixed(decimals)));
      if (frame < totalFrames) {
        requestAnimationFrame(tick);
      } else {
        setDisplayNum(numericTarget);
      }
    };

    const raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, numericTarget, prefersReduced, decimals]);

  const formatted =
    numericTarget !== null
      ? `${prefix}${prefersReduced ? numericTarget : displayNum}${suffix}`
      : value;

  return (
    <span ref={ref} className="inline-flex items-baseline gap-1.5">
      <span>{formatted}</span>
      {unit ? <span className="text-lg font-medium opacity-80">{unit}</span> : null}
    </span>
  );
}
