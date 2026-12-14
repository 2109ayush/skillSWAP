"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Clock,
  Moon,
  RotateCcw,
  Sun,
  UserCheck,
  Wallet,
  CalendarDays,
  Compass,
  GraduationCap,
  Home,
  Coins,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useSkillSwap } from "@/context/SkillSwapContext";

export const NAV_LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/marketplace", label: "Marketplace", icon: Compass },
  { href: "/wallet", label: "Wallet", icon: Wallet },
  { href: "/sessions", label: "My Sessions", icon: CalendarDays },
  { href: "/mentor", label: "Mentor Desk", icon: GraduationCap },
] as const;

export function Header() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { state, hydrated, activeMember, activeBalance, switchMember, resetDemo } =
    useSkillSwap();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-sm">
      {/* Top identity bar: always visible at top corner on mobile and desktop without scrolling */}
      <div className="border-b border-[var(--border)] bg-[var(--bg-muted)]/70">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-1.5 text-xs sm:px-6">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--fg-muted)]">
            <Clock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span className="hidden sm:inline">Peer Time-Credit Exchange</span>
            <span className="sm:hidden">SkillSwap</span>
          </span>
          <div
            className="font-mono-tabular inline-flex items-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-semibold tracking-tight text-[var(--fg)] sm:text-xs"
            aria-label="Student identification"
          >
            Ayush Kumar | Roll No: 2601040072
          </div>
        </div>
      </div>

      {/* Main navigation bar */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:px-6 sm:py-3">
        <div className="flex items-center gap-5">
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs transition-transform group-hover:scale-105">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="font-display text-lg font-bold tracking-tight text-[var(--fg)]">
                SkillSwap
              </span>
              <span className="block text-[10px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                Time Ledger
              </span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
                    active
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "text-[var(--fg-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          <Link
            href="/wallet"
            title="View Credit Wallet"
            className="font-mono-tabular inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--accent-soft)] px-2.5 text-xs font-bold text-[var(--accent)] transition-colors hover:border-[var(--accent)]"
          >
            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{hydrated ? activeBalance : "—"}</span>
            <span className="hidden sm:inline">cr</span>
          </Link>

          <label htmlFor="member-switcher" className="sr-only">
            Switch active demo member
          </label>
          <div className="relative inline-flex items-center">
            <UserCheck
              className="pointer-events-none absolute left-2.5 h-4 w-4 text-[var(--accent)]"
              aria-hidden="true"
            />
            <select
              id="member-switcher"
              value={activeMember.id}
              onChange={(e) => switchMember(e.target.value)}
              aria-label="Active demo member"
              className="h-9 max-w-[145px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] pl-8 pr-6 text-xs font-medium text-[var(--fg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] sm:max-w-none sm:text-sm"
            >
              {state.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] transition-colors hover:bg-[var(--bg-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={resetDemo}
            title="Reset demo data to initial state"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 text-xs font-medium text-[var(--fg)] transition-colors hover:bg-[var(--bg-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Reset demo</span>
          </button>
        </div>
      </div>
    </header>
  );
}
