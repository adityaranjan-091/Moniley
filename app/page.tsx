"use client";

import Link from "next/link";
import Image from "next/image";
import React from "react";
import { ArrowRight, Shield, Zap, PieChart } from "lucide-react";
import { motion } from "motion/react";

/* ─── Animation Variants ──────────────────────────────────────── */
const ease = [0.22, 1, 0.36, 1] as const; // expo-out

const fadeUp = {
  hidden: { opacity: 0, y: 30, filter: "blur(6px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)" },
};

const fadeUpSimple = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 },
};

const heroStagger = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.14,
      delayChildren: 0.2,
    },
  },
};

const ctaStagger = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.55,
    },
  },
};

const featureStagger = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.1,
    },
  },
};

/* ─── Landing Page ─────────────────────────────────────────────── */
export default function Home() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background selection:bg-primary/30">
      {/* ── Animated Background Orbs ───────────────────────── */}
      <motion.div
        className="absolute top-0 -left-20 w-96 h-96 bg-primary/20 rounded-full mix-blend-screen filter blur-[100px]"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{
          opacity: 0.7,
          scale: [1, 1.1, 0.95, 1],
          x: [0, 30, -20, 0],
          y: [0, -25, 15, 0],
        }}
        transition={{
          opacity: { duration: 1.5, ease },
          scale: { duration: 20, repeat: Infinity, ease: "easeInOut" },
          x: { duration: 20, repeat: Infinity, ease: "easeInOut" },
          y: { duration: 20, repeat: Infinity, ease: "easeInOut" },
        }}
      />
      <motion.div
        className="absolute top-40 -right-20 w-96 h-96 bg-chart-3/20 rounded-full mix-blend-screen filter blur-[100px]"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{
          opacity: 0.7,
          scale: [1, 0.95, 1.08, 1],
          x: [0, -25, 20, 0],
          y: [0, 20, -15, 0],
        }}
        transition={{
          opacity: { duration: 1.8, ease, delay: 0.2 },
          scale: { duration: 25, repeat: Infinity, ease: "easeInOut" },
          x: { duration: 25, repeat: Infinity, ease: "easeInOut" },
          y: { duration: 25, repeat: Infinity, ease: "easeInOut" },
        }}
      />
      <motion.div
        className="absolute -bottom-32 left-1/3 w-96 h-96 bg-secondary/30 rounded-full mix-blend-screen filter blur-[100px]"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{
          opacity: 0.7,
          scale: [1, 1.05, 0.97, 1],
          x: [0, 20, -15, 0],
          y: [0, -20, 10, 0],
        }}
        transition={{
          opacity: { duration: 2, ease, delay: 0.4 },
          scale: { duration: 18, repeat: Infinity, ease: "easeInOut" },
          x: { duration: 18, repeat: Infinity, ease: "easeInOut" },
          y: { duration: 18, repeat: Infinity, ease: "easeInOut" },
        }}
      />

      <div className="relative z-10 flex flex-col min-h-screen max-w-7xl mx-auto w-full px-6">
        {/* ── Header ───────────────────────────────────────── */}
        <motion.header
          className="flex items-center justify-between py-6"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease }}
        >
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt="Moniley"
              width={36}
              height={36}
              className="w-9 h-9 object-contain"
            />
            <span className="text-lg font-bold tracking-tight text-foreground">
              Moniley
            </span>
          </div>
        </motion.header>

        {/* ── Hero ──────────────────────────────────────────── */}
        <main className="flex-grow flex flex-col items-center justify-center text-center py-24 gap-8">
          {/* Headline + Subtitle */}
          <motion.div
            className="flex flex-col items-center gap-6 max-w-3xl"
            initial="hidden"
            animate="visible"
            variants={heroStagger}
          >
            <motion.h1
              className="text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-foreground leading-[1.08]"
              variants={fadeUp}
              transition={{ duration: 0.9, ease }}
            >
              Master your money{" "}
              <br className="hidden sm:block" />
              with{" "}
              <motion.span
                className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-chart-3"
                initial={{ backgroundSize: "200% 100%", backgroundPosition: "100% 0" }}
                animate={{ backgroundPosition: "0% 0" }}
                transition={{ duration: 1.6, ease, delay: 0.6 }}
              >
                Moniley
              </motion.span>
            </motion.h1>

            <motion.p
              className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed"
              variants={fadeUp}
              transition={{ duration: 0.8, ease }}
            >
              The intelligent financial dashboard that helps you track expenses,
              analyze spending habits, and grow your wealth seamlessly.
            </motion.p>
          </motion.div>

          {/* CTA Buttons */}
          <motion.div
            className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto"
            initial="hidden"
            animate="visible"
            variants={ctaStagger}
          >
            <motion.div
              variants={fadeUpSimple}
              transition={{ duration: 0.6, ease }}
            >
              <Link
                href="/signup"
                className="group flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:scale-105 active:scale-95"
              >
                Start for free
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </motion.div>
            <motion.div
              variants={fadeUpSimple}
              transition={{ duration: 0.6, ease }}
            >
              <Link
                href="/login"
                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-secondary/50 backdrop-blur-md border border-border px-7 py-3.5 text-sm font-semibold text-secondary-foreground transition-all hover:bg-secondary/80 hover:scale-105 active:scale-95"
              >
                Log in
              </Link>
            </motion.div>
          </motion.div>

          {/* Divider */}
          <motion.div
            className="w-px h-12 bg-border/50 mt-4 origin-top"
            initial={{ opacity: 0, scaleY: 0 }}
            animate={{ opacity: 1, scaleY: 1 }}
            transition={{ duration: 0.6, delay: 0.8, ease }}
          />

          {/* Features Grid */}
          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-5xl text-left mt-2"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            variants={featureStagger}
          >
            <FeatureCard
              icon={<Zap className="size-5 text-chart-2" />}
              title="Lightning Fast"
              description="Instantly view your financial data with a dashboard that loads in milliseconds, keeping you focused on what matters."
            />
            <FeatureCard
              icon={<PieChart className="size-5 text-primary" />}
              title="Smart Analytics"
              description="Visual breakdowns of your expenses help you understand exactly where your money goes with interactive charts."
            />
            <FeatureCard
              icon={<Shield className="size-5 text-chart-4" />}
              title="Bank-grade Security"
              description="Your financial data is encrypted and securely stored. We prioritize your privacy and never share your information."
            />
          </motion.div>
        </main>
      </div>
    </div>
  );
}

/* ─── Feature Card ─────────────────────────────────────────────── */
function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <motion.div
      className="group relative overflow-hidden rounded-2xl border border-border/50 bg-card/40 backdrop-blur-xl p-6 shadow-sm transition-colors duration-300 hover:shadow-xl hover:shadow-primary/10 hover:border-primary/20"
      variants={fadeUpSimple}
      transition={{ duration: 0.7, ease }}
      whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 20 } }}
    >
      {/* Hover gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      <div className="relative z-10 flex flex-col gap-4">
        <motion.div
          className="inline-flex rounded-xl bg-background/80 p-3 border border-border/40 w-fit"
          whileHover={{ scale: 1.12, rotate: 5 }}
          transition={{ type: "spring", stiffness: 350, damping: 15 }}
        >
          {icon}
        </motion.div>
        <div className="flex flex-col gap-1.5">
          <h3 className="text-base font-semibold text-card-foreground">
            {title}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>
        </div>
      </div>
    </motion.div>
  );
}