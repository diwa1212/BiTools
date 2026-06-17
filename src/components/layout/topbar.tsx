"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Factory, LogOut, Moon, Sun } from "lucide-react";
import { AskAiButton } from "@/components/ai/ask-panel";
import { useAnchor, usePersona } from "@/app/providers";
import { PERSONAS } from "@/lib/personas";
import { PERIOD_PRESETS, usePeriodState } from "@/lib/url-state";
import { formatPeriodLabel } from "@/lib/format";

function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("elitia-theme", next ? "dark" : "light");
    } catch {
      /* private mode */
    }
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="rounded-[8px] border border-border p-1.5 text-text-2 transition-colors duration-150 hover:border-border-strong hover:text-text"
    >
      {dark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
    </button>
  );
}

function PersonaMenu() {
  const persona = usePersona();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function switchPersona(id: string) {
    await fetch("/api/auth/persona", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ personaId: id }),
    });
    setOpen(false);
    router.refresh();
  }

  async function signOut() {
    await fetch("/api/auth/persona", { method: "DELETE" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        aria-label={`Signed in as ${persona.label}`}
        className="flex items-center gap-1.5 rounded-full border border-border bg-surface py-0.5 pl-0.5 pr-2 transition-colors duration-150 hover:border-border-strong"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-soft text-caption font-semibold text-brand-strong">
          {persona.initials}
        </span>
        <ChevronDown className="h-3 w-3 text-text-3" aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-50 w-60 rounded-[11px] border border-border bg-surface p-1 shadow-[var(--shadow-pop)]">
          <p className="px-2.5 pb-1 pt-1.5 text-caption uppercase tracking-[0.07em] text-text-3">Demo persona</p>
          {PERSONAS.map((p) => (
            <button
              key={p.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => switchPersona(p.id)}
              className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-ui text-text-2 hover:bg-surface-2 hover:text-text"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-soft text-caption font-semibold text-brand-strong">
                {p.initials}
              </span>
              <span className="flex-1">{p.label}</span>
              {p.id === persona.id && <Check className="h-3.5 w-3.5 text-brand" aria-hidden="true" />}
            </button>
          ))}
          <div className="my-1 border-t border-border" />
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={signOut}
            className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-ui text-text-2 hover:bg-surface-2 hover:text-text"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function Topbar() {
  const anchor = useAnchor();
  const { preset, setPreset, period } = usePeriodState(anchor);

  return (
    <header className="z-40 flex h-[52px] shrink-0 items-center justify-between border-b border-border bg-surface px-5">
      <div className="flex items-center gap-2 text-ui text-text-2">
        <Factory className="h-4 w-4 text-text-3" aria-hidden="true" />
        <span className="font-medium text-text">Integrated Steel Plant</span>
        <ChevronDown className="h-3.5 w-3.5 text-text-3" aria-hidden="true" />
        <span className="num ml-3 hidden text-label text-text-3 lg:inline">
          {formatPeriodLabel(period.start)} – {formatPeriodLabel(period.end)}
        </span>
      </div>
      <div className="flex items-center gap-2.5">
        <div className="flex rounded-[9px] border border-border bg-bg p-0.5" role="tablist" aria-label="Period">
          {PERIOD_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={preset === p.id}
              onClick={() => setPreset(p.id)}
              className={`rounded-[7px] px-2.5 py-1 text-ui transition-colors duration-150 ${
                preset === p.id ? "bg-surface font-semibold text-brand-strong shadow-[var(--shadow-card)]" : "text-text-3 hover:text-text-2"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="mx-0.5 h-5 w-px bg-border" aria-hidden="true" />
        <AskAiButton />
        <ThemeToggle />
        <PersonaMenu />
      </div>
    </header>
  );
}
