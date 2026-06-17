/**
 * Database access. Modes: "pglite" (embedded dev) | "remote" (Supabase via DATABASE_URL).
 * Server-side only.
 *
 * Remote resilience: Vercel functions are IPv4-only while Supabase direct hosts are
 * IPv6, so we derive Supavisor pooler candidates (IPv4, transaction mode :6543) and
 * probe them in parallel until one answers — no hardcoded pooler hostname guessing.
 *
 * RLS: with a persona, statements run as role `authenticated` inside a transaction
 * with request.jwt.claims set (PostgREST mechanism) — policies enforce in-database.
 */

export interface QueryCtx {
  persona?: string;
}

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[], ctx?: QueryCtx): Promise<T[]>;
}

const globalCache = globalThis as unknown as { __elitiaDb?: Promise<Db> };

const CLAIMS = (persona: string) => JSON.stringify({ persona, role: "authenticated" });

function candidateUrls(raw: string): string[] {
  try {
    const u = new URL(raw);
    const m = u.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/);
    if (!m) return [raw];
    const ref = m[1];
    const password = u.password;
    const region = process.env.SUPABASE_REGION ?? "ap-northeast-1";
    const poolers = ["aws-1-", "aws-0-", "aws-"].map(
      (p) =>
        `postgresql://postgres.${ref}:${password}@${p}${region}.pooler.supabase.com:6543/postgres`,
    );
    // On Vercel the direct host can never work (IPv6) — try poolers first there.
    return process.env.VERCEL ? [...poolers, raw] : [raw, ...poolers];
  } catch {
    return [raw];
  }
}

async function createPglite(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite(process.env.PGLITE_DIR ?? ".pglite");
  let chain: Promise<unknown> = Promise.resolve();
  return {
    async query<T>(sql: string, params: unknown[] = [], ctx?: QueryCtx): Promise<T[]> {
      if (!ctx?.persona) {
        const res = await db.query(sql, params);
        return res.rows as T[];
      }
      const run = chain.then(async () => {
        await db.exec("begin");
        try {
          await db.query("select set_config('request.jwt.claims', $1, true)", [CLAIMS(ctx.persona!)]);
          await db.exec("set local role authenticated");
          const res = await db.query(sql, params);
          await db.exec("commit");
          return res.rows as T[];
        } catch (err) {
          await db.exec("rollback").catch(() => {});
          throw err;
        }
      });
      chain = run.catch(() => {});
      return run as Promise<T[]>;
    },
  };
}

async function createPg(): Promise<Db> {
  const { Pool } = await import("pg");
  type PgPool = InstanceType<typeof Pool>;
  const candidates = candidateUrls(process.env.DATABASE_URL ?? "");
  const mk = (cs: string): PgPool =>
    new Pool({
      connectionString: cs,
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 6_000,
      ssl: { rejectUnauthorized: false },
    });

  // Probe every candidate host in PARALLEL — the first to answer wins, so a wrong first
  // guess never blocks the cold start on a sequential timeout. Losing pools are closed.
  const pools = candidates.map((cs) => ({ cs, pool: mk(cs) }));
  let active: PgPool;
  try {
    active = await Promise.any(
      pools.map((p) =>
        p.pool.query("select 1").then(() => {
          console.log(`[db] connected via ${new URL(p.cs).hostname}`);
          return p.pool;
        }),
      ),
    );
  } catch (err) {
    for (const p of pools) p.pool.end().catch(() => {});
    const detail =
      err instanceof AggregateError
        ? err.errors.map((e) => (e instanceof Error ? e.message : String(e))).join(" | ")
        : err instanceof Error
          ? err.message
          : String(err);
    const hosts = candidates
      .map((c) => {
        try {
          return new URL(c).hostname;
        } catch {
          return c;
        }
      })
      .join(", ");
    throw new Error(`No reachable database host. Tried: ${hosts}. Reasons: ${detail}`);
  }
  for (const p of pools) {
    if (p.pool !== active) p.pool.end().catch(() => {});
  }

  return {
    async query<T>(sql: string, params: unknown[] = [], ctx?: QueryCtx): Promise<T[]> {
      if (!ctx?.persona) {
        const res = await active.query(sql, params);
        return res.rows as T[];
      }
      const client = await active.connect();
      try {
        await client.query("begin");
        await client.query("select set_config('request.jwt.claims', $1, true)", [CLAIMS(ctx.persona)]);
        await client.query("set local role authenticated");
        const res = await client.query(sql, params);
        await client.query("commit");
        return res.rows as T[];
      } catch (err) {
        await client.query("rollback").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
  };
}

export function getDb(): Promise<Db> {
  if (!globalCache.__elitiaDb) {
    const mode = process.env.DB_MODE ?? (process.env.DATABASE_URL ? "remote" : "pglite");
    globalCache.__elitiaDb = mode === "pglite" ? createPglite() : createPg();
  }
  return globalCache.__elitiaDb;
}
