"use client";

/** Explain Change panel — deterministic contribution analysis behind every anomaly dot. */
import { useEffect, useState } from "react";
import { Crosshair, Sigma, X } from "lucide-react";
import { formatDelta, formatPeriodLabel, formatValue, type FormatKind, type GoodDirection } from "@/lib/format";
import type { ExplainResult } from "@/lib/insights/explain-change";
import { useFilterState } from "@/lib/url-state";

function priorPeriod(p: { start: string; end: string }): { start: string; end: string } {
  const s = Date.parse(p.start);
  const e = Date.parse(p.end);
  const len = e - s + 86400000;
  return {
    start: new Date(s - len).toISOString().slice(0, 10),
    end: new Date(s - 86400000).toISOString().slice(0, 10),
  };
}

export function ExplainDialog({
  metricId,
  format,
  goodDirection,
  period,
  onClose,
}: {
  metricId: string;
  format: FormatKind;
  goodDirection: GoodDirection;
  period: { start: string; end: string };
  onClose: () => void;
}) {
  const { addFilter } = useFilterState();
  const [data, setData] = useState<ExplainResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const periodB = priorPeriod(period);
    fetch("/api/ai/explain", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ metricId, periodA: period, periodB }),
    })
      .then(async (r) => {
        const payload = (await r.json()) as ExplainResult | { error: { message: string } };
        if ("error" in payload) throw new Error(payload.error.message);
        setData(payload);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }, [metricId, period]);

  const d = data ? formatDelta(data.totalA, data.totalB, format, goodDirection) : null;

  // Plain-language verdict so the panel reads as an explanation, not just numbers
  // (and so a no-change period doesn't render as a bare "0% vs prior").
  const lead = data?.byDimension[0];
  const m0 = lead?.members[0];
  const flat =
    data && typeof data.totalA === "number" && typeof data.totalB === "number"
      ? Math.abs(((data.totalA - data.totalB) / (data.totalB || 1)) * 100) < 0.5
      : false;
  const summary =
    data && d
      ? flat
        ? `${data.metricLabel} held essentially flat at ${formatValue(data.totalA, format)} versus the prior period of equal length — no material change to explain over this window. Try a shorter period (MTD/QTD) to surface movement.${m0 ? ` The largest swing was ${m0.label} (${m0.delta >= 0 ? "+" : "−"}${formatValue(Math.abs(m0.delta), format)}).` : ""}`
        : `${data.metricLabel} came in at ${formatValue(data.totalA, format)}, ${d.pct} versus the prior period (${formatValue(data.totalB, format)}).${m0 && lead ? ` The biggest driver was ${m0.label} by ${lead.dimLabel.toLowerCase()}, ${m0.delta >= 0 ? "adding" : "removing"} ${formatValue(Math.abs(m0.delta), format)} (${Math.abs(m0.sharePct).toFixed(0)}% of the move).` : ""}`
      : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div
        className="max-h-[85vh] w-full max-w-[560px] overflow-y-auto rounded-card border border-border bg-surface p-5 shadow-[var(--shadow-pop)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Explain change"
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-title font-semibold text-text">
              <Sigma className="h-4 w-4 text-brand" aria-hidden="true" />
              Explain change — {data?.metricLabel ?? metricId}
            </p>
            <p className="num mt-1 text-label text-text-3">
              {formatPeriodLabel(period.start)} – {formatPeriodLabel(period.end)} vs the previous period of equal length
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-text-3 hover:bg-surface-2">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {error && <p className="mt-4 text-body text-danger">{error}</p>}
        {!data && !error && <div className="skeleton mt-4 h-40 rounded-[10px]" />}

        {data && d && (
          <>
            <div className="mt-4 flex items-baseline gap-3 rounded-[10px] bg-surface-2 px-3.5 py-3">
              <span className="num text-h1 font-semibold text-text">{formatValue(data.totalA, format)}</span>
              <span className={`num text-body ${d.tone === "good" ? "text-success" : d.tone === "bad" ? "text-danger" : "text-text-3"}`}>
                {d.pct} vs prior ({formatValue(data.totalB, format)})
              </span>
            </div>

            {summary && <p className="mt-3 text-body leading-relaxed text-text-2">{summary}</p>}

            {data.byDimension.map((dim) => (
              <section key={dim.dimId} className="mt-4">
                <h3 className="text-ui font-semibold uppercase tracking-[0.06em] text-text-3">
                  By {dim.dimLabel}
                </h3>
                <div className="mt-1.5 space-y-1">
                  {dim.members.map((m) => {
                    const maxAbs = Math.max(...dim.members.map((x) => Math.abs(x.delta)), 1);
                    const bad = goodDirection === "up" ? m.delta < 0 : m.delta > 0;
                    return (
                      <div key={m.id} className="flex items-center gap-3 px-1 py-0.5">
                        <span className="w-40 truncate text-ui text-text-2">{m.label}</span>
                        <span className="relative h-3 flex-1 overflow-hidden rounded-full bg-surface-2">
                          <span
                            className={`absolute inset-y-0 left-0 rounded-full ${bad ? "bg-danger" : "bg-success"} opacity-75`}
                            style={{ width: `${(Math.abs(m.delta) / maxAbs) * 100}%` }}
                          />
                        </span>
                        <span className={`num w-24 text-right text-ui ${bad ? "text-danger" : "text-success"}`}>
                          {m.delta >= 0 ? "+" : "−"}
                          {formatValue(Math.abs(m.delta), format)}
                        </span>
                        <span className="num w-12 text-right text-label text-text-3">{Math.abs(m.sharePct).toFixed(0)}%</span>
                        {dim.members.indexOf(m) === 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              addFilter(dim.dimId, m.id);
                              onClose();
                            }}
                            title="Filter the page to this driver"
                            className="flex shrink-0 items-center gap-1 rounded-full border border-border px-2 py-0.5 text-caption text-text-2 hover:border-[var(--brand-400)] hover:text-brand-strong"
                          >
                            <Crosshair className="h-3 w-3" aria-hidden="true" />
                            Isolate
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}

            <p className="mt-4 border-t border-border pt-3 text-label leading-relaxed text-text-3">
              Deterministic contribution analysis — every number computed by the governed query layer.{" "}
              {data.additive
                ? "Share = member delta over total change."
                : "Ratio metric: members ranked by their own movement; share = portion of total movement."}{" "}
              No AI estimation involved.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
