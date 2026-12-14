# SkillSwap — Implementation Plan (`PLAN.md`)

## 1. Requirements & Evaluation Checklist

### Evaluation Areas (100 Marks)
| Evaluation Area | Marks | Implementation Target |
|---|---|---|
| Marketplace, search, filters, sorting | 15 | `/marketplace`: ≥14 offers, search (title/mentor), category & level filters, cost & rating sort, result count, Clear filters, `Fully Booked` lock, `Your Offer` badge |
| Credit wallet and ledger accuracy | 15 | `/wallet`: balance = `10 + sum(ledger)` derived on the fly, total earned/spent, full ledger with running balance, reconciliation badge |
| Session booking and validation | 20 | Accessible slot picker, balance preview, exact 5-step validation order with clear reasons, unique booking ID, immediate credit deduction |
| My sessions, cancellation, ratings | 15 | `/sessions`: status (`Booked`/`Completed`/`Cancelled`), live 2-hour countdown, exact refund preview (100% if ≥2h, `floor(cost/2)` if <2h), slot release, rate once (1–5) |
| Mentor desk | 10 | `/mentor`: offer builder + multi-slot validation (inline errors), bookings sorted by start time, `Mark Completed` only at/after start time |
| Design and responsiveness | 10 | Time-as-currency design system, light/dark themes, mobile bottom/compact nav + top identity badge (`Ayush Kumar \| Roll No: 2601040072`) at 360px/768px/1440px |
| Deployment and submission | 5 | Public Vercel URL (no sign-in), GitHub source, `README.md`, `SUBMISSION.md`, `DEMO.md` |
| Demo and explanation | 10 | Collapsible Demo Guide on landing page mapping each scenario to the exact member, clean separated `src/lib/` pure logic |

### PDF Self-Test Scenarios (14/14)
1. **Book 3-credit session with 10 credits** → *Aarav Sharma* books an open 3-credit offer → balance becomes 7, booking ledger entry added.
2. **Book 5-credit session with 4 credits** → *Priya Nair* (4 credits) tries a 5-credit offer → blocked ("Not enough credits: need 5, have 4").
3. **Book your own offer** → *Aarav Sharma* clicks his own offer → blocked ("You cannot book your own offer").
4. **Book a slot already taken by someone else** → *Aarav Sharma* clicks a taken slot → blocked ("This slot is already taken").
5. **Hold 3 active bookings and try a fourth** → *Rohan Verma* (3 Booked sessions, 7 credits) tries a 4th → blocked ("Booking limit reached: maximum 3 active bookings").
6. **Book two sessions at overlapping times** → *Aarav Sharma* books Offer A at an overlapping time, then tries Offer B at that overlapping time → blocked ("Time conflict with an existing session").
7. **Cancel 5 hours before start (cost 3)** → *Ananya Iyer* cancels her 3-credit session ~5h ahead → full refund (+3), slot reopens.
8. **Cancel 1 hour before start (cost 3)** → *Ananya Iyer* cancels her 3-credit session ~1h ahead → refund of 1 credit (`floor(3/2)`), 2 credits forfeited, slot reopens.
9. **Try to cancel a Completed session** → *Ananya Iyer* tries cancelling her Completed session → blocked ("Completed sessions cannot be cancelled").
10. **Mentor marks Completed before start** → *Kabir Das* tries completing his future Booked session → blocked ("Cannot mark completed before the session starts").
11. **Mentor marks Completed after start** → *Kabir Das* marks his session that started 45m ago Completed → Kabir's wallet increases, earning ledger entry added.
12. **Rate a completed session twice** → *Ananya Iyer* rates her Completed session (1–5), offer average updates, second rating attempt is blocked.
13. **Create an offer with no time slot** → Any member submits Mentor Desk offer without slots → rejected with inline error.
14. **Refresh the page** → Balances, bookings, ratings, and offers persist in versioned `localStorage`.

---

## 2. Data Model (`src/lib/types.ts`)

