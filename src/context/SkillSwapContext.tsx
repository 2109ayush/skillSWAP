"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  bookSlot,
  cancelBooking,
  completeBooking,
  createOffer,
  getActiveBookingsCount,
  getMember,
  getMemberBalance,
  rateBooking,
  switchActiveMember,
} from "@/lib/engine";
import { createSeedState } from "@/lib/seed";
import {
  applyPersistedAction,
  loadState,
  resetState,
  saveState,
  STORAGE_KEY,
} from "@/lib/storage";
import {
  Category,
  DurationMinutes,
  Member,
  SkillLevel,
  SkillSwapState,
} from "@/lib/types";

export interface ToastItem {
  id: string;
  variant: "success" | "error" | "info";
  title: string;
  message: string;
}

interface SkillSwapContextValue {
  state: SkillSwapState;
  hydrated: boolean;
  nowMs: number;
  activeMember: Member;
  activeBalance: number;
  activeBookingsCount: number;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  pushToast: (variant: ToastItem["variant"], title: string, message: string) => void;
  switchMember: (memberId: string) => void;
  resetDemo: () => void;
  bookSlotAction: (
    offerId: string,
    slotId: string
  ) => { ok: boolean; message: string; bookingId?: string };
  cancelBookingAction: (bookingId: string) => { ok: boolean; message: string };
  completeBookingAction: (bookingId: string) => { ok: boolean; message: string };
  rateBookingAction: (bookingId: string, rating: number) => { ok: boolean; message: string };
  createOfferAction: (input: {
    title: string;
    category: Category;
    level: SkillLevel;
    duration: DurationMinutes;
    cost: number;
    description?: string;
    slotStartsIso: string[];
  }) => { ok: boolean; message: string };
}

const INITIAL_SSR_BASE = new Date("2026-12-14T10:00:00.000Z").getTime();

const SkillSwapContext = createContext<SkillSwapContextValue | null>(null);

export function SkillSwapProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SkillSwapState>(() => createSeedState(INITIAL_SSR_BASE));
  const [hydrated, setHydrated] = useState(false);
  const [nowMs, setNowMs] = useState(INITIAL_SSR_BASE);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const actionLockRef = useRef(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (variant: ToastItem["variant"], title: string, message: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, variant, title, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5200);
    },
    []
  );

  useEffect(() => {
    const realNow = Date.now();
    setNowMs(realNow);
    setState(loadState(realNow));
    setHydrated(true);

    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setState(loadState(Date.now()));
      }
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const runGuarded = useCallback(
    <T,>(
      fn: (latest: SkillSwapState, now: number) => {
        ok: boolean;
        state: SkillSwapState;
        message: string;
        data?: T;
      },
      successTitle: string,
      errorTitle: string
    ) => {
      if (actionLockRef.current) {
        return { ok: false, message: "Action already in progress.", data: undefined as T | undefined };
      }
      actionLockRef.current = true;
      try {
        const now = Date.now();
        setNowMs(now);
        const result = applyPersistedAction((latest) => fn(latest, now), now);
        setState(result.state);
        pushToast(
          result.ok ? "success" : "error",
          result.ok ? successTitle : errorTitle,
          result.message
        );
        return result;
      } finally {
        actionLockRef.current = false;
      }
    },
    [pushToast]
  );

  const switchMember = useCallback(
    (memberId: string) => {
      const now = Date.now();
      const latest = loadState(now);
      const res = switchActiveMember(latest, memberId);
      if (res.ok) {
        saveState(res.state);
        setState(res.state);
        pushToast("info", "Member Switched", res.message);
      } else {
        pushToast("error", "Switch Failed", res.message);
      }
    },
    [pushToast]
  );

  const resetDemo = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    const fresh = resetState(now);
    setState(fresh);
    pushToast(
      "info",
      "Demo Reset",
      "Restored all 5 members, 15 offers, bookings, and reconciled credit ledgers."
    );
  }, [pushToast]);

  const bookSlotAction = useCallback(
    (offerId: string, slotId: string) => {
      const res = runGuarded(
        (latest, now) =>
          bookSlot(latest, {
            memberId: latest.activeMemberId,
            offerId,
            slotId,
            now,
          }),
        "Booking Confirmed",
        "Booking Blocked"
      );
      return {
        ok: res.ok,
        message: res.message,
        bookingId: res.data?.id,
      };
    },
    [runGuarded]
  );

  const cancelBookingAction = useCallback(
    (bookingId: string) => {
      const res = runGuarded(
        (latest, now) =>
          cancelBooking(latest, {
            memberId: latest.activeMemberId,
            bookingId,
            now,
          }),
        "Session Cancelled",
        "Cancellation Blocked"
      );
      return { ok: res.ok, message: res.message };
    },
    [runGuarded]
  );

  const completeBookingAction = useCallback(
    (bookingId: string) => {
      const res = runGuarded(
        (latest, now) =>
          completeBooking(latest, {
            memberId: latest.activeMemberId,
            bookingId,
            now,
          }),
        "Session Completed",
        "Completion Blocked"
      );
      return { ok: res.ok, message: res.message };
    },
    [runGuarded]
  );

  const rateBookingAction = useCallback(
    (bookingId: string, rating: number) => {
      const res = runGuarded(
        (latest, now) =>
          rateBooking(latest, {
            memberId: latest.activeMemberId,
            bookingId,
            rating,
            now,
          }),
        "Rating Saved",
        "Rating Blocked"
      );
      return { ok: res.ok, message: res.message };
    },
    [runGuarded]
  );

  const createOfferAction = useCallback(
    (input: {
      title: string;
      category: Category;
      level: SkillLevel;
      duration: DurationMinutes;
      cost: number;
      description?: string;
      slotStartsIso: string[];
    }) => {
      const res = runGuarded(
        (latest, now) =>
          createOffer(latest, {
            memberId: latest.activeMemberId,
            ...input,
            now,
          }),
        "Offer Published",
        "Invalid Offer"
      );
      return { ok: res.ok, message: res.message };
    },
    [runGuarded]
  );

  const activeMember = useMemo(
    () => getMember(state, state.activeMemberId) ?? state.members[0],
    [state]
  );

  const activeBalance = useMemo(
    () => getMemberBalance(state, activeMember.id),
    [state, activeMember.id]
  );

  const activeBookingsCount = useMemo(
    () => getActiveBookingsCount(state, activeMember.id),
    [state, activeMember.id]
  );

  const value: SkillSwapContextValue = {
    state,
    hydrated,
    nowMs,
    activeMember,
    activeBalance,
    activeBookingsCount,
    toasts,
    dismissToast,
    pushToast,
    switchMember,
    resetDemo,
    bookSlotAction,
    cancelBookingAction,
    completeBookingAction,
    rateBookingAction,
    createOfferAction,
  };

  return <SkillSwapContext.Provider value={value}>{children}</SkillSwapContext.Provider>;
}

export function useSkillSwap() {
  const ctx = useContext(SkillSwapContext);
  if (!ctx) {
    throw new Error("useSkillSwap must be used within SkillSwapProvider");
  }
  return ctx;
}
