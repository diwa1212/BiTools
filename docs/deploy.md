# Deploy — dry run (today) and demo hardening (Day 7)

## A. Seed your live Supabase (5 min, from your machine)
```bash
cd "<project folder>"
corepack enable && pnpm install
pnpm db:push          # applies supabase/migrations + loads the 204k-row seeded dataset
```

## B. Put the repo on GitHub (5 min)
```bash
git init && git add -A && git commit -m "feat: elitia bi demo build (six modules + ai layer)"
git branch -M main
# create an empty PRIVATE repo on github.com, then:
git remote add origin https://github.com/<you>/elitia-bi.git
git push -u origin main
```

## C. Vercel (5 min)
1. vercel.com → Add New → Project → import `elitia-bi` (framework auto-detected: Next.js, pnpm).
2. Environment variables (Production):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — as in `.env.local`
   - `DATABASE_URL` — the Supabase connection string (use the **Session pooler** URI from Dashboard → Connect if direct IPv6 fails on Vercel)
   - `OPENROUTER_API_KEY`, `AI_MODEL=google/gemini-2.5-flash`, `AI_MODEL_FAST=google/gemini-2.0-flash-001`
   - `AI_MOCK=0` (real AI on Vercel; flips to `1` instantly if anything misbehaves on stage)
   - `DB_MODE=remote`
   - `DEMO_AUTH_BYPASS=1` for the dry run (persona cards, no passwords)
3. Deploy → open the URL → login page → pick Executive Director.

## D. Dry-run checklist (10 min)
Plant Pulse brief fires (coke/coal/SLA/OT/cost) → Production: heatmap cell click filters page → Explorer: decompose coke rate by unit → BF-7 → detail page → Quality: rejection Pareto → records → heat link → genealogy trace → Finance: P&L bridge → GL drill → SCM: vendor scatter (Jharia bottom-right) → HR: OT by dept → Tickets: AI triage sample 3 → Ask AI: "why is coke rate up", "why are costs over budget" → check "How I computed this" → dark-mode toggle → persona switch to GM-HR (sidebar shrinks).

## E. Before BSP (Day 7 hardening — council Majors)
1. Send `sb_secret_...` → I create the five persona users + wire `signInWithPassword`, set `DEMO_AUTH_BYPASS=0`.
2. RLS runtime enforcement: `set local role` + persona claims inside `runSemanticQuery` (single choke point, ~20 lines).
3. Warm-up morning-of: open every module once; `AI_MOCK` kill-switch rehearsed.
4. Rotate all keys after the demo (they passed through chat).