```ts
export type Category =
  | "Programming"
  | "Design"
  | "Music"
  | "Languages"
  | "Academics"
  | "Data Science";

export type SkillLevel = "Beginner" | "Intermediate" | "Advanced";
export type DurationMinutes = 30 | 60;
export type BookingStatus = "Booked" | "Completed" | "Cancelled";
export type LedgerEntryType = "booking" | "refund" | "earning";

export interface Member {
  id: string;
  name: string;
  bio: string;
  specialty: string;
}

export interface TimeSlot {
  id: string;
  startIso: string; // ISO timestamp
  endIso: string;   // start + duration
  bookedByBookingId: string | null;
}

export interface SkillOffer {
  id: string;
  mentorId: string;
  title: string;
  category: Category;
  level: SkillLevel;
  duration: DurationMinutes;
  cost: number; // integer 1..5
  description: string;
  slots: TimeSlot[];
  ratingSum: number;
  ratingCount: number;
  createdAtIso: string;
}

export interface Booking {
  id: string; // e.g., "SS-1001"
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  skillTitle: string;
  category: Category;
  startIso: string;
  endIso: string;
  cost: number;
  status: BookingStatus;
  createdAtIso: string;
  cancelledAtIso?: string;
  refundAmount?: number;
  forfeitedAmount?: number;
  completedAtIso?: string;
  rating?: number; // integer 1..5
  ratedAtIso?: string;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number; // signed: negative for booking, >=0 for refund, >0 for earning
  createdAtIso: string;
  bookingId: string;
  skillTitle: string;
  note?: string;
}

export interface SkillSwapState {
  version: number;
  activeMemberId: string;
  members: Member[];
  offers: SkillOffer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  nextSequence: number;
}
```

**Derived Rules**:
- `STARTING_CREDITS = 10`.
- `getMemberBalance(state, memberId) = 10 + sum(entry.amount for entry in state.ledger where entry.memberId === memberId)`. Never stored directly.
- `getOfferAverageRating(offer) = offer.ratingCount === 0 ? 0 : Number((offer.ratingSum / offer.ratingCount).toFixed(2))`.
- Open slots for display/booking: `slot.bookedByBookingId === null && Date.parse(slot.startIso) > nowMs`.

---

## 3. Folder Structure & Routes

```text
/
├── CLAUDE.md
├── PLAN.md
├── README.md
├── SUBMISSION.md
├── DEMO.md
├── package.json
├── next.config.ts
├── tsconfig.json
├── vitest.config.ts
└── src/
    ├── app/
    │   ├── layout.tsx          # Shared shell, fonts, theme bootstrap, identity bar, header, mobile nav
    │   ├── globals.css         # Design tokens ("time as currency"), light/dark CSS variables, cursor styles
    │   ├── page.tsx            # / Landing page (SSR shell + live client member panel & demo guide)
    │   ├── marketplace/page.tsx
    │   ├── wallet/page.tsx
    │   ├── sessions/page.tsx
    │   ├── mentor/page.tsx
    │   ├── sitemap.ts
    │   ├── robots.ts
    │   ├── icon.svg
    │   └── opengraph-image.tsx
    ├── lib/
    │   ├── types.ts
    │   ├── engine.ts           # Pure booking, cancellation, completion, rating, offer validation, ledger & recommendations
    │   ├── seed.ts             # Deterministic relative-to-`now` seed generator
    │   ├── storage.ts          # Versioned localStorage persistence, validation, cross-tab sync
    │   └── __tests__/
    │       └── engine.test.ts  # All 14 self-test scenarios + 2h boundary + ledger invariant + offer rules
    ├── context/
    │   └── SkillSwapContext.tsx # Client state store + toast notifications + cross-tab storage listener
    └── components/
        ├── Header.tsx          # Logo, nav, member switcher, theme toggle, Reset demo, "Ayush Kumar | Roll No: 2601040072"
        ├── MobileNav.tsx
        ├── ToastViewport.tsx
        ├── CustomCursor.tsx    # Pointer-only trailing ring + click ripple (disabled on touch/reduced-motion)
        ├── SlotBookingModal.tsx
        └── ... (module views)
```

---

## 4. Seed Data Table (Relative to `now`)

