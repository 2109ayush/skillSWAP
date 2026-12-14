import {
  ActionResult,
  Booking,
  CATEGORIES,
  Category,
  DurationMinutes,
  LedgerEntry,
  Member,
  SKILL_LEVELS,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
  TimeSlot,
} from "./types";

export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function toMs(now: Date | number | string = new Date()): number {
  if (typeof now === "number") return now;
  if (now instanceof Date) return now.getTime();
  return Date.parse(now);
}

export function toIso(ms: number): string {
  return new Date(ms).toISOString();
}

export function getMember(state: SkillSwapState, memberId: string): Member | undefined {
  return state.members.find((m) => m.id === memberId);
}

export function getMemberName(state: SkillSwapState, memberId: string): string {
  return getMember(state, memberId)?.name ?? "Unknown Member";
}

/**
 * Derived balance = 10 + sum of member's ledger entries.
 * Never stored directly so wallet and ledger cannot disagree.
 */
export function getMemberBalance(state: SkillSwapState, memberId: string): number {
  const delta = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return STARTING_CREDITS + delta;
}

export interface LedgerRow extends LedgerEntry {
  runningBalance: number;
}

export interface WalletSummary {
  balance: number;
  startingCredits: number;
  totalEarned: number;
  totalSpent: number;
  totalRefunded: number;
  netLedgerSum: number;
  reconciled: boolean;
  entriesChronological: LedgerRow[];
  entriesNewestFirst: LedgerRow[];
}

export function getWalletSummary(state: SkillSwapState, memberId: string): WalletSummary {
  const memberEntries = state.ledger
    .filter((e) => e.memberId === memberId)
    .slice()
    .sort((a, b) => Date.parse(a.createdAtIso) - Date.parse(b.createdAtIso));

  let running = STARTING_CREDITS;
  let totalEarned = 0;
  let totalSpent = 0;
  let totalRefunded = 0;
  let netLedgerSum = 0;

  const entriesChronological: LedgerRow[] = memberEntries.map((entry) => {
    running += entry.amount;
    netLedgerSum += entry.amount;
    if (entry.type === "earning") {
      totalEarned += entry.amount;
    } else if (entry.type === "booking") {
      totalSpent += Math.abs(entry.amount);
    } else if (entry.type === "refund") {
      totalRefunded += entry.amount;
    }
    return {
      ...entry,
      runningBalance: running,
    };
  });

  const balance = getMemberBalance(state, memberId);
  return {
    balance,
    startingCredits: STARTING_CREDITS,
    totalEarned,
    totalSpent,
    totalRefunded,
    netLedgerSum,
    reconciled: balance === STARTING_CREDITS + netLedgerSum && running === balance,
    entriesChronological,
    entriesNewestFirst: [...entriesChronological].reverse(),
  };
}

export function getActiveBookingsCount(state: SkillSwapState, memberId: string): number {
  return state.bookings.filter(
    (b) => b.learnerId === memberId && b.status === "Booked"
  ).length;
}

export function getOfferAverageRating(offer: SkillOffer): number {
  if (offer.ratingCount === 0) return 0;
  return Number((offer.ratingSum / offer.ratingCount).toFixed(2));
}

export function getOpenSlots(
  offer: SkillOffer,
  now: Date | number | string = new Date()
): TimeSlot[] {
  const nowMs = toMs(now);
  return offer.slots
    .filter((slot) => slot.bookedByBookingId === null && Date.parse(slot.startIso) > nowMs)
    .slice()
    .sort((a, b) => Date.parse(a.startIso) - Date.parse(b.startIso));
}

export function getOpenSlotsCount(
  offer: SkillOffer,
  now: Date | number | string = new Date()
): number {
  return getOpenSlots(offer, now).length;
}

export function slotsOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number
): boolean {
  return startA < endB && startB < endA;
}

export function switchActiveMember(
  state: SkillSwapState,
  memberId: string
): ActionResult {
  if (!getMember(state, memberId)) {
    return {
      ok: false,
      message: "Selected member does not exist.",
      state,
    };
  }
  return {
    ok: true,
    message: `Switched active member to ${getMemberName(state, memberId)}.`,
    state: {
      ...state,
      activeMemberId: memberId,
    },
  };
}

