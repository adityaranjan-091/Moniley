"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Menu,
  Sparkles,
  X,
} from "lucide-react";
import {
  EXTENDED_FEATURES,
  FEATURES,
  NAV_LINKS,
  STEPS,
  TESTIMONIALS,
} from "@/components/landing/landing-data";
import {
  AnimatedBackground,
  EASE,
  ExtendedFeatureCard,
  FeatureCard,
  TestimonialCard,
} from "@/components/landing/LandingSections";

const createFadeUp = (shouldReduceMotion: boolean): Variants => ({
  hidden: shouldReduceMotion
    ? { opacity: 0 }
    : { opacity: 0, y: 30, filter: "blur(6px)" },
  visible: shouldReduceMotion
    ? { opacity: 1 }
    : { opacity: 1, y: 0, filter: "blur(0px)" },
});

const createFadeUpSimple = (shouldReduceMotion: boolean): Variants => ({
  hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 24 },
  visible: shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 },
});

const createStagger = (
  delayChildren = 0.15,
  staggerChildren = 0.08,
): Variants => ({
  hidden: {},
  visible: {
    transition: { staggerChildren, delayChildren },
  },
});

export default function Home() {
  const shouldReduceMotion = useReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const fadeUp = createFadeUp(!!shouldReduceMotion);
  const fadeUpSimple = createFadeUpSimple(!!shouldReduceMotion);
  const heroStagger = createStagger(0.2, 0.14);
  const ctaStagger = createStagger(0.55, 0.1);
  const featureStagger = createStagger(0.1, 0.12);

  const handleScroll = useCallback(() => {
    setScrolled(window.scrollY > 20);
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const scrollToSection = useCallback((href: string) => {
    setMobileMenuOpen(false);
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  const currentYear = new Date().getFullYear();

  return (
    <div className="relative min-h-screen overflow-hidden bg-background selection:bg-primary/30">
      <AnimatedBackground shouldReduceMotion={!!shouldReduceMotion} />

      <div className="relative z-10 flex flex-col max-w-7xl mx-auto w-full px-6">
        <motion.header
          className={`sticky top-0 z-50 flex items-center justify-between py-4 px-4 -mx-4 mt-2 rounded-2xl transition-all duration-300 ${
            scrolled
              ? "bg-background/80 backdrop-blur-xl border border-border/50 shadow-sm"
              : "bg-transparent"
          }`}
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          <Link
            href="/"
            className="flex items-center gap-2.5"
            aria-label="Moniley Home"
          >
            <Image
              src="/logo.png"
              alt="Moniley"
              width={36}
              height={36}
              className="w-9 h-9 object-contain"
              priority
            />
            <span className="text-lg font-bold tracking-tight text-foreground">
              Moniley
            </span>
          </Link>

          <nav
            className="hidden md:flex items-center gap-6"
            role="navigation"
            aria-label="Main navigation"
          >
            {NAV_LINKS.map((link) => (
              <button
                key={link.href}
                onClick={() => scrollToSection(link.href)}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-3 py-2"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="text-sm font-semibold bg-primary text-primary-foreground px-4 py-2 rounded-full hover:scale-105 active:scale-95 transition-all"
            >
              Get started
            </Link>
          </div>

          <button
            className="md:hidden p-2 rounded-lg hover:bg-accent transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="size-5" />
            ) : (
              <Menu className="size-5" />
            )}
          </button>
        </motion.header>

        {mobileMenuOpen && (
          <motion.div
            className="fixed inset-0 z-40 bg-background/95 backdrop-blur-xl md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <nav
              className="flex flex-col items-center justify-center h-full gap-8"
              role="navigation"
              aria-label="Mobile navigation"
            >
              {NAV_LINKS.map((link) => (
                <button
                  key={link.href}
                  onClick={() => scrollToSection(link.href)}
                  className="text-2xl font-medium text-foreground hover:text-primary transition-colors"
                >
                  {link.label}
                </button>
              ))}
              <div className="flex flex-col items-center gap-4 mt-4">
                <Link
                  href="/login"
                  className="text-lg font-medium text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="text-lg font-semibold bg-primary text-primary-foreground px-8 py-3 rounded-full"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Get started
                </Link>
              </div>
            </nav>
          </motion.div>
        )}

        <main>
          <section
            className="flex flex-col items-center justify-center text-center pt-20 pb-16 gap-8"
            aria-label="Hero"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 backdrop-blur-md px-4 py-1.5 text-xs font-medium text-primary">
                <Sparkles className="size-3.5" aria-hidden="true" />
                AI-powered financial intelligence
              </span>
            </motion.div>

            <motion.div
              className="flex flex-col items-center gap-6 max-w-3xl"
              initial="hidden"
              animate="visible"
              variants={heroStagger}
            >
              <motion.h1
                className="text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-foreground leading-[1.08]"
                variants={fadeUp}
                transition={{ duration: 0.9, ease: EASE }}
              >
                Master your money <br className="hidden sm:block" />
                with{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-chart-3">
                  Moniley
                </span>
              </motion.h1>

              <motion.p
                className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed"
                variants={fadeUp}
                transition={{ duration: 0.8, ease: EASE }}
              >
                The intelligent financial dashboard that helps you track
                expenses, analyze spending habits, and grow your wealth
                seamlessly.
              </motion.p>
            </motion.div>

            <motion.div
              className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto"
              initial="hidden"
              animate="visible"
              variants={ctaStagger}
            >
              <motion.div
                variants={fadeUpSimple}
                transition={{ duration: 0.6, ease: EASE }}
              >
                <Link
                  href="/signup"
                  className="group flex w-full sm:w-auto min-w-[160px] items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2 focus:ring-offset-background"
                >
                  Start for free
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </motion.div>
              <motion.div
                variants={fadeUpSimple}
                transition={{ duration: 0.6, ease: EASE }}
              >
                <Link
                  href="/login"
                  className="flex w-full sm:w-auto min-w-[160px] items-center justify-center gap-2 rounded-full bg-secondary/50 backdrop-blur-md border border-border px-7 py-3.5 text-sm font-semibold text-secondary-foreground transition-all hover:bg-secondary/80 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2 focus:ring-offset-background"
                >
                  Log in
                </Link>
              </motion.div>
            </motion.div>
          </section>

          <section
            id="features"
            className="py-20"
            aria-labelledby="features-heading"
          >
            <motion.div
              className="text-center mb-14"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              variants={heroStagger}
            >
              <motion.span
                className="inline-block text-xs font-semibold uppercase tracking-widest text-primary mb-3"
                variants={fadeUpSimple}
                transition={{ duration: 0.6, ease: EASE }}
              >
                Everything You Need
              </motion.span>
              <motion.h2
                id="features-heading"
                className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground"
                variants={fadeUp}
                transition={{ duration: 0.8, ease: EASE }}
              >
                Powerful features,{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-chart-3">
                  simple experience
                </span>
              </motion.h2>
              <motion.p
                className="mt-4 text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed"
                variants={fadeUpSimple}
                transition={{ duration: 0.7, ease: EASE }}
              >
                From expense tracking to AI-powered insights — every tool you
                need to take complete control of your financial life.
              </motion.p>
            </motion.div>

            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              variants={featureStagger}
            >
              {FEATURES.map((feature, i) => (
                <FeatureCard
                  key={feature.title}
                  feature={feature}
                  index={i}
                  variants={fadeUpSimple}
                />
              ))}
            </motion.div>
          </section>

          <section className="py-16" aria-label="Extended features">
            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-5xl mx-auto"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              variants={featureStagger}
            >
              {EXTENDED_FEATURES.map((feature) => (
                <ExtendedFeatureCard
                  key={feature.title}
                  feature={feature}
                  variants={fadeUpSimple}
                />
              ))}
            </motion.div>
          </section>

          <section
            id="how-it-works"
            className="py-20"
            aria-labelledby="how-it-works-heading"
          >
            <motion.div
              className="text-center mb-16"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              variants={heroStagger}
            >
              <motion.span
                className="inline-block text-xs font-semibold uppercase tracking-widest text-primary mb-3"
                variants={fadeUpSimple}
                transition={{ duration: 0.6, ease: EASE }}
              >
                Get Started in Minutes
              </motion.span>
              <motion.h2
                id="how-it-works-heading"
                className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground"
                variants={fadeUp}
                transition={{ duration: 0.8, ease: EASE }}
              >
                Three steps to{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-chart-3">
                  financial clarity
                </span>
              </motion.h2>
            </motion.div>

            <motion.div
              className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              variants={featureStagger}
            >
              {STEPS.map((step, i) => (
                <motion.div
                  key={step.number}
                  className="relative flex flex-col items-center text-center gap-5"
                  variants={fadeUpSimple}
                  transition={{ duration: 0.7, ease: EASE }}
                >
                  {i < STEPS.length - 1 && (
                    <div
                      className="hidden md:block absolute top-10 left-[calc(50%+40px)] w-[calc(100%-80px)] h-px bg-gradient-to-r from-primary/30 to-transparent"
                      aria-hidden="true"
                    />
                  )}
                  <motion.div
                    className="relative flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-primary/10 to-chart-3/10 border-2 border-primary/20"
                    whileHover={{ scale: 1.1, rotate: -5 }}
                    transition={{ type: "spring", stiffness: 300, damping: 15 }}
                  >
                    <span className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-br from-primary to-chart-3">
                      {step.number}
                    </span>
                  </motion.div>
                  <h3 className="text-lg font-bold text-foreground">
                    {step.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
                    {step.description}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          </section>

          <section
            id="testimonials"
            className="py-20"
            aria-labelledby="testimonials-heading"
          >
            <motion.div
              className="text-center mb-14"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              variants={heroStagger}
            >
              <motion.span
                className="inline-block text-xs font-semibold uppercase tracking-widest text-primary mb-3"
                variants={fadeUpSimple}
                transition={{ duration: 0.6, ease: EASE }}
              >
                Loved by Thousands
              </motion.span>
              <motion.h2
                id="testimonials-heading"
                className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground"
                variants={fadeUp}
                transition={{ duration: 0.8, ease: EASE }}
              >
                What our users{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-chart-3">
                  are saying
                </span>
              </motion.h2>
            </motion.div>

            <motion.div
              className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-6xl mx-auto"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              variants={featureStagger}
            >
              {TESTIMONIALS.map((t) => (
                <TestimonialCard
                  key={t.name}
                  testimonial={t}
                  variants={fadeUpSimple}
                />
              ))}
            </motion.div>
          </section>

          <section className="py-20" aria-label="Call to action">
            <motion.div
              className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/5 via-card/60 to-chart-3/5 backdrop-blur-xl px-8 py-16 text-center"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              variants={heroStagger}
            >
              <div
                className="absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-chart-3/10 opacity-60"
                aria-hidden="true"
              />
              <div className="relative z-10 flex flex-col items-center gap-6 max-w-2xl mx-auto">
                <motion.h2
                  className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground"
                  variants={fadeUp}
                  transition={{ duration: 0.8, ease: EASE }}
                >
                  Ready to take control of{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-chart-3">
                    your finances?
                  </span>
                </motion.h2>
                <motion.p
                  className="text-base text-muted-foreground max-w-lg leading-relaxed"
                  variants={fadeUpSimple}
                  transition={{ duration: 0.7, ease: EASE }}
                >
                  Join thousands of users who have transformed their financial
                  habits with Moniley. Start free — no credit card required.
                </motion.p>
                <motion.div
                  className="flex flex-col sm:flex-row items-center gap-3 mt-2"
                  variants={fadeUpSimple}
                  transition={{ duration: 0.6, ease: EASE }}
                >
                  <Link
                    href="/signup"
                    className="group flex items-center justify-center gap-2 rounded-full bg-primary px-8 py-4 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2 focus:ring-offset-background"
                  >
                    Get started for free
                    <ArrowRight
                      className="size-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                  <button
                    onClick={() => scrollToSection("#features")}
                    className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Learn more
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </button>
                </motion.div>
                <motion.div
                  className="flex flex-wrap items-center justify-center gap-5 mt-4 text-xs text-muted-foreground"
                  variants={fadeUpSimple}
                  transition={{ duration: 0.6, ease: EASE, delay: 0.3 }}
                >
                  {["Free forever plan", "No credit card", "Cancel anytime"].map(
                    (text) => (
                      <span key={text} className="flex items-center gap-1.5">
                        <CheckCircle2
                          className="size-3.5 text-primary"
                          aria-hidden="true"
                        />
                        {text}
                      </span>
                    ),
                  )}
                </motion.div>
              </div>
            </motion.div>
          </section>
        </main>

        <footer className="border-t border-border/30 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <Link
              href="/"
              className="flex items-center gap-2.5"
              aria-label="Moniley Home"
            >
              <Image
                src="/logo.png"
                alt="Moniley"
                width={28}
                height={28}
                className="w-7 h-7 object-contain"
              />
              <span className="text-sm font-bold tracking-tight text-foreground">
                Moniley
              </span>
            </Link>
            <nav
              className="flex items-center gap-6"
              aria-label="Footer navigation"
            >
              {NAV_LINKS.map((link) => (
                <button
                  key={link.href}
                  onClick={() => scrollToSection(link.href)}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  {link.label}
                </button>
              ))}
            </nav>
            <p className="text-xs text-muted-foreground">
              © {currentYear} Moniley. All rights reserved.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