### Members (All start at 10; balances derived purely from ledger)
| ID | Name | Seed Ledger History | Derived Balance | Active (`Booked`) Count | Primary Demo Role |
|---|---|---|---|---|---|
| `m-aarav` | Aarav Sharma | None | **10** | 0 | Fresh learner: book 3-credit (#1), own offer (#3), taken slot (#4), overlap (#6), offer validation (#13) |
| `m-priya` | Priya Nair | -3 (Completed), -3 (Completed) | **4** | 0 | Low-balance learner: tries 5-credit offer (#2) |
| `m-rohan` | Rohan Verma | +3 (Earning), -2 (Booked), -2 (Booked), -2 (Booked) | **7** | **3** | Max-bookings learner: tries 4th booking (#5) |
| `m-ananya` | Ananya Iyer | +3 (Earning), -3 (Booked +5h), -3 (Booked +1h), -2 (Completed unrated) | **5** | 2 | Cancellation & rating: 5h full refund (#7), 1h 50% refund (#8), cancel Completed (#9), rate once/twice (#12) |
| `m-kabir` | Kabir Das | -2 (Booked) | **8** | 1 | Mentor Desk: complete session started 45m ago (#11), fail completing future session (#10) |

### Offers (15 offers across all 6 categories & 3 levels)
Includes:
1. **Aarav**: *TypeScript Architecture & Strict Types* (Programming, Advanced, 60m, 3 cr) — open slots (for #3 own-offer test by Aarav, and open for others).
2. **Kabir**: *React Server Components Deep Dive* (Programming, Intermediate, 60m, 3 cr) — has open slot for Aarav (#1), plus a slot **started 45m ago** booked by Priya? Wait: if Priya's completed sessions are older, let's have Rohan or a completed/booked session: e.g. Rohan's 3 active bookings are: Slot on *Python Data Cleaning* (2 cr, +2d), Slot on *UI Figma Prototyping* (2 cr, +3d), Slot on *Acoustic Fingerpicking* (2 cr, +4d). And who booked Kabir's `-45m` slot? **Aarav must have 0 ledger entries**, Priya must have **4 credits**, Rohan must have **3 active**, Ananya has **2 active (+5h, +1h)**, Kabir has **8 credits**. Wait: if Kabir's `-45m` slot was booked by **Kabir? No, no self-booking!** Who can hold that `-45m` booking?
   - Check Ananya! Ananya can have 2 active bookings (`+5h` and `+1h`) OR 3? No, Ananya has `+5h` (3 cr) and `+1h` (3 cr). What if **Priya** booked Kabir's `-45m` session (cost 2 cr) + 1 completed session (cost 4 cr) = 6 cr spent → **4 credits left**! Does Priya having 1 active booking (`-45m`) interfere with test #2 ("Book 5-credit session with 4 credits")? Look at the check order:
     1. Own offer (Priya doesn't own the 5-credit offer)
     2. Slot taken / past (Priya picks an open future slot on the 5-credit offer)
     3. Not enough credits (Priya has 4, needs 5 → FIRES AT STEP 3!)
     4. Already 3 bookings (Priya only has 1, not 3, and step 3 runs before step 4 anyway!)
   - Even better: Priya's `-45m` booking doesn't even overlap future open slots! That keeps every single member invariant 100% consistent!
3. **Overlap Pair for Aarav (#6)**: Two open offers from other mentors costing 2 credits each sharing an exact overlapping slot (e.g. tomorrow +24h to +25h):
   - *Figma Design Systems & Tokens* (Design, Intermediate, 60m, 2 cr) — has open slot at `+24h`
   - *SQL Query Tuning Lab* (Data Science, Intermediate, 60m, 2 cr) — has open slot at `+24h` (and another non-overlapping open slot)
4. **Fully Booked Offer**: *Guitar Chord Voicings* (Music, Beginner, 30m, 1 cr) — all future slots booked (1 slot by Rohan, 1 slot by Kabir), so `openSlots === 0` → shows **Fully Booked** in Marketplace and cannot be booked.
5. **Offer with Past Slot + Taken Slot + Open Slots**: *Conversational Japanese Basics* (Languages, Beginner, 60m, 3 cr) — 1 past slot (`-3h`), 1 taken slot (booked by Rohan/Ananya), 2 open future slots.
6. **5-Credit Offer**: *System Design Interview Mock* (Programming, Advanced, 60m, 5 cr) by Kabir — open future slots for Priya's 4-credit block test (#2).
7. **Remaining Offers (total 15)** covering Programming (3), Design (3), Music (2), Languages (2), Academics (3), Data Science (2), spanning Beginner, Intermediate, and Advanced, 30m and 60m, costs 1–5.

---

## 5. Ambiguities & Decisions
1. **Cancellation after start time**: PDF says "Cancelling is allowed only while the status is Booked: at least 2 hours before start: full refund, less than 2 hours before: 50% refund". Prompt adds "only while Booked and before start". Decision: enforce `now < start` for cancellation so a started session cannot be cancelled out from under a mentor who is about to mark it Completed.
2. **1-credit cancellation <2h before start**: `Math.floor(1 / 2) = 0`. Decision: still allow cancellation, record `refund` ledger entry of `0` with `forfeitedAmount: 1` note so ledger history stays explicit and slot reopens.
3. **Completed session rating on seeded data**: Seeded unrated Completed session allows Ananya to test rating once and being blocked on a second rating attempt right away. We will also include 2–3 pre-rated Completed sessions in history? Wait: if ratings exist on offers, they should correspond to real completed bookings in `bookings`! So any initial offer ratings will come from real seeded `Completed` bookings with `rating` set, ensuring `offer.ratingSum` and `offer.ratingCount` match `bookings` 100%.
4. **Workspace folder**: Built directly in `/Users/ak/Desktop/skill` (the connected workspace root) so `package.json` and Vercel root config sit cleanly at the repository root.
