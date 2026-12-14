import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mentor Desk",
  description: "Create skill offers, manage time slots, and complete taught sessions.",
};

export default function MentorPage() {
  return (
    <section className="space-y-4">
      <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
        Mentor Desk
      </h1>
      <p className="text-sm text-[var(--fg-muted)]">
        Offer creation and session completion loading in Phase 4.
      </p>
    </section>
  );
}
