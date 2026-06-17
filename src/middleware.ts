import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PREFIXES = ["/login", "/api/auth", "/api/health", "/api/admin/seed", "/_next", "/logo.png", "/favicon"];

/**
 * Edge note: this runs on Vercel's Edge runtime, which does NOT load .env.production
 * (Node functions do). So the middleware is deliberately env-free: it honors an
 * existing session cookie of either kind. The persona cookie can only be MINTED by
 * /api/auth/persona, which runs on Node and enforces DEMO_AUTH_BYPASS there.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) return NextResponse.next();

  const hasPersona = Boolean(req.cookies.get("elitia-persona")?.value);
  const hasSupabaseSession = req.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  if (hasPersona || hasSupabaseSession) return NextResponse.next();
  return redirectToLogin(req, pathname);
}

function redirectToLogin(req: NextRequest, from: string) {
  if (from.startsWith("/api/")) {
    return NextResponse.json(
      { error: { code: "UNAUTHENTICATED", message: "Sign in required." } },
      { status: 401 },
    );
  }
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
