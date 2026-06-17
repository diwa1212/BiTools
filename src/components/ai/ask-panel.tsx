"use client";

/**
 * Ask AI — conversational analyst in a right-hand sheet. Every answer carries
 * "How I computed this": the exact metrics, filters and periods executed (blueprint §9).
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown, CornerDownLeft, Maximize2, Minimize2, Pin, Sparkles, TriangleAlert, X } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { addPin } from "@/lib/pins";
import { BarChart } from "@/components/chart-kit/bar-chart";
import { TrendChart } from "@/components/chart-kit/trend-chart";
import { formatPeriodLabel } from "@/lib/format";
import type { ChartData } from "@/lib/use-query-api";
import { getDimension, getMetric } from "@/semantics/catalog";
import type { QueryResult, QuerySpec } from "@/semantics/types";

interface AskMessage {
  role: "user" | "assistant";
  text: string;
  chartResult?: QueryResult | null;
  querySpecs?: QuerySpec[];
  mode?: "live" | "mock";
  degradedReason?: string;
  chart?: "trend" | "bar" | "pareto";
}

const SUGGESTIONS: Record<string, string[]> = {
  "/": ["Why is coke rate up?", "Why are costs over budget?", "Plant snapshot for the last 30 days"],
  "/sales": ["Net sales vs plan this month", "Which region is below plan?", "Why are returns up?", "Top customers by net sales"],
  "/production": ["Why is coke rate up?", "Production vs plan this month", "Coke rate by furnace"],
  "/finance": ["Why are costs over budget?", "Revenue trend vs last year", "Which department is over budget?"],
  "/scm": ["How many days of coal stock do we have?", "Which vendor is delaying coal?"],
  "/quality": ["Why are rail rejections up?", "Rejection trend for rails"],
  "/hr": ["Overtime trend by department"],
  "/tickets": ["SLA by priority", "Why did we breach SLA last week?"],
};

function SpecChips({ spec }: { spec: QuerySpec }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {spec.metrics.map((m) => (
        <span key={m} className="rounded-full bg-brand-soft px-2 py-0.5 text-caption font-medium text-brand-strong">
          {getMetric(m)?.metric.label ?? m}
        </span>
      ))}
      {(spec.dimensions ?? []).map((d) => (
        <span key={d} className="rounded-full bg-surface-2 px-2 py-0.5 text-caption text-text-2">
          by {getDimension(d)?.dimension.label ?? d}
        </span>
      ))}
      {(spec.filters ?? []).map((f) => (
        <span key={f.dimension} className="rounded-full bg-surface-2 px-2 py-0.5 text-caption text-text-2">
          {getDimension(f.dimension)?.dimension.label ?? f.dimension}: {f.values.join(",")}
        </span>
      ))}
      {spec.period && (
        <span className="num rounded-full bg-surface-2 px-2 py-0.5 text-caption text-text-3">
          {formatPeriodLabel(spec.period.start)} – {formatPeriodLabel(spec.period.end)}
        </span>
      )}
      {spec.grain && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-caption text-text-3">{spec.grain}</span>}
    </div>
  );
}

type Hint = "trend" | "bar" | "pareto" | undefined;

function ChartByHint({ result, chart, height }: { result: QueryResult; chart: Hint; height: number }) {
  const q: ChartData = { result, loading: false, error: undefined, retry: () => {} };
  const metricIds = result.querySpec.metrics;
  const dim = result.querySpec.dimensions?.[0];
  const kind: Hint = chart ?? (result.querySpec.grain ? "trend" : dim ? "bar" : undefined);
  if (kind === "trend") {
    return (
      <TrendChart
        q={q}
        metricIds={metricIds}
        area
        showTarget={result.querySpec.compare === "target" || result.querySpec.compare === "both"}
        showLy={result.querySpec.compare === "ly" || result.querySpec.compare === "both"}
        height={height}
        ariaLabel="Answer chart"
      />
    );
  }
  if ((kind === "bar" || kind === "pareto") && dim) {
    return (
      <BarChart
        q={q}
        metricId={metricIds[0] ?? ""}
        dimensionId={dim}
        pareto={kind === "pareto"}
        horizontal={kind === "bar" && result.rows.length > 6}
        height={height}
        ariaLabel="Answer chart"
      />
    );
  }
  return null;
}

function AnswerChart({ result, chart }: { result: QueryResult; chart?: Hint }) {
  const toast = useToast();
  const [expanded, setExpanded] = useState(false);
  const dim = result.querySpec.dimensions?.[0];
  const metricId = result.querySpec.metrics[0] ?? "";
  const kind: Hint = chart ?? (result.querySpec.grain ? "trend" : dim ? "bar" : undefined);
  if (!kind) return null;
  const title = `${getMetric(metricId)?.metric.label ?? metricId}${dim ? ` by ${getDimension(dim)?.dimension.label ?? dim}` : ""}`;

  return (
    <div className="rounded-[10px] border border-border bg-surface p-2">
      <div className="mb-1 flex items-center justify-between gap-2 px-1">
        <span className="truncate text-caption font-medium uppercase tracking-[0.06em] text-text-3">{title}</span>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              addPin({ title, spec: result.querySpec, chart: kind });
              toast.push({ tone: "success", title: "Pinned to Plant Pulse", desc: title });
            }}
            title="Pin to Plant Pulse"
            className="rounded p-1 text-text-3 hover:bg-surface-2 hover:text-text-2"
          >
            <Pin className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            title="Expand"
            className="rounded p-1 text-text-3 hover:bg-surface-2 hover:text-text-2"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <ChartByHint result={result} chart={kind} height={200} />
      {expanded &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/40 p-6" onClick={() => setExpanded(false)}>
            <div
              className="w-full max-w-3xl rounded-card border border-border bg-surface p-4 shadow-[var(--shadow-modal)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-title text-text">{title}</span>
                <button type="button" onClick={() => setExpanded(false)} aria-label="Close" className="rounded p-1 text-text-3 hover:bg-surface-2 hover:text-text-2">
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <ChartByHint result={result} chart={kind} height={420} />
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

function HowComputed({ specs }: { specs: QuerySpec[] }) {
  const [open, setOpen] = useState(false);
  if (!specs.length) return null;
  return (
    <div className="mt-2 rounded-[9px] border border-border bg-surface-2/50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-2.5 py-1.5 text-label font-medium text-text-3 hover:text-text-2"
      >
        How I computed this · {specs.length} {specs.length === 1 ? "query" : "queries"}
        <ChevronDown className={`h-3 w-3 transition-transform duration-150 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="space-y-1.5 px-2.5 pb-2.5">
          {specs.map((s, i) => (
            <SpecChips key={i} spec={s} />
          ))}
          <p className="pt-1 text-caption text-text-3">
            Validated against the semantic catalog and executed through the governed query layer — the model never writes SQL.
          </p>
        </div>
      )}
    </div>
  );
}

export function AskAiButton() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState<AskMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const pathname = usePathname();
  const sp = useSearchParams();
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const suggestions = SUGGESTIONS[pathname] ?? SUGGESTIONS["/"] ?? [];

  // Always reveal the newest message — including when an external "Explain with
  // AI" action appends to an already-open panel.
  useEffect(() => {
    listRef.current?.scrollTo({ top: 1e6, behavior: "smooth" });
  }, [messages, busy]);

  // Esc closes the sheet; focus moves to the input when it opens.
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function ask(question: string) {
    if (!question.trim() || busy) return;
    setBusy(true);
    setInput("");
    setMessages((m) => [...m, { role: "user", text: question }]);
    try {
      const res = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          question,
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.text })),
          context: { path: pathname, filters: sp.get("f") ?? undefined },
        }),
      });
      const payload = (await res.json()) as
        | { text: string; chartResult: QueryResult | null; querySpecs: QuerySpec[]; mode: "live" | "mock"; degradedReason?: string; chart?: "trend" | "bar" | "pareto" }
        | { error: { message: string } };
      if ("error" in payload) throw new Error(payload.error.message);
      setMessages((m) => [...m, { role: "assistant", ...payload }]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        { role: "assistant", text: e instanceof Error ? e.message : "Something went wrong — try again." },
      ]);
    } finally {
      setBusy(false);
      setTimeout(() => listRef.current?.scrollTo({ top: 1e6, behavior: "smooth" }), 60);
    }
  }

  const askRef = useRef(ask);
  askRef.current = ask;

  // Any part of the app can open the panel with a prefilled question (drill menu "Explain with AI").
  useEffect(() => {
    const onExternalAsk = (e: Event) => {
      const q = (e as CustomEvent<{ question?: string }>).detail?.question;
      if (!q) return;
      setOpen(true);
      setTimeout(() => askRef.current(q), 60);
    };
    window.addEventListener("elitia:ask", onExternalAsk as EventListener);
    return () => window.removeEventListener("elitia:ask", onExternalAsk as EventListener);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="shimmer inline-flex items-center gap-1.5 rounded-[8px] bg-brand px-3 py-1.5 text-ui font-medium text-white shadow-[var(--shadow-card)] transition-colors duration-150 hover:bg-brand-strong"
      >
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Ask AI
      </button>

      {open && typeof document !== "undefined" &&
        createPortal(
          <div className={`fixed inset-0 z-[120] flex bg-black/25 ${expanded ? "justify-center" : "justify-end"}`} onClick={() => setOpen(false)}>
          <aside
            className={`flex h-full w-full flex-col bg-bg shadow-[var(--shadow-pop)] ${
              expanded ? "max-w-full border-x border-border" : "max-w-[460px] border-l border-border"
            }`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Ask AI"
          >
            <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3">
              <p className="flex items-center gap-2 text-title text-text">
                <Sparkles className="h-4 w-4 text-brand" aria-hidden="true" /> Ask AI
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  aria-label={expanded ? "Exit full screen" : "Expand to full screen"}
                  title={expanded ? "Exit full screen" : "Full screen"}
                  className="rounded p-1 text-text-3 hover:bg-surface-2 hover:text-text-2"
                >
                  {expanded ? <Minimize2 className="h-4 w-4" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="rounded p-1 text-text-3 hover:bg-surface-2 hover:text-text-2"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            <div ref={listRef} className={`flex-1 space-y-3 overflow-y-auto px-4 py-4 ${expanded ? "mx-auto w-full max-w-5xl" : ""}`}>
              {messages.length === 0 && (
                <div>
                  <p className="text-body leading-relaxed text-text-2">
                    Ask anything about your data — answers come from the governed semantic layer with full
                    traceability.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => ask(s)}
                        className="rounded-full border border-border bg-surface px-3 py-1.5 text-ui text-text-2 transition-colors duration-150 hover:border-[var(--brand-400)] hover:text-brand"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, i) =>
                m.role === "user" ? (
                  <p key={i} className="ml-8 rounded-[12px] rounded-br-[4px] bg-brand-soft px-3 py-2 text-body text-brand-strong">
                    {m.text}
                  </p>
                ) : (
                  <div key={i} className="rounded-[12px] rounded-bl-[4px] border border-border bg-surface p-3">
                    <p className="whitespace-pre-line text-body leading-relaxed text-text">{m.text}</p>
                    {m.chartResult && m.chartResult.rows.length > 0 && (
                      <div className="mt-2.5">
                        <AnswerChart result={m.chartResult} chart={m.chart} />
                      </div>
                    )}
                    <HowComputed specs={m.querySpecs ?? []} />
                    {m.mode === "mock" &&
                      (m.degradedReason ? (
                        <div className="mt-2 flex items-start gap-1.5 rounded-[8px] border border-warn-soft bg-warn-soft px-2.5 py-1.5">
                          <TriangleAlert className="mt-0.5 h-3 w-3 shrink-0 text-warn" aria-hidden="true" />
                          <p className="text-caption leading-snug text-warn">{m.degradedReason}</p>
                        </div>
                      ) : (
                        <p className="mt-1.5 text-caption uppercase tracking-[0.06em] text-text-3">
                          offline preview · real queries, scripted narration
                        </p>
                      ))}
                  </div>
                ),
              )}

              {busy && (
                <div className="flex items-center gap-2 rounded-[12px] border border-border bg-surface px-3 py-2.5">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand [animation-delay:300ms]" />
                  <span className="ml-1 text-ui text-text-3">querying the semantic layer…</span>
                </div>
              )}
            </div>

            <form
              className="border-t border-border bg-surface p-3"
              onSubmit={(e) => {
                e.preventDefault();
                ask(input);
              }}
            >
              <div className={`flex items-center gap-2 rounded-full border border-border bg-bg px-4 py-2 transition-[border-color,box-shadow] duration-150 focus-within:border-[var(--brand-400)] focus-within:ring-2 focus-within:ring-[var(--brand-soft)] ${expanded ? "mx-auto w-full max-w-5xl" : ""}`}>
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about your data…"
                  className="flex-1 appearance-none border-0 bg-transparent text-body text-text outline-none ring-0 placeholder:text-text-3 focus:outline-none focus:ring-0"
                  aria-label="Ask a question"
                />
                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  aria-label="Send"
                  className="rounded-full bg-brand p-1.5 text-white disabled:opacity-40"
                >
                  <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </form>
          </aside>
          </div>,
          document.body,
        )}
    </>
  );
}
