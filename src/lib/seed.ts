import {
  Booking,
  LedgerEntry,
  Member,
  SkillOffer,
  SkillSwapState,
  TimeSlot,
} from "./types";

export const SEED_VERSION = 1;

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

function slotAt(
  id: string,
  baseMs: number,
  offsetMs: number,
  durationMinutes: 30 | 60,
  bookedByBookingId: string | null = null
): TimeSlot {
  const startMs = baseMs + offsetMs;
  const endMs = startMs + durationMinutes * MINUTE_MS;
  return {
    id,
    startIso: new Date(startMs).toISOString(),
    endIso: new Date(endMs).toISOString(),
    bookedByBookingId,
  };
}

export const DEMO_MEMBERS: Member[] = [
  {
    id: "m-aarav",
    name: "Aarav Sharma",
    specialty: "TypeScript & Systems",
    bio: "Final-year CS student teaching strict TypeScript and clean API patterns.",
  },
  {
    id: "m-priya",
    name: "Priya Nair",
    specialty: "Product Design & Acoustic Guitar",
    bio: "Designs accessible interfaces and teaches acoustic fingerstyle.",
  },
  {
    id: "m-rohan",
    name: "Rohan Verma",
    specialty: "Data Science & Python",
    bio: "Works on tabular ML pipelines, SQL optimization, and pandas workflows.",
  },
  {
    id: "m-ananya",
    name: "Ananya Iyer",
    specialty: "Japanese & Academic Writing",
    bio: "JLPT N2 speaker helping peers with conversational Japanese and thesis structure.",
  },
  {
    id: "m-kabir",
    name: "Kabir Das",
    specialty: "React Architecture & Interview Prep",
    bio: "Runs mock system design drills and Next.js App Router workshops.",
  },
];

/**
 * Generates deterministic initial state relative to `now` so every self-test scenario
 * in the PDF is ready on first load and after Reset Demo.
 *
 * Member summary at seed time:
 * - Aarav Sharma: 10 credits, 0 ledger entries, 0 active bookings
 * - Priya Nair: 4 credits (-4 completed, -2 active -45m), 1 active booking
 * - Rohan Verma: 11 credits (+4 earning, +2 earning, -2, -2, -1 booked), 3 active bookings
 * - Ananya Iyer: 5 credits (+3 earning, -2 completed unrated, -3 booked +5h, -3 booked +1h), 2 active bookings
 * - Kabir Das: 8 credits (+2 earning, -3 completed, -1 booked), 1 active booking
 */
