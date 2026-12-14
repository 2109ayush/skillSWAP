import { createSeedState, SEED_VERSION } from "./seed";
import { CATEGORIES, SKILL_LEVELS, SkillSwapState } from "./types";

export const STORAGE_KEY = "skillswap-state-v1";

export function isValidState(candidate: unknown): candidate is SkillSwapState {
  if (!candidate || typeof candidate !== "object") return false;
  const s = candidate as Partial<SkillSwapState>;

  if (s.version !== SEED_VERSION) return false;
  if (typeof s.activeMemberId !== "string") return false;
  if (typeof s.nextSequence !== "number" || !Number.isFinite(s.nextSequence)) return false;

  if (!Array.isArray(s.members) || s.members.length === 0) return false;
  if (!Array.isArray(s.offers) || !Array.isArray(s.bookings) || !Array.isArray(s.ledger)) {
    return false;
  }

  const memberExists = s.members.some(
    (m) => m && typeof m.id === "string" && typeof m.name === "string" && m.id === s.activeMemberId
  );
  if (!memberExists) return false;

  for (const offer of s.offers) {
    if (
      !offer ||
      typeof offer.id !== "string" ||
      typeof offer.title !== "string" ||
      !CATEGORIES.includes(offer.category) ||
      !SKILL_LEVELS.includes(offer.level) ||
      (offer.duration !== 30 && offer.duration !== 60) ||
      typeof offer.cost !== "number" ||
      !Array.isArray(offer.slots)
    ) {
      return false;
    }
  }

  return true;
}

export function loadState(now: Date | number = Date.now()): SkillSwapState {
  if (typeof window === "undefined") {
    return createSeedState(now);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState(now);
      saveState(seed);
      return seed;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidState(parsed)) {
      const seed = createSeedState(now);
      saveState(seed);
      return seed;
    }
    return parsed;
  } catch {
    const seed = createSeedState(now);
    saveState(seed);
    return seed;
  }
}

export function saveState(state: SkillSwapState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetState(now: Date | number = Date.now()): SkillSwapState {
  const seed = createSeedState(now);
  saveState(seed);
  return seed;
}

/**
 * Re-reads latest state from localStorage right before applying an action
 * so multi-tab updates never silently overwrite each other.
 */
export function applyPersistedAction<T>(
  mutator: (latest: SkillSwapState) => { ok: boolean; state: SkillSwapState; message: string; data?: T },
  now: Date | number = Date.now()
): { ok: boolean; state: SkillSwapState; message: string; data?: T } {
  const latest = loadState(now);
  const result = mutator(latest);
  if (result.ok) {
    saveState(result.state);
  }
  return result;
}
