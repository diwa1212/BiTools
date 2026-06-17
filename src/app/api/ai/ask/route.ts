import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateText } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { buildSystemPrompt } from "@/lib/ai/prompt";
import { buildTools, type AskCapture } from "@/lib/ai/tools";
import { mockAsk, type AskResponse } from "@/lib/ai/mock";
import { getAnchorDate } from "@/lib/run-query";
import { getDb } from "@/lib/db";
import { clientKey, rateLimited } from "@/lib/rate-limit";

const schema = z.object({
  question: z.string().min(2).max(600),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2000) })).max(8).optional(),
  context: z.object({ path: z.string().max(120).optional(), filters: z.string().max(300).optional() }).optional(),
});

export const maxDuration = 30;

/**
 * Provider-agnostic AI key/endpoint resolution (any OpenAI-compatible host works).
 * Set AI_API_KEY + AI_BASE_URL + AI_MODEL to use Groq / NVIDIA NIM / OpenRouter.
 * RECOMMENDED for the demo: Groq (free, fast, open-weight Llama 3.3 70B with tool calling) —
 *   AI_API_KEY=<groq key>, AI_BASE_URL=https://api.groq.com/openai/v1, AI_MODEL=llama-3.3-70b-versatile.
 *   It avoids the slow NVIDIA NIM endpoint that was tripping the 27s timeout fallback.
 * Falls back to OpenRouter if only the legacy OPENROUTER_API_KEY is present.
 */
function aiKey(): string | undefined {
  return process.env.AI_API_KEY || process.env.OPENROUTER_API_KEY;
}
function aiBaseURL(): string {
  return process.env.AI_BASE_URL || (process.env.AI_API_KEY ? "https://api.groq.com/openai/v1" : "https://openrouter.ai/api/v1");
}
function aiModelId(): string {
  return process.env.AI_MODEL || (process.env.AI_API_KEY ? "llama-3.3-70b-versatile" : "google/gemini-2.5-flash");
}

async function liveAsk(
  question: string,
  history: { role: "user" | "assistant"; content: string }[],
  context: { path?: string; filters?: string } | undefined,
  anchor: string,
  persona?: string,
): Promise<AskResponse> {
  const provider = createOpenRouter({ apiKey: aiKey(), baseURL: aiBaseURL() });
  const model = provider(aiModelId());
  const capture: AskCapture = { querySpecs: [], lastResult: null, toolNames: [] };

  const result = await generateText({
    model,
    system: buildSystemPrompt(anchor, context),
    messages: [...history, { role: "user" as const, content: question }],
    tools: buildTools(capture, persona),
    // Needs to cover: tool call -> (optional self-correcting retry on an error) ->
    // a FINAL step where the model writes the narrative. With maxSteps:2 a single
    // retry consumed the last step, so generation ended on a tool call with empty
    // result.text and the user got the "could not produce a narrative" fallback.
    // 3 buys exactly one retry plus the closing prose turn. We deliberately do NOT
    // go higher: every step re-sends the full prompt, so more steps = more latency =
    // more risk of the separate 27s timeout fallback.
    maxSteps: 3,
  });

  return {
    text: result.text || "I ran the queries but could not produce a narrative — the data is attached below.",
    querySpecs: capture.querySpecs,
    chartResult: capture.lastResult,
    mode: "live",
    toolNames: capture.toolNames,
    chart: capture.chart,
  };
}

export async function POST(req: NextRequest) {
  if (rateLimited(`ai:${clientKey(req)}`, 10)) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "AI request limit reached — try again in a minute." } },
      { status: 429 },
    );
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_REQUEST", message: "Ask a question between 2 and 600 characters." } },
      { status: 400 },
    );
  }
  const { question, history = [], context } = parsed.data;
  const anchor = await getAnchorDate();
  const persona = req.cookies.get("elitia-persona")?.value;
  const useMock = process.env.AI_MOCK === "1" || !aiKey();
  const started = Date.now();

  let response: AskResponse;
  if (useMock) {
    // Intentional offline mode (no key set or AI_MOCK=1) — not a failure.
    response = await mockAsk(question, anchor);
    if (!aiKey()) {
      response.degradedReason = "No AI provider configured — running offline answers. Set AI_API_KEY (+ AI_BASE_URL, AI_MODEL) to enable live AI.";
    }
  } else {
    try {
      response = await Promise.race([
        liveAsk(question, history, context, anchor, persona),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error("AI timeout after 27s")), 27_000)),
      ]);
    } catch (err) {
      // Resilience: the demo never dies on stage — but say WHY we fell back so it's debuggable.
      const reason = err instanceof Error ? err.message : "unknown error";
      console.error("[ai/ask] live failed, falling back to offline answers:", reason);
      response = await mockAsk(question, anchor);
      response.degradedReason = `Live AI call failed (${reason}). Showing an offline answer — check the AI provider key, its credits/limits, and AI_MODEL (${aiModelId()}).`;
    }
  }

  // audit (iron rule 9: prompts truncated, no PII)
  try {
    const db = await getDb();
    await db.query(
      "insert into ai_audit (user_ref, prompt, tool_calls, query_specs, model, latency_ms) values ($1, $2, $3, $4, $5, $6)",
      [
        req.cookies.get("elitia-persona")?.value ?? "anonymous",
        question.slice(0, 200),
        JSON.stringify(response.toolNames),
        JSON.stringify(response.querySpecs),
        response.mode === "live" ? aiModelId() : "mock",
        Date.now() - started,
      ],
    );
  } catch {
    /* audit is best-effort in demo */
  }

  return NextResponse.json(response);
}