export interface BookSlotInput {
  memberId: string;
  offerId: string;
  slotId: string;
  now?: Date | number | string;
}

export function bookSlot(
  state: SkillSwapState,
  input: BookSlotInput
): ActionResult<Booking> {
  const nowMs = toMs(input.now);
  const nowIso = toIso(nowMs);

  const member = getMember(state, input.memberId);
  if (!member) {
    return { ok: false, message: "Member not found.", state };
  }

  const offer = state.offers.find((o) => o.id === input.offerId);
  if (!offer) {
    return { ok: false, message: "Skill offer not found.", state };
  }

  const slot = offer.slots.find((s) => s.id === input.slotId);
  if (!slot) {
    return { ok: false, message: "Time slot not found.", state };
  }

  // 1. Own offer
  if (offer.mentorId === input.memberId) {
    return {
      ok: false,
      message: "You cannot book your own offer.",
      state,
    };
  }

  // 2. Slot already taken, or start <= now
  if (slot.bookedByBookingId !== null) {
    return {
      ok: false,
      message: "Slot unavailable: this time slot is already taken by another learner.",
      state,
    };
  }

  const slotStartMs = Date.parse(slot.startIso);
  const slotEndMs = Date.parse(slot.endIso);
  if (Number.isNaN(slotStartMs) || slotStartMs <= nowMs) {
    return {
      ok: false,
      message: "Slot unavailable: this time slot is in the past.",
      state,
    };
  }

  // 3. Not enough credits
  const available = getMemberBalance(state, input.memberId);
  if (available < offer.cost) {
    return {
      ok: false,
      message: `Not enough credits: you need ${offer.cost} credits, but only have ${available} available.`,
      state,
    };
  }

  // 4. Already 3 bookings with status Booked
  const activeCount = getActiveBookingsCount(state, input.memberId);
  if (activeCount >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      message: `Booking limit reached: you already have ${activeCount} of ${MAX_ACTIVE_BOOKINGS} active bookings.`,
      state,
    };
  }

  // 5. Overlaps a Booked session of this member (as learner or mentor)
  const conflictingBooking = state.bookings.find((b) => {
    if (b.status !== "Booked") return false;
    if (b.learnerId !== input.memberId && b.mentorId !== input.memberId) return false;
    return slotsOverlap(slotStartMs, slotEndMs, Date.parse(b.startIso), Date.parse(b.endIso));
  });

  if (conflictingBooking) {
    return {
      ok: false,
      message: `Time conflict: this slot overlaps your booked session "${conflictingBooking.skillTitle}".`,
      state,
    };
  }

  // Atomic commit
  const seq = state.nextSequence;
  const bookingId = `SS-${seq}`;
  const ledgerId = `LED-${seq}`;

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId: input.memberId,
    mentorId: offer.mentorId,
    skillTitle: offer.title,
    category: offer.category,
    startIso: slot.startIso,
    endIso: slot.endIso,
    cost: offer.cost,
    status: "Booked",
    createdAtIso: nowIso,
  };

  const newLedgerEntry: LedgerEntry = {
    id: ledgerId,
    memberId: input.memberId,
    type: "booking",
    amount: -offer.cost,
    createdAtIso: nowIso,
    bookingId,
    skillTitle: offer.title,
    note: `Booked with ${getMemberName(state, offer.mentorId)}`,
  };

  const nextOffers = state.offers.map((o) =>
    o.id !== offer.id
      ? o
      : {
          ...o,
          slots: o.slots.map((s) =>
            s.id === slot.id ? { ...s, bookedByBookingId: bookingId } : s
          ),
        }
  );

  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    bookings: [...state.bookings, newBooking],
    ledger: [...state.ledger, newLedgerEntry],
    nextSequence: seq + 1,
  };

  return {
    ok: true,
    message: `Session booked! Confirmation ID: ${bookingId}. ${offer.cost} credits deducted.`,
    state: nextState,
    data: newBooking,
  };
}

export interface RefundPreview {
  eligible: boolean;
  reason?: string;
  isFullRefund: boolean;
  refundAmount: number;
  forfeitedAmount: number;
  msUntilFullRefundDeadline: number;
}

