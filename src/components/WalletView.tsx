"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Download,
  RotateCcw,
} from "lucide-react";
import { useSkillSwap } from "@/context/SkillSwapContext";
import { getWalletSummary } from "@/lib/engine";
import { formatDateTime, ledgerToCsv } from "@/lib/format";

export function WalletView() {
  const { state, hydrated, activeMember, pushToast } = useSkillSwap();

  const summary = useMemo(
    () => getWalletSummary(state, activeMember.id),
    [state, activeMember.id]
  );

  const handleExportCsv = () => {
    const csv = ledgerToCsv(activeMember.name, summary.entriesChronological);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `skillswap-ledger-${activeMember.name.toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(
      "success",
      "CSV Exported",
      `Downloaded ${summary.entriesChronological.length} ledger entry(ies) for ${activeMember.name}.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--fg)] sm:text-3xl">
            Credit Wallet
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Every credit in <span className="font-semibold text-[var(--fg)]">{activeMember.name}</span>&apos;s wallet is derived from{" "}
            <span className="font-mono-tabular font-semibold">10 + ledger sum</span>.
          </p>
        </div>

        {/* Reconciliation Badge */}
        <div
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
            summary.reconciled
              ? "border-[var(--good)]/40 bg-[var(--good-soft)] text-[var(--good)]"
              : "border-[var(--bad)] bg-[var(--bad-soft)] text-[var(--bad)]"
          }`}
          role="status"
        >
          {summary.reconciled ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span className="font-mono-tabular">
            {summary.reconciled
              ? `Reconciled: 10 ${summary.netLedgerSum >= 0 ? "+" : "-"} ${Math.abs(
                  summary.netLedgerSum
                )} = ${summary.balance} credits`
              : "Mismatch detected between balance and ledger!"}
          </span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border-2 border-[var(--accent)]/40 bg-[var(--bg-elevated)] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--fg-muted)]">
            Current Balance
          </p>
          <p className="font-mono-tabular mt-2 flex items-baseline gap-1.5 text-3xl font-bold text-[var(--fg)]">
            <Coins className="h-6 w-6 text-[var(--accent)]" aria-hidden="true" />
            {summary.balance}
            <span className="text-sm font-normal text-[var(--fg-muted)]">credits</span>
          </p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Starting credits: {summary.startingCredits}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--fg-muted)]">
            Total Earned
          </p>
          <p className="font-mono-tabular mt-2 flex items-center gap-1.5 text-2xl font-bold text-[var(--good)]">
            <ArrowUpRight className="h-5 w-5" aria-hidden="true" />+{summary.totalEarned}
          </p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Paid on session completion
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--fg-muted)]">
            Total Spent
          </p>
          <p className="font-mono-tabular mt-2 flex items-center gap-1.5 text-2xl font-bold text-[var(--bad)]">
            <ArrowDownRight className="h-5 w-5" aria-hidden="true" />-{summary.totalSpent}
          </p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Deducted on booking
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--fg-muted)]">
            Total Refunded
          </p>
          <p className="font-mono-tabular mt-2 flex items-center gap-1.5 text-2xl font-bold text-[var(--fg)]">
            <RotateCcw className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />+
            {summary.totalRefunded}
          </p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            From cancelled sessions
          </p>
        </div>
      </div>

      {/* Ledger History */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-4">
          <h2 className="font-display text-lg font-bold text-[var(--fg)]">
            Transaction Ledger ({summary.entriesNewestFirst.length})
          </h2>
          <div className="flex items-center gap-3">
            <span className="font-mono-tabular text-xs text-[var(--fg-muted)]">
              Base: {summary.startingCredits} cr
            </span>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--bg-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>

        {summary.entriesNewestFirst.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-display text-base font-semibold text-[var(--fg)]">
              No transactions yet
            </p>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              {activeMember.name} starts with 10 time credits and zero ledger entries. Book a session in the Marketplace to record your first entry.
            </p>
            <Link
              href="/marketplace"
              className="mt-4 inline-flex items-center rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
            >
              Browse Marketplace
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-muted)]/60 text-xs uppercase tracking-wider text-[var(--fg-muted)]">
                  <th className="px-4 py-3 font-semibold">Date &amp; Time</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Booking ID</th>
                  <th className="px-4 py-3 font-semibold">Skill &amp; Note</th>
                  <th className="px-4 py-3 text-right font-semibold">Amount</th>
                  <th className="px-4 py-3 text-right font-semibold">Running Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {summary.entriesNewestFirst.map((entry) => {
                  const typeLabel =
                    entry.type === "booking"
                      ? "Booking"
                      : entry.type === "refund"
                        ? "Refund"
                        : "Earning";
                  const badgeStyle =
                    entry.type === "earning"
                      ? "bg-[var(--good-soft)] text-[var(--good)]"
                      : entry.type === "booking"
                        ? "bg-[var(--bad-soft)] text-[var(--bad)]"
                        : "bg-[var(--warn-soft)] text-[var(--warn)]";

                  return (
                    <tr key={entry.id} className="hover:bg-[var(--bg-muted)]/30">
                      <td className="font-mono-tabular whitespace-nowrap px-4 py-3 text-xs text-[var(--fg-muted)]">
                        {hydrated ? formatDateTime(entry.createdAtIso) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${badgeStyle}`}
                        >
                          {typeLabel}
                        </span>
                      </td>
                      <td className="font-mono-tabular whitespace-nowrap px-4 py-3 text-xs font-semibold text-[var(--fg)]">
                        {entry.bookingId}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--fg)]">{entry.skillTitle}</p>
                        {entry.note && (
                          <p className="text-xs text-[var(--fg-muted)]">{entry.note}</p>
                        )}
                      </td>
                      <td
                        className={`font-mono-tabular whitespace-nowrap px-4 py-3 text-right font-bold ${
                          entry.amount > 0
                            ? "text-[var(--good)]"
                            : entry.amount < 0
                              ? "text-[var(--bad)]"
                              : "text-[var(--fg-muted)]"
                        }`}
                      >
                        {entry.amount > 0 ? `+${entry.amount}` : entry.amount}
                      </td>
                      <td className="font-mono-tabular whitespace-nowrap px-4 py-3 text-right font-semibold text-[var(--fg)]">
                        {entry.runningBalance} cr
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
