import { cache } from "react";
import { getPreferences } from "./preferences";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac } from "node:crypto";
import { query, sql } from "./db";
import { migrateTheme } from "./theme";
export function digest(value: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw Error("Missing AUTH_SECRET");
  return createHmac("sha256", secret).update(value).digest("hex");
}
export const currentUser = cache(async () => {
  const token = (await cookies()).get("life")?.value;
  if (!token) return null;
  const [u] = await query<{
    id: string;
    name: string;
    timezone: string;
    theme: unknown;
    username: string;
    preferences: unknown;
  }>(
    sql`select u.id,u.display_name as name,u.timezone,u.username,t.preferences,t.theme from users u join sessions s on s.user_id=u.id join user_settings t on t.user_id=u.id where s.id=${digest(token)} and s.expires_at>${new Date().toISOString()}`,
  );
  if (!u) return null;
  return {
    ...u,
    preferences: getPreferences(u.preferences),
    theme: migrateTheme(u.theme),
  };
});
export async function requireUser() {
  const u = await currentUser();
  if (!u) redirect("/login");
  return u;
}
