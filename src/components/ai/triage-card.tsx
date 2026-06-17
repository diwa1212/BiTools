"use client";

/** AI triage — paste a raw issue, get category / team / priority with reasoning. */
import { useState } from "react";
import { Sparkles, Wand2 } from "lucide-react";

const SAMPLES = [
  "Weighbridge at gate 3 not sending readings to SAP, despatch trucks queuing up since morning shift",
  "Cannot release PO 4502612345 — release strategy shows pending at GM level but GM already approved",
  "Plant-wide network outage in SMS-2 control room, level-2 data not flowing",
];

interface TriageResult {
  category: string;
  team: string;
  priority: string;
  reason: string;
  mode: "live" | "mock";
}

export function TriageCard() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<TriageResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function triage(input: string) {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/ai/triage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: input }),
      });
      const payload = (await res.json()) as TriageResult | { error: { message: string } };
      if ("error" in payload) throw new Error(payload.error.message);
      setResult(payload);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Triage failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-card border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
      <header className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-title font-semibold text-text">
          <Sparkles className="h-4 w-4 text-brand" aria-hidden="true" /> AI triage
        </h3>
        <span className="text-caption uppercase tracking-[0.07em] text-text-3">live demo — paste any issue</span>
      </header>
      <div className="mt-3 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder="Describe the issue as a user would report it…"
            className="w-full resize-none rounded-[10px] border border-border bg-bg px-3 py-2 text-body text-text outline-none placeholder:text-text-3 focus:border-[var(--brand-400)]"
            aria-label="Ticket description"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || text.trim().length < 8}
              onClick={() => triage(text)}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand px-3 py-1.5 text-ui font-medium text-white transition-colors duration-150 hover:bg-brand-strong disabled:opacity-40"
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" /> Triage
            </button>
            {SAMPLES.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setText(s);
                  triage(s);
                }}
                className="rounded-full border border-border px-2.5 py-1 text-label text-text-3 transition-colors duration-150 hover:border-border-strong hover:text-text-2"
              >
                sample {i + 1}
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-[10px] border border-dashed border-border p-3">
          {busy && <div className="skeleton h-20 rounded" />}
          {error && <p className="text-ui text-danger">{error}</p>}
          {result && !busy && (
            <div>
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-full bg-brand-soft px-2.5 py-1 text-label font-medium text-brand-strong">{result.category}</span>
                <span className="rounded-full bg-surface-2 px-2.5 py-1 text-label text-text-2">{result.team}</span>
                <span className={`rounded-full px-2.5 py-1 text-label font-medium ${result.priority === "P1" ? "bg-danger-soft text-danger" : result.priority === "P2" ? "bg-warn-soft text-warn" : "bg-success-soft text-success"}`}>
                  {result.priority}
                </span>
              </div>
              <p className="mt-2 text-ui leading-relaxed text-text-2">{result.reason}</p>
            </div>
          )}
          {!result && !busy && !error && (
            <p className="text-ui leading-relaxed text-text-3">
              Category, resolver team and priority appear here with the model’s reasoning — then a click files it in the
              Elitia ticketing app.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
