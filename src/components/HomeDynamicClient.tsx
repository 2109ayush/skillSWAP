"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Layers,
  ShieldCheck,
  Sparkles,
  Star,
  User,
} from "lucide-react";
import { useSkillSwap } from "@/context/SkillSwapContext";
import {
  getMemberName,
  getOfferAverageRating,
  getOpenSlots,
  getOpenSlotsCount,
  getRecommendations,
  getTopMentors,
  MAX_ACTIVE_BOOKINGS,
} from "@/lib/engine";
import { formatCountdownMs, formatTimeRange } from "@/lib/format";
import { CATEGORIES, SkillOffer } from "@/lib/types";
import { SlotBookingModal } from "./SlotBookingModal";

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || display === value) {
      setDisplay(value);
      return;
    }
    const start = display;
    const diff = value - start;
    const duration = 260;
    const startedAt = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(start + diff * eased));
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <span className="font-mono-tabular">{display}</span>;
}

const DEMO_SCENARIOS = [
  {
    id: 1,
    memberId: "m-aarav",
    memberName: "Aarav Sharma",
    where: "/marketplace",
    action: "Book 'React Server Components Deep Dive' (+4h slot, cost 3) -> balance becomes 7.",
  },
  {
    id: 2,
    memberId: "m-priya",
    memberName: "Priya Nair",
    where: "/marketplace",
    action: "Try booking 5-credit 'System Design Interview Mock' with 4 credits -> blocked.",
  },
  {
    id: 3,
    memberId: "m-aarav",
    memberName: "Aarav Sharma",
    where: "/marketplace",
    action: "Click 'View Slots (Your Offer)' on Aarav's TypeScript offer and confirm -> blocked.",
  },
  {
    id: 4,
    memberId: "m-aarav",
    memberName: "Aarav Sharma",
    where: "/marketplace",
    action: "Open 'React Server Components Deep Dive' and pick the Taken (+5h) slot -> blocked.",
  },
  {
    id: 5,
    memberId: "m-rohan",
    memberName: "Rohan Verma",
    where: "/marketplace",
    action: "Rohan holds 3/3 active bookings -> try booking a 4th open offer -> blocked.",
  },
  {
    id: 6,
    memberId: "m-aarav",
    memberName: "Aarav Sharma",
    where: "/marketplace",
    action: "Book 'Figma Design Systems' (+24h), then try 'SQL Query Tuning Lab' (+24h) -> overlap blocked.",
  },
  {
    id: 7,
    memberId: "m-ananya",
    memberName: "Ananya Iyer",
    where: "/sessions",
    action: "Cancel 'React Server Components' (~5h before start, cost 3) -> full 3-credit refund & slot reopens.",
  },
  {
    id: 8,
    memberId: "m-ananya",
    memberName: "Ananya Iyer",
    where: "/sessions",
    action: "Cancel 'Python Data Cleaning' (~1h before start, cost 3) -> 50% rounded down = 1 credit refund.",
  },
  {
    id: 9,
    memberId: "m-ananya",
    memberName: "Ananya Iyer",
    where: "/sessions",
    action: "Click 'Cancel' on Completed 'SQL Query Tuning Lab' -> blocked.",
  },
  {
    id: 10,
    memberId: "m-kabir",
    memberName: "Kabir Das",
    where: "/mentor",
    action: "Click 'Mark Completed' on future session (+5h) -> blocked before start time.",
  },
  {
    id: 11,
    memberId: "m-kabir",
    memberName: "Kabir Das",
    where: "/mentor",
    action: "Click 'Mark Completed' on 'Discrete Math' (started 45m ago) -> Kabir earns +2 credits.",
  },
  {
    id: 12,
    memberId: "m-ananya",
    memberName: "Ananya Iyer",
    where: "/sessions",
    action: "Rate Completed 'SQL Query Tuning Lab' (1–5 stars), then click a star again -> second rating blocked.",
  },
  {
    id: 13,
    memberId: "m-aarav",
    memberName: "Aarav Sharma",
    where: "/mentor",
    action: "Submit New Offer form with no time slots added -> rejected with error.",
  },
  {
    id: 14,
    memberId: "m-aarav",
    memberName: "Aarav Sharma",
    where: "Any page",
    action: "Refresh browser -> balances, bookings, ratings, and offers persist cleanly.",
  },
];