export function getCancellationPreview(
  booking: Booking,
  now: Date | number | string = new Date()
): RefundPreview {
  const nowMs = toMs(now);
  const startMs = Date.parse(booking.startIso);
  const deadlineMs = startMs - TWO_HOURS_MS;
  const msUntilFullRefundDeadline = deadlineMs - nowMs;

  if (booking.status !== "Booked") {
    return {
      eligible: false,
      reason:
        booking.status === "Completed"
          ? "Completed sessions cannot be cancelled."
          : "This session is already cancelled.",
      isFullRefund: false,
      refundAmount: 0,
      forfeitedAmount: 0,
      msUntilFullRefundDeadline,
    };
  }

  if (nowMs >= startMs) {
    return {
      eligible: false,
      reason: "Cannot cancel a session after its start time.",
      isFullRefund: false,
      refundAmount: 0,
      forfeitedAmount: 0,
      msUntilFullRefundDeadline,
    };
  }

  const timeRemaining = startMs - nowMs;
  const isFullRefund = timeRemaining >= TWO_HOURS_MS;
  const refundAmount = isFullRefund ? booking.cost : Math.floor(booking.cost / 2);
  const forfeitedAmount = booking.cost - refundAmount;

  return {
    eligible: true,
    isFullRefund,
    refundAmount,
    forfeitedAmount,
    msUntilFullRefundDeadline,
  };
}

export interface BookingActionInput {
  memberId: string;
  bookingId: string;
  now?: Date | number | string;
}

export function cancelBooking(
  state: SkillSwapState,
  input: BookingActionInput
): ActionResult<{ refundAmount: number; forfeitedAmount: number }> {
  const nowMs = toMs(input.now);
  const nowIso = toIso(nowMs);

  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) {
    return { ok: false, message: "Booking not found.", state };
  }

  if (booking.learnerId !== input.memberId) {
    return {
      ok: false,
      message: "Only the learner who booked this session can cancel it.",
      state,
    };
  }

  const preview = getCancellationPreview(booking, nowMs);
  if (!preview.eligible) {
    return {
      ok: false,
      message: preview.reason ?? "This booking cannot be cancelled.",
      state,
    };
  }

  const seq = state.nextSequence;
  const ledgerId = `LED-${seq}`;

  const refundNote = preview.isFullRefund
    ? "Full refund (cancelled 2+ hours before start)"
    : `50% rounded-down refund (${preview.forfeitedAmount} credit${
        preview.forfeitedAmount === 1 ? "" : "s"
      } forfeited, under 2 hours before start)`;

  const newLedgerEntry: LedgerEntry = {
    id: ledgerId,
    memberId: input.memberId,
    type: "refund",
    amount: preview.refundAmount,
    createdAtIso: nowIso,
    bookingId: booking.id,
    skillTitle: booking.skillTitle,
    note: refundNote,
  };

  const nextBookings = state.bookings.map((b) =>
    b.id !== booking.id
      ? b
      : {
          ...b,
          status: "Cancelled" as const,
          cancelledAtIso: nowIso,
          refundAmount: preview.refundAmount,
          forfeitedAmount: preview.forfeitedAmount,
        }
  );

  const nextOffers = state.offers.map((o) =>
    o.id !== booking.offerId
      ? o
      : {
          ...o,
          slots: o.slots.map((s) =>
            s.id === booking.slotId ? { ...s, bookedByBookingId: null } : s
          ),
        }
  );

  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    bookings: nextBookings,
    ledger: [...state.ledger, newLedgerEntry],
    nextSequence: seq + 1,
  };

  const msg =
    preview.forfeitedAmount > 0
      ? `Booking ${booking.id} cancelled. Refunded ${preview.refundAmount} credit(s); ${preview.forfeitedAmount} credit(s) forfeited. Slot reopened.`
      : `Booking ${booking.id} cancelled. Full refund of ${preview.refundAmount} credit(s) issued. Slot reopened.`;

  return {
    ok: true,
    message: msg,
    state: nextState,
    data: {
      refundAmount: preview.refundAmount,
      forfeitedAmount: preview.forfeitedAmount,
    },
  };
}

