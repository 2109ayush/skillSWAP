import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock, ShieldCheck } from "lucide-react";
import { HomeDynamicClient } from "@/components/HomeDynamicClient";

export const metadata: Metadata = {
  title: "SkillSwap — Your Skills Are Worth Sharing",
  description:
    "Peer skill exchange and time-credit platform. Teach one hour, learn one hour, and keep every credit honest.",
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "SkillSwap",
    description:
      "Peer skill exchange and time-credit platform where students teach, learn, and track honest time-credit ledgers.",
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    author: {
      "@type": "Person",
      name: "Ayush Kumar",
    },
  };

  return (
    <div className="space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Server-rendered Hero Shell with time-as-currency dial motif */}
      <section className="ledger-rule relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full border border-dashed border-[var(--accent)]/25 opacity-70"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 -right-8 h-48 w-48 rounded-full border border-[var(--border-strong)] opacity-60"
        />

        <div className="relative max-w-3xl space-y-5">
          <p className="font-mono-tabular inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1 text-xs font-medium text-[var(--fg-muted)]">
            <Clock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            10 starting credits · 3 active booking cap · 2-hour refund rule
          </p>

          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--fg)] sm:text-5xl">
            Your Skills Are Worth Sharing.
          </h1>

          <p className="text-base text-[var(--fg-muted)] sm:text-lg">
            Teach one hour. Learn one hour. Keep every credit honest.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              Explore Skills
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-5 py-2.5 text-sm font-semibold text-[var(--fg)] transition-colors hover:bg-[var(--bg-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              How It Works
            </a>
          </div>
        </div>
      </section>

      {/* Live Client Member Dashboard, Recommendations, Slots, Categories, Top Mentors & Demo Guide */}
      <HomeDynamicClient />

      {/* 3-Step How It Works */}
      <section id="how-it-works" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <BookOpen className="mb-3 h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
            1. Pick &amp; Book
          </h2>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Search peer offers, choose an open slot within 7 days, and reserve with instant credit validation.
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <Clock className="mb-3 h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
            2. Teach &amp; Complete
          </h2>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Mentors mark sessions Completed at or after start time—only then do credits enter their wallet.
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <ShieldCheck className="mb-3 h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
            3. Honest Ledger
          </h2>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Every booking, 2-hour cancellation refund, and mentor earning reconciles back to 10 starting credits.
          </p>
        </div>
      </section>
    </div>
  );
}
