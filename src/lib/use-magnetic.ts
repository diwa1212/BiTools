"use client";

/**
 * Magnetic target engine (interaction spec §3): pulls an element toward the cursor
 * by writing --mx/--my custom properties; CSS owns the transform. rAF-throttled,
 * disabled for coarse pointers and reduced-motion.
 */
import { useEffect, type RefObject } from "react";

export function useMagnetic(
  ref: RefObject<HTMLElement | null>,
  opts: { factor?: number; cap?: number } = {},
) {
  const { factor = 0.12, cap = 5 } = opts;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * factor;
        const dy = (e.clientY - (r.top + r.height / 2)) * factor;
        el.style.setProperty("--mx", `${Math.max(-cap, Math.min(cap, dx))}px`);
        el.style.setProperty("--my", `${Math.max(-cap, Math.min(cap, dy))}px`);
      });
    };
    const onLeave = () => {
      el.style.setProperty("--mx", "0px");
      el.style.setProperty("--my", "0px");
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, factor, cap]);
}