export function completeBooking(
  state: SkillSwapState,
  input: BookingActionInput
): ActionResult<Booking> {
  const nowMs = toMs(input.now);
  const nowIso = toIso(nowMs);

  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) {
    return { ok: false, message: "Booking not found.", state };
  }

  if (booking.mentorId !== input.memberId) {
    return {
      ok: false,
      message: "Only the session mentor can mark it as completed.",
      state,
    };
  }

  if (booking.status === "Cancelled") {
    return {
      ok: false,
      message: "Cancelled sessions cannot be marked as completed.",
      state,
    };
  }

  if (booking.status === "Completed") {
    return {
      ok: false,
      message: "This session is already marked as completed.",
      state,
    };
  }

  const startMs = Date.parse(booking.startIso);
  if (nowMs < startMs) {
    return {
      ok: false,
      message: "Cannot mark completed before the session start time.",
      state,
    };
  }

  // Guard against duplicate earning entry
  const alreadyPaid = state.ledger.some(
    (e) => e.bookingId === booking.id && e.type === "earning"
  );
  if (alreadyPaid) {
    return {
      ok: false,
      message: "Credits for this session have already been paid.",
      state,
    };
  }

  const seq = state.nextSequence;
  const ledgerId = `LED-${seq}`;

  const earningEntry: LedgerEntry = {
    id: ledgerId,
    memberId: booking.mentorId,
    type: "earning",
    amount: booking.cost,
    createdAtIso: nowIso,
    bookingId: booking.id,
    skillTitle: booking.skillTitle,
    note: `Completed session with ${getMemberName(state, booking.learnerId)}`,
  };

  const updatedBooking: Booking = {
    ...booking,
    status: "Completed",
    completedAtIso: nowIso,
  };

  const nextState: SkillSwapState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
    ledger: [...state.ledger, earningEntry],
    nextSequence: seq + 1,
  };

  return {
    ok: true,
    message: `Session ${booking.id} completed! You earned ${booking.cost} credits.`,
    state: nextState,
    data: updatedBooking,
  };
}

export interface RateBookingInput {
  memberId: string;
  bookingId: string;
  rating: number;
  now?: Date | number | string;
}

export function rateBooking(
  state: SkillSwapState,
  input: RateBookingInput
): ActionResult<{ averageRating: number; ratingCount: number }> {
  const nowMs = toMs(input.now);
  const nowIso = toIso(nowMs);

  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) {
    return { ok: false, message: "Booking not found.", state };
  }

  if (booking.learnerId !== input.memberId) {
    return {
      ok: false,
      message: "Only the learner who attended this session can rate it.",
      state,
    };
  }

  if (booking.status !== "Completed") {
    return {
      ok: false,
      message: "Only completed sessions can be rated.",
      state,
    };
  }

  if (booking.rating !== undefined) {
    return {
      ok: false,
      message: `Already rated (${booking.rating}/5). Each completed session can only be rated once.`,
      state,
    };
  }

  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return {
      ok: false,
      message: "Rating must be a whole number from 1 to 5.",
      state,
    };
  }

  let updatedOffer: SkillOffer | undefined;
  const nextOffers = state.offers.map((o) => {
    if (o.id !== booking.offerId) return o;
    updatedOffer = {
      ...o,
      ratingSum: o.ratingSum + input.rating,
      ratingCount: o.ratingCount + 1,
    };
    return updatedOffer;
  });

  const nextBookings = state.bookings.map((b) =>
    b.id !== booking.id
      ? b
      : {
          ...b,
          rating: input.rating,
          ratedAtIso: nowIso,
        }
  );

  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    bookings: nextBookings,
  };

  return {
    ok: true,
    message: `Rated "${booking.skillTitle}" ${input.rating}/5. Thank you!`,
    state: nextState,
    data: {
      averageRating: updatedOffer ? getOfferAverageRating(updatedOffer) : input.rating,
      ratingCount: updatedOffer ? updatedOffer.ratingCount : 1,
    },
  };
}

export interface CreateOfferInput {
  memberId: string;
  title: string;
  category: Category;
  level: SkillLevel;
  duration: DurationMinutes;
  cost: number;
  description?: string;
  slotStartsIso: string[];
  now?: Date | number | string;
}

