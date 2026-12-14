import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Skill Marketplace",
  description: "Search, filter, sort, and book peer skill sessions.",
};

export default function MarketplacePage() {
  return (
    <section className="space-y-4">
      <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
        Skill Marketplace
      </h1>
      <p className="text-sm text-[var(--fg-muted)]">
        Browse peer offers and book available slots. Module loading in Phase 4.
      </p>
    </section>
  );
}
