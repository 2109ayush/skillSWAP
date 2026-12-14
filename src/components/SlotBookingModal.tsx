"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Coins,
  Lock,
  User,
  X,
} from "lucide-react";
import { useSkillSwap } from "@/context/SkillSwapContext";
import { getMemberName } from "@/lib/engine";
import { formatTimeRange } from "@/lib/format";
import { SkillOffer } from "@/lib/types";

interface SlotBookingModalProps {
  offer: SkillOffer | null;
  onClose: () => void;
}

export function SlotBookingModal({ offer, onClose }: SlotBookingModalProps) {
  const { state, nowMs, activeMember, activeBalance, bookSlotAction } = useSkillSwap();
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
    bookingId?: string;
  } | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  // Pull live offer from state so slot status updates immediately after booking
  const liveOffer = useMemo(() => {
    if (!offer) return null;
    return state.offers.find((o) => o.id === offer.id) ?? offer;
  }, [offer, state.offers]);

  useEffect(() => {
    if (!offer) return;
    setSelectedSlotId(null);
    setFeedback(null);
  }, [offer]);

  useEffect(() => {
    if (!liveOffer) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const container = dialogRef.current;
    const focusables = container?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    focusables?.[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && container) {
        const items = Array.from(
          container.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [liveOffer, onClose]);

  useEffect(() => {
    if (feedback) {
      feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [feedback]);

  if (!liveOffer) return null;

  const isOwnOffer = liveOffer.mentorId === activeMember.id;
  const mentorName = getMemberName(state, liveOffer.mentorId);
  const sortedSlots = liveOffer.slots
    .slice()
    .sort((a, b) => Date.parse(a.startIso) - Date.parse(b.startIso));

  const projectedBalance = activeBalance - liveOffer.cost;

  const handleConfirm = () => {
    if (!selectedSlotId) {
      setFeedback({
        ok: false,
        message: "Please select a time slot first.",
      });
      return;
    }
    const res = bookSlotAction(liveOffer.id, selectedSlotId);
    setFeedback(res);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-xs font-medium text-[var(--fg-muted)]">
                {liveOffer.category} · {liveOffer.level}
              </span>
              {isOwnOffer && (
                <span className="rounded-md bg-[var(--warn-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--warn)]">
                  Your Offer
                </span>
              )}
            </div>
            <h2
              id="booking-modal-title"
              className="font-display mt-2 text-xl font-bold text-[var(--fg)]"
            >
              {liveOffer.title}
            </h2>
            <p className="mt-1 flex items-center gap-2 text-sm text-[var(--fg-muted)]">
              <User className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              Mentor: <span className="font-medium text-[var(--fg)]">{mentorName}</span>
              <span>· {liveOffer.duration} min</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--fg-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--fg)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Balance preview strip */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-center">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
              Current
            </p>
            <p className="font-mono-tabular mt-0.5 text-base font-bold text-[var(--fg)]">
              {activeBalance} cr
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
              Session Cost
            </p>
            <p className="font-mono-tabular mt-0.5 text-base font-bold text-[var(--accent)]">
              -{liveOffer.cost} cr
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
              After Booking
            </p>
            <p
              className={`font-mono-tabular mt-0.5 text-base font-bold ${
                projectedBalance < 0 ? "text-[var(--bad)]" : "text-[var(--good)]"
              }`}
            >
              {projectedBalance} cr
            </p>
          </div>
        </div>

        {/* Slot Picker */}
        <div className="mt-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--fg)]">
              Select a Time Slot ({sortedSlots.length})
            </h3>
            <span className="text-xs text-[var(--fg-muted)]">
              Click any slot to test or book
            </span>
          </div>

          <div className="space-y-2">
            {sortedSlots.map((slot) => {
              const startMs = Date.parse(slot.startIso);
              const isTaken = slot.bookedByBookingId !== null;
              const isPast = startMs <= nowMs;
              const isAvailable = !isTaken && !isPast;
              const isSelected = selectedSlotId === slot.id;

              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => {
                    setSelectedSlotId(slot.id);
                    setFeedback(null);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
                    isSelected
                      ? "border-2 border-[var(--accent)] bg-[var(--accent-soft)]/50"
                      : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <CalendarClock
                      className={`h-4 w-4 shrink-0 ${
                        isAvailable ? "text-[var(--accent)]" : "text-[var(--fg-muted)]"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-mono-tabular text-xs font-medium text-[var(--fg)] sm:text-sm">
                      {formatTimeRange(slot.startIso, slot.endIso)}
                    </span>
                  </div>

                  {isTaken ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bad-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--bad)]">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      Taken
                    </span>
                  ) : isPast ? (
                    <span className="rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-xs font-medium text-[var(--fg-muted)]">
                      Past
                    </span>
                  ) : (
                    <span className="rounded-md bg-[var(--good-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--good)]">
                      Available
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline Validation / Confirmation Feedback */}
        {feedback && (
          <div
            ref={feedbackRef}
            role="alert"
            className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
              feedback.ok
                ? "border-[var(--good)] bg-[var(--good-soft)] text-[var(--good)]"
                : "border-[var(--bad)] bg-[var(--bad-soft)] text-[var(--bad)]"
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            )}
            <div className="flex-1">
              <p className="font-semibold">{feedback.message}</p>
              {feedback.ok && feedback.bookingId && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Link
                    href="/sessions"
                    onClick={onClose}
                    className="rounded-lg bg-[var(--good)] px-3 py-1 text-xs font-semibold text-[var(--good-fg)]"
                  >
                    View in My Sessions
                  </Link>
                  <Link
                    href="/wallet"
                    onClick={onClose}
                    className="rounded-lg border border-current px-3 py-1 text-xs font-semibold"
                  >
                    Inspect Wallet Ledger
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border)] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 text-sm font-medium text-[var(--fg)] hover:bg-[var(--bg-muted)]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <Coins className="h-4 w-4" aria-hidden="true" />
            Confirm Booking ({liveOffer.cost} cr)
          </button>
        </div>
      </div>
    </div>
  );
}
