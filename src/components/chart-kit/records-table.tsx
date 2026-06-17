"use client";

/** Underlying-records table (Sigma-style "show me the documents"). Virtualized, formatted. */
import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useToast } from "@/components/ui/toast";
import { formatPeriodLabel, formatValue, type FormatKind } from "@/lib/format";
import type { FilterSpec } from "@/semantics/types";
import { ChartEmpty, ChartError, ChartSkeleton } from "./states";

interface RecordsColumn {
  column: string;
  label: string;
  format?: FormatKind | "text" | "date";
}

interface RecordsResponse {
  rows: Record<string, unknown>[];
  columns: RecordsColumn[];
  label: string;
}

async function fetchRecords(body: unknown): Promise<RecordsResponse> {
  const res = await fetch("/api/records", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const payload = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new Error(payload?.error?.message ?? `Records failed (${res.status})`);
  }
  return (await res.json()) as RecordsResponse;
}

function cell(v: unknown, format: RecordsColumn["format"]): string {
  if (v === null || v === undefined) return "—";
  if (typeof v === "boolean") return v ? "✓" : "✕";
  if (format === "date") return formatPeriodLabel(String(v).slice(0, 10));
  if (!format || format === "text") return String(v);
  return formatValue(typeof v === "number" ? v : Number(v), format);
}

const numericFormats: (FormatKind | "text" | "date" | undefined)[] = [
  "currency_inr", "number", "percent", "tonnes", "kg_per_thm", "gcal_per_tcs", "days", "hours", "minutes", "count",
];

/** Document numbers, IDs and codes render in JetBrains Mono (Validator taste). */
function isCodeColumn(name: string): boolean {
  return /(^|_)(no|id|doc|order|notification|billing|heat|account|po|ticket|grade|complaint|event)(_no|_id)?$/i.test(name)
    || /_no$|_id$|^doc_no$|^order_no$|^po_no$/i.test(name);
}

/** Map a status/state string to a pill tone. Generic across modules. */
function statusTone(v: string): string {
  const s = v.toLowerCase();
  if (/(closed|resolved|validated|billed|cnf$|done|complete|cleared|passed)/.test(s)) return "success";
  if (/(returned|breach|reopen|reject|fail|overdue|cancelled)/.test(s)) return "danger";
  if (/(investigation|grn done|pending|hold|partial|pcnf)/.test(s)) return "warn";
  if (/(open|in progress|in_progress|despatch|dispatch|new|raised)/.test(s)) return "info";
  return "neutral";
}

export function RecordsTable({
  recordsId,
  filters,
  period,
  limit = 200,
}: {
  recordsId: string;
  filters?: FilterSpec[];
  period?: { start: string; end: string };
  limit?: number;
}) {
  const toast = useToast();
  const body = { recordsId, filters, period, limit };
  const q = useQuery({
    queryKey: ["records", JSON.stringify(body)],
    queryFn: () => fetchRecords(body),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const parentRef = useRef<HTMLDivElement | null>(null);
  const rows = q.data?.rows ?? [];
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 12,
  });

  function copyCode(text: string) {
    navigator.clipboard
      ?.writeText(text)
      .then(() => toast.push({ tone: "success", title: "Copied", desc: text }))
      .catch(() => toast.push({ tone: "error", title: "Couldn't copy", desc: "Clipboard was blocked." }));
  }

  if (q.isPending) return <ChartSkeleton height={320} />;
  if (q.error) return <ChartError height={320} message={(q.error as Error).message} onRetry={() => q.refetch()} />;
  if (!q.data || rows.length === 0) return <ChartEmpty height={220} message="No documents match the current filters" />;

  const cols = q.data.columns;

  return (
    <div className="overflow-hidden rounded-card border border-border">
      <div className="grid border-b border-border bg-surface-3 px-3 py-2" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(90px, 1fr))` }}>
        {cols.map((c) => (
          <span
            key={c.column}
            className={`truncate text-label font-bold uppercase tracking-[0.08em] text-text-3 ${numericFormats.includes(c.format) ? "text-right" : "text-left"}`}
          >
            {c.label}
          </span>
        ))}
      </div>
      <div ref={parentRef} className="max-h-[420px] overflow-auto bg-surface">
        <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
          {virtualizer.getVirtualItems().map((vi) => {
            const row = rows[vi.index];
            if (!row) return null;
            return (
              <div
                key={vi.key}
                className="absolute left-0 top-0 grid w-full items-center border-b border-border px-3 last:border-0 hover:bg-surface-2"
                style={{
                  gridTemplateColumns: `repeat(${cols.length}, minmax(90px, 1fr))`,
                  height: 36,
                  transform: `translateY(${vi.start}px)`,
                }}
              >
                {cols.map((c) => {
                  const raw = row[c.column];
                  const numeric = numericFormats.includes(c.format);
                  const isStatus = c.column === "status" || c.column === "event_type";
                  if (isStatus && raw !== null && raw !== undefined && raw !== "") {
                    return (
                      <span key={c.column} className="flex min-w-0">
                        <span className={`pill pill-${statusTone(String(raw))} truncate`}>{String(raw)}</span>
                      </span>
                    );
                  }
                  const isCode = isCodeColumn(c.column) && !numeric;
                  if (isCode && raw !== null && raw !== undefined && raw !== "") {
                    const text = String(raw);
                    return (
                      <span
                        key={c.column}
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          copyCode(text);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            copyCode(text);
                          }
                        }}
                        className="mono copyable truncate text-left text-ui text-text-2"
                        title={`${text} — click to copy`}
                      >
                        {text}
                      </span>
                    );
                  }
                  return (
                    <span
                      key={c.column}
                      className={`num truncate text-ui text-text-2 ${numeric ? "text-right" : "text-left"}`}
                      title={String(raw ?? "")}
                    >
                      {cell(raw, c.format)}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      <div className="border-t border-border bg-surface-3 px-3 py-1.5 text-label text-text-3">
        {rows.length === limit ? `Showing first ${limit} documents` : `${rows.length} documents`}
      </div>
    </div>
  );
}
