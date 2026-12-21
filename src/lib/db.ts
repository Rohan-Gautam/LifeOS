import { drizzle } from "drizzle-orm/neon-http";
import { PgDialect } from "drizzle-orm/pg-core";
import { sql, type SQL } from "drizzle-orm";
import { neon, neonConfig } from "@neondatabase/serverless";
import { Agent } from "undici";
import { PGlite } from "@electric-sql/pglite";
export { sql };
export const local = !!process.env.TEST_DB && !process.env.VERCEL;
const runtime = globalThis as typeof globalThis & {
  pgTest?: PGlite;
  client?: ReturnType<typeof neon>;
};
export function testDb() {
  if (!local || !/^\.local\/test-[a-f0-9]+$/.test(process.env.TEST_DB!))
    throw Error("Invalid test database");
  return (runtime.pgTest ??= new PGlite(process.env.TEST_DB));
}
if (process.env.NEON_DOH === "true" && !local) {
  const dispatcher = new Agent({
    connect: {
      lookup(host, opts, cb) {
        if (!host.endsWith(".neon.tech"))
          throw Error("Unsupported database host");
        fetch(
          "https://dns.google/resolve?type=A&name=" + encodeURIComponent(host),
        )
          .then((r) => r.json())
          .then((r) => {
            const rows = r.Answer.filter(
              (a: { type: number }) => a.type === 1,
            ).map((a: { data: string }) => ({ address: a.data, family: 4 }));
            if (opts.all) cb(null, rows);
            else cb(null, rows[0].address, 4);
          })
          .catch((e) => cb(e, ""));
      },
    },
  });
  neonConfig.fetchFunction = (url: string, options: RequestInit) =>
    fetch(url, { ...options, dispatcher } as RequestInit);
}
export function postgres() {
  if (local || !process.env.DATABASE_URL?.startsWith("postgresql://"))
    throw Error("Configure DATABASE_URL");
  return drizzle((runtime.client ??= neon(process.env.DATABASE_URL)));
}
export async function query<T = Record<string, unknown>>(
  statement: SQL,
): Promise<T[]> {
  if (!local) return (await postgres().execute(statement)).rows as T[];
  const q = new PgDialect().sqlToQuery(statement);
  return (await testDb().query<T>(q.sql, q.params)).rows;
}
export async function atomic(statements: SQL[]) {
  const dialect = new PgDialect();
  const queries = statements.map((s) => dialect.sqlToQuery(s));
  if (!local) {
    const client = (runtime.client ??= neon(process.env.DATABASE_URL!));
    await client.transaction(queries.map((q) => client.query(q.sql, q.params)));
    return;
  }
  await testDb().transaction(async (tx) => {
    for (const q of queries) await tx.query(q.sql, q.params);
  });
}
