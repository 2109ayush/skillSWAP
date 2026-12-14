import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Sessions",
  description: "Track upcoming sessions, cancel with 2-hour refund rules, and rate completed ones.",
};

export default function SessionsPage() {
  return (
    <section className="space-y-4">
      <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
        My Sessions
      </h1>
      <p className="text-sm text-[var(--fg-muted)]">
        Learner session controls loading in Phase 4.
      </p>
    </section>
  );
}
