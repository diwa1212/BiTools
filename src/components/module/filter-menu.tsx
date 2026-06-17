"use client";

/**
 * Proactive filter picker (iron rule 4: drill state lives in the URL).
 * Pick a dimension, then a member — members are fetched lazily through the
 * governed query layer (no SQL, no new endpoint). Complements FilterChips,
 * which only *removes* filters after a drill.
 */
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ListFilter, Search } from "lucide-react";
import { getDimension } from "@/semantics/catalog";
import { dimValidForMetrics } from "@/semantics/helpers";

interface Member {
  id: string;
  label: string;
}

export function FilterMenu({
  dims,
  metricIds,
  period,
  onPick,
}: {
  dims: string[];
  metricIds: string[];
  period: { start: string; end: string };
  onPick: (dim: string, id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [dim, setDim] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement | null>(null);

  // Only offer dimensions that at least one of the page's metrics can be split by.
  const usableDims = dims.filter((d) => metricIds.some((m) => dimValidForMetrics(d, [m])));

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setDim(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setDim(null);
      }
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function loadMembers(d: string) {
    const metric = metricIds.find((m) => dimValidForMetrics(d, [m]));
    if (!metric) return;
    setDim(d);
    setMembers(null);
    setSearch("");
    setLoading(true);
    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ metrics: [metric], dimensions: [d], period }),
      });
      const data = (await res.json()) as { rows?: Record<string, unknown>[] };
      const seen = new Set<string>();
      const list: Member[] = [];
      for (const row of data.rows ?? []) {
        const id = String(row[`${d}__id`] ?? row[d] ?? "");
        const label = String(row[d] ?? id);
        if (!id || seen.has(id)) continue;
        seen.add(id);
        list.push({ id, label });
      }
      list.sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
      setMembers(list);
    } catch {
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }

  const filtered = (members ?? []).filter((m) => m.label.toLowerCase().includes(search.toLowerCase()));

  if (usableDims.length === 0) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-strong bg-surface px-2.5 py-1.5 text-ui font-medium text-text-2 shadow-[var(--shadow-card)] transition-colors duration-150 hover:border-[var(--brand-400)] hover:text-brand"
      >
        <ListFilter className="h-3.5 w-3.5" aria-hidden="true" />
        Add filter
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-9 z-[60] w-64 overflow-hidden rounded-[10px] border border-border bg-surface p-1 shadow-[var(--shadow-modal)]"
        >
          {!dim ? (
            <>
              <p className="px-2.5 py-1.5 text-caption font-bold uppercase tracking-[0.08em] text-text-3">Filter by</p>
              {usableDims.map((d) => (
                <button
                  key={d}
                  type="button"
                  role="menuitem"
                  onClick={() => loadMembers(d)}
                  className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left text-ui text-text-2 hover:bg-surface-2 hover:text-text"
                >
                  {getDimension(d)?.dimension.label ?? d}
                </button>
              ))}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setDim(null)}
                className="flex w-full items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-left text-caption font-bold uppercase tracking-[0.08em] text-text-3 hover:text-text-2"
              >
                <ChevronLeft className="h-3 w-3" aria-hidden="true" />
                {getDimension(dim)?.dimension.label ?? dim}
              </button>
              <div className="mb-1 flex items-center gap-1.5 rounded-[7px] border border-border bg-bg px-2.5 py-1.5">
                <Search className="h-3 w-3 text-text-3" aria-hidden="true" />
                <input
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search…"
                  className="w-full appearance-none border-0 bg-transparent text-ui text-text outline-none ring-0 placeholder:text-text-3 focus:outline-none focus:ring-0"
                  aria-label={`Search ${getDimension(dim)?.dimension.label ?? dim}`}
                />
              </div>
              <div className="max-h-56 overflow-y-auto">
                {loading && <p className="px-2.5 py-2 text-ui text-text-3">Loading…</p>}
                {!loading && filtered.length === 0 && <p className="px-2.5 py-2 text-ui text-text-3">No values.</p>}
                {filtered.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onPick(dim, m.id);
                      setOpen(false);
                      setDim(null);
                    }}
                    className="flex w-full items-center rounded-[6px] px-2.5 py-1.5 text-left text-ui text-text-2 hover:bg-surface-2 hover:text-text"
                  >
                    <span className="truncate">{m.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
