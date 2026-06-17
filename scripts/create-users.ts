/**
 * Creates the five demo persona logins in Supabase Auth (council Major #2).
 * Run from your machine once SUPABASE_SECRET_KEY is in .env.local:
 *   corepack pnpm tsx scripts/create-users.ts
 * Then set DEMO_AUTH_BYPASS=0 (and NEXT_PUBLIC_DEMO_PASSWORD for one-click cards).
 */
import { loadEnvLocal } from "./lib/load";

const PERSONAS = [
  { email: "ed@elitia-demo.in", persona: "executive" },
  { email: "gm.finance@elitia-demo.in", persona: "finance_head" },
  { email: "cgm.works@elitia-demo.in", persona: "production_head" },
  { email: "gm.hr@elitia-demo.in", persona: "hr_head" },
  { email: "it.admin@elitia-demo.in", persona: "admin" },
];

async function main() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) {
    console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.");
    process.exit(1);
  }
  const password = process.env.DEMO_USER_PASSWORD ?? "Elitia@BSP-2026";
  const { createClient } = await import("@supabase/supabase-js");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });

  for (const p of PERSONAS) {
    const { data, error } = await admin.auth.admin.createUser({
      email: p.email,
      password,
      email_confirm: true,
      app_metadata: { persona: p.persona },
    });
    if (error && !/already.*registered/i.test(error.message)) {
      console.error(`${p.email}: ${error.message}`);
    } else {
      console.log(`${p.email} → ${p.persona} ${data?.user ? "(created)" : "(exists)"}`);
    }
  }
  console.log(`\nDone. Password for all demo users: ${password}`);
  console.log("Now set DEMO_AUTH_BYPASS=0 and NEXT_PUBLIC_DEMO_PASSWORD on Vercel. Rotate after the demo.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
