"use server";
import { requireUser } from "@/lib/auth";
import { sql, query } from "@/lib/db";
import { records, type Modules, type Table } from "@/lib/modules";
import { revalidatePath } from "next/cache";
import { z } from "zod";
export async function fetchModules(page: number) {
  const wanted: Record<number, Table[]> = {
    5: ["job_applications"],
    6: ["study_topics", "study_sessions", "leetcode_counters"],
    7: ["transactions", "money_goals"],
    8: ["rdr_items"],
    9: ["job_applications", "study_sessions", "transactions", "reviews"],
  };
  const { id } = await requireUser();
  const entries = await Promise.all(
    (Object.keys(records) as Table[]).map(async (table) => {
      if (!wanted[page]?.includes(table)) return [table, []];
      const rows = await query(
        sql`select * from ${sql.identifier(table)} where user_id=${id} order by updated_at desc`,
      );
      return [
        table,
        rows.map((row) => {
          for (const k of Object.keys(row)) {
            if (k.endsWith("_paise")) row[k] = Number(row[k]);
            if (
              ["answers", "summary"].includes(k) &&
              typeof row[k] === "string"
            )
              row[k] = JSON.parse(row[k] as string);
            if (row[k] instanceof Date)
              row[k] = row[k]
                .toISOString()
                .slice(0, k.endsWith("_at") ? 24 : 10);
          }
          return row;
        }),
      ];
    }),
  );
  return Object.fromEntries(entries) as Modules;
}
export async function putRecord(table: Table, data: unknown, id?: string) {
  const u = await requireUser();
  if (
    typeof table !== "string" ||
    !Object.hasOwn(records, table) ||
    !z.string().min(1).max(100).optional().safeParse(id).success
  )
    return false;
  const parsed = records[table].safeParse(data);
  if (!parsed.success) return false;
  const entries = Object.entries(parsed.data).map(
    ([k, v]) =>
      [
        sql.identifier(k),
        sql`${Array.isArray(v) ? JSON.stringify(v) : v}`,
      ] as const,
  );
  const comma = sql.raw(", "),
    name = sql.identifier(table);
  if (id) {
    const updated = await query(
      sql`update ${name} set ${sql.join(
        entries.map(([key, v]) => sql`${key}=${v}`),
        comma,
      )}, updated_at=current_timestamp where id=${id} and user_id=${u.id} returning id`,
    );
    if (!updated.length) return false;
  } else
    await query(
      sql`insert into ${name}(id,user_id,${sql.join(
        entries.map((e) => e[0]),
        comma,
      )}) values(${crypto.randomUUID()},${u.id},${sql.join(
        entries.map((e) => e[1]),
        comma,
      )})`,
    );
  revalidatePath("/", "layout");
  return true;
}
