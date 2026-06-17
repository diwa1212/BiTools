"use client";

/** Lightweight toast system — action feedback that slides up bottom-right and self-dismisses. */
import { createContext, useCallback, useContext, useState } from "react";
import { Check, Info, TriangleAlert, X } from "lucide-react";

type ToastTone = "success" | "error" | "info";
interface Toast {
  id: number;
  tone: ToastTone;
  title: string;
  desc?: string;
}
interface ToastApi {
  push: (t: { tone?: ToastTone; title: string; desc?: string }) => void;
}

const ToastContext = createContext<ToastApi | null>(null);
let seq = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const remove = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback(
    (t: { tone?: ToastTone; title: string; desc?: string }) => {
      const id = ++seq;
      setToasts((prev) => [...prev.slice(-3), { id, tone: t.tone ?? "info", title: t.title, desc: t.desc }]);
      setTimeout(() => remove(id), 2800);
    },
    [remove],
  );

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex flex-col gap-2" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => (
          <ToastCard key={t.id} t={t} onClose={() => remove(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ t, onClose }: { t: Toast; onClose: () => void }) {
  const Icon = t.tone === "success" ? Check : t.tone === "error" ? TriangleAlert : Info;
  const tone = t.tone === "success" ? "text-success" : t.tone === "error" ? "text-danger" : "text-info";
  return (
    <div
      role="status"
      className="toast-in pointer-events-auto flex w-[320px] items-start gap-2.5 rounded-card border border-border bg-surface p-3 shadow-[var(--shadow-pop)]"
    >
      <span className={`mt-0.5 shrink-0 ${tone}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-ui font-semibold text-text">{t.title}</p>
        {t.desc && <p className="mt-0.5 text-caption text-text-3">{t.desc}</p>}
      </div>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="shrink-0 text-text-3 hover:text-text">
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

export function useToast(): ToastApi {
  return useContext(ToastContext) ?? { push: () => {} };
}