export function createSeedState(now: Date | number | string = new Date()): SkillSwapState {
  const baseMs = typeof now === "number" ? now : new Date(now).getTime();

  const offers: SkillOffer[] = [
    // 1. Aarav's offer (for Self-Test #3: Aarav tries booking own offer)
    {
      id: "OFF-1",
      mentorId: "m-aarav",
      title: "TypeScript Architecture & Strict Types",
      category: "Programming",
      level: "Advanced",
      duration: 60,
      cost: 3,
      description:
        "Master discriminated unions, generics, and zero-any state machines in TypeScript.",
      slots: [
        slotAt("SLOT-1-1", baseMs, 6 * HOUR_MS, 60),
        slotAt("SLOT-1-2", baseMs, 26 * HOUR_MS, 60),
        slotAt("SLOT-1-3", baseMs, 52 * HOUR_MS, 60),
      ],
      ratingSum: 0,
      ratingCount: 0,
      createdAtIso: new Date(baseMs - 4 * DAY_MS).toISOString(),
    },

    // 2. Kabir's 3-credit React offer:
    //    - Open slot at +4h (for Self-Test #1: Aarav books 3-credit session with 10 credits -> balance 7)
    //    - Slot at -45m booked by Priya (B-102) -> (for Self-Test #11: Kabir marks Completed after start)
    //    - Slot at +5h booked by Ananya (B-104) -> (for Self-Test #7 cancel 5h before & #10 Kabir blocked before start)
    {
      id: "OFF-2",
      mentorId: "m-kabir",
      title: "React Server Components Deep Dive",
      category: "Programming",
      level: "Intermediate",
      duration: 60,
      cost: 3,
      description:
        "Understand streaming boundaries, server/client composition, and state hydration.",
      slots: [
        slotAt("SLOT-2-1", baseMs, -45 * MINUTE_MS, 60, "SS-102"),
        slotAt("SLOT-2-2", baseMs, 4 * HOUR_MS, 60),
        slotAt("SLOT-2-3", baseMs, 5 * HOUR_MS, 60, "SS-104"),
        slotAt("SLOT-2-4", baseMs, 30 * HOUR_MS, 60),
      ],
      ratingSum: 0,
      ratingCount: 0,
      createdAtIso: new Date(baseMs - 5 * DAY_MS).toISOString(),
    },

    // 3. Kabir's 5-credit offer (for Self-Test #2: Priya has 4 credits and tries 5-credit offer)
    {
      id: "OFF-3",
      mentorId: "m-kabir",
      title: "System Design Interview Mock",
      category: "Programming",
      level: "Advanced",
      duration: 60,
      cost: 5,
      description:
        "45-minute whiteboard architecture drill with live feedback and trade-off critique.",
      slots: [
        slotAt("SLOT-3-1", baseMs, 10 * HOUR_MS, 60),
        slotAt("SLOT-3-2", baseMs, 36 * HOUR_MS, 60),
      ],
      ratingSum: 0,
      ratingCount: 0,
      createdAtIso: new Date(baseMs - 5 * DAY_MS).toISOString(),
    },

    // 4. Priya's Fully Booked offer (0 open slots -> shows Fully Booked)
    {
      id: "OFF-4",
      mentorId: "m-priya",
      title: "Acoustic Guitar Chord Voicings",
      category: "Music",
      level: "Beginner",
      duration: 30,
      cost: 1,
      description:
        "Clean barre transitions, open seventh voicings, and steady right-hand rhythm.",
      slots: [
        slotAt("SLOT-4-1", baseMs, 4 * DAY_MS, 30, "SS-109"),
        slotAt("SLOT-4-2", baseMs, 5 * DAY_MS, 30, "SS-110"),
      ],
      ratingSum: 0,
      ratingCount: 0,
      createdAtIso: new Date(baseMs - 4 * DAY_MS).toISOString(),
    },

    // 5. Overlap Pair A (for Self-Test #6: open slot at +24h; plus +2d booked by Rohan SS-107)
    {
      id: "OFF-5",
      mentorId: "m-priya",
      title: "Figma Design Systems & Tokens",
      category: "Design",
      level: "Intermediate",
      duration: 60,
      cost: 2,
      description:
        "Build scalable semantic color, spacing, and typography tokens in Figma.",
      slots: [
        slotAt("SLOT-5-1", baseMs, 24 * HOUR_MS, 60),
        slotAt("SLOT-5-2", baseMs, 48 * HOUR_MS, 60, "SS-107"),
        slotAt("SLOT-5-3", baseMs, 78 * HOUR_MS, 60),
      ],
      ratingSum: 0,
      ratingCount: 0,
      createdAtIso: new Date(baseMs - 4 * DAY_MS).toISOString(),
    },

    // 6. Overlap Pair B (for Self-Test #6: shares open +24h slot with OFF-5, plus another slot)
    {
      id: "OFF-6",
      mentorId: "m-rohan",
      title: "SQL Query Tuning Lab",
      category: "Data Science",
      level: "Intermediate",
      duration: 60,
      cost: 2,
      description:
        "Read EXPLAIN ANALYZE plans, design composite indexes, and eliminate sequential scans.",
      slots: [
        slotAt("SLOT-6-1", baseMs, 24 * HOUR_MS, 60),
        slotAt("SLOT-6-2", baseMs, 54 * HOUR_MS, 60),
      ],
      ratingSum: 5,
      ratingCount: 1,
      createdAtIso: new Date(baseMs - 6 * DAY_MS).toISOString(),
    },

    // 7. Rohan's 3-credit offer (has +1h slot booked by Ananya SS-105 for Self-Test #8,
    //    plus a past slot at -3h, plus open slots; also had completed SS-103 unrated!)
    {
      id: "OFF-7",
      mentorId: "m-rohan",
      title: "Python Data Cleaning with Pandas",
      category: "Data Science",
      level: "Beginner",
      duration: 60,
      cost: 3,
      description:
        "Handle messy CSVs, datetime parsing, group-by aggregations, and memory profiling.",
      slots: [
        slotAt("SLOT-7-1", baseMs, -3 * HOUR_MS, 60),
        slotAt("SLOT-7-2", baseMs, 1 * HOUR_MS, 60, "SS-105"),
        slotAt("SLOT-7-3", baseMs, 28 * HOUR_MS, 60),
        slotAt("SLOT-7-4", baseMs, 74 * HOUR_MS, 60),
      ],
      ratingSum: 0,
      ratingCount: 0,
      createdAtIso: new Date(baseMs - 6 * DAY_MS).toISOString(),
    },

    // 8. Rohan's 4-credit Data Science offer (Completed & rated 5 by Priya SS-101)
    {
      id: "OFF-8",
      mentorId: "m-rohan",
      title: "Exploratory Feature Engineering",
      category: "Data Science",
      level: "Advanced",
      duration: 60,
      cost: 4,
      description:
        "Leak-free cross-validation, target encoding, and baseline model error analysis.",
      slots: [
        slotAt("SLOT-8-1", baseMs, -48 * HOUR_MS, 60, "SS-101"),
        slotAt("SLOT-8-2", baseMs, 34 * HOUR_MS, 60),
        slotAt("SLOT-8-3", baseMs, 86 * HOUR_MS, 60),
      ],
      ratingSum: 5,
      ratingCount: 1,
      createdAtIso: new Date(baseMs - 6 * DAY_MS).toISOString(),
    },

    // 9. Ananya's Languages offer (Completed & rated 5 by Kabir SS-106; + past slot + open slots)
    {
      id: "OFF-9",
      mentorId: "m-ananya",
      title: "Conversational Japanese Basics",
      category: "Languages",
      level: "Beginner",
      duration: 60,
      cost: 3,
      description:
        "Practical everyday phrases, pitch awareness, and polite sentence patterns.",
      slots: [
        slotAt("SLOT-9-1", baseMs, -72 * HOUR_MS, 60, "SS-106"),
        slotAt("SLOT-9-2", baseMs, -2 * HOUR_MS, 60),
        slotAt("SLOT-9-3", baseMs, 18 * HOUR_MS, 60),
        slotAt("SLOT-9-4", baseMs, 66 * HOUR_MS, 60),
      ],
      ratingSum: 5,
      ratingCount: 1,
      createdAtIso: new Date(baseMs - 7 * DAY_MS).toISOString(),
    },

    // 10. Kabir's Academics offer (booked by Rohan SS-108 at +3d + open slots)
    {
      id: "OFF-10",
      mentorId: "m-kabir",
      title: "Discrete Math & Graph Proofs",
      category: "Academics",
      level: "Intermediate",
      duration: 60,
      cost: 2,
      description:
        "Induction, recurrence relations, and shortest-path invariants made intuitive.",
      slots: [
        slotAt("SLOT-10-1", baseMs, 3 * DAY_MS, 60, "SS-108"),
        slotAt("SLOT-10-2", baseMs, 42 * HOUR_MS, 60),
        slotAt("SLOT-10-3", baseMs, 96 * HOUR_MS, 60),
      ],
      ratingSum: 0,
      ratingCount: 0,
      createdAtIso: new Date(baseMs - 4 * DAY_MS).toISOString(),
    },

    // 11. Ananya's Academics offer
    {
      id: "OFF-11",
      mentorId: "m-ananya",
      title: "Research Paper & Literature Review",
      category: "Academics",
      level: "Intermediate",
      duration: 30,
      cost: 2,
      description:
        "Structure crisp abstracts, synthesize prior work, and avoid vague methodology claims.",
      slots: [
        slotAt("SLOT-11-1", baseMs, 14 * HOUR_MS, 30),
        slotAt("SLOT-11-2", baseMs, 62 * HOUR_MS, 30),
      ],
      ratingSum: 0,
      ratingCount: 0,
      createdAtIso: new Date(baseMs - 3 * DAY_MS).toISOString(),
    },

    // 12. Priya's Design offer (30 min, 2 credits)
    {
      id: "OFF-12",
      mentorId: "m-priya",
      title: "Accessible Color & Typography Audit",
      category: "Design",
      level: "Beginner",
      duration: 30,
      cost: 2,
      description:
        "Audit your UI for WCAG AA contrast, readable line lengths, and clear hierarchy.",
      slots: [
        slotAt("SLOT-12-1", baseMs, 8 * HOUR_MS, 30),
        slotAt("SLOT-12-2", baseMs, 56 * HOUR_MS, 30),
      ],
      ratingSum: 0,
      ratingCount: 0,
      createdAtIso: new Date(baseMs - 3 * DAY_MS).toISOString(),
    },

    // 13. Aarav's Design/Programming offer (30 min, 1 credit)
    {
      id: "OFF-13",
      mentorId: "m-aarav",
      title: "Git Rebasing & Clean Commit History",
      category: "Programming",
      level: "Beginner",
      duration: 30,
      cost: 1,
      description:
        "Interactive rebase, cherry-pick, bisect, and resolving merge conflicts calmly.",
      slots: [
        slotAt("SLOT-13-1", baseMs, 16 * HOUR_MS, 30),
        slotAt("SLOT-13-2", baseMs, 90 * HOUR_MS, 30),
      ],
      ratingSum: 0,
      ratingCount: 0,
      createdAtIso: new Date(baseMs - 2 * DAY_MS).toISOString(),
    },

    // 14. Ananya's Languages offer
    {
      id: "OFF-14",
      mentorId: "m-ananya",
      title: "Technical Presentation Speaking Clinic",
      category: "Languages",
      level: "Advanced",
      duration: 30,
      cost: 2,
      description:
        "Tighten pacing, transitions, and Q&A clarity for engineering demos and vivas.",
      slots: [
        slotAt("SLOT-14-1", baseMs, 20 * HOUR_MS, 30),
        slotAt("SLOT-14-2", baseMs, 110 * HOUR_MS, 30),
      ],
      ratingSum: 0,
      ratingCount: 0,
      createdAtIso: new Date(baseMs - 2 * DAY_MS).toISOString(),
    },

    // 15. Priya's Music offer
    {
      id: "OFF-15",
      mentorId: "m-priya",
      title: "Ear Training & Chord Progressions",
      category: "Music",
      level: "Intermediate",
      duration: 60,
      cost: 3,
      description:
        "Identify intervals by ear and harmonize melodies using diatonic substitutions.",
      slots: [
        slotAt("SLOT-15-1", baseMs, 38 * HOUR_MS, 60),
        slotAt("SLOT-15-2", baseMs, 120 * HOUR_MS, 60),
      ],
      ratingSum: 0,
      ratingCount: 0,
      createdAtIso: new Date(baseMs - 1 * DAY_MS).toISOString(),
    },
  ];

  // Note: OFF-7 has cost 3, OFF-6 has cost 2.
  // For SS-103 (Ananya's completed unrated 2-credit session with Rohan), let's link it to OFF-6's past slot
  // Wait: OFF-6 currently has ratingSum: 5, ratingCount: 1, which shouldn't be set if SS-103 is unrated!
  // Let's keep OFF-6 at ratingSum: 0, ratingCount: 0 and attach SS-103's past slot to OFF-6!
  offers[5] = {
    ...offers[5],
    ratingSum: 0,
    ratingCount: 0,
    slots: [
      slotAt("SLOT-6-0", baseMs, -24 * HOUR_MS, 60, "SS-103"),
      ...offers[5].slots,
    ],
  };

  const bookings: Booking[] = [
    // SS-101: Priya completed & rated Rohan's OFF-8 (cost 4)
    {
      id: "SS-101",
      offerId: "OFF-8",
      slotId: "SLOT-8-1",
      learnerId: "m-priya",
      mentorId: "m-rohan",
      skillTitle: "Exploratory Feature Engineering",
      category: "Data Science",
      startIso: new Date(baseMs - 48 * HOUR_MS).toISOString(),
      endIso: new Date(baseMs - 47 * HOUR_MS).toISOString(),
      cost: 4,
      status: "Completed",
      createdAtIso: new Date(baseMs - 70 * HOUR_MS).toISOString(),
      completedAtIso: new Date(baseMs - 47 * HOUR_MS).toISOString(),
      rating: 5,
      ratedAtIso: new Date(baseMs - 46 * HOUR_MS).toISOString(),
    },

    // SS-102: Priya booked Kabir's OFF-2 starting 45m ago (cost 2? Wait: OFF-2 cost is 3!
    // Wait: if Priya spent 4 on SS-101 and 3 on SS-102, Priya would have 3 credits, not 4!
    // Let's check! If SS-101 cost was 4 -> Wait: OFF-8 cost is 4. What if Priya spent 4 on OFF-8 and 2 on Kabir's OFF-10 (-45m)?
    // YES! OFF-10 (Discrete Math & Graph Proofs, Kabir) costs 2 credits!
    // Let's put SS-102 on OFF-10 (cost 2) at -45m so Priya has 10 - 4 - 2 = 4 credits!
    {
      id: "SS-102",
      offerId: "OFF-10",
      slotId: "SLOT-10-0",
      learnerId: "m-priya",
      mentorId: "m-kabir",
      skillTitle: "Discrete Math & Graph Proofs",
      category: "Academics",
      startIso: new Date(baseMs - 45 * MINUTE_MS).toISOString(),
      endIso: new Date(baseMs + 15 * MINUTE_MS).toISOString(),
      cost: 2,
      status: "Booked",
      createdAtIso: new Date(baseMs - 6 * HOUR_MS).toISOString(),
    },

    // SS-103: Ananya completed (UNRATED) Rohan's OFF-6 (cost 2)
    {
      id: "SS-103",
      offerId: "OFF-6",
      slotId: "SLOT-6-0",
      learnerId: "m-ananya",
      mentorId: "m-rohan",
      skillTitle: "SQL Query Tuning Lab",
      category: "Data Science",
      startIso: new Date(baseMs - 24 * HOUR_MS).toISOString(),
      endIso: new Date(baseMs - 23 * HOUR_MS).toISOString(),
      cost: 2,
      status: "Completed",
      createdAtIso: new Date(baseMs - 36 * HOUR_MS).toISOString(),
      completedAtIso: new Date(baseMs - 23 * HOUR_MS).toISOString(),
    },

    // SS-104: Ananya booked Kabir's OFF-2 at +5h (cost 3)
    {
      id: "SS-104",
      offerId: "OFF-2",
      slotId: "SLOT-2-3",
      learnerId: "m-ananya",
      mentorId: "m-kabir",
      skillTitle: "React Server Components Deep Dive",
      category: "Programming",
      startIso: new Date(baseMs + 5 * HOUR_MS).toISOString(),
      endIso: new Date(baseMs + 6 * HOUR_MS).toISOString(),
      cost: 3,
      status: "Booked",
      createdAtIso: new Date(baseMs - 10 * HOUR_MS).toISOString(),
    },

    // SS-105: Ananya booked Rohan's OFF-7 at +1h (cost 3)
    {
      id: "SS-105",
      offerId: "OFF-7",
      slotId: "SLOT-7-2",
      learnerId: "m-ananya",
      mentorId: "m-rohan",
      skillTitle: "Python Data Cleaning with Pandas",
      category: "Data Science",
      startIso: new Date(baseMs + 1 * HOUR_MS).toISOString(),
      endIso: new Date(baseMs + 2 * HOUR_MS).toISOString(),
      cost: 3,
      status: "Booked",
      createdAtIso: new Date(baseMs - 8 * HOUR_MS).toISOString(),
    },

    // SS-106: Kabir completed & rated Ananya's OFF-9 (cost 3)
    {
      id: "SS-106",
      offerId: "OFF-9",
      slotId: "SLOT-9-1",
      learnerId: "m-kabir",
      mentorId: "m-ananya",
      skillTitle: "Conversational Japanese Basics",
      category: "Languages",
      startIso: new Date(baseMs - 72 * HOUR_MS).toISOString(),
      endIso: new Date(baseMs - 71 * HOUR_MS).toISOString(),
      cost: 3,
      status: "Completed",
      createdAtIso: new Date(baseMs - 90 * HOUR_MS).toISOString(),
      completedAtIso: new Date(baseMs - 71 * HOUR_MS).toISOString(),
      rating: 5,
      ratedAtIso: new Date(baseMs - 70 * HOUR_MS).toISOString(),
    },

    // SS-107: Rohan active booking 1/3 on Priya's OFF-5 at +48h (cost 2)
    {
      id: "SS-107",
      offerId: "OFF-5",
      slotId: "SLOT-5-2",
      learnerId: "m-rohan",
      mentorId: "m-priya",
      skillTitle: "Figma Design Systems & Tokens",
      category: "Design",
      startIso: new Date(baseMs + 48 * HOUR_MS).toISOString(),
      endIso: new Date(baseMs + 49 * HOUR_MS).toISOString(),
      cost: 2,
      status: "Booked",
      createdAtIso: new Date(baseMs - 5 * HOUR_MS).toISOString(),
    },

    // SS-108: Rohan active booking 2/3 on Kabir's OFF-10 at +72h (cost 2)
    {
      id: "SS-108",
      offerId: "OFF-10",
      slotId: "SLOT-10-1",
      learnerId: "m-rohan",
      mentorId: "m-kabir",
      skillTitle: "Discrete Math & Graph Proofs",
      category: "Academics",
      startIso: new Date(baseMs + 3 * DAY_MS).toISOString(),
      endIso: new Date(baseMs + 3 * DAY_MS + HOUR_MS).toISOString(),
      cost: 2,
      status: "Booked",
      createdAtIso: new Date(baseMs - 4 * HOUR_MS).toISOString(),
    },

    // SS-109: Rohan active booking 3/3 on Priya's OFF-4 at +4d (cost 1)
    {
      id: "SS-109",
      offerId: "OFF-4",
      slotId: "SLOT-4-1",
      learnerId: "m-rohan",
      mentorId: "m-priya",
      skillTitle: "Acoustic Guitar Chord Voicings",
      category: "Music",
      startIso: new Date(baseMs + 4 * DAY_MS).toISOString(),
      endIso: new Date(baseMs + 4 * DAY_MS + 30 * MINUTE_MS).toISOString(),
      cost: 1,
      status: "Booked",
      createdAtIso: new Date(baseMs - 3 * HOUR_MS).toISOString(),
    },

    // SS-110: Kabir booked Priya's OFF-4 slot 2 at +5d (cost 1) -> makes OFF-4 Fully Booked
    {
      id: "SS-110",
      offerId: "OFF-4",
      slotId: "SLOT-4-2",
      learnerId: "m-kabir",
      mentorId: "m-priya",
      skillTitle: "Acoustic Guitar Chord Voicings",
      category: "Music",
      startIso: new Date(baseMs + 5 * DAY_MS).toISOString(),
      endIso: new Date(baseMs + 5 * DAY_MS + 30 * MINUTE_MS).toISOString(),
      cost: 1,
      status: "Booked",
      createdAtIso: new Date(baseMs - 2 * HOUR_MS).toISOString(),
    },
  ];

  // Move SLOT-2-1 off OFF-2 (make OFF-2 purely open + SS-104) and attach SLOT-10-0 to OFF-10!
  offers[1] = {
    ...offers[1],
    slots: [
      slotAt("SLOT-2-2", baseMs, 4 * HOUR_MS, 60),
      slotAt("SLOT-2-3", baseMs, 5 * HOUR_MS, 60, "SS-104"),
      slotAt("SLOT-2-4", baseMs, 30 * HOUR_MS, 60),
    ],
  };
  offers[9] = {
    ...offers[9],
    slots: [
      slotAt("SLOT-10-0", baseMs, -45 * MINUTE_MS, 60, "SS-102"),
      ...offers[9].slots,
    ],
  };

  // Ledger entries corresponding 1-to-1 with every booking and completed session above
  const ledger: LedgerEntry[] = [
    // SS-106 (oldest: -90h booking, -71h earning)
    {
      id: "LED-101",
      memberId: "m-kabir",
      type: "booking",
      amount: -3,
      createdAtIso: new Date(baseMs - 90 * HOUR_MS).toISOString(),
      bookingId: "SS-106",
      skillTitle: "Conversational Japanese Basics",
      note: "Booked with Ananya Iyer",
    },
    {
      id: "LED-102",
      memberId: "m-ananya",
      type: "earning",
      amount: 3,
      createdAtIso: new Date(baseMs - 71 * HOUR_MS).toISOString(),
      bookingId: "SS-106",
      skillTitle: "Conversational Japanese Basics",
      note: "Completed session with Kabir Das",
    },

    // SS-101 (-70h booking, -47h earning)
    {
      id: "LED-103",
      memberId: "m-priya",
      type: "booking",
      amount: -4,
      createdAtIso: new Date(baseMs - 70 * HOUR_MS).toISOString(),
      bookingId: "SS-101",
      skillTitle: "Exploratory Feature Engineering",
      note: "Booked with Rohan Verma",
    },
    {
      id: "LED-104",
      memberId: "m-rohan",
      type: "earning",
      amount: 4,
      createdAtIso: new Date(baseMs - 47 * HOUR_MS).toISOString(),
      bookingId: "SS-101",
      skillTitle: "Exploratory Feature Engineering",
      note: "Completed session with Priya Nair",
    },

    // SS-103 (-36h booking, -23h earning)
    {
      id: "LED-105",
      memberId: "m-ananya",
      type: "booking",
      amount: -2,
      createdAtIso: new Date(baseMs - 36 * HOUR_MS).toISOString(),
      bookingId: "SS-103",
      skillTitle: "SQL Query Tuning Lab",
      note: "Booked with Rohan Verma",
    },
    {
      id: "LED-106",
      memberId: "m-rohan",
      type: "earning",
      amount: 2,
      createdAtIso: new Date(baseMs - 23 * HOUR_MS).toISOString(),
      bookingId: "SS-103",
      skillTitle: "SQL Query Tuning Lab",
      note: "Completed session with Ananya Iyer",
    },

    // Active bookings
    {
      id: "LED-107",
      memberId: "m-ananya",
      type: "booking",
      amount: -3,
      createdAtIso: new Date(baseMs - 10 * HOUR_MS).toISOString(),
      bookingId: "SS-104",
      skillTitle: "React Server Components Deep Dive",
      note: "Booked with Kabir Das",
    },
    {
      id: "LED-108",
      memberId: "m-ananya",
      type: "booking",
      amount: -3,
      createdAtIso: new Date(baseMs - 8 * HOUR_MS).toISOString(),
      bookingId: "SS-105",
      skillTitle: "Python Data Cleaning with Pandas",
      note: "Booked with Rohan Verma",
    },
    {
      id: "LED-109",
      memberId: "m-priya",
      type: "booking",
      amount: -2,
      createdAtIso: new Date(baseMs - 6 * HOUR_MS).toISOString(),
      bookingId: "SS-102",
      skillTitle: "Discrete Math & Graph Proofs",
      note: "Booked with Kabir Das",
    },
    {
      id: "LED-110",
      memberId: "m-rohan",
      type: "booking",
      amount: -2,
      createdAtIso: new Date(baseMs - 5 * HOUR_MS).toISOString(),
      bookingId: "SS-107",
      skillTitle: "Figma Design Systems & Tokens",
      note: "Booked with Priya Nair",
    },
    {
      id: "LED-111",
      memberId: "m-rohan",
      type: "booking",
      amount: -2,
      createdAtIso: new Date(baseMs - 4 * HOUR_MS).toISOString(),
      bookingId: "SS-108",
      skillTitle: "Discrete Math & Graph Proofs",
      note: "Booked with Kabir Das",
    },
    {
      id: "LED-112",
      memberId: "m-rohan",
      type: "booking",
      amount: -1,
      createdAtIso: new Date(baseMs - 3 * HOUR_MS).toISOString(),
      bookingId: "SS-109",
      skillTitle: "Acoustic Guitar Chord Voicings",
      note: "Booked with Priya Nair",
    },
    {
      id: "LED-113",
      memberId: "m-kabir",
      type: "booking",
      amount: -1,
      createdAtIso: new Date(baseMs - 2 * HOUR_MS).toISOString(),
      bookingId: "SS-110",
      skillTitle: "Acoustic Guitar Chord Voicings",
      note: "Booked with Priya Nair",
    },
  ];

  return {
    version: SEED_VERSION,
    activeMemberId: "m-aarav",
    members: DEMO_MEMBERS,
    offers,
    bookings,
    ledger,
    nextSequence: 1001,
  };
}
