# CLAUDE.md — SkillSwap Working Agreement & Progress

## Non-Negotiable Rules
1. **PDF Source of Truth**: `/Users/ak/Downloads/SkillSwap.pdf` (8 pages) overrides prompt text wherever they differ.
2. **Priority Order**: Evaluation Areas (100 marks) > MUST-HAVE > SHOULD-HAVE > Design > Optional Enhancements.
3. **Tech Stack**: Next.js App Router, TypeScript (`strict: true`), Tailwind CSS, Framer Motion, Lucide icons, Vitest, `localStorage`.
4. **No Auth**: Zero login/signup/password screens. Opens straight to landing page (`/`). Switch demo members via header dropdown. No backend, DB, or paid API.
5. **Identity Display**: `"Ayush Kumar | Roll No: 2601040072"` visible in a top corner of every page, readable without scrolling on mobile, never hidden inside a menu.
6. **Fictional Data Only**: 5 fictional demo members (`Aarav Sharma`, `Priya Nair`, `Rohan Verma`, `Ananya Iyer`, `Kabir Das`). Every number shown derives from real app state.
7. **Available Tools & Environment**:
   - Workspace: `/Users/ak/Desktop/skill`
   - Node v24.21.0 & npm 11.19.0 (`/usr/local/bin`), Git 2.54.0 (`/usr/bin/git`).
   - Available subagents: `research`, `self`, `image-generator`.
   - Built-in skills available if needed (`generative_ui`, etc.); no custom user skills installed.
8. **Execution Rhythm**: Work through Phases 1–8 continuously. After each phase: run build & tests, fix failures, commit, report concisely.
9. **Verification Discipline**: Never claim anything works unless directly verified via tool output after the final edit.

## Phase Progress
- [x] **Phase 0**: Inspected workspace (`/Users/ak/Desktop/skill`), read all 8 pages of `SkillSwap.pdf`, verified toolchain (`node`, `npm`, `git`).
- [x] **Phase 1**: `PLAN.md` + `CLAUDE.md`
- [x] **Phase 2**: Next.js skeleton, routes (`/`, `/marketplace`, `/wallet`, `/sessions`, `/mentor`), shared header (`Ayush Kumar | Roll No: 2601040072`), mobile nav, theme toggle, production build verified, git initialized.
- [x] **Phase 3**: Pure TypeScript business logic + Vitest suite (all 14 self-test scenarios + edge cases) — 18/18 tests passing.
- [x] **Phase 4**: Five required modules (Marketplace, Booking, Wallet, My Sessions, Mentor Desk)
- [x] **Phase 5**: Dynamic home page, design tokens ("time as currency"), light/dark theme, custom cursor, SEO (`sitemap.xml`, `robots.txt`, `icon.svg`, `opengraph-image`, JSON-LD) — tests & build passing.
- [x] **Phase 6**: Optional enhancements (recommendations, keyboard-accessible search suggestions, mentor leaderboard, CSV ledger export, 7-day calendar view) — 19/19 tests & build passing.
- [x] **Phase 7**: Strict QA audit subagent + fixes (`.eslintrc.json`, dark-mode AA button contrast tokens, `/mentor` hydration fix, modal focus trap, URL filter clear, smooth count-up) — 0 lint warnings, 19/19 tests, build passing.
- [x] **Phase 8**: README.md, SUBMISSION.md, DEMO.md, final verification & push guide — complete.
