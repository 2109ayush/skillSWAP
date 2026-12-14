"use client";

import { useEffect, useState } from "react";

interface Ripple {
  id: number;
  x: number;
  y: number;
}

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [hoveringClickable, setHoveringClickable] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateEnabled = () => {
      setEnabled(finePointer.matches && !reducedMotion.matches);
    };
    updateEnabled();

    finePointer.addEventListener("change", updateEnabled);
    reducedMotion.addEventListener("change", updateEnabled);

    return () => {
      finePointer.removeEventListener("change", updateEnabled);
      reducedMotion.removeEventListener("change", updateEnabled);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const handleMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      const target = e.target as HTMLElement | null;
      const clickable = Boolean(
        target?.closest("a, button, select, input, textarea, [role='button']")
      );
      setHoveringClickable(clickable);
    };

    const handleDown = (e: MouseEvent) => {
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 450);
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    window.addEventListener("mousedown", handleDown, { passive: true });

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mousedown", handleDown);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      {/* Trailing ring — keeps native cursor intact and never blocks clicks */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[90] rounded-full border border-[var(--accent)]/60 transition-[width,height,background-color,transform] duration-150 ease-out"
        style={{
          width: hoveringClickable ? 34 : 22,
          height: hoveringClickable ? 34 : 22,
          backgroundColor: hoveringClickable
            ? "color-mix(in srgb, var(--accent) 12%, transparent)"
            : "transparent",
          transform: `translate3d(${pos.x - (hoveringClickable ? 17 : 11)}px, ${
            pos.y - (hoveringClickable ? 17 : 11)
          }px, 0)`,
        }}
      />

      {/* Click ripples */}
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          className="pointer-events-none fixed z-[89] h-7 w-7 animate-ping rounded-full border border-[var(--accent)]/50"
          style={{
            left: r.x - 14,
            top: r.y - 14,
          }}
        />
      ))}
    </>
  );
}
