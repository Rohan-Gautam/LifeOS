"use server";
import { requireUser, digest } from "@/lib/auth";
import { atomic, query, sql } from "@/lib/db";
import { verify } from "@node-rs/argon2";
import { preferences } from "@/lib/preferences";
import { presets } from "@/lib/theme";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { timingSafeEqual } from "node:crypto";
const tables = [
  "user_settings",
  "saved_themes",
  "goals",
  "habits",
  "job_applications",
  "study_topics",
  "tasks",
  "milestones",
  "habit_logs",
  "streak_freezes",
  "job_events",
  "study_sessions",
  "leetcode_counters",
  "transactions",
  "money_goals",
  "rdr_items",
  "captures",
  "daily_logs",
  "reviews",
  "rewards",
  "activity_events",
];
async function valid(id: string, password: string) {
  if (typeof password !== "string" || password.length > 256) return false;
  const [row] = await query<{ password_hash: string }>(
    sql`select password_hash from users where id=${id}`,
  );
  return verify(row.password_hash, password);
}
export async function updateProfile(f: FormData) {
  const u = await requireUser(),
    fields = Object.fromEntries(f);
  const profile = z
    .object({
      username: z.string().trim().min(1).max(100),
      name: z.string().trim().min(1).max(60),
      timezone: z.string().max(80),
    })
    .safeParse(fields);
  const prefs = preferences.safeParse({
    ...u.preferences,...fields,badges:!!fields.badges,calm:!!fields.calm,breathing:!!fields.breathing,audio:!!fields.audio,
    weeklyTarget: Number(fields.weeklyTarget),
    freezes: Number(fields.freezes),
    scene: !!fields.scene,
  });
  if (!profile.success || !prefs.success) return "Check fields and try again.";
  const { name, timezone, username } = profile.data;
  try {
    new Intl.DateTimeFormat("en", { timeZone: timezone });
  } catch {
    return "Use an IANA timezone.";
  }
  if (username !== u.username && !(await valid(u.id, String(fields.confirm))))
    return "Enter the current password to rename your account.";
  try {
    await atomic([
      sql`update users set username=${username},display_name=${name},timezone=${timezone},updated_at=current_timestamp where id=${u.id}`,
      sql`update user_settings set preferences=${JSON.stringify(prefs.data)},updated_at=current_timestamp where user_id=${u.id}`,
    ]);
  } catch {
    return "Profile unavailable. Check username and retry.";
  }
  revalidatePath("/", "layout");
  return "Preferences saved.";
}
export async function exportData() {
  const u = await requireUser();
  const entries = await Promise.all(
    tables.map(async (t) => [
      t,
      await query(
        sql`select * from ${sql.identifier(t)} where user_id=${u.id}`,
      ),
    ]),
  );
  const payload = {
    version: 1,
    owner: u.id,
    timezone: u.timezone,
    name: u.name,
    rows: Object.fromEntries(entries),
  };
  return JSON.stringify({
    payload,
    signature: digest("backup:" + JSON.stringify(payload)),
  });
}
export async function restoreData(
  password: string,
  confirmation: string,
  file: string | null,
) {
  const u = await requireUser();
  if (
    confirmation !== (file === null ? "DELETE ALL" : "RESTORE") ||
    !(await valid(u.id, password))
  )
    return "Check confirmation and current password.";
  const changes = tables
    .slice()
    .reverse()
    .map((t) => sql`delete from ${sql.identifier(t)} where user_id=${u.id}`);
  if (file === null) {
    changes.push(
      sql`insert into user_settings(id,user_id,preferences,theme) values(${u.id},${u.id},'{}',${JSON.stringify(presets[0])})`,
    );
  } else {
    try {
      const { payload, signature } = JSON.parse(file);
      if (
        payload.version !== 1 ||
        payload.owner !== u.id ||
        !timingSafeEqual(
          Buffer.from(signature, "hex"),
          Buffer.from(digest("backup:" + JSON.stringify(payload)), "hex"),
        )
      )
        return "Backup does not match this account.";
      for (const t of tables) {
        for (const row of payload.rows[t]) {
          if (row.user_id !== u.id) return "Wrong owner.";
          const keys = Object.keys(row),
            values = Object.values(row).map(
              (v) =>
                sql`${v !== null && typeof v === "object" ? JSON.stringify(v) : v}`,
            );
          changes.push(
            sql`insert into ${sql.identifier(t)} (${sql.join(
              keys.map((k) => sql.identifier(k)),
              sql.raw(","),
            )}) values (${sql.join(values, sql.raw(","))})`,
          );
        }
      }
      changes.push(
        sql`update users set display_name=${payload.name},timezone=${payload.timezone} where id=${u.id}`,
      );
    } catch {
      return "Invalid backup.";
    }
  }
  try {
    await atomic(changes);
  } catch {
    return "Unable to apply changes. Transaction rolled back.";
  }
  revalidatePath("/", "layout");
  return "Done";
}

export async function personalize(data:unknown){
 const u=await requireUser()
 const parsed=preferences.pick({layouts:true,activeLayout:true,tour:true}).partial().safeParse(data)
 if(!parsed.success)return false
 await query(sql`update user_settings set preferences=preferences || ${JSON.stringify(parsed.data)}::jsonb where user_id=${u.id}`)
 revalidatePath('/','layout')
 return true
}