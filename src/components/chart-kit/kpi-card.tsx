"use client";

/** KPI card: label · value · Δ vs plan · Δ YoY · anomaly dot. Whole card drills. */
import { useRef } from "react";
import Link from "next/link";
import { useMagnetic } from "@/lib/use-magnetic";
import { formatDelta, formatValue, type FormatKind, type GoodDirection } from "@/lib/format";

function DeltaChip({
  current,
  reference,
  format,
  good,
  suffix,
}: {
  current: number | null;
  reference: number | null | undefined;
  format: FormatKind;
  good: GoodDirection;
  suffix: string;
}) {
  if (reference === null || reference === undefined) return null;
  const d = formatDelta(current, reference, format, good);
  const color = d.tone === "good" ? "text-success" : d.tone === "bad" ? "text-danger" : "text-text-3";
  return (
    <span className={`num text-label ${color}`}>
      {d.pct} <span className="text-text-3">{suffix}</span>
    </span>
  );
}

export interface KpiCardProps {
  /** when set, the anomaly dot becomes a button that opens Explain Change */
  onExplain?: () => void;
  label: string;
  value: number | null;
  format: FormatKind;
  goodDirection: GoodDirection;
  target?: number | null;
  ly?: number | null;
  anomaly?: boolean;
  href?: string;
  loading?: boolean;
}

export function KpiCard({ onExplain, label, value, format, goodDirection, target, ly, anomaly, href, loading }: KpiCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  useMagnetic(ref, { factor: 0.1, cap: 4 });
  if (loading) {
    return (
      <div className="flex h-full min-h-[120px] flex-col overflow-hidden rounded-card border border-border bg-surface p-4 shadow-[var(--shadow-card)]" role="status" aria-label="Loading metric">
        <div className="skeleton h-3 w-20 rounded" />
        <div className="skeleton mt-3 h-7 w-28 rounded" />
        <div className="skeleton mt-auto h-4 w-24 rounded" />
      </div>
    );
  }

  const body = (
    <div
      ref={ref}
      className={`magnetic group relative flex h-full min-h-[120px] flex-col overflow-hidden rounded-card border border-border bg-surface p-4 transition-[border-color,box-shadow] duration-150 hover:border-[var(--brand-400)] ${
        anomaly ? "glow-danger" : "shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-raise)]"
      }`}
    >
      {anomaly &&
        (onExplain ? (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onExplain();
            }}
            title="Anomaly detected — explain this change"
            aria-label={`Explain change in ${label}`}
            className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-full bg-danger-soft px-1.5 py-0.5"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-danger" />
            </span>
            <span className="text-caption font-medium uppercase tracking-wide text-danger">why?</span>
          </button>
        ) : (
          <span className="absolute right-3 top-3 z-10 flex h-2 w-2" title="Anomaly detected">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-danger" />
          </span>
        ))}
      <p className="truncate pr-10 text-label font-medium uppercase tracking-[0.08em] text-text-3">{label}</p>
      <p className="num mt-1.5 text-display leading-tight text-text">{formatValue(value, format)}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-0.5">
        <DeltaChip current={value} reference={target} format={format} good={goodDirection} suffix="vs plan" />
        <DeltaChip current={value} reference={ly} format={format} good={goodDirection} suffix="YoY" />
      </div>
    </div>
  );

  return href ? (
    <Link href={href} className="block h-full focus-visible:outline-none">
      {body}
    </Link>
  ) : (
    body
  );
}
