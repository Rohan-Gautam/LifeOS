"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import {getPreferences} from "@/lib/preferences"
import { digest, requireUser } from "@/lib/auth";
import { query, sql } from "@/lib/db";
export async function login(data: FormData) {
  const username = String(data.get("username")).trim().slice(0, 100),
    pw = String(data.get("password"));
  const ip = (await headers()).get("x-real-ip") || "local";
  const key = digest(ip + "|" + username),
    now = Date.now();
  const [attempt] = await query<{ count: number }>(
    sql`insert into login_attempts(key,count,locked_until) values(${key},1,${now + 500}) on conflict(key) do update set count=case when login_attempts.locked_until<${now - 900000} then 1 else login_attempts.count+1 end,locked_until=${now + 500} where login_attempts.locked_until<=${now} returning count`,
  );
  if(!attempt){
 const [row]=await query<{locked_until:string}>(sql`select locked_until from login_attempts where key=${key}`)
 redirect("/login?error=1&wait="+Math.max(1,Math.ceil((Number(row?.locked_until)-now)/1000)))
}
  const [u] = await query<{ id: string; password_hash: string }>(
    sql`select id,password_hash from users where username=${username}`,
  );
  const valid =
    pw.length <= 256 &&
    (u ? await verify(u.password_hash, pw) : (await hash(pw), false));
  if (!u || !valid) {
    await query(
      sql`update login_attempts set locked_until=${now + Math.min(900000, 500 * 2 ** attempt.count)} where key=${key}`,
    );
    redirect("/login?error=1&wait="+Math.min(900,2**(attempt.count-1)));
  }
  await query(sql`delete from login_attempts where key=${key}`);
  const token = randomBytes(32).toString("hex"),
    maxAge = 86400 * (data.has("remember")?30:1);
  await query(
    sql`insert into sessions(id,user_id,expires_at) values(${digest(token)},${u.id},${new Date(now + maxAge * 1000).toISOString()})`,
  );
  (await cookies()).set("life", token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge,
    path: "/",
  });
  const [settings]=await query(sql`select preferences from user_settings where user_id=${u.id}`);redirect("/"+getPreferences(settings.preferences).home);
}
export async function logout() {
  const jar = await cookies(),
    u = await requireUser();
  await query(
    sql`delete from sessions where user_id=${u.id} and id=${digest(jar.get("life")!.value)}`,
  );
  jar.delete("life");
  redirect("/login");
}
export async function changePassword(data: FormData) {
  const u = await requireUser(),
    password = String(data.get("new") || "");
  const [row] = await query<{ password_hash: string }>(
    sql`select password_hash from users where id=${u.id}`,
  );
  if (
    password.length < 12 ||
    password.length > 256 ||
    !(await verify(row.password_hash, String(data.get("current"))))
  )
    redirect("/settings/theme?error=password");
  await query(
    sql`update users set password_hash=${await hash(password)} where id=${u.id}`,
  );
  await query(sql`delete from sessions where user_id=${u.id}`);
  (await cookies()).delete("life");
  redirect("/login");
}
