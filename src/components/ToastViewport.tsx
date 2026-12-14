"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useSkillSwap } from "@/context/SkillSwapContext";

export function ToastViewport() {
  const { toasts, dismissToast } = useSkillSwap();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed right-3 bottom-20 z-50 flex w-[calc(100vw-1.5rem)] max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === "success"
            ? CheckCircle2
            : toast.variant === "error"
              ? AlertCircle
              : Info;
        const borderTone =
          toast.variant === "success"
            ? "border-[var(--good)]"
            : toast.variant === "error"
              ? "border-[var(--bad)]"
              : "border-[var(--border-strong)]";
        const iconTone =
          toast.variant === "success"
            ? "text-[var(--good)]"
            : toast.variant === "error"
              ? "text-[var(--bad)]"
              : "text-[var(--accent)]";

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border-2 ${borderTone} bg-[var(--bg-elevated)] p-3.5 shadow-lg`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconTone}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--fg)]">{toast.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--fg-muted)]">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-[var(--fg-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--fg)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
