import type { ModuleId } from "@/semantics/types";

/** Demo personas — mirror a steel plant review room. RLS scoping rides on these (Day 6). */
export interface Persona {
  id: "executive" | "finance_head" | "production_head" | "hr_head" | "admin";
  label: string;
  title: string;
  initials: string;
  email: string;
  modules: ModuleId[] | "all";
}

export const PERSONAS: Persona[] = [
  {
    id: "executive",
    label: "Executive Director",
    title: "Sees the whole plant",
    initials: "ED",
    email: "ed@elitia-demo.in",
    modules: "all",
  },
  {
    id: "finance_head",
    label: "GM — Finance",
    title: "Finance + procurement view",
    initials: "GF",
    email: "gm.finance@elitia-demo.in",
    modules: ["finance", "scm", "sales"],
  },
  {
    id: "production_head",
    label: "CGM — Works",
    title: "Production + quality view",
    initials: "CW",
    email: "cgm.works@elitia-demo.in",
    modules: ["production", "quality"],
  },
  {
    id: "hr_head",
    label: "GM — HR",
    title: "People + safety view",
    initials: "GH",
    email: "gm.hr@elitia-demo.in",
    modules: ["hr"],
  },
  {
    id: "admin",
    label: "IT / ERP Evaluator",
    title: "Full access + platform internals",
    initials: "IT",
    email: "it.admin@elitia-demo.in",
    modules: "all",
  },
];

export function getPersona(id: string | undefined | null): Persona {
  return PERSONAS.find((p) => p.id === id) ?? PERSONAS[0]!;
}

export function personaCanSee(persona: Persona, moduleId: ModuleId): boolean {
  return persona.modules === "all" || persona.modules.includes(moduleId);
}
