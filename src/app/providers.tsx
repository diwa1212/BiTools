"use client";

import { createContext, useContext, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getPersona, type Persona } from "@/lib/personas";
import { ToastProvider } from "@/components/ui/toast";

/** Latest seeded business date — anchors every period preset (resolved server-side once). */
const AnchorContext = createContext<string>("2026-06-10");
const PersonaContext = createContext<Persona>(getPersona("executive"));

export function useAnchor(): string {
  return useContext(AnchorContext);
}

export function usePersona(): Persona {
  return useContext(PersonaContext);
}

export function Providers({
  anchor,
  personaId,
  children,
}: {
  anchor: string;
  personaId?: string;
  children: React.ReactNode;
}) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 5 * 60 * 1000, refetchOnWindowFocus: false } },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <AnchorContext.Provider value={anchor}>
        <PersonaContext.Provider value={getPersona(personaId)}>
          <ToastProvider>{children}</ToastProvider>
        </PersonaContext.Provider>
      </AnchorContext.Provider>
    </QueryClientProvider>
  );
}
