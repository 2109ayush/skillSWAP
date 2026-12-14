"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  CalendarClock,
  CheckCircle2,
  Coins,
  Plus,
  Star,
  Trash2,
  User,
} from "lucide-react";
import { useSkillSwap } from "@/context/SkillSwapContext";
import {
  getMemberName,
  getOfferAverageRating,
  getOpenSlotsCount,
  getTopMentors,
} from "@/lib/engine";
import {
  formatCountdownMs,
  formatDateTime,
  formatTimeRange,
  toLocalDateTimeInputValue,
} from "@/lib/format";
import {
  CATEGORIES,
  Category,
  DurationMinutes,
  SKILL_LEVELS,
  SkillLevel,
} from "@/lib/types";

export function MentorView() {
  const { state, hydrated, nowMs, activeMember, createOfferAction, completeBookingAction } =
    useSkillSwap();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("Programming");
  const [level, setLevel] = useState<SkillLevel>("Intermediate");
  const [duration, setDuration] = useState<DurationMinutes>(60);
  const [cost, setCost] = useState<number>(3);
  const [description, setDescription] = useState("");
  const [slotInput, setSlotInput] = useState<string>("");

  useEffect(() => {
    setSlotInput(toLocalDateTimeInputValue(Date.now() + 4 * 60 * 60 * 1000));
  }, []);
  const [slotsIso, setSlotsIso] = useState<string[]>([]);
  const [formFeedback, setFormFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [bookingFeedback, setBookingFeedback] = useState<
    Record<string, { ok: boolean; message: string }>
  >({});

  const myOffers = useMemo(
    () => state.offers.filter((o) => o.mentorId === activeMember.id),
    [state.offers, activeMember.id]
  );

  const mentorBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.mentorId === activeMember.id)
      .slice()
      .sort((a, b) => Date.parse(a.startIso) - Date.parse(b.startIso));
  }, [state.bookings, activeMember.id]);

  const leaderboard = useMemo(() => getTopMentors(state), [state]);

  const addSlotFromInput = () => {
    if (!slotInput) {
      setFormFeedback({ ok: false, message: "Pick a date and time before adding a slot." });
      return;
    }
    const parsed = new Date(slotInput);
    if (Number.isNaN(parsed.getTime())) {
      setFormFeedback({ ok: false, message: "Invalid date/time format." });
      return;
    }
    const iso = parsed.toISOString();
    setSlotsIso((prev) => [...prev, iso]);
    setFormFeedback(null);
  };

  const addQuickSlot = (offsetHours: number) => {
    const ms = Date.now() + offsetHours * 60 * 60 * 1000;
    const rounded = Math.ceil(ms / (15 * 60 * 1000)) * (15 * 60 * 1000);
    setSlotsIso((prev) => [...prev, new Date(rounded).toISOString()]);
    setFormFeedback(null);
  };

  const handleSubmitOffer = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createOfferAction({
      title,
      category,
      level,
      duration,
      cost,
      description,
      slotStartsIso: slotsIso,
    });
    setFormFeedback(res);
    if (res.ok) {
      setTitle("");
      setDescription("");
      setSlotsIso([]);
    }
  };

  const handleMarkCompleted = (bookingId: string) => {
    const res = completeBookingAction(bookingId);
    setBookingFeedback((prev) => ({
      ...prev,
      [bookingId]: res,
    }));
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--fg)] sm:text-3xl">
          Mentor Desk
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Publish skill offers and mark taught sessions completed as{" "}
          <span className="font-semibold text-[var(--fg)]">{activeMember.name}</span>.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Offer Builder */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-[var(--fg)]">
            Create a New Skill Offer
          </h2>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Requires non-blank title, cost 1–5 credits, and at least one slot within 7 days.
          </p>

          <form onSubmit={handleSubmitOffer} noValidate className="mt-4 space-y-4">
            <div>
              <label htmlFor="offer-title" className="mb-1 block text-xs font-semibold text-[var(--fg)]">
                Skill Title
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Postgres Indexing Clinic"
                className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="offer-category" className="mb-1 block text-xs font-semibold text-[var(--fg)]">
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                  className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="offer-level" className="mb-1 block text-xs font-semibold text-[var(--fg)]">
                  Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                >
                  {SKILL_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="offer-duration" className="mb-1 block text-xs font-semibold text-[var(--fg)]">
                  Duration
                </label>
                <select
                  id="offer-duration"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value) as DurationMinutes)}
                  className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                >
                  <option value={30}>30 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              <div>
                <label htmlFor="offer-cost" className="mb-1 block text-xs font-semibold text-[var(--fg)]">
                  Credit Cost (1–5)
                </label>
                <input
                  id="offer-cost"
                  type="number"
                  min={1}
                  max={5}
                  step={1}
                  value={cost}
                  onChange={(e) => setCost(Number(e.target.value))}
                  className="font-mono-tabular h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="offer-desc" className="mb-1 block text-xs font-semibold text-[var(--fg)]">
                Short Description (optional)
              </label>
              <textarea
                id="offer-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What learners will practice in this session..."
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] p-3 text-sm text-[var(--fg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </div>

            {/* Multi-Slot Builder */}
            <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <div className="flex items-center justify-between">
                <label htmlFor="slot-datetime" className="text-xs font-semibold text-[var(--fg)]">
                  Time Slots ({slotsIso.length})
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => addQuickSlot(4)}
                    className="rounded-md border border-[var(--border-strong)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg)] hover:bg-[var(--bg-muted)]"
                  >
                    +4h
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuickSlot(28)}
                    className="rounded-md border border-[var(--border-strong)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg)] hover:bg-[var(--bg-muted)]"
                  >
                    +1d
                  </button>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  id="slot-datetime"
                  type="datetime-local"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                  className="font-mono-tabular h-9 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 text-xs text-[var(--fg)]"
                />
                <button
                  type="button"
                  onClick={addSlotFromInput}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--bg-muted)]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Slot
                </button>
              </div>

              {slotsIso.length === 0 ? (
                <p className="text-[11px] text-[var(--fg-muted)]">
                  No slots added yet. Add at least one slot before publishing.
                </p>
              ) : (
                <ul className="space-y-1.5 pt-1">
                  {slotsIso.map((iso, idx) => (
                    <li
                      key={`${iso}-${idx}`}
                      className="font-mono-tabular flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs"
                    >
                      <span>{formatDateTime(iso)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSlotsIso((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove slot ${idx + 1}`}
                        className="rounded p-1 text-[var(--bad)] hover:bg-[var(--bad-soft)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {formFeedback && (
              <div
                role="alert"
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-medium ${
                  formFeedback.ok
                    ? "border-[var(--good)] bg-[var(--good-soft)] text-[var(--good)]"
                    : "border-[var(--bad)] bg-[var(--bad-soft)] text-[var(--bad)]"
                }`}
              >
                {formFeedback.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{formFeedback.message}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              Publish Offer
            </button>
          </form>
        </section>

        {/* Right column: Incoming Bookings + My Offers */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h2 className="font-display text-lg font-bold text-[var(--fg)]">
                Bookings on Your Offers ({mentorBookings.length})
              </h2>
              <span className="text-xs text-[var(--fg-muted)]">Sorted by start time</span>
            </div>

            {mentorBookings.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--fg-muted)]">
                No learners have booked {activeMember.name}&apos;s offers yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {mentorBookings.map((booking) => {
                  const learnerName = getMemberName(state, booking.learnerId);
                  const startMs = Date.parse(booking.startIso);
                  const hasStarted = nowMs >= startMs;
                  const fb = bookingFeedback[booking.id];

                  return (
                    <div
                      key={booking.id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono-tabular rounded border border-[var(--border-strong)] px-1.5 py-0.5 text-[11px] font-bold">
                              {booking.id}
                            </span>
                            <span
                              className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                                booking.status === "Booked"
                                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                                  : booking.status === "Completed"
                                    ? "bg-[var(--good-soft)] text-[var(--good)]"
                                    : "bg-[var(--bg-muted)] text-[var(--fg-muted)]"
                              }`}
                            >
                              {booking.status}
                            </span>
                            {booking.status === "Booked" && (
                              <span
                                className={`font-mono-tabular text-[11px] font-medium ${
                                  hasStarted ? "text-[var(--good)]" : "text-[var(--warn)]"
                                }`}
                              >
                                {hasStarted
                                  ? "Started · ready to complete"
                                  : `Starts in ${formatCountdownMs(startMs - nowMs)}`}
                              </span>
                            )}
                          </div>

                          <p className="font-display font-semibold text-[var(--fg)]">
                            {booking.skillTitle}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--fg-muted)]">
                            <span className="inline-flex items-center gap-1">
                              <User className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                              Learner: <strong className="text-[var(--fg)]">{learnerName}</strong>
                            </span>
                            <span className="font-mono-tabular inline-flex items-center gap-1">
                              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                              {hydrated ? formatTimeRange(booking.startIso, booking.endIso) : "—"}
                            </span>
                            <span className="font-mono-tabular inline-flex items-center gap-1 font-semibold text-[var(--fg)]">
                              <Coins className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                              +{booking.cost} cr
                            </span>
                          </div>
                        </div>

                        {booking.status !== "Completed" && (
                          <button
                            type="button"
                            onClick={() => handleMarkCompleted(booking.id)}
                            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                              booking.status === "Booked" && hasStarted
                                ? "bg-[var(--good)] text-[var(--good-fg)] hover:opacity-90"
                                : "border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--fg)] hover:bg-[var(--bg-muted)]"
                            }`}
                          >
                            Mark Completed
                          </button>
                        )}
                      </div>

                      {fb && (
                        <div
                          role="status"
                          className={`mt-2.5 flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                            fb.ok
                              ? "border-[var(--good)]/50 bg-[var(--good-soft)] text-[var(--good)]"
                              : "border-[var(--bad)]/50 bg-[var(--bad-soft)] text-[var(--bad)]"
                          }`}
                        >
                          {fb.ok ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{fb.message}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
            <h2 className="font-display text-lg font-bold text-[var(--fg)]">
              Your Published Offers ({myOffers.length})
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {myOffers.map((offer) => {
                const open = getOpenSlotsCount(offer, nowMs);
                const avg = getOfferAverageRating(offer);
                return (
                  <div
                    key={offer.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5"
                  >
                    <p className="text-[11px] font-medium text-[var(--fg-muted)]">
                      {offer.category} · {offer.level} · {offer.duration}m
                    </p>
                    <p className="font-display mt-1 font-semibold text-[var(--fg)]">
                      {offer.title}
                    </p>
                    <div className="font-mono-tabular mt-2 flex items-center justify-between text-xs text-[var(--fg-muted)]">
                      <span>{offer.cost} cr</span>
                      <span>
                        {open} open / {offer.slots.length} total
                      </span>
                      <span>
                        {offer.ratingCount > 0 ? `${avg.toFixed(1)}★ (${offer.ratingCount})` : "Unrated"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[var(--fg)]">
              <Award className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
              Mentor Leaderboard (All Members)
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
                    <th className="py-2 pr-3">Rank</th>
                    <th className="py-2 pr-3">Mentor</th>
                    <th className="py-2 pr-3 text-right">Completed</th>
                    <th className="py-2 pr-3 text-right">Earned</th>
                    <th className="py-2 text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {leaderboard.map((row, idx) => (
                    <tr
                      key={row.member.id}
                      className={
                        row.member.id === activeMember.id ? "bg-[var(--accent-soft)]/35" : ""
                      }
                    >
                      <td className="font-mono-tabular py-2.5 pr-3 font-bold text-[var(--accent)]">
                        #{idx + 1}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-[var(--fg)]">
                        {row.member.name}
                      </td>
                      <td className="font-mono-tabular py-2.5 pr-3 text-right font-semibold">
                        {row.completedCount}
                      </td>
                      <td className="font-mono-tabular py-2.5 pr-3 text-right text-[var(--good)]">
                        +{row.creditsEarned} cr
                      </td>
                      <td className="font-mono-tabular py-2.5 text-right text-[var(--fg-muted)]">
                        <span className="inline-flex items-center justify-end gap-1">
                          <Star
                            className="h-3.5 w-3.5 fill-[var(--accent)] text-[var(--accent)]"
                            aria-hidden="true"
                          />
                          {row.ratingCount > 0 ? row.averageRating.toFixed(1) : "—"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
