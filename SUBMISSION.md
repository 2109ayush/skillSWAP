# SkillSwap — Submission Note

**Student:** Ayush Kumar  
**Roll No:** 2601040072  

---

## Completed Features
- **All 5 Required Modules**:
  - **Skill Marketplace** (`/marketplace`): 15 offers across 6 categories & 3 levels, combined search (title/mentor) + keyboard-accessible suggestions, category & level filters, sorting (rating, cost asc/desc, open slots), `Fully Booked` lock, `Your Offer` badge.
  - **Session Booking** (`SlotBookingModal`): Available/Taken/Past slot picker, live credit balance preview, 5-stage ordered booking validation, immediate deduction, unique `SS-*` booking ID.
  - **Credit Wallet** (`/wallet`): Derived `10 + ledger sum` balance, earned/spent/refunded breakdown, reconciliation verification badge, full ledger with running balance, and CSV export.
  - **My Sessions** (`/sessions`): Live countdown to start time and 2-hour full-refund cutoff, exact refund preview (`100%` >=2h, `floor(cost/2)` <2h), slot release, one-time 1–5 star ratings, and 7-Day Calendar toggle.
  - **Mentor Desk** (`/mentor`): Validated offer + multi-slot builder (rejects blank titles, invalid cost, 0 slots, past/>7d/duplicate/overlapping slots), bookings sorted by start time, `Mark Completed` gated on `now >= start` and `Booked` status, plus Mentor Leaderboard.
- **Landing Page & UX**: Dynamic member summary, personalized recommendations, slots opening soon, category tiles, credit/refund rules, collapsible 14-scenario Demo Guide, `Reset demo` control, light/dark themes, mobile bottom nav, and persistent top identity badge (`Ayush Kumar | Roll No: 2601040072`).
- **Automated Verification**: 19/19 Vitest unit tests in `src/lib/__tests__/engine.test.ts` covering all 14 PDF self-test scenarios, the exact 2-hour boundary, ledger reconciliation, and optional enhancements; `eslint` (`0` warnings/errors), `tsc --noEmit` (`0` errors), and `next build` (`12/12` routes) all verified passing.

---

## AI Tools Used
- **Antigravity (Gemini)**: Used for architecture planning, pure TypeScript rule engine & Vitest suite authoring, Next.js App Router UI implementation, and running an independent QA audit subagent to catch lint, hydration, contrast, and modal focus issues.

---

## Known Issues & Limitations
- **Client-Only Storage (`localStorage`)**: Data persists across page refreshes and syncs across tabs in the same browser, but is local to each browser/device rather than stored in a remote database.
- **No Headless Browser / Lighthouse Run in Sandbox**: Playwright/Puppeteer were not installed in the local build environment, so live browser visual verification, Lighthouse scores, and incognito deployment verification should be run manually using the checklist in `DEMO.md` after deploying to Vercel.
- **Next.js `next lint` Deprecation Notice**: `next lint` outputs a standard Next.js 15 informational notice that `next lint` will be removed in Next.js 16; ESLint itself passes with 0 warnings/errors.
