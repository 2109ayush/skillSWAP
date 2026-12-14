import { Suspense } from "react";
import type { Metadata } from "next";
import { MarketplaceView } from "@/components/MarketplaceView";

export const metadata: Metadata = {
  title: "Skill Marketplace",
  description:
    "Search by skill or mentor, filter by category and level, sort by rating or credit cost, and book available peer slots.",
  alternates: { canonical: "/marketplace" },
};

export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-8 text-sm text-[var(--fg-muted)]">
          Loading Skill Marketplace...
        </div>
      }
    >
      <MarketplaceView />
    </Suspense>
  );
}
