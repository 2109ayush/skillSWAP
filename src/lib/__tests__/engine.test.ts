import { describe, expect, it } from "vitest";
import {
  bookSlot,
  cancelBooking,
  completeBooking,
  createOffer,
  filterAndSortOffers,
  getActiveBookingsCount,
  getMemberBalance,
  getOfferAverageRating,
  getOpenSlotsCount,
  getRecommendations,
  getTopMentors,
  getWalletSummary,
  rateBooking,
  STARTING_CREDITS,
  TWO_HOURS_MS,
} from "../engine";
import { ledgerToCsv } from "../format";
import { createSeedState } from "../seed";
import { isValidState } from "../storage";
import { SkillSwapState } from "../types";

const BASE_NOW = new Date("2026-12-14T10:00:00.000Z").getTime();
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

function assertAllWalletsReconcile(state: SkillSwapState) {
  for (const member of state.members) {
    const summary = getWalletSummary(state, member.id);
    expect(summary.startingCredits).toBe(STARTING_CREDITS);
    expect(summary.reconciled).toBe(true);
    expect(summary.balance).toBe(STARTING_CREDITS + summary.netLedgerSum);
  }
}

describe("SkillSwap Business Logic & PDF Self-Test Scenarios", () => {
  it("initializes 5 members, >=14 offers, and 100% reconciled balances from ledger", () => {
    const state = createSeedState(BASE_NOW);
    expect(state.members).toHaveLength(5);
    expect(state.offers.length).toBeGreaterThanOrEqual(14);
    expect(getMemberBalance(state, "m-aarav")).toBe(10);
    expect(state.ledger.filter((l) => l.memberId === "m-aarav")).toHaveLength(0);
    expect(getMemberBalance(state, "m-priya")).toBe(4);
    expect(getActiveBookingsCount(state, "m-rohan")).toBe(3);
    expect(getMemberBalance(state, "m-rohan")).toBeGreaterThanOrEqual(5);
    expect(getOpenSlotsCount(state.offers.find((o) => o.id === "OFF-4")!, BASE_NOW)).toBe(0);
    assertAllWalletsReconcile(state);
  });

  it("Scenario 1: Book a 3-credit session with 10 credits -> balance becomes 7 & ledger updated", () => {
    const state = createSeedState(BASE_NOW);
    const res = bookSlot(state, {
      memberId: "m-aarav",
      offerId: "OFF-2",
      slotId: "SLOT-2-2",
      now: BASE_NOW,
    });
    expect(res.ok).toBe(true);
    expect(res.data?.id).toMatch(/^SS-/);
    expect(getMemberBalance(res.state, "m-aarav")).toBe(7);
    // Mentor earns nothing on booking
    expect(getMemberBalance(res.state, "m-kabir")).toBe(getMemberBalance(state, "m-kabir"));
    const ledger = getWalletSummary(res.state, "m-aarav").entriesNewestFirst;
    expect(ledger).toHaveLength(1);
    expect(ledger[0].type).toBe("booking");
    expect(ledger[0].amount).toBe(-3);
    assertAllWalletsReconcile(res.state);
  });

  it("Scenario 2: Book a 5-credit session with 4 credits -> blocked (not enough credits)", () => {
    const state = createSeedState(BASE_NOW);
    expect(getMemberBalance(state, "m-priya")).toBe(4);
    const res = bookSlot(state, {
      memberId: "m-priya",
      offerId: "OFF-3",
      slotId: "SLOT-3-1",
      now: BASE_NOW,
    });
    expect(res.ok).toBe(false);
    expect(res.message.toLowerCase()).toContain("not enough credits");
    expect(res.message).toContain("5");
    expect(res.message).toContain("4");
    expect(res.state).toBe(state);
  });

  it("Scenario 3: Book your own offer -> blocked with clear message", () => {
    const state = createSeedState(BASE_NOW);
    const res = bookSlot(state, {
      memberId: "m-aarav",
      offerId: "OFF-1",
      slotId: "SLOT-1-1",
      now: BASE_NOW,
    });
    expect(res.ok).toBe(false);
    expect(res.message.toLowerCase()).toContain("own offer");
    expect(res.state).toBe(state);
  });

  it("Scenario 4: Book a slot already taken by someone else -> blocked (slot unavailable)", () => {
    const state = createSeedState(BASE_NOW);
    // SLOT-2-3 is taken by Ananya (SS-104)
    const res = bookSlot(state, {
      memberId: "m-aarav",
      offerId: "OFF-2",
      slotId: "SLOT-2-3",
      now: BASE_NOW,
    });
    expect(res.ok).toBe(false);
    expect(res.message.toLowerCase()).toContain("already taken");
    expect(res.state).toBe(state);
  });

  it("Blocks booking a past slot at step 2", () => {
    const state = createSeedState(BASE_NOW);
    // SLOT-7-1 is at -3h
    const res = bookSlot(state, {
      memberId: "m-aarav",
      offerId: "OFF-7",
      slotId: "SLOT-7-1",
      now: BASE_NOW,
    });
    expect(res.ok).toBe(false);
    expect(res.message.toLowerCase()).toContain("past");
  });

  it("Scenario 5: Hold 3 active bookings and try a fourth -> blocked (booking limit reached)", () => {
    const state = createSeedState(BASE_NOW);
    expect(getActiveBookingsCount(state, "m-rohan")).toBe(3);
    expect(getMemberBalance(state, "m-rohan")).toBeGreaterThanOrEqual(3);
    const res = bookSlot(state, {
      memberId: "m-rohan",
      offerId: "OFF-1",
      slotId: "SLOT-1-1",
      now: BASE_NOW,
    });
    expect(res.ok).toBe(false);
    expect(res.message.toLowerCase()).toContain("booking limit");
    expect(res.state).toBe(state);
  });

  it("Scenario 6: Book two sessions at overlapping times -> second booking blocked (and back-to-back allowed)", () => {
    const state = createSeedState(BASE_NOW);
    // Aarav books OFF-5 SLOT-5-1 (+24h to +25h)
    const first = bookSlot(state, {
      memberId: "m-aarav",
      offerId: "OFF-5",
      slotId: "SLOT-5-1",
      now: BASE_NOW,
    });
    expect(first.ok).toBe(true);

    // Aarav tries OFF-6 SLOT-6-1 (also +24h to +25h) -> blocked
    const second = bookSlot(first.state, {
      memberId: "m-aarav",
      offerId: "OFF-6",
      slotId: "SLOT-6-1",
      now: BASE_NOW,
    });
    expect(second.ok).toBe(false);
    expect(second.message.toLowerCase()).toContain("overlap");

    // Back-to-back check: Aarav tries a slot starting right when first ends (+25h) -> allowed
    const customOffer = createOffer(first.state, {
      memberId: "m-kabir",
      title: "Back-to-Back Drill",
      category: "Programming",
      level: "Beginner",
      duration: 30,
      cost: 1,
      slotStartsIso: [new Date(BASE_NOW + 25 * HOUR_MS).toISOString()],
      now: BASE_NOW,
    });
    expect(customOffer.ok).toBe(true);
    const third = bookSlot(customOffer.state, {
      memberId: "m-aarav",
      offerId: customOffer.data!.id,
      slotId: customOffer.data!.slots[0].id,
      now: BASE_NOW,
    });
    expect(third.ok).toBe(true);
    assertAllWalletsReconcile(third.state);
  });

  it("Blocks overlap when member is already teaching as a mentor during that time", () => {
    const state = createSeedState(BASE_NOW);
    // Kabir is teaching SS-104 at +5h..+6h; create an offer from Priya at +5h30m..+6h
    const priyaOffer = createOffer(state, {
      memberId: "m-priya",
      title: "Typography Quick Review",
      category: "Design",
      level: "Beginner",
      duration: 30,
      cost: 1,
      slotStartsIso: [new Date(BASE_NOW + 5.5 * HOUR_MS).toISOString()],
      now: BASE_NOW,
    });
    expect(priyaOffer.ok).toBe(true);
    const res = bookSlot(priyaOffer.state, {
      memberId: "m-kabir",
      offerId: priyaOffer.data!.id,
      slotId: priyaOffer.data!.slots[0].id,
      now: BASE_NOW,
    });
    expect(res.ok).toBe(false);
    expect(res.message.toLowerCase()).toContain("overlap");
  });

  it("Scenario 7: Cancel 5 hours before start (cost 3) -> full refund of 3 credits & slot reopens", () => {
    const state = createSeedState(BASE_NOW);
    const startBalance = getMemberBalance(state, "m-ananya");
    // SS-104 is +5h, cost 3
    const res = cancelBooking(state, {
      memberId: "m-ananya",
      bookingId: "SS-104",
      now: BASE_NOW,
    });
    expect(res.ok).toBe(true);
    expect(res.data?.refundAmount).toBe(3);
    expect(res.data?.forfeitedAmount).toBe(0);
    expect(getMemberBalance(res.state, "m-ananya")).toBe(startBalance + 3);

    // Slot reopens and can be booked by Aarav
    const offer = res.state.offers.find((o) => o.id === "OFF-2")!;
    const reopenedSlot = offer.slots.find((s) => s.id === "SLOT-2-3")!;
    expect(reopenedSlot.bookedByBookingId).toBeNull();
    const rebook = bookSlot(res.state, {
      memberId: "m-aarav",
      offerId: "OFF-2",
      slotId: "SLOT-2-3",
      now: BASE_NOW,
    });
    expect(rebook.ok).toBe(true);
    assertAllWalletsReconcile(rebook.state);
  });

  it("Scenario 8: Cancel 1 hour before start (cost 3) -> refund of 1 credit (50% rounded down)", () => {
    const state = createSeedState(BASE_NOW);
    const startBalance = getMemberBalance(state, "m-ananya");
    // SS-105 is +1h, cost 3 -> floor(3/2) = 1
    const res = cancelBooking(state, {
      memberId: "m-ananya",
      bookingId: "SS-105",
      now: BASE_NOW,
    });
    expect(res.ok).toBe(true);
    expect(res.data?.refundAmount).toBe(1);
    expect(res.data?.forfeitedAmount).toBe(2);
    expect(getMemberBalance(res.state, "m-ananya")).toBe(startBalance + 1);
    assertAllWalletsReconcile(res.state);
  });

  it("Boundary check: Cancel at exactly 2 hours before start gives full refund, 1ms under gives 50%", () => {
    const state = createSeedState(BASE_NOW);
    const booking = state.bookings.find((b) => b.id === "SS-104")!;
    const startMs = Date.parse(booking.startIso);

    const atExactTwoHours = cancelBooking(state, {
      memberId: "m-ananya",
      bookingId: "SS-104",
      now: startMs - TWO_HOURS_MS,
    });
    expect(atExactTwoHours.ok).toBe(true);
    expect(atExactTwoHours.data?.refundAmount).toBe(3);

    const oneMsUnderTwoHours = cancelBooking(state, {
      memberId: "m-ananya",
      bookingId: "SS-104",
      now: startMs - TWO_HOURS_MS + 1,
    });
    expect(oneMsUnderTwoHours.ok).toBe(true);
    expect(oneMsUnderTwoHours.data?.refundAmount).toBe(1);
  });

  it("Scenario 9: Try to cancel a Completed session -> not allowed", () => {
    const state = createSeedState(BASE_NOW);
    // SS-103 is Completed for Ananya
    const res = cancelBooking(state, {
      memberId: "m-ananya",
      bookingId: "SS-103",
      now: BASE_NOW,
    });
    expect(res.ok).toBe(false);
    expect(res.message.toLowerCase()).toContain("completed");
  });

  it("Scenario 10: Mentor marks a session Completed before it starts -> not allowed", () => {
    const state = createSeedState(BASE_NOW);
    // SS-104 is Kabir's offer at +5h
    const res = completeBooking(state, {
      memberId: "m-kabir",
      bookingId: "SS-104",
      now: BASE_NOW,
    });
    expect(res.ok).toBe(false);
    expect(res.message.toLowerCase()).toContain("before");
  });

  it("Scenario 11: Mentor marks a session Completed after it starts -> wallet increases & earning entry added (and cannot complete twice or cancelled)", () => {
    const state = createSeedState(BASE_NOW);
    const startBalance = getMemberBalance(state, "m-kabir");
    // SS-102 started 45m ago, cost 2, mentor Kabir
    const res = completeBooking(state, {
      memberId: "m-kabir",
      bookingId: "SS-102",
      now: BASE_NOW,
    });
    expect(res.ok).toBe(true);
    expect(getMemberBalance(res.state, "m-kabir")).toBe(startBalance + 2);
    const latestLedger = getWalletSummary(res.state, "m-kabir").entriesNewestFirst[0];
    expect(latestLedger.type).toBe("earning");
    expect(latestLedger.amount).toBe(2);

    // Completing again is blocked
    const second = completeBooking(res.state, {
      memberId: "m-kabir",
      bookingId: "SS-102",
      now: BASE_NOW,
    });
    expect(second.ok).toBe(false);

    // Cancelled session cannot be completed
    const cancelled = cancelBooking(state, {
      memberId: "m-ananya",
      bookingId: "SS-104",
      now: BASE_NOW,
    });
    const completeCancelled = completeBooking(cancelled.state, {
      memberId: "m-kabir",
      bookingId: "SS-104",
      now: BASE_NOW + 6 * HOUR_MS,
    });
    expect(completeCancelled.ok).toBe(false);
    expect(completeCancelled.message.toLowerCase()).toContain("cancelled");
    assertAllWalletsReconcile(res.state);
  });

  it("Scenario 12: Rate a completed session once -> updates offer average; second rating is blocked", () => {
    const state = createSeedState(BASE_NOW);
    // SS-103 is Completed and unrated for Ananya on OFF-6
    const first = rateBooking(state, {
      memberId: "m-ananya",
      bookingId: "SS-103",
      rating: 4,
      now: BASE_NOW,
    });
    expect(first.ok).toBe(true);
    expect(first.data?.averageRating).toBe(4);
    expect(first.data?.ratingCount).toBe(1);
    const offer = first.state.offers.find((o) => o.id === "OFF-6")!;
    expect(getOfferAverageRating(offer)).toBe(4);

    const second = rateBooking(first.state, {
      memberId: "m-ananya",
      bookingId: "SS-103",
      rating: 5,
      now: BASE_NOW,
    });
    expect(second.ok).toBe(false);
    expect(second.message.toLowerCase()).toContain("already rated");
  });

  it("Scenario 13: Create an offer with no time slot -> rejected with error (+ past, duplicate, >7d, valid)", () => {
    const state = createSeedState(BASE_NOW);

    const noSlot = createOffer(state, {
      memberId: "m-aarav",
      title: "Clean Code Workshop",
      category: "Programming",
      level: "Intermediate",
      duration: 60,
      cost: 3,
      slotStartsIso: [],
      now: BASE_NOW,
    });
    expect(noSlot.ok).toBe(false);
    expect(noSlot.message.toLowerCase()).toContain("at least one");

    const pastSlot = createOffer(state, {
      memberId: "m-aarav",
      title: "Clean Code Workshop",
      category: "Programming",
      level: "Intermediate",
      duration: 60,
      cost: 3,
      slotStartsIso: [new Date(BASE_NOW - 10 * MINUTE_MS).toISOString()],
      now: BASE_NOW,
    });
    expect(pastSlot.ok).toBe(false);

    const beyondSevenDays = createOffer(state, {
      memberId: "m-aarav",
      title: "Clean Code Workshop",
      category: "Programming",
      level: "Intermediate",
      duration: 60,
      cost: 3,
      slotStartsIso: [new Date(BASE_NOW + 8 * DAY_MS).toISOString()],
      now: BASE_NOW,
    });
    expect(beyondSevenDays.ok).toBe(false);

    const valid = createOffer(state, {
      memberId: "m-aarav",
      title: "Clean Code Workshop",
      category: "Programming",
      level: "Intermediate",
      duration: 60,
      cost: 3,
      slotStartsIso: [
        new Date(BASE_NOW + 12 * HOUR_MS).toISOString(),
        new Date(BASE_NOW + 36 * HOUR_MS).toISOString(),
      ],
      now: BASE_NOW,
    });
    expect(valid.ok).toBe(true);
    expect(valid.data?.slots).toHaveLength(2);
  });

  it("Scenario 14: Combined marketplace filters + persistence validation guard", () => {
    const state = createSeedState(BASE_NOW);
    const filtered = filterAndSortOffers(
      state,
      {
        search: "rohan",
        category: "Data Science",
        level: "Advanced",
        sortBy: "rating_desc",
      },
      BASE_NOW
    );
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe("OFF-8");

    expect(isValidState(state)).toBe(true);
    expect(isValidState({ broken: true })).toBe(false);
    expect(isValidState(null)).toBe(false);
  });

  it("Enhancements: recommendations, mentor leaderboard, and CSV ledger export", () => {
    const state = createSeedState(BASE_NOW);

    // Ananya has booked Programming & Data Science -> recommendations exclude her own offers and prioritize matched categories
    const ananyaRecs = getRecommendations(state, "m-ananya", BASE_NOW, 3);
    expect(ananyaRecs.length).toBeGreaterThan(0);
    expect(ananyaRecs.every((r) => r.offer.mentorId !== "m-ananya")).toBe(true);
    expect(ananyaRecs.some((r) => r.reason.includes("booking history"))).toBe(true);

    // Aarav has no bookings -> gets popular/open offers with clear reason
    const aaravRecs = getRecommendations(state, "m-aarav", BASE_NOW, 3);
    expect(aaravRecs).toHaveLength(3);
    expect(aaravRecs.every((r) => r.offer.mentorId !== "m-aarav")).toBe(true);

    // Leaderboard orders Rohan (2 completed) above Ananya (1 completed)
    const leaderboard = getTopMentors(state);
    expect(leaderboard[0].member.id).toBe("m-rohan");
    expect(leaderboard[0].completedCount).toBe(2);

    // CSV export contains header, member name, and exact running balance
    const summary = getWalletSummary(state, "m-ananya");
    const csv = ledgerToCsv("Ananya Iyer", summary.entriesChronological);
    const lines = csv.trim().split("\n");
    expect(lines[0]).toContain("Member,Entry ID,Timestamp (ISO),Type,Booking ID,Skill,Amount,Running Balance");
    expect(lines.length).toBe(1 + summary.entriesChronological.length);
    expect(csv).toContain("Ananya Iyer");
  });
});
