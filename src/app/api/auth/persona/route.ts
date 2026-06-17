import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PERSONAS } from "@/lib/personas";

const COOKIE = "elitia-persona";
const schema = z.object({ personaId: z.string().max(32) });

/** Demo-bypass persona session (DEMO_AUTH_BYPASS=1 only). Supabase auth replaces this in deploy. */
export async function POST(req: NextRequest) {
  if (process.env.DEMO_AUTH_BYPASS !== "1") {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Persona bypass is disabled." } },
      { status: 403 },
    );
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !PERSONAS.some((p) => p.id === parsed.data.personaId)) {
    return NextResponse.json(
      { error: { code: "INVALID_PERSONA", message: "Unknown persona." } },
      { status: 400 },
    );
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, parsed.data.personaId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}
