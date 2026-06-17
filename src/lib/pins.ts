"use client";

/** Pinned AI charts — persisted in localStorage, rendered live on Plant Pulse. */
import { useEffect, useState } from "react";
import type { QuerySpec } from "@/semantics/types";

export interface PinnedView {
  id: string;
  title: string;
  spec: QuerySpec;
  chart?: "trend" | "bar" | "pareto";
  createdAt: number;
}

const KEY = "elitia-pins";
const EVT = "elitia:pins";

export function readPins(): PinnedView[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PinnedView[]) : [];
  } catch {
    return [];
  }
}

function writePins(pins: PinnedView[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(pins.slice(-12)));
    window.dispatchEvent(new Event(EVT));
  } catch {
    /* storage unavailable */
  }
}

export function addPin(pin: Omit<PinnedView, "id" | "createdAt">): void {
  const p: PinnedView = { ...pin, id: `pin_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, createdAt: Date.now() };
  writePins([...readPins(), p]);
}

export function removePin(id: string): void {
  writePins(readPins().filter((p) => p.id !== id));
}

/** Reactive list of pins — updates on add/remove and across tabs. */
export function usePins(): PinnedView[] {
  const [pins, setPins] = useState<PinnedView[]>([]);
  useEffect(() => {
    const sync = () => setPins(readPins());
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return pins;
}
