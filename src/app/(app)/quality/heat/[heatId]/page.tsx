"use client";

/**
 * Heat genealogy trace — the cross-module demo moment: a quality defect traced to the
 * exact heat, its chemistry, and the production orders that rolled it. All through the
 * records layer (no bespoke SQL).
 */
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Flame } from "lucide-react";
import { ChartCard } from "@/components/chart-kit/chart-card";
import { RecordsTable } from "@/components/chart-kit/records-table";
import type { FilterSpec } from "@/semantics/types";

const FURNACE_BY_DIGIT: Record<string, string> = {
  "1": "Blast Furnace 1",
  "4": "Blast Furnace 4",
  "5": "Blast Furnace 5",
  "6": "Blast Furnace 6",
  "7": "Blast Furnace 7",
  "8": "Blast Furnace 8 (Mahamaya)",
};

export default function HeatTracePage() {
  const params = useParams<{ heatId: string }>();
  const heatId = decodeURIComponent(params.heatId ?? "");
  const filter: FilterSpec[] = [{ dimension: "quality.heat", op: "eq", values: [heatId] }];
  const sourceDigit = heatId.replace("H-", "").charAt(0);
  const sourceFurnace = FURNACE_BY_DIGIT[sourceDigit];

  return (
    <div className="space-y-4">
      <header>
        <Link
          href="/quality"
          className="inline-flex items-center gap-1.5 text-ui text-text-3 transition-colors duration-150 hover:text-text-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Quality
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-semibold text-text">Heat {heatId}</h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-0.5 text-label font-medium text-brand-strong">
            <Flame className="h-3 w-3" aria-hidden="true" />
            Genealogy trace
          </span>
        </div>
        <p className="mt-1 max-w-2xl text-body text-text-2">
          {sourceFurnace
            ? `Hot metal source decoded from the heat number: ${sourceFurnace}.`
            : "Full thread from steel melting to inspection."}{" "}
          Chemistry, inspection outcomes and rolled orders below are the complete SAP-style document trail for this heat.
        </p>
      </header>

      <ChartCard title="Ladle chemistry" info="Element-wise analysis for this heat against grade specification limits.">
        <RecordsTable recordsId="quality.chem_analyses" filters={filter} limit={20} />
      </ChartCard>

      <ChartCard title="Inspection outcomes" info="QM notifications raised on material rolled from this heat.">
        <RecordsTable recordsId="quality.inspections" filters={filter} limit={50} />
      </ChartCard>

      <ChartCard title="Production orders" info="Orders (AFKO-style) that consumed this heat across the mills.">
        <RecordsTable recordsId="production.production_orders" filters={filter} limit={50} />
      </ChartCard>
    </div>
  );
}