export function createOffer(
  state: SkillSwapState,
  input: CreateOfferInput
): ActionResult<SkillOffer> {
  const nowMs = toMs(input.now);
  const nowIso = toIso(nowMs);

  if (!getMember(state, input.memberId)) {
    return { ok: false, message: "Mentor not found.", state };
  }

  const trimmedTitle = input.title.trim();
  if (trimmedTitle.length === 0) {
    return {
      ok: false,
      message: "Offer title cannot be blank.",
      state,
    };
  }

  if (!CATEGORIES.includes(input.category)) {
    return {
      ok: false,
      message: "Please choose a valid skill category.",
      state,
    };
  }

  if (!SKILL_LEVELS.includes(input.level)) {
    return {
      ok: false,
      message: "Level must be Beginner, Intermediate, or Advanced.",
      state,
    };
  }

  if (input.duration !== 30 && input.duration !== 60) {
    return {
      ok: false,
      message: "Duration must be 30 or 60 minutes.",
      state,
    };
  }

  if (!Number.isInteger(input.cost) || input.cost < 1 || input.cost > 5) {
    return {
      ok: false,
      message: "Credit cost must be a whole number between 1 and 5.",
      state,
    };
  }

  if (!Array.isArray(input.slotStartsIso) || input.slotStartsIso.length === 0) {
    return {
      ok: false,
      message: "Add at least one upcoming time slot within the next 7 days.",
      state,
    };
  }

  const durationMs = input.duration * 60 * 1000;
  const maxAllowedMs = nowMs + SEVEN_DAYS_MS;
  const parsedSlots: Array<{ startMs: number; endMs: number }> = [];

  for (let i = 0; i < input.slotStartsIso.length; i++) {
    const startMs = Date.parse(input.slotStartsIso[i]);
    if (Number.isNaN(startMs)) {
      return {
        ok: false,
        message: `Time slot #${i + 1} is invalid.`,
        state,
      };
    }
    if (startMs <= nowMs) {
      return {
        ok: false,
        message: `Time slot #${i + 1} cannot be in the past.`,
        state,
      };
    }
    if (startMs > maxAllowedMs) {
      return {
        ok: false,
        message: `Time slot #${i + 1} must be within the next 7 days.`,
        state,
      };
    }
    const endMs = startMs + durationMs;
    for (let j = 0; j < parsedSlots.length; j++) {
      const prev = parsedSlots[j];
      if (prev.startMs === startMs) {
        return {
          ok: false,
          message: "Duplicate time slots are not allowed.",
          state,
        };
      }
      if (slotsOverlap(startMs, endMs, prev.startMs, prev.endMs)) {
        return {
          ok: false,
          message: "Offer time slots cannot overlap each other.",
          state,
        };
      }
    }
    parsedSlots.push({ startMs, endMs });
  }

  parsedSlots.sort((a, b) => a.startMs - b.startMs);

  const seq = state.nextSequence;
  const offerId = `OFF-${seq}`;
  const slots: TimeSlot[] = parsedSlots.map((p, idx) => ({
    id: `SLOT-${seq}-${idx + 1}`,
    startIso: toIso(p.startMs),
    endIso: toIso(p.endMs),
    bookedByBookingId: null,
  }));

  const newOffer: SkillOffer = {
    id: offerId,
    mentorId: input.memberId,
    title: trimmedTitle,
    category: input.category,
    level: input.level,
    duration: input.duration,
    cost: input.cost,
    description:
      input.description?.trim() ||
      `Hands-on ${input.duration}-minute ${input.level.toLowerCase()} session on ${trimmedTitle}.`,
    slots,
    ratingSum: 0,
    ratingCount: 0,
    createdAtIso: nowIso,
  };

  return {
    ok: true,
    message: `Offer "${trimmedTitle}" published with ${slots.length} slot(s).`,
    state: {
      ...state,
      offers: [newOffer, ...state.offers],
      nextSequence: seq + 1,
    },
    data: newOffer,
  };
}

export type MarketplaceSort =
  | "rating_desc"
  | "cost_asc"
  | "cost_desc"
  | "open_slots_desc";

export interface MarketplaceQuery {
  search?: string;
  category?: Category | "All";
  level?: SkillLevel | "All";
  sortBy?: MarketplaceSort;
}

