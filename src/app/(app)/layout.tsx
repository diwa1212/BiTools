import { Suspense } from "react";
import { cookies } from "next/headers";
import { getAnchorDate } from "@/lib/run-query";
import { Providers } from "@/app/providers";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { TopLoader } from "@/components/layout/top-loader";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  let anchor = "2026-06-10";
  try {
    anchor = await getAnchorDate();
  } catch {
    // DB not seeded yet — pages show their own setup guidance
  }
  const cookieStore = await cookies();
  const personaId = cookieStore.get("elitia-persona")?.value;

  return (
    <Providers anchor={anchor} personaId={personaId}>
      <TopLoader />
      {/* Fixed-height shell — the window never scrolls; only <main> does, so the
          sidebar and topbar stay put. */}
      <div className="flex h-full overflow-hidden">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <Suspense fallback={<div className="h-[52px] shrink-0 border-b border-border" />}>
            <Topbar />
          </Suspense>
          <main className="flex-1 overflow-y-auto">
            <div className="mx-auto flex min-h-full w-full max-w-[1600px] flex-col px-5 py-5">
              <div className="flex-1">
                <Suspense>{children}</Suspense>
              </div>
              <footer className="mt-6 border-t border-border pt-3 text-caption text-text-3">
                © {new Date().getFullYear()} Elitia Tech · Business Intelligence Platform. All rights reserved.
              </footer>
            </div>
          </main>
        </div>
      </div>
    </Providers>
  );
}
