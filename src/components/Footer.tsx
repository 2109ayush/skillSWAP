import Link from "next/link";
import { Clock } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-[var(--border)] bg-[var(--bg-elevated)]">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-[var(--fg-muted)] sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <span>
            <strong className="text-[var(--fg)]">SkillSwap</strong> · Teach one hour. Learn one hour. Keep every credit honest.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/marketplace" className="hover:text-[var(--fg)]">
            Marketplace
          </Link>
          <Link href="/wallet" className="hover:text-[var(--fg)]">
            Wallet
          </Link>
          <Link href="/sessions" className="hover:text-[var(--fg)]">
            My Sessions
          </Link>
          <Link href="/mentor" className="hover:text-[var(--fg)]">
            Mentor Desk
          </Link>
          <span className="font-mono-tabular font-semibold text-[var(--fg)]">
            Ayush Kumar | Roll No: 2601040072
          </span>
        </div>
      </div>
    </footer>
  );
}
