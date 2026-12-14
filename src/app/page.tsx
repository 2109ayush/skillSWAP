import Link from "next/link";
import { ArrowRight, Clock, ShieldCheck, BookOpen } from "lucide-react";

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 sm:p-10">
        <div className="max-w-3xl space-y-5">
          <p className="font-mono-tabular inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-muted)] px-3 py-1 text-xs font-medium text-[var(--fg-muted)]">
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
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              Explore Skills
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-5 py-2.5 text-sm font-semibold text-[var(--fg)] transition-colors hover:bg-[var(--bg-muted)]"
            >
              How It Works
            </a>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <BookOpen className="mb-3 h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold">1. Pick &amp; Book</h2>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Browse peer offers and reserve a single-learner time slot.
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <Clock className="mb-3 h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold">2. Teach &amp; Complete</h2>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Mentors mark sessions completed after start time to earn credits.
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <ShieldCheck className="mb-3 h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold">3. Honest Ledger</h2>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Every booking, refund, and earning reconciles to the starting 10 credits.
          </p>
        </div>
      </section>
    </div>
  );
}
