"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock } from "lucide-react";
import { PERSONAS } from "@/lib/personas";

export default function LoginPage() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function enterAs(personaId: string) {
    setBusy(personaId);
    setError(null);
    try {
      const res = await fetch("/api/auth/persona", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ personaId }),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(payload?.error?.message ?? "Sign-in failed");
      }
      router.push("/");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed");
      setBusy(null);
    }
  }

  return (
    <main className="w-full max-w-[880px]">
      <div className="grid overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-pop)] md:grid-cols-[1.05fr_1.4fr]">
        <section className="hidden flex-col justify-between bg-[var(--brand-700)] p-8 md:flex">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Elitia" className="h-9 w-9 rounded-[9px]" />
            <div className="leading-tight">
              <p className="text-body font-semibold text-white">Elitia BI</p>
              <p className="text-caption text-[var(--brand-200)]">Business Intelligence</p>
            </div>
          </div>
          <div>
            <h1 className="text-h1 font-semibold leading-snug text-white">
              Every number in the plant,
              <br />
              four clicks from its source.
            </h1>
            <p className="mt-3 text-ui leading-relaxed text-[var(--brand-200)]">
              Finance · SCM · Production · Quality · HR · Ticketing — one semantic layer over your SAP,
              with AI you can audit.
            </p>
          </div>
          <p className="text-caption text-[var(--brand-200)]">Integrated Steel Plant — demonstration build</p>
        </section>

        <section className="p-7">
          <h2 className="text-title font-semibold text-text">Choose a demo persona</h2>
          <p className="mt-1 text-ui text-text-2">
            Each persona sees a different slice of the plant — same platform, row-level security underneath.
          </p>
          <div className="mt-4 space-y-2">
            {PERSONAS.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={busy !== null}
                onClick={() => enterAs(p.id)}
                className="group flex w-full items-center gap-3 rounded-[11px] border border-border bg-surface px-3.5 py-2.5 text-left transition-colors duration-150 hover:border-[var(--brand-400)] disabled:opacity-60"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-label font-semibold text-brand-strong">
                  {p.initials}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-medium text-text">{p.label}</span>
                  <span className="block text-label text-text-3">{p.title}</span>
                </span>
                <ArrowRight
                  className="h-4 w-4 text-text-3 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-brand"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
          {error && <p className="mt-3 text-ui text-danger">{error}</p>}
          <p className="mt-4 flex items-center gap-1.5 text-label text-text-3">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Production deploys use Supabase Auth + SSO; personas map to row-level security roles.
          </p>
        </section>
      </div>
    </main>
  );
}
