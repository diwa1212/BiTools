import type { DimensionDef, MetricDef, ModuleDef, ModuleId, RecordsDef } from "./types";
import { finance } from "./finance";
import { scm } from "./scm";
import { production } from "./production";
import { quality } from "./quality";
import { hr } from "./hr";
import { tickets } from "./tickets";
import { sales } from "./sales";

export const modules: Record<ModuleId, ModuleDef> = {
  finance,
  scm,
  production,
  quality,
  hr,
  tickets,
  sales,
};

export const moduleList: ModuleDef[] = [finance, scm, production, quality, hr, tickets, sales];

function buildMaps() {
  const metricMap = new Map<string, { metric: MetricDef; module: ModuleDef }>();
  const dimensionMap = new Map<string, { dimension: DimensionDef; module: ModuleDef }>();
  const recordsMap = new Map<string, { records: RecordsDef; module: ModuleDef }>();
  for (const mod of moduleList) {
    for (const m of mod.metrics) {
      if (metricMap.has(m.id)) throw new Error(`Duplicate metric id: ${m.id}`);
      metricMap.set(m.id, { metric: m, module: mod });
    }
    for (const d of mod.dimensions) {
      // shared dims (org.*) repeat across modules with identical defs — first wins
      if (!dimensionMap.has(d.id)) dimensionMap.set(d.id, { dimension: d, module: mod });
    }
    for (const r of mod.records) {
      recordsMap.set(`${mod.id}.${r.id}`, { records: r, module: mod });
    }
  }
  return { metricMap, dimensionMap, recordsMap };
}

const maps = buildMaps();

export function getMetric(id: string): { metric: MetricDef; module: ModuleDef } | undefined {
  return maps.metricMap.get(id);
}

export function getDimension(id: string): { dimension: DimensionDef; module: ModuleDef } | undefined {
  return maps.dimensionMap.get(id);
}

export function getRecords(id: string): { records: RecordsDef; module: ModuleDef } | undefined {
  return maps.recordsMap.get(id);
}

export function allMetricIds(): string[] {
  return [...maps.metricMap.keys()];
}

export function allDimensionIds(): string[] {
  return [...maps.dimensionMap.keys()];
}

/** Token-lean catalog for the AI prompt — ids + labels + a few synonyms only.
 *  Drops descriptions / format / hierarchies so the system prompt stays small enough
 *  for low token-per-minute tiers (the prompt is re-sent on every tool-loop step). */
export function compactCatalog() {
  return moduleList.map((mod) => ({
    m: mod.id,
    metrics: mod.metrics.map((x) => ({ id: x.id, label: x.label, syn: (x.synonyms ?? []).slice(0, 3) })),
    dims: mod.dimensions.map((d) => ({ id: d.id, label: d.label })),
  }));
}

/**
 * Module-scoped catalog (token saver for free-tier limits).
 * The prompt is re-sent on EVERY tool-loop step, so on a module page we send that
 * module in full (metrics + synonyms + dimensions) and every OTHER module as just a
 * thin metric-id index. Cross-module questions still work (the model can see and call
 * the other ids) but each request is roughly the size of one module, not six.
 * With no focus module, falls back to the full compact catalog.
 */
export function scopedCatalog(focus?: ModuleId) {
  if (!focus || !modules[focus]) return compactCatalog();
  return moduleList.map((mod) => {
    if (mod.id === focus) {
      return {
        m: mod.id,
        metrics: mod.metrics.map((x) => ({ id: x.id, label: x.label, syn: (x.synonyms ?? []).slice(0, 3) })),
        dims: mod.dimensions.map((d) => ({ id: d.id, label: d.label })),
      };
    }
    // other modules: metric ids only — enough to reference, cheap on tokens
    return { m: mod.id, metrics: mod.metrics.map((x) => x.id) };
  });
}

/** Map a route path (e.g. "/tickets", "/scm?...") to a module id, if any. */
export function moduleFromPath(path?: string): ModuleId | undefined {
  if (!path) return undefined;
  return (Object.keys(modules) as ModuleId[]).find((id) => path.includes(id));
}

/** Compact catalog given to the AI (ids + labels + descriptions + synonyms only). */
export function aiCatalog() {
  return moduleList.map((mod) => ({
    module: mod.id,
    label: mod.label,
    description: mod.description,
    metrics: mod.metrics.map((m) => ({
      id: m.id,
      label: m.label,
      description: m.description,
      format: m.format,
      goodDirection: m.goodDirection,
      synonyms: m.synonyms,
    })),
    dimensions: mod.dimensions.map((d) => ({ id: d.id, label: d.label, synonyms: d.synonyms ?? [] })),
    hierarchies: mod.hierarchies,
  }));
}
