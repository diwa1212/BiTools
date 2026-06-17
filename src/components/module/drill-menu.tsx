"use client";

/** Drill context menu — opens at the clicked data point with explicit drill actions. */
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Filter, Sparkles, SquareArrowOutUpRight, Table2 } from "lucide-react";

export interface DrillTarget {
  dim: string;
  dimLabel: string;
  name: string;
  entityId: string;
  metricLabel: string;
  x: number;
  y: number;
}

export function DrillMenu({
  target,
  onClose,
  onFilter,
  onViewRecords,
  onOpenEntity,
  onExplain,
}: {
  target: DrillTarget | null;
  onClose: () => void;
  onFilter: (t: DrillTarget) => void;
  onViewRecords: (t: DrillTarget) => void;
  onOpenEntity: (t: DrillTarget) => void;
  onExplain: (t: DrillTarget) => void;
}) {
  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [target, onClose]);

  if (!target) return null;

  const W = 236;
  const left = Math.min(target.x, (typeof window !== "undefined" ? window.innerWidth : 1280) - W - 12);
  const top = Math.min(target.y, (typeof window !== "undefined" ? window.innerHeight : 800) - 220);

  const items: { icon: typeof Filter; label: string; run: () => void }[] = [
    { icon: Filter, label: `Filter page to “${target.name}”`, run: () => onFilter(target) },
    { icon: Table2, label: "View underlying records", run: () => onViewRecords(target) },
    { icon: SquareArrowOutUpRight, label: `Open ${target.name}`, run: () => onOpenEntity(target) },
    { icon: Sparkles, label: "Explain this with AI", run: () => onExplain(target) },
  ];

  if (typeof document === "undefined") return null;

  return createPortal(
    <>
      <div className="fixed inset-0 z-[90]" onClick={onClose} aria-hidden="true" />
      <div
        role="menu"
        aria-label={`Drill into ${target.name}`}
        className="toast-in fixed z-[95] w-[236px] overflow-hidden rounded-[8px] border border-border bg-surface p-1 shadow-[var(--shadow-modal)]"
        style={{ left: Math.max(12, left), top: Math.max(12, top) }}
      >
        <div className="flex items-center gap-1.5 px-2.5 py-1.5">
          <span className="text-caption font-bold uppercase tracking-[0.08em] text-text-3">{target.dimLabel}</span>
          <span className="truncate text-ui font-semibold text-text">{target.name}</span>
        </div>
        <div className="my-1 border-t border-border" />
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              onClick={() => {
                it.run();
                onClose();
              }}
              className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-ui text-text-2 transition-colors duration-100 hover:bg-surface-2 hover:text-text"
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-text-3" aria-hidden="true" />
              <span className="truncate">{it.label}</span>
            </button>
          );
        })}
      </div>
    </>,
    document.body,
  );
}
