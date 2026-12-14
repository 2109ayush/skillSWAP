# SkillSwap — 5-Minute Live Demo & Viva Guide

**Student:** Ayush Kumar | **Roll No:** 2601040072

Before starting the demo, click **Reset demo** in the top header so all 5 members and 15 offers match the clean starting state.

---

## 5-Minute Demo Script (Covers All PDF Scenarios)

### Minute 0:00 – 0:45 | Landing Page & Identity
- Point out `Ayush Kumar | Roll No: 2601040072` pinned in the top-right bar (visible on desktop & mobile without scrolling) and zero login wall.
- Show the **Active Demo Member** card (`Aarav Sharma`, `10` credits, `0 of 3` active bookings), live platform counters, category tiles, and the collapsible **Evaluator Demo Guide**.

### Minute 0:45 – 2:00 | Marketplace, Search/Filter/Sort & Booking Blocks (`/marketplace`)
1. **Combined Search + Filter + Sort** (15 marks): Type `Rohan`, select `Data Science`, level `Advanced`, sort `Highest Rated` -> narrows cleanly, then click **Clear**. Point out `Guitar Chord Voicings` marked **Fully Booked** (cannot be booked).
2. **Scenario #1 — Happy Booking (Aarav)**: Open `React Server Components Deep Dive` (`3 cr`), pick the `+4h` open slot, preview `10 - 3 = 7`, confirm -> shows `SS-1001`, balance becomes `7`. Check `/wallet` to show `-3` ledger entry and `10 - 3 = 7` reconciliation badge.
3. **Scenario #3 — Own Offer (Aarav)**: Click `View Slots (Your Offer)` on `TypeScript Architecture & Strict Types` -> blocked (`You cannot book your own offer.`).
4. **Scenario #4 — Taken Slot (Aarav)**: On `React Server Components Deep Dive`, pick the `Taken` (`+5h`) slot -> blocked (`already taken`).
5. **Scenario #6 — Overlap (Aarav)**: Book `Figma Design Systems & Tokens` (`+24h`), then try `SQL Query Tuning Lab` (`+24h`) -> blocked (`Time conflict`).
6. **Scenario #2 — Insufficient Credits**: Switch dropdown to **Priya Nair** (`4` credits) -> try 5-credit `System Design Interview Mock` -> blocked (`need 5 credits, but only have 4`).
7. **Scenario #5 — 3-Booking Cap**: Switch dropdown to **Rohan Verma** (`3 of 3` active bookings) -> try any open offer -> blocked (`Booking limit reached`).

### Minute 2:00 – 3:15 | My Sessions, 2-Hour Refund Rule & Ratings (`/sessions`)
1. Switch to **Ananya Iyer** -> open `/sessions`.
2. **Scenario #7 — Full Refund (`>= 2h`)**: Cancel `React Server Components` (`~5h` ahead, cost `3`) -> preview shows **full refund of 3 credits** -> confirm -> balance increases `+3`, slot reopens in Marketplace.
3. **Scenario #8 — 50% Rounded-Down Refund (`< 2h`)**: Cancel `Python Data Cleaning` (`~1h` ahead, cost `3`) -> preview shows **`1` credit refunded (`floor(3/2)`), `2` forfeited** -> confirm -> ledger records `+1` refund with forfeited note.
4. **Scenario #9 — Cancel Completed Blocked**: Click `Cancel` on Completed `SQL Query Tuning Lab` -> blocked (`Completed sessions cannot be cancelled.`).
5. **Scenario #12 — Rate Once**: Click `4` stars on `SQL Query Tuning Lab` -> offer rating updates; click a star again -> blocked (`Already rated`).

### Minute 3:15 – 4:15 | Mentor Desk & Completion (`/mentor`)
1. Switch to **Kabir Das** -> open `/mentor`.
2. **Scenario #10 — Early Completion Blocked**: Click `Mark Completed` on a future `Booked` session -> blocked (`Cannot mark completed before the session start time.`).
3. **Scenario #11 — Completion After Start**: Click `Mark Completed` on `Discrete Math & Graph Proofs` (started 45m ago) -> Kabir's balance increases `+2` and `/wallet` shows the new `earning` entry.
4. **Scenario #13 — Offer Validation**: Submit the New Offer form with blank title or 0 slots -> rejected with clear inline error; add a slot (`+4h`) and publish -> appears immediately in `/marketplace`.

### Minute 4:15 – 5:00 | Persistence, Wallet & Extras
- **Scenario #14 — Refresh**: Press `Cmd+R` / `F5` -> all balances, bookings, ratings, and new offers persist.
- Show **Export CSV** in `/wallet`, **7-Day Calendar** toggle in `/sessions`, **Dark Mode** toggle in Header, and **Reset demo** to restore clean seed state.

---

## Likely Viva Questions & Answers (Pointing to Code)

1. **How do you guarantee the wallet balance and transaction ledger never disagree?**
   - We never store a `balance` field on `Member`. `getMemberBalance()` in `src/lib/engine.ts` always computes `10 + sum(ledger entries)` for that member, and `getWalletSummary()` verifies `running === balance` to render the reconciliation badge in `src/components/WalletView.tsx`.
2. **Where are the 5 booking validation rules enforced, and in what order?**
   - All 5 checks live in `bookSlot()` inside `src/lib/engine.ts` in strict order: (1) `offer.mentorId === memberId`, (2) `slot.bookedByBookingId !== null` or `startMs <= nowMs`, (3) `available < offer.cost`, (4) `activeCount >= 3`, (5) `slotsOverlap(...)` across all `Booked` sessions where the member is learner or mentor.
3. **How does the 2-hour cancellation refund rounding work?**
   - `getCancellationPreview()` and `cancelBooking()` in `src/lib/engine.ts` compare `startMs - nowMs >= 2 * 60 * 60 * 1000`. If true, full `booking.cost` is refunded; otherwise `Math.floor(booking.cost / 2)` is refunded and `cost - refundAmount` is logged as forfeited.
4. **Why doesn't a mentor get credits as soon as a learner books?**
   - `bookSlot()` only writes a negative `booking` entry for the learner. Only `completeBooking()` (when `memberId === booking.mentorId`, `status === "Booked"`, and `nowMs >= startMs`, with a duplicate-earning guard) writes the positive `earning` entry for the mentor.
5. **How do you prevent race conditions / stale state across tabs or double-clicks?**
   - `SkillSwapContext.tsx` wraps mutations with an `actionLockRef` guard and calls `applyPersistedAction()` in `src/lib/storage.ts`, which re-reads `localStorage` right before running the pure engine transition, plus listens to the browser `storage` event to sync open tabs.
