# Security Baseline (OWASP ASVS-aligned, demo-scoped)

Demo posture: synthetic data, zero real PII — but build like production; IT/ERP evaluators will probe.

## Authentication & session
- [ ] Supabase Auth, email+password demo accounts per persona; strong generated passwords
- [ ] Session via Supabase SSR helpers (httpOnly cookies); no tokens in localStorage
- [ ] Middleware guards all app routes; unauthenticated → /login

## Authorization
- [ ] RLS enabled on EVERY table (CI script greps migrations and fails if a table lacks a policy)
- [ ] Policies keyed to JWT role claim (executive/finance_head/production_head/hr_head/admin)
- [ ] Route-level gates mirror RLS (defense in depth); no client-side-only checks
- [ ] Service-role key only in server env; never in client bundles (verify with bundle grep)

## Input handling
- [ ] Zod schema on every API route, every AI tool call, every search param read
- [ ] Semantic query builder: metric/dimension ids validated against catalog allowlist; values parameterized — string concat into SQL is banned
- [ ] File/CSV connector (if shown): size limits, type check, parse in isolated step

## AI-specific
- [ ] LLM can only call allowlisted tools; tool args Zod-validated server-side
- [ ] LLM output rendered as text/markdown — never executed, never interpolated into SQL/HTML (sanitize markdown)
- [ ] Prompt-injection: data values included in prompts are delimited + instructed-as-data; system prompt forbids tool use outside catalog
- [ ] Rate limit: 10 AI requests/min/user; 60 query API/min (middleware, in-memory ok for demo)
- [ ] AI audit log: user, prompt, tools called, querySpec, latency, model — shown off to IT as a feature

## Transport & headers
- [ ] HTTPS only (Vercel default) · HSTS · CSP (self + supabase + openrouter; no unsafe-eval) · X-Frame-Options DENY · Referrer-Policy strict-origin
- [ ] CORS: same-origin only for API routes

## Secrets & dependencies
- [ ] All secrets in Vercel env vars; `.env.local` gitignored; `.env.example` documented
- [ ] Lockfile committed; `npm audit` clean of criticals before demo; no abandoned packages in chart/AI path
- [ ] No secrets/PII in logs; server logs scrub prompt contents beyond first 100 chars

## Demo-day
- [ ] Demo accounts least-privilege per persona (show RLS live: same dashboard, different rows)
- [ ] DB snapshot + local fallback prepared; kill-switch env flag to disable AI endpoints if misbehaving on stage

Production additions (roadmap talking points, not this week): SSO/SAML+SCIM, on-prem deploy, VAPT by CERT-In empanelled vendor (PSU requirement), data residency, backup/DR, SIEM integration.
