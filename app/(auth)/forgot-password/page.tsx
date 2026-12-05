"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export default function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    try {
      setIsSubmitting(true);
      setError(null);
      await sendPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to send password reset email.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClasses =
    "w-full rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm text-foreground " +
    "placeholder:text-muted-foreground/60 transition-all outline-none " +
    "focus:border-primary/60 focus:ring-2 focus:ring-primary/20";

  return (
    <div className="flex flex-col items-center text-center">
      <h1 className="text-2xl font-bold text-foreground mb-1">
        Reset your password
      </h1>
      <p className="text-sm text-muted-foreground mb-7">
        Enter your email and we&apos;ll send you a reset link
      </p>

      {sent ? (
        <div className="w-full space-y-5 rounded-2xl border border-primary/20 bg-primary/5 p-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">
              Check your inbox
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              If an account exists for{" "}
              <span className="font-medium text-foreground">{email}</span>, a
              password reset link has been sent.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-foreground py-3 text-sm font-semibold text-background transition-all hover:bg-foreground/90"
          >
            Back to Sign in
          </Link>
        </div>
      ) : (
        <>
          {error && (
            <div className="mb-4 w-full rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive text-left">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="w-full space-y-4">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="email"
                placeholder="Email address"
                className={`${inputClasses} pl-10`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-foreground py-3 text-sm font-semibold text-background shadow-sm transition-all hover:bg-foreground/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending link...
                </span>
              ) : (
                "Send reset link"
              )}
            </button>
          </form>
        </>
      )}

      <Link
        href="/login"
        className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to sign in
      </Link>
    </div>
  );
}
