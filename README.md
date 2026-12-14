# SkillSwap — Peer Skill Exchange & Time-Credit Platform

**Student:** Ayush Kumar | **Roll No:** 2601040072

SkillSwap is a peer skill-exchange and time-credit platform built with Next.js App Router, TypeScript (strict), Tailwind CSS, Framer Motion, Lucide icons, and Vitest. Students switch between 5 pre-seeded demo members via the header dropdown (zero login/auth wall) to test both learner and mentor workflows with a reconciled credit ledger.

---

## Quick Setup

```bash
npm install
npm run dev       # http://localhost:3000
npm test          # Run 19 Vitest unit tests
npm run lint      # ESLint check
npm run typecheck # TypeScript strict check
npm run build     # Production build
npm run start     # Serve production build
```

---

## Core & Optional Features

### Five Required Modules
1. **Skill Marketplace (`/marketplace`)**: 15 seeded peer offers across 6 categories (`Programming`, `Design`, `Music`, `Languages`, `Academics`, `Data Science`) and 3 levels (`Beginner`, `Intermediate`, `Advanced`). Combined search (title or mentor name), category filter, level filter, sort (rating, cost asc/desc, open slots), result count, `Clear` filters, `Fully Booked` lock, and `Your Offer` indicator.
2. **Session Booking (`SlotBookingModal`)**: Accessible slot picker showing available, taken, and past slots, live balance preview (`Current - Cost = After Booking`), exact 5-step booking validation, immediate credit deduction, and unique booking ID (`SS-1001`, etc.).
3. **Credit Wallet (`/wallet`)**: Live balance derived as `10 + sum(ledger)`, earned/spent/refunded cards, explicit reconciliation badge, and complete ledger table with running balance.
4. **My Sessions (`/sessions`)**: Lists learner sessions with live countdowns to start time and the 2-hour full-refund deadline, exact refund preview before confirmation, slot reopening on cancel, and one-time 1–5 star ratings for completed sessions.
5. **Mentor Desk (`/mentor`)**: Offer builder with multi-slot picker (30/60 min, 1–5 credits, 7-day window validation), bookings sorted by start time, and `Mark Completed` gated on `now >= start` and `status === "Booked"`.

### Optional Enhancements Implemented
- **Personalized Recommendations** (`/`): Suggests open offers matching the member's booked categories (excluding own offers), or popular open offers when no history exists, with explanation badges.
- **Keyboard-Accessible Search Suggestions** (`/marketplace`): Combobox suggestions for skill titles and mentor names (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`).
- **Mentor Leaderboard** (`/` and `/mentor`): Ranks mentors by completed sessions, credits earned, and average rating.
- **CSV Ledger Export** (`/wallet`): Exports the active member's chronological ledger with running balance.
- **7-Day Session Calendar** (`/sessions`): Toggle between List and 7-Day Calendar views.
- **Light & Dark Themes**: System-preference detection with persisted toggle and zero flash on load.

---

## Architecture & Business Rules

All core rules live in pure, React-free TypeScript inside `src/lib/`:
- [`src/lib/types.ts`](src/lib/types.ts): Strict domain types.
- [`src/lib/engine.ts`](src/lib/engine.ts): Pure state transitions (`bookSlot`, `cancelBooking`, `completeBooking`, `rateBooking`, `createOffer`) and derived queries (`getMemberBalance`, `getWalletSummary`, `filterAndSortOffers`, `getRecommendations`, `getTopMentors`).
- [`src/lib/seed.ts`](src/lib/seed.ts): Relative-to-`now` seed generator covering all 14 PDF self-test scenarios on fresh load or `Reset demo`.
- [`src/lib/storage.ts`](src/lib/storage.ts): Versioned `localStorage` persistence (`skillswap-state-v1`) with schema validation, corrupt-data recovery, and pre-write re-reads.
- [`src/context/SkillSwapContext.tsx`](src/context/SkillSwapContext.tsx): Client provider synchronizing tabs via the `storage` event and guarding against double-click mutations.

### Enforced Rules
- **Credit Integrity**: Every member starts at `10`. Balance is always computed from `10 + sum(ledger)`.
- **Booking Check Order**: (1) Own offer -> (2) Slot taken or `start <= now` -> (3) Insufficient credits -> (4) Already 3 `Booked` sessions -> (5) Time overlap (`startA < endB && startB < endA`) as learner or mentor.
- **Cancellation 2-Hour Rule**: Only learner, only `Booked`, only before start. `>= 2h` before start gives 100% refund; `< 2h` gives `Math.floor(cost / 2)`. Slot reopens immediately.
- **Completion & Rating**: Only mentor can complete `Booked` sessions at/after start time (pays mentor once). Only learner can rate `Completed` sessions once (`1–5` integer).

---

## Design Decisions & `localStorage` Limitations
- **"Time as Currency" Aesthetic**: Archival ledger paper / obsidian inkwell palettes, `Fraunces` + `Plus Jakarta Sans` + `JetBrains Mono` (`tabular-nums`), warm copper accent, and subtle clock-dial geometry.
- **`localStorage` Limitations**: State persists per browser profile on the user's device and syncs across tabs on the same browser; it does not sync across different devices or browsers, and clearing site storage resets to the initial demo state (also available via `Reset demo`).

---

## Deployment (Vercel)
1. Push repository to GitHub (`git push -u origin main`).
2. Import the repository in [Vercel](https://vercel.com/new) with default Next.js settings (zero environment variables required).
3. Verify the **production URL** in a Private/Incognito window to ensure no authentication wall appears.
