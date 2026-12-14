export type Category =
  | "Programming"
  | "Design"
  | "Music"
  | "Languages"
  | "Academics"
  | "Data Science";

export const CATEGORIES: readonly Category[] = [
  "Programming",
  "Design",
  "Music",
  "Languages",
  "Academics",
  "Data Science",
] as const;

export type SkillLevel = "Beginner" | "Intermediate" | "Advanced";

export const SKILL_LEVELS: readonly SkillLevel[] = [
  "Beginner",
  "Intermediate",
  "Advanced",
] as const;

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
  startIso: string;
  endIso: string;
  bookedByBookingId: string | null;
}

export interface SkillOffer {
  id: string;
  mentorId: string;
  title: string;
  category: Category;
  level: SkillLevel;
  duration: DurationMinutes;
  cost: number;
  description: string;
  slots: TimeSlot[];
  ratingSum: number;
  ratingCount: number;
  createdAtIso: string;
}

export interface Booking {
  id: string;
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
  rating?: number;
  ratedAtIso?: string;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number;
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

export interface ActionResult<T = undefined> {
  ok: boolean;
  message: string;
  state: SkillSwapState;
  data?: T;
}
