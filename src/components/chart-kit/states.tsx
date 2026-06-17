"use client";

import { AlertTriangle, Inbox, RotateCw } from "lucide-react";

export function ChartSkeleton({ height = 280 }: { height?: number }) {
  return (
    <div
      className="skeleton flex w-full items-end gap-2 rounded-[8px] p-4"
      style={{ height }}
      role="status"
      aria-label="Loading chart"
    >
      {/* faint bar silhouette so the loading state reads as a chart arriving */}
      {[42, 68, 55, 80, 48, 72, 60].map((h, i) => (
        <div
          key={i}
          className="flex-1 rounded-[3px] bg-[var(--skeleton-sheen)]"
          style={{ height: `${h}%` }}
        />
      ))}
    </div>
  );
}

export function ChartEmpty({ height = 280, message }: { height?: number; message?: string }) {
  return (
    <div
      className="flex w-full flex-col items-center justify-center gap-2 rounded-[8px] border border-dashed border-border text-text-3"
      style={{ height }}
    >
      <Inbox className="h-5 w-5" aria-hidden="true" />
      <p className="text-xs">{message ?? "No data for the selected period and filters"}</p>
    </div>
  );
}

export function ChartError({
  height = 280,
  message,
  onRetry,
}: {
  height?: number;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="flex w-full flex-col items-center justify-center gap-2 rounded-[8px] border border-danger/30 bg-danger-soft/40 text-text-2"
      style={{ height }}
      role="alert"
    >
      <AlertTriangle className="h-5 w-5 text-danger" aria-hidden="true" />
      <p className="max-w-[80%] text-center text-xs">{message ?? "This chart could not load."}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 inline-flex items-center gap-1.5 rounded-[8px] border border-border bg-surface px-2.5 py-1 text-xs text-text-2 transition-colors duration-150 hover:border-border-strong hover:text-text"
        >
          <RotateCw className="h-3 w-3" aria-hidden="true" /> Retry
        </button>
      )}
    </div>
  );
}
