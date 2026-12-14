"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Coins,
  List,
  Star,
  User,
  XCircle,
} from "lucide-react";
import { useSkillSwap } from "@/context/SkillSwapContext";
import {
  getCancellationPreview,
  getMemberName,
  MAX_ACTIVE_BOOKINGS,
} from "@/lib/engine";
import { formatCountdownMs, formatDateOnly, formatTimeOnly, formatTimeRange } from "@/lib/format";
import { BookingStatus } from "@/lib/types";

export function SessionsView() {
  const {
    state,
    hydrated,
    nowMs,
    activeMember,
    activeBookingsCount,
    cancelBookingAction,
    rateBookingAction,
  } = useSkillSwap();

  const [statusFilter, setStatusFilter] = useState<BookingStatus | "All">("All");
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [rowMessage, setRowMessage] = useState<
    Record<string, { ok: boolean; text: string }>
  >({});

  const mySessions = useMemo(() => {
    return state.bookings
      .filter((b) => b.learnerId === activeMember.id)
      .filter((b) => statusFilter === "All" || b.status === statusFilter)
      .slice()
      .sort((a, b) => Date.parse(a.startIso) - Date.parse(b.startIso));
  }, [state.bookings, activeMember.id, statusFilter]);

  const calendarDays = useMemo(() => {
    const dayMs = 24 * 60 * 60 * 1000;
    const startOfToday = new Date(nowMs);
    startOfToday.setHours(0, 0, 0, 0);
    const todayMs = startOfToday.getTime();

    const upcoming = state.bookings.filter(
      (b) => b.learnerId === activeMember.id && b.status === "Booked"
    );

    return Array.from({ length: 7 }, (_, i) => {
      const dayStart = todayMs + i * dayMs;
      const dayEnd = dayStart + dayMs;
      const label = formatDateOnly(new Date(dayStart).toISOString());
      const items = upcoming
        .filter((b) => {
          const t = Date.parse(b.startIso);
          return t >= dayStart && t < dayEnd;
        })
        .sort((a, b) => Date.parse(a.startIso) - Date.parse(b.startIso));
      return { dayStart, label, items };
    });
  }, [state.bookings, activeMember.id, nowMs]);

  const handleAttemptCancel = (bookingId: string, status: BookingStatus) => {
    if (status !== "Booked") {
      // Immediately attempt via engine so invalid action displays exact block message
      const res = cancelBookingAction(bookingId);
      setRowMessage((prev) => ({
        ...prev,
        [bookingId]: { ok: res.ok, text: res.message },
      }));
      return;
    }
    setConfirmCancelId((prev) => (prev === bookingId ? null : bookingId));
  };

  const handleConfirmCancel = (bookingId: string) => {
    const res = cancelBookingAction(bookingId);
    setRowMessage((prev) => ({
      ...prev,
      [bookingId]: { ok: res.ok, text: res.message },
    }));
    setConfirmCancelId(null);
  };

  const handleRate = (bookingId: string, rating: number) => {
    const res = rateBookingAction(bookingId, rating);
    setRowMessage((prev) => ({
      ...prev,
      [bookingId]: { ok: res.ok, text: res.message },
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--fg)] sm:text-3xl">
            My Sessions
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Manage <span className="font-semibold text-[var(--fg)]">{activeMember.name}</span>&apos;s bookings, 2-hour refund window, and post-session ratings.
          </p>
        </div>

        <div className="font-mono-tabular inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold">
          Active cap: {activeBookingsCount} / {MAX_ACTIVE_BOOKINGS} Booked
        </div>
      </div>

      {/* Filter Tabs & View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["All", "Booked", "Completed", "Cancelled"] as const).map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold ${
              viewMode === "list"
                ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            List
          </button>
          <button
            type="button"
            onClick={() => setViewMode("calendar")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold ${
              viewMode === "calendar"
                ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            7-Day Calendar
          </button>
        </div>
      </div>

      {viewMode === "calendar" ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {calendarDays.map((day) => (
            <div
              key={day.dayStart}
              className="flex min-h-[150px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3"
            >
              <p className="font-mono-tabular border-b border-[var(--border)] pb-2 text-xs font-bold text-[var(--fg)]">
                {day.label}
              </p>
              {day.items.length === 0 ? (
                <p className="mt-4 text-center text-[11px] text-[var(--fg-muted)]">
                  No booked sessions
                </p>
              ) : (
                <div className="mt-2 space-y-2">
                  {day.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setStatusFilter("Booked");
                        setViewMode("list");
                      }}
                      className="w-full rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/60 p-2 text-left transition-colors hover:border-[var(--accent)]"
                    >
                      <p className="font-mono-tabular text-[11px] font-bold text-[var(--accent)]">
                        {formatTimeOnly(item.startIso)} · {item.id}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-[var(--fg)]">
                        {item.skillTitle}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--fg-muted)]">
                        {getMemberName(state, item.mentorId)}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : mySessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-10 text-center">
          <p className="font-display text-lg font-semibold text-[var(--fg)]">
            No {statusFilter === "All" ? "" : statusFilter.toLowerCase()} sessions for {activeMember.name}
          </p>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Visit the Marketplace to reserve an upcoming peer skill session.
          </p>
          <Link
            href="/marketplace"
            className="mt-4 inline-flex items-center rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Explore Marketplace
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {mySessions.map((booking) => {
            const mentorName = getMemberName(state, booking.mentorId);
            const preview = getCancellationPreview(booking, nowMs);
            const startMs = Date.parse(booking.startIso);
            const msToStart = startMs - nowMs;
            const isConfirming = confirmCancelId === booking.id;
            const feedback = rowMessage[booking.id];

            const statusBadge =
              booking.status === "Booked"
                ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                : booking.status === "Completed"
                  ? "bg-[var(--good-soft)] text-[var(--good)]"
                  : "bg-[var(--bg-muted)] text-[var(--fg-muted)]";

            return (
              <article
                key={booking.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5"
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular rounded-md border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-0.5 text-xs font-bold text-[var(--fg)]">
                        {booking.id}
                      </span>
                      <span className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${statusBadge}`}>
                        {booking.status}
                      </span>
                      <span className="rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-xs text-[var(--fg-muted)]">
                        {booking.category}
                      </span>
                    </div>

                    <h2 className="font-display text-lg font-bold text-[var(--fg)]">
                      {booking.skillTitle}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--fg-muted)] sm:text-sm">
                      <span className="inline-flex items-center gap-1.5">
                        <User className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                        Mentor: <strong className="text-[var(--fg)]">{mentorName}</strong>
                      </span>
                      <span className="font-mono-tabular inline-flex items-center gap-1.5">
                        <CalendarClock className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                        {hydrated ? formatTimeRange(booking.startIso, booking.endIso) : "—"}
                      </span>
                      <span className="font-mono-tabular inline-flex items-center gap-1.5 font-semibold text-[var(--fg)]">
                        <Coins className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                        {booking.cost} credit{booking.cost === 1 ? "" : "s"}
                      </span>
                    </div>

                    {/* Live 2-hour refund / countdown info for Booked sessions */}
                    {booking.status === "Booked" && (
                      <div className="font-mono-tabular flex flex-wrap items-center gap-2 pt-1 text-xs">
                        <Clock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        {msToStart <= 0 ? (
                          <span className="font-semibold text-[var(--warn)]">
                            Session started {formatCountdownMs(-msToStart)} ago — awaiting mentor completion
                          </span>
                        ) : preview.isFullRefund ? (
                          <span className="font-semibold text-[var(--good)]">
                            Starts in {formatCountdownMs(msToStart)} · Full refund ({preview.refundAmount} cr) ends in{" "}
                            {formatCountdownMs(preview.msUntilFullRefundDeadline)}
                          </span>
                        ) : (
                          <span className="font-semibold text-[var(--warn)]">
                            Starts in {formatCountdownMs(msToStart)} · Under 2h window: 50% refund ({preview.refundAmount} cr, {preview.forfeitedAmount} cr forfeited)
                          </span>
                        )}
                      </div>
                    )}

                    {booking.status === "Cancelled" && (
                      <p className="font-mono-tabular text-xs text-[var(--fg-muted)]">
                        Refunded: {booking.refundAmount ?? 0} cr · Forfeited:{" "}
                        {booking.forfeitedAmount ?? 0} cr · Slot released
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col items-start gap-2.5 md:items-end">
                    {booking.status === "Booked" && (
                      <button
                        type="button"
                        onClick={() => handleAttemptCancel(booking.id, booking.status)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--bad)]/50 bg-[var(--bad-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--bad)] transition-colors hover:border-[var(--bad)]"
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        {isConfirming ? "Close Cancel Preview" : "Cancel Session"}
                      </button>
                    )}

                    {booking.status === "Completed" && (
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Rating widget — always clickable to prove single-rating rule */}
                        <div className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5">
                          <span className="mr-1 text-xs font-medium text-[var(--fg-muted)]">
                            {booking.rating !== undefined ? `Rated ${booking.rating}/5:` : "Rate:"}
                          </span>
                          {[1, 2, 3, 4, 5].map((star) => {
                            const filled =
                              booking.rating !== undefined && star <= booking.rating;
                            return (
                              <button
                                key={star}
                                type="button"
                                onClick={() => handleRate(booking.id, star)}
                                aria-label={`Rate ${star} out of 5 stars`}
                                title={
                                  booking.rating !== undefined
                                    ? "Already rated (click to verify second rating is blocked)"
                                    : `Rate ${star} star${star === 1 ? "" : "s"}`
                                }
                                className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                              >
                                <Star
                                  className={`h-4 w-4 ${
                                    filled
                                      ? "fill-[var(--accent)] text-[var(--accent)]"
                                      : "text-[var(--fg-muted)] hover:text-[var(--accent)]"
                                  }`}
                                />
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAttemptCancel(booking.id, booking.status)}
                          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:bg-[var(--bg-muted)]"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Exact Refund Confirmation Drawer */}
                {isConfirming && booking.status === "Booked" && (
                  <div className="mt-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] p-4">
                    {preview.eligible ? (
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="text-xs sm:text-sm">
                          <p className="font-semibold text-[var(--fg)]">
                            Confirm cancellation for {booking.id}
                          </p>
                          <p className="mt-0.5 text-[var(--fg-muted)]">
                            {preview.isFullRefund ? (
                              <>
                                More than 2 hours before start: you will receive a{" "}
                                <strong className="text-[var(--good)]">
                                  full refund of {preview.refundAmount} credit(s)
                                </strong>
                                .
                              </>
                            ) : (
                              <>
                                Under 2 hours before start: 50% rounded down ={" "}
                                <strong className="text-[var(--warn)]">
                                  {preview.refundAmount} credit(s) refunded
                                </strong>{" "}
                                ({preview.forfeitedAmount} credit(s) forfeited).
                              </>
                            )}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--fg)]"
                          >
                            Keep Booking
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmCancel(booking.id)}
                            className="rounded-lg bg-[var(--bad)] px-3.5 py-1.5 text-xs font-semibold text-[var(--bad-fg)]"
                          >
                            Confirm Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs font-semibold text-[var(--bad)] sm:text-sm">
                          {preview.reason}
                        </p>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(null)}
                          className="rounded-lg border border-[var(--border)] px-3 py-1 text-xs"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {feedback && (
                  <div
                    role="status"
                    className={`mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                      feedback.ok
                        ? "border-[var(--good)]/50 bg-[var(--good-soft)] text-[var(--good)]"
                        : "border-[var(--bad)]/50 bg-[var(--bad-soft)] text-[var(--bad)]"
                    }`}
                  >
                    {feedback.ok ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
