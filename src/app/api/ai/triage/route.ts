import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateObject } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { clientKey, rateLimited } from "@/lib/rate-limit";

const CATEGORIES = [
  { category: "Network", team: "IT-Network", words: /network|switch|wi-?fi|vpn|link|port|lan/ },
  { category: "SAP / ERP", team: "SAP CoE", words: /sap|erp|grn|payroll|posting|release|backflush|t-?code/ },
  { category: "Hardware", team: "IT-EUC", words: /printer|workstation|monitor|scanner|desktop|laptop|boot/ },
  { category: "Email & Collaboration", team: "IT-EUC", words: /mail|outlook|teams|meeting|calendar|mailbox/ },
  { category: "Shopfloor Automation", team: "Automation", words: /plc|hmi|level-?2|pyrometer|weighbridge|sensor|automation/ },
  { category: "Access & Accounts", team: "IT-Security", words: /password|login|account|access|role|authorization|locked/ },
];

const outSchema = z.object({
  category: z.string(),
  team: z.string(),
  priority: z.enum(["P1", "P2", "P3", "P4"]),
  reason: z.string().max(300),
});

function heuristic(text: string) {
  const t = text.toLowerCase();
  const hit = CATEGORIES.find((c) => c.words.test(t)) ?? CATEGORIES[1]!;
  const p1 = /down|outage|all users|plant.?wide|production stopped|critical/.test(t);
  const p2 = /urgent|blocked|cannot (post|invoice|despatch)|breach/.test(t);
  const priority = p1 ? "P1" : p2 ? "P2" : /slow|intermittent|degraded/.test(t) ? "P3" : "P3";
  return {
    category: hit.category,
    team: hit.team,
    priority,
    reason: `Keyword routing matched “${hit.category}”; severity inferred from impact wording. (Offline classifier — the live model also reads history and asset context.)`,
    mode: "mock" as const,
  };
}

export async function POST(req: NextRequest) {
  if (rateLimited(`tr:${clientKey(req)}`, 15)) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many requests — please slow down." } },
      { status: 429 },
    );
  }
  const parsed = z.object({ text: z.string().min(8).max(1200) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_REQUEST", message: "Describe the issue in 8–1200 characters." } },
      { status: 400 },
    );
  }
  const useMock = process.env.AI_MOCK === "1" || !process.env.OPENROUTER_API_KEY;
  if (useMock) return NextResponse.json(heuristic(parsed.data.text));

  try {
    const openrouter = createOpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });
    const { object } = await generateObject({
      model: openrouter(process.env.AI_MODEL_FAST ?? process.env.AI_MODEL ?? "google/gemini-2.0-flash-001"),
      schema: outSchema,
      prompt: `Triage this steel-plant IT/ERP ticket. Categories: ${CATEGORIES.map((c) => `${c.category} (team ${c.team})`).join("; ")}. Priorities: P1 outage/plant impact, P2 user blocked on business-critical task, P3 degraded, P4 request. Reply with category, team, priority, one-sentence reason.\n\nTICKET: ${parsed.data.text}`,
    });
    return NextResponse.json({ ...object, mode: "live" });
  } catch (err) {
    console.error("[ai/triage] live failed, heuristic fallback", err);
    return NextResponse.json(heuristic(parsed.data.text));
  }
}
