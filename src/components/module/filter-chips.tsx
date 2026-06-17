"use client";

import { X } from "lucide-react";
import { getDimension } from "@/semantics/catalog";
import type { FilterSpec } from "@/semantics/types";

export function FilterChips({
  filters,
  onRemove,
  onClear,
}: {
  filters: FilterSpec[];
  onRemove: (dim: string) => void;
  onClear: () => void;
}) {
  if (filters.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {filters.map((f) => (
        <button
          key={f.dimension}
          type="button"
          onClick={() => onRemove(f.dimension)}
          title="Remove filter"
          className="inline-flex items-center gap-1.5 rounded-[3px] border border-border bg-surface-2 px-2 py-0.5 text-ui text-text-2 transition-colors duration-100 hover:border-border-strong hover:bg-surface"
        >
          <span className="text-caption font-bold uppercase tracking-[0.06em] text-text-3">
            {getDimension(f.dimension)?.dimension.label ?? f.dimension}
          </span>
          <span className="max-w-[180px] truncate font-medium">{f.values.join(", ")}</span>
          <X className="h-3 w-3 text-text-3" aria-hidden="true" />
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        className="text-label font-medium uppercase tracking-[0.04em] text-text-3 underline-offset-2 hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}
