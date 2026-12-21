import { readFileSync, existsSync } from "node:fs";
import { migrate } from "drizzle-orm/neon-http/migrator";
import { hash } from "@node-rs/argon2";
import { local, postgres, query, testDb, sql } from "../src/lib/db";
import { presets } from "../src/lib/theme";
import { z } from "zod";
async function run() {
  if (process.argv[2] === "migrate") {
    if (!local) return migrate(postgres(), { migrationsFolder: "drizzle" });
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate: apply } = await import("drizzle-orm/pglite/migrator");
    return apply(drizzle(testDb()), { migrationsFolder: "drizzle" });
  }
  const {
    OWNER_USERNAME: user,
    OWNER_PASSWORD: password,
    APP_TIMEZONE: tz = "Asia/Kolkata",
  } = process.env;
  if (!user || !password || password.length < 12)
    throw Error("Missing owner settings");
  const seed = z
    .object({
      name: z.string(),publicAuthor:z.string().default("Independent developer"),
      jars: z.array(z.string()).default(["Travel", "Reserve", "Home"]),
      goals: z.array(
        z.tuple([z.string(), z.string(), z.string(), z.array(z.string())]),
      ),
      habits: z.array(z.tuple([z.string(), z.string(), z.string()])),
    })
    .parse(
      JSON.parse(
        readFileSync(
          !process.env.TEST_DB && existsSync("seed.local.json")
            ? "seed.local.json"
            : "seed.example.json",
          "utf8",
        ),
      ),
    );
  await query(
    sql`insert into users(id,username,password_hash,display_name,timezone) values(${crypto.randomUUID()},${user},${await hash(password)},${seed.name},${tz}) on conflict do nothing`,
  );
  const [{ id }] = await query<{ id: string }>(
    sql`select id from users where username=${user}`,
  );
  await query(
    sql`insert into user_settings(id,user_id,theme,preferences) values(${id},${id},${JSON.stringify(presets[0])},'{}') on conflict do nothing`,
  );
  await query(sql`insert into core.landing(id,user_id,author,bio) values('home',${id},${seed.publicAuthor},'I build tools that help me turn long-term plans into manageable days.') on conflict do nothing`)
  for (const [i, [title, category, date, steps]] of seed.goals.entries()) {
    const key = id + "g" + i;
    await query(
      sql`insert into goals(id,user_id,title,category,target_date,sort_order) values(${key},${id},${title},${category},${date},${i}) on conflict do nothing`,
    );
    for (const [j, step] of steps.entries())
      await query(
        sql`insert into milestones(id,user_id,goal_id,title,sort_order,done,is_prerequisite_done) values(${key + "m" + j},${id},${key},${step.replace(/^✓/, "")},${j},${step.startsWith("✓")},${step.startsWith("✓")}) on conflict do nothing`,
      );
  }
  for (const [i, [title, min, cue]] of seed.habits.entries())
    await query(
      sql`insert into habits(id,user_id,title,minimum_version_text,cue_text) values(${id + "h" + i},${id},${title},${min},${cue}) on conflict do nothing`,
    );
  for (const [i, title] of [
    "Engineering mathematics",
    "Digital logic",
    "Computer organization",
    "Programming and data structures",
    "Algorithms",
    "Theory of computation",
    "Compiler design",
    "Operating systems",
    "Databases",
    "Computer networks",
  ].entries())
    await query(
      sql`insert into study_topics(id,user_id,title,area,confidence,status) values(${id + "topic" + i},${id},${title},'GATE',1,'New') on conflict do nothing`,
    );
  for (const [i, name] of seed.jars.entries())
    await query(
      sql`insert into money_goals(id,user_id,name,target_paise,saved_paise) values(${id + "jar" + i},${id},${name},0,0) on conflict do nothing`,
    );
  if (process.env.SEED_DEMO !== "false")
    for (const [i, title] of [
      "Plan the week",
      "Clear the inbox",
      "Take a walk",
    ].entries())
      await query(
        sql`insert into tasks(id,user_id,title,estimate_min) values(${id + "t" + i},${id},${title},${5 + i * 5}) on conflict do nothing`,
      );
}
run()
  .finally(async () => {
    if (local) await testDb().close();
  })
  .then(() => console.log("Setup complete"))
  .catch((e) => {
    console.error(
      "Setup failed",
      e.name,
      e.code || e.cause?.code || "Check configuration",
    );
    process.exitCode = 1;
  });
