"use client";

import React, { memo } from "react";
import { motion, type Variants } from "motion/react";
import {
  Shield,
  Zap,
  PieChart,
  Target,
  MessageSquareText,
  TrendingUp,
  Wallet,
  Upload,
  Tag,
  BarChart3,
  Quote,
  Star,
} from "lucide-react";
import type {
  FeatureItem,
  LandingIconName,
  TestimonialItem,
} from "./landing-data";

export const EASE = [0.22, 1, 0.36, 1] as const;

const ICON_MAP: Record<LandingIconName, React.ComponentType<{ className?: string }>> = {
  Zap,
  PieChart,
  Shield,
  Target,
  Wallet,
  MessageSquareText,
  BarChart3,
  Upload,
  Tag,
  TrendingUp,
};

export const FeatureIcon = memo(function FeatureIcon({
  iconName,
  className,
}: {
  iconName: LandingIconName;
  className?: string;
}) {
  const Icon = ICON_MAP[iconName];
  return <Icon className={className} />;
});

export const FeatureCard = memo(function FeatureCard({
  feature,
  index,
  variants,
}: {
  feature: FeatureItem;
  index: number;
  variants: Variants;
}) {
  return (
    <motion.article
      className="group relative overflow-hidden rounded-2xl border border-border/50 bg-card/40 backdrop-blur-xl p-6 shadow-sm transition-colors duration-300 hover:shadow-xl hover:shadow-primary/10 hover:border-primary/20 focus-within:ring-2 focus-within:ring-primary/50"
      variants={variants}
      transition={{ duration: 0.7, ease: EASE }}
      whileHover={{
        y: -6,
        transition: { type: "spring", stiffness: 400, damping: 20 },
      }}
      custom={index}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <div className="relative z-10 flex flex-col gap-4">
        <motion.div
          className="inline-flex rounded-xl bg-background/80 p-3 border border-border/40 w-fit"
          whileHover={{ scale: 1.12, rotate: 5 }}
          transition={{ type: "spring", stiffness: 350, damping: 15 }}
        >
          <FeatureIcon
            iconName={feature.iconName}
            className="size-5 text-primary"
          />
        </motion.div>
        <div className="flex flex-col gap-1.5">
          <h3 className="text-base font-semibold text-card-foreground">
            {feature.title}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {feature.description}
          </p>
        </div>
      </div>
    </motion.article>
  );
});

export const ExtendedFeatureCard = memo(function ExtendedFeatureCard({
  feature,
  variants,
}: {
  feature: FeatureItem;
  variants: Variants;
}) {
  return (
    <motion.article
      className="group relative overflow-hidden rounded-2xl border border-border/50 bg-card/40 backdrop-blur-xl p-8 transition-colors duration-300 hover:shadow-xl hover:shadow-primary/10 hover:border-primary/20 focus-within:ring-2 focus-within:ring-primary/50"
      variants={variants}
      transition={{ duration: 0.7, ease: EASE }}
      whileHover={{
        y: -4,
        transition: { type: "spring", stiffness: 400, damping: 20 },
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <div className="relative z-10 flex items-start gap-5">
        <div className="flex-shrink-0 rounded-xl bg-gradient-to-br from-primary/10 to-chart-3/10 p-3.5 border border-border/40 text-primary">
          <FeatureIcon iconName={feature.iconName} className="size-6" />
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="text-lg font-semibold text-card-foreground">
            {feature.title}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {feature.description}
          </p>
        </div>
      </div>
    </motion.article>
  );
});

export const TestimonialCard = memo(function TestimonialCard({
  testimonial,
  variants,
}: {
  testimonial: TestimonialItem;
  variants: Variants;
}) {
  return (
    <motion.article
      className="relative overflow-hidden rounded-2xl border border-border/50 bg-card/40 backdrop-blur-xl p-8"
      variants={variants}
      transition={{ duration: 0.7, ease: EASE }}
    >
      <Quote className="absolute top-6 right-6 size-8 text-primary/10" />
      <div className="relative z-10 flex flex-col gap-4">
        <div className="flex gap-1">
          {Array.from({ length: testimonial.rating }).map((_, i) => (
            <Star
              key={i}
              className="size-4 fill-primary text-primary"
              aria-hidden="true"
            />
          ))}
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          &ldquo;{testimonial.content}&rdquo;
        </p>
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold text-foreground">
            {testimonial.name}
          </span>
          <span className="text-xs text-muted-foreground">
            {testimonial.role}
          </span>
        </div>
      </div>
    </motion.article>
  );
});

export const AnimatedBackground = memo(function AnimatedBackground({
  shouldReduceMotion,
}: {
  shouldReduceMotion: boolean;
}) {
  if (shouldReduceMotion) return null;

  return (
    <>
      <motion.div
        className="absolute top-0 -left-20 w-96 h-96 bg-primary/20 rounded-full mix-blend-screen filter blur-[100px] pointer-events-none"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{
          opacity: 0.7,
          scale: [1, 1.1, 0.95, 1],
          x: [0, 30, -20, 0],
          y: [0, -25, 15, 0],
        }}
        transition={{
          opacity: { duration: 1.5, ease: EASE },
          scale: { duration: 20, repeat: Infinity, ease: "easeInOut" },
          x: { duration: 20, repeat: Infinity, ease: "easeInOut" },
          y: { duration: 20, repeat: Infinity, ease: "easeInOut" },
        }}
        aria-hidden="true"
      />
      <motion.div
        className="absolute top-40 -right-20 w-96 h-96 bg-chart-3/20 rounded-full mix-blend-screen filter blur-[100px] pointer-events-none"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{
          opacity: 0.7,
          scale: [1, 0.95, 1.08, 1],
          x: [0, -25, 20, 0],
          y: [0, 20, -15, 0],
        }}
        transition={{
          opacity: { duration: 1.8, ease: EASE, delay: 0.2 },
          scale: { duration: 25, repeat: Infinity, ease: "easeInOut" },
          x: { duration: 25, repeat: Infinity, ease: "easeInOut" },
          y: { duration: 25, repeat: Infinity, ease: "easeInOut" },
        }}
        aria-hidden="true"
      />
      <motion.div
        className="absolute -bottom-32 left-1/3 w-96 h-96 bg-secondary/30 rounded-full mix-blend-screen filter blur-[100px] pointer-events-none"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{
          opacity: 0.7,
          scale: [1, 1.05, 0.97, 1],
          x: [0, 20, -15, 0],
          y: [0, -20, 10, 0],
        }}
        transition={{
          opacity: { duration: 2, ease: EASE, delay: 0.4 },
          scale: { duration: 18, repeat: Infinity, ease: "easeInOut" },
          x: { duration: 18, repeat: Infinity, ease: "easeInOut" },
          y: { duration: 18, repeat: Infinity, ease: "easeInOut" },
        }}
        aria-hidden="true"
      />
    </>
  );
});