export function filterAndSortOffers(
  state: SkillSwapState,
  query: MarketplaceQuery,
  now: Date | number | string = new Date()
): SkillOffer[] {
  const nowMs = toMs(now);
  const searchTerm = (query.search ?? "").trim().toLowerCase();

  const filtered = state.offers.filter((offer) => {
    if (query.category && query.category !== "All" && offer.category !== query.category) {
      return false;
    }
    if (query.level && query.level !== "All" && offer.level !== query.level) {
      return false;
    }
    if (searchTerm.length > 0) {
      const mentorName = getMemberName(state, offer.mentorId).toLowerCase();
      const titleMatch = offer.title.toLowerCase().includes(searchTerm);
      const mentorMatch = mentorName.includes(searchTerm);
      if (!titleMatch && !mentorMatch) return false;
    }
    return true;
  });

  const sortBy = query.sortBy ?? "rating_desc";
  return filtered.slice().sort((a, b) => {
    if (sortBy === "cost_asc") {
      return a.cost - b.cost || getOfferAverageRating(b) - getOfferAverageRating(a);
    }
    if (sortBy === "cost_desc") {
      return b.cost - a.cost || getOfferAverageRating(b) - getOfferAverageRating(a);
    }
    if (sortBy === "open_slots_desc") {
      return getOpenSlotsCount(b, nowMs) - getOpenSlotsCount(a, nowMs);
    }
    // rating_desc default
    const diff = getOfferAverageRating(b) - getOfferAverageRating(a);
    if (diff !== 0) return diff;
    return getOpenSlotsCount(b, nowMs) - getOpenSlotsCount(a, nowMs);
  });
}

export interface OfferRecommendation {
  offer: SkillOffer;
  reason: string;
}

export function getRecommendations(
  state: SkillSwapState,
  memberId: string,
  now: Date | number | string = new Date(),
  limit = 3
): OfferRecommendation[] {
  const nowMs = toMs(now);
  const memberBookings = state.bookings.filter((b) => b.learnerId === memberId);
  const bookedCategories = new Set(memberBookings.map((b) => b.category));
  const alreadyBookedOfferIds = new Set(
    memberBookings.filter((b) => b.status === "Booked").map((b) => b.offerId)
  );

  const candidates = state.offers.filter(
    (offer) =>
      offer.mentorId !== memberId &&
      getOpenSlotsCount(offer, nowMs) > 0 &&
      !alreadyBookedOfferIds.has(offer.id)
  );

  const scored = candidates.map((offer) => {
    const categoryMatch = bookedCategories.has(offer.category);
    const avg = getOfferAverageRating(offer);
    const openCount = getOpenSlotsCount(offer, nowMs);
    const score = (categoryMatch ? 100 : 0) + avg * 10 + openCount;
    const reason = categoryMatch
      ? `Matches your ${offer.category} booking history`
      : avg > 0
        ? `Top rated peer skill (${avg.toFixed(1)}★)`
        : `${openCount} open slot${openCount === 1 ? "" : "s"} this week`;
    return { offer, reason, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(({ offer, reason }) => ({ offer, reason }));
}

export interface MentorStat {
  member: Member;
  completedCount: number;
  creditsEarned: number;
  averageRating: number;
  ratingCount: number;
}

export function getTopMentors(state: SkillSwapState): MentorStat[] {
  return state.members
    .map((member) => {
      const completed = state.bookings.filter(
        (b) => b.mentorId === member.id && b.status === "Completed"
      );
      const creditsEarned = completed.reduce((sum, b) => sum + b.cost, 0);
      const memberOffers = state.offers.filter((o) => o.mentorId === member.id);
      const ratingSum = memberOffers.reduce((s, o) => s + o.ratingSum, 0);
      const ratingCount = memberOffers.reduce((s, o) => s + o.ratingCount, 0);
      return {
        member,
        completedCount: completed.length,
        creditsEarned,
        averageRating: ratingCount === 0 ? 0 : Number((ratingSum / ratingCount).toFixed(2)),
        ratingCount,
      };
    })
    .sort(
      (a, b) =>
        b.completedCount - a.completedCount ||
        b.creditsEarned - a.creditsEarned ||
        b.averageRating - a.averageRating
    );
}