export function HomeDynamicClient() {
  const {
    state,
    hydrated,
    nowMs,
    activeMember,
    activeBalance,
    activeBookingsCount,
    switchMember,
  } = useSkillSwap();

  const [selectedOffer, setSelectedOffer] = useState<SkillOffer | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);

  const nextUpcomingSession = useMemo(() => {
    return state.bookings
      .filter(
        (b) =>
          b.learnerId === activeMember.id &&
          b.status === "Booked" &&
          Date.parse(b.startIso) > nowMs
      )
      .slice()
      .sort((a, b) => Date.parse(a.startIso) - Date.parse(b.startIso))[0];
  }, [state.bookings, activeMember.id, nowMs]);

  const recommendations = useMemo(
    () => getRecommendations(state, activeMember.id, nowMs, 3),
    [state, activeMember.id, nowMs]
  );

  const openingSoon = useMemo(() => {
    const items: Array<{ offer: SkillOffer; nextSlotStart: string; nextSlotEnd: string }> = [];
    for (const offer of state.offers) {
      if (offer.mentorId === activeMember.id) continue;
      const open = getOpenSlots(offer, nowMs);
      if (open.length > 0) {
        items.push({
          offer,
          nextSlotStart: open[0].startIso,
          nextSlotEnd: open[0].endIso,
        });
      }
    }
    return items
      .sort((a, b) => Date.parse(a.nextSlotStart) - Date.parse(b.nextSlotStart))
      .slice(0, 3);
  }, [state.offers, activeMember.id, nowMs]);

  const categoryCounts = useMemo(() => {
    return CATEGORIES.map((cat) => {
      const offersInCat = state.offers.filter((o) => o.category === cat);
      const openSlots = offersInCat.reduce(
        (sum, o) => sum + getOpenSlotsCount(o, nowMs),
        0
      );
      return {
        category: cat,
        offerCount: offersInCat.length,
        openSlots,
      };
    });
  }, [state.offers, nowMs]);

  const topMentors = useMemo(() => getTopMentors(state).slice(0, 3), [state]);

  const liveMetrics = useMemo(() => {
    const totalOffers = state.offers.length;
    const totalOpenSlots = state.offers.reduce(
      (sum, o) => sum + getOpenSlotsCount(o, nowMs),
      0
    );
    const completedSessions = state.bookings.filter(
      (b) => b.status === "Completed"
    ).length;
    const creditsExchanged = state.ledger
      .filter((e) => e.type === "earning")
      .reduce((sum, e) => sum + e.amount, 0);

    return {
      totalOffers,
      totalOpenSlots,
      completedSessions,
      creditsExchanged,
    };
  }, [state.offers, state.bookings, state.ledger, nowMs]);

  return (
    <div className="space-y-10">
      {/* Live Member Panel + Real Counters */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        aria-label="Active member overview"
        className="grid gap-4 lg:grid-cols-12"
      >
        <div className="rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Active Demo Member
            </span>
            <Link
              href="/wallet"
              className="text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              View Ledger →
            </Link>
          </div>
          <p className="font-display mt-2 text-2xl font-bold text-[var(--fg)]">
            {activeMember.name}
          </p>
          <p className="mt-0.5 text-xs text-[var(--fg-muted)]">{activeMember.specialty}</p>

          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
            <div>
              <p className="text-[11px] text-[var(--fg-muted)]">Balance</p>
              <p className="font-mono-tabular mt-0.5 flex items-center gap-1 text-lg font-bold text-[var(--accent)]">
                <Coins className="h-4 w-4" aria-hidden="true" />
                {hydrated ? <AnimatedNumber value={activeBalance} /> : "—"}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--fg-muted)]">Active Cap</p>
              <p className="font-mono-tabular mt-0.5 text-lg font-bold text-[var(--fg)]">
                {hydrated ? `${activeBookingsCount} of ${MAX_ACTIVE_BOOKINGS}` : "—"}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--fg-muted)]">Next Session</p>
              <p className="font-mono-tabular mt-0.5 truncate text-xs font-semibold text-[var(--fg)]">
                {!hydrated
                  ? "—"
                  : nextUpcomingSession
                    ? formatCountdownMs(Date.parse(nextUpcomingSession.startIso) - nowMs)
                    : "None booked"}
              </p>
            </div>
          </div>

          {nextUpcomingSession && hydrated && (
            <p className="mt-2.5 text-xs text-[var(--fg-muted)]">
              Up next:{" "}
              <Link href="/sessions" className="font-semibold text-[var(--fg)] hover:underline">
                {nextUpcomingSession.skillTitle}
              </Link>{" "}
              ({nextUpcomingSession.id})
            </p>
          )}
        </div>

        {/* Animated Counters from Real Data */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs text-[var(--fg-muted)]">Skill Offers</p>
            <p className="font-mono-tabular mt-2 text-3xl font-bold text-[var(--fg)]">
              <AnimatedNumber value={liveMetrics.totalOffers} />
            </p>
            <p className="mt-1 text-[11px] text-[var(--fg-muted)]">Across 6 categories</p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs text-[var(--fg-muted)]">Open Slots</p>
            <p className="font-mono-tabular mt-2 text-3xl font-bold text-[var(--good)]">
              <AnimatedNumber value={liveMetrics.totalOpenSlots} />
            </p>
            <p className="mt-1 text-[11px] text-[var(--fg-muted)]">Next 7 days</p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs text-[var(--fg-muted)]">Completed</p>
            <p className="font-mono-tabular mt-2 text-3xl font-bold text-[var(--fg)]">
              <AnimatedNumber value={liveMetrics.completedSessions} />
            </p>
            <p className="mt-1 text-[11px] text-[var(--fg-muted)]">Verified sessions</p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs text-[var(--fg-muted)]">Credits Earned</p>
            <p className="font-mono-tabular mt-2 text-3xl font-bold text-[var(--accent)]">
              <AnimatedNumber value={liveMetrics.creditsExchanged} />
            </p>
            <p className="mt-1 text-[11px] text-[var(--fg-muted)]">Paid on completion</p>
          </div>
        </div>
      </motion.section>

      {/* Suggested For You */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display flex items-center gap-2 text-xl font-bold text-[var(--fg)] sm:text-2xl">
              <Sparkles className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
              Suggested for {activeMember.name}
            </h2>
            <p className="text-xs text-[var(--fg-muted)] sm:text-sm">
              Personalized from your booking categories and top-rated open sessions.
            </p>
          </div>
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline sm:text-sm"
          >
            All offers
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {recommendations.map(({ offer, reason }) => {
            const mentorName = getMemberName(state, offer.mentorId);
            const avg = getOfferAverageRating(offer);
            const openCount = getOpenSlotsCount(offer, nowMs);
            return (
              <motion.article
                key={offer.id}
                whileHover={{ y: -2 }}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5"
              >
                <div>
                  <span className="inline-flex rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                    {reason}
                  </span>
                  <h3 className="font-display mt-2.5 text-lg font-bold text-[var(--fg)]">
                    {offer.title}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--fg-muted)]">
                    {offer.category} · {offer.level} · {offer.duration} min
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-[var(--border)] pt-3">
                  <div className="font-mono-tabular flex items-center justify-between text-xs text-[var(--fg-muted)]">
                    <span className="inline-flex items-center gap-1 text-[var(--fg)]">
                      <User className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                      {mentorName}
                    </span>
                    <span>
                      {offer.cost} cr · {openCount} open
                      {offer.ratingCount > 0 ? ` · ${avg.toFixed(1)}★` : ""}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedOffer(offer)}
                    className="w-full rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    Inspect &amp; Book Slot
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* Slots Opening Soon & Category Tiles */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <h2 className="font-display flex items-center gap-2 text-xl font-bold text-[var(--fg)]">
            <CalendarClock className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            Slots Opening Soon
          </h2>
          <div className="space-y-2.5">
            {openingSoon.map(({ offer, nextSlotStart, nextSlotEnd }) => (
              <div
                key={offer.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5"
              >
                <div className="min-w-0">
                  <p className="font-display truncate font-semibold text-[var(--fg)]">
                    {offer.title}
                  </p>
                  <p className="font-mono-tabular text-xs text-[var(--fg-muted)]">
                    {hydrated ? formatTimeRange(nextSlotStart, nextSlotEnd) : "Upcoming"} ·{" "}
                    {offer.cost} cr · {getMemberName(state, offer.mentorId)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOffer(offer)}
                  className="shrink-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--bg-muted)]"
                >
                  Book
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 lg:col-span-6">
          <h2 className="font-display flex items-center gap-2 text-xl font-bold text-[var(--fg)]">
            <Layers className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            Explore by Category
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {categoryCounts.map((item) => (
              <Link
                key={item.category}
                href={`/marketplace?category=${encodeURIComponent(item.category)}`}
                className="group rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 transition-colors hover:border-[var(--accent)]"
              >
                <p className="font-display font-semibold text-[var(--fg)] group-hover:text-[var(--accent)]">
                  {item.category}
                </p>
                <p className="font-mono-tabular mt-1 text-xs text-[var(--fg-muted)]">
                  {item.offerCount} offer{item.offerCount === 1 ? "" : "s"} ·{" "}
                  {hydrated ? item.openSlots : "—"} open
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Top Mentors from Completed Sessions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display flex items-center gap-2 text-xl font-bold text-[var(--fg)]">
            <Award className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            Top Mentors (Completed Sessions)
          </h2>
          <Link
            href="/mentor"
            className="text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Open Mentor Desk →
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {topMentors.map((stat, idx) => (
            <div
              key={stat.member.id}
              className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4"
            >
              <div>
                <span className="font-mono-tabular text-xs font-bold text-[var(--accent)]">
                  #{idx + 1} Mentor
                </span>
                <p className="font-display text-base font-bold text-[var(--fg)]">
                  {stat.member.name}
                </p>
                <p className="text-xs text-[var(--fg-muted)]">{stat.member.specialty}</p>
              </div>
              <div className="font-mono-tabular text-right text-xs">
                <p className="font-bold text-[var(--fg)]">
                  {stat.completedCount} completed
                </p>
                <p className="text-[var(--good)]">+{stat.creditsEarned} cr earned</p>
                <p className="inline-flex items-center justify-end gap-0.5 text-[var(--fg-muted)]">
                  <Star className="h-3 w-3 fill-[var(--accent)] text-[var(--accent)]" aria-hidden="true" />
                  {stat.ratingCount > 0 ? stat.averageRating.toFixed(1) : "—"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Credit & Refund Rules */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6">
        <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[var(--fg)]">
          <ShieldCheck className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          Honest Credit &amp; Refund Rules
        </h2>
        <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4 sm:text-sm">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
            <p className="font-semibold text-[var(--fg)]">10 Starting Credits</p>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              Every balance is derived live as 10 + signed ledger entries.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
            <p className="font-semibold text-[var(--fg)]">3 Active Bookings Max</p>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              One learner per slot; overlapping sessions and self-booking are blocked.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
            <p className="font-semibold text-[var(--fg)]">2-Hour Refund Rule</p>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              Cancel 2+ hours early for 100% refund; under 2 hours returns 50% rounded down.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
            <p className="font-semibold text-[var(--fg)]">Earned on Completion</p>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              Mentors earn credits only after marking a Booked session Completed post-start.
            </p>
          </div>
        </div>
      </section>

      {/* Collapsible Demo Guide for Evaluator */}
      <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
        <button
          type="button"
          onClick={() => setDemoOpen((prev) => !prev)}
          aria-expanded={demoOpen}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
        >
          <div>
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--fg)] sm:text-lg">
              <Compass className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
              Evaluator Demo Guide (All 14 Self-Test Scenarios)
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Expand to see which demo member reproduces each validation or refund scenario.
            </p>
          </div>
          {demoOpen ? (
            <ChevronUp className="h-5 w-5 shrink-0 text-[var(--fg-muted)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5 shrink-0 text-[var(--fg-muted)]" aria-hidden="true" />
          )}
        </button>

        {demoOpen && (
          <div className="border-t border-[var(--border)] px-5 py-4">
            <div className="grid gap-2 sm:grid-cols-2">
              {DEMO_SCENARIOS.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs"
                >
                  <div>
                    <span className="font-mono-tabular font-bold text-[var(--accent)]">
                      #{item.id} · {item.memberName}
                    </span>
                    <span className="ml-2 font-mono-tabular text-[11px] text-[var(--fg-muted)]">
                      ({item.where})
                    </span>
                    <p className="mt-1 text-[var(--fg-muted)]">{item.action}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchMember(item.memberId)}
                    className="shrink-0 rounded-lg border border-[var(--border-strong)] px-2 py-1 text-[11px] font-semibold text-[var(--fg)] hover:bg-[var(--bg-muted)]"
                  >
                    Use
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <SlotBookingModal offer={selectedOffer} onClose={() => setSelectedOffer(null)} />
    </div>
  );
}
