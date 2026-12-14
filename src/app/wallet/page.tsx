import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Credit Wallet",
  description: "Inspect your time-credit balance and full ledger history.",
};

export default function WalletPage() {
  return (
    <section className="space-y-4">
      <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
        Credit Wallet
      </h1>
      <p className="text-sm text-[var(--fg-muted)]">
        Balance and reconciled transaction ledger loading in Phase 4.
      </p>
    </section>
  );
}
