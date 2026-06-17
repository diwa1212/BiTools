"use client";

/** Chart container: title · info tooltip · Explain with AI · kebab (records / copy link / export CSV) · footnote. */
import { useCallback, useState } from "react";
import { Download, Info, Link2, MoreHorizontal, Sparkles, Table2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import type { QueryResult } from "@/semantics/types";

function exportCsv(result: QueryResult, title: string): number {
  const dims = result.meta.dimensions.map((d) => d.id);
  const metrics = result.meta.metrics.map((m) => m.id);
  const hasPeriod = result.rows.some((r) => "period" in r);
  const headers = [...(hasPeriod ? ["period"] : []), ...dims, ...metrics];
  const lines = [headers.join(",")];
  for (const row of result.rows) {
    lines.push(
      headers
        .map((h) => {
          const v = row[h];
          const s = v === null || v === undefined ? "" : String(v);
          return s.includes(",") || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(","),
    );
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  return result.rows.length;
}

export function ChartCard({
  title,
  info,
  footnote,
  result,
  onShowRecords,
  children,
}: {
  title: string;
  info?: string;
  footnote?: string;
  result?: QueryResult;
  onShowRecords?: () => void;
  children: React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const close = useCallback(() => setMenuOpen(false), []);
  const toast = useToast();

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.push({ tone: "success", title: "Link copied", desc: "Filters, period and drill state are baked in." });
    } catch {
      toast.push({ tone: "error", title: "Couldn't copy link", desc: "Clipboard access was blocked." });
    }
  }, [toast]);

  const explainWithAi = useCallback(() => {
    window.dispatchEvent(
      new CustomEvent("elitia:ask", {
        detail: {
          question: `Interpret the "${title}" chart for the current period and filters: lead with the headline verdict, then the most important pattern, then one thing worth investigating. Be specific and concise.`,
        },
      }),
    );
  }, [title]);

  return (
    <section className="raise rounded-card border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
      <header className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h3 className="text-title text-text">{title}</h3>
          {info && (
            <span className="group relative inline-flex">
              <Info className="h-3.5 w-3.5 cursor-help text-text-3" aria-label={info} />
              <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-1.5 hidden w-60 -translate-x-1/2 rounded-[8px] border border-[var(--tooltip-border)] bg-[var(--tooltip-bg)] p-2.5 text-label leading-snug text-[var(--tooltip-text)] shadow-[var(--shadow-pop)] group-hover:block">
                {info}
              </span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            aria-label={`Explain "${title}" with AI`}
            title="Explain this chart with AI"
            onClick={explainWithAi}
            className="inline-flex items-center gap-1 rounded-[6px] px-1.5 py-1 text-text-3 transition-colors duration-150 hover:bg-brand-soft hover:text-brand-strong"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-label font-medium">Explain</span>
          </button>
          <div className="relative">
            <button
              type="button"
              aria-label={`${title} — actions`}
              onClick={() => setMenuOpen((v) => !v)}
              onBlur={() => setTimeout(close, 150)}
              className="rounded-[6px] p-1 text-text-3 transition-colors duration-150 hover:bg-surface-2 hover:text-text-2"
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-7 z-30 w-48 rounded-[8px] border border-border bg-surface p-1 shadow-[var(--shadow-pop)]">
                {onShowRecords && (
                  <button
                    type="button"
                    onClick={() => {
                      onShowRecords();
                      close();
                    }}
                    className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-ui text-text-2 hover:bg-surface-2 hover:text-text"
                  >
                    <Table2 className="h-3.5 w-3.5" aria-hidden="true" /> View underlying records
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    copyLink();
                    close();
                  }}
                  className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-ui text-text-2 hover:bg-surface-2 hover:text-text"
                >
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" /> Copy link to this view
                </button>
                {result && (
                  <button
                    type="button"
                    onClick={() => {
                      const n = exportCsv(result, title);
                      toast.push({ tone: "success", title: "Export ready", desc: `${n} row${n === 1 ? "" : "s"} downloaded as CSV.` });
                      close();
                    }}
                    className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-ui text-text-2 hover:bg-surface-2 hover:text-text"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" /> Export CSV
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
      {children}
      {footnote && <p className="mt-2.5 text-label text-text-3">{footnote}</p>}
    </section>
  );
}
