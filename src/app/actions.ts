"use server";
import { requireUser } from "@/lib/auth";
import { query, sql } from "@/lib/db";
import { dayKey } from "@/lib/time";
import { z } from "zod";
import { revalidatePath } from "next/cache";
const key = z.string().min(1).max(100),
  title = z.string().trim().min(1).max(240),
  date = z.iso.date().nullable(),
  note = z.string().max(1000).nullish();
const input = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("task"),
    id: key.optional(),
    title,
    goal_id: key.nullish(),
    priority: z.number().int().min(1).max(3),
    estimate_min: z.number().int().min(1).max(1440).nullish(),
    due: date,
    cue_text: note,
  }),
  z.object({ kind: z.literal("complete"), id: key, done: z.boolean() }),
  z.object({ kind: z.literal("pin"), id: key, day: date }),
  z.object({ kind: z.literal("order"), ids: z.array(key).max(500) }),
  z.object({
    kind: z.literal("habit"),
    id: key.optional(),
    title,
    min: note,
    cue: note,
  }),
  z.object({
    kind: z.literal("log"),
    id: key,
    level: z.enum(["full", "minimum", "freeze", "clear"]),
  }),
  z.object({
    kind: z.literal("goal"),
    id: key.optional(),
    title,
    why: note,
    date,
    category: z.enum([
      "career",
      "education",
      "health",
      "money",
      "business",
      "relocation",
      "exam",
    ]),
  }),
  z.object({ kind: z.literal("step"), goal: key, title, date }),
  z.object({ kind: z.literal("mark"), id: key, done: z.boolean() }),
  z.object({
    kind: z.literal("day"),
    mood: z.number().int().min(1).max(5),
    energy: z.number().int().min(1).max(5),
    note,
    close: z.boolean(),
  }),
  z.object({
    kind: z.literal("focus"),
    minutes: z.union([z.literal(25), z.literal(50)]),
    task: key.nullable(),
    id: z.uuid(),
  }),
]);
export type Action = z.infer<typeof input>;
export async function mutate(raw: Action) {
  const u = await requireUser(),
    owner = u.id,
    day = dayKey(new Date(), u.timezone),
    now = new Date().toISOString();
  const parsed = input.safeParse(raw);
  if (!parsed.success) return "Check the fields and try again.";
  const a = parsed.data,
    id = crypto.randomUUID();
  try {
    if (("goal_id" in a && a.goal_id) || a.kind === "step") {
      const goal =
        a.kind === "step" ? a.goal : "goal_id" in a ? a.goal_id : null;
      if (
        !(
          await query(
            sql`select id from goals where id=${goal} and user_id=${owner}`,
          )
        ).length
      )
        return "Unknown goal.";
    }
    switch (a.kind) {
      case "task":
        await query(
          a.id
            ? sql`update tasks set title=${a.title},goal_id=${a.goal_id ?? null},priority=${a.priority},due_at=${a.due},estimate_min=${a.estimate_min ?? null},cue_text=${a.cue_text ?? null},updated_at=${now} where user_id=${owner} and id=${a.id}`
            : sql`insert into tasks(id,user_id,title,goal_id,priority,due_at,estimate_min,cue_text) values(${id},${owner},${a.title},${a.goal_id ?? null},${a.priority},${a.due},${a.estimate_min ?? null},${a.cue_text ?? null})`,
        );
        break;
      case "complete":
        await query(
          sql`update tasks set status=${a.done ? "done" : "inbox"},completed_at=${a.done ? now : null},updated_at=${now} where id=${a.id} and user_id=${owner}`,
        );
        break;
      case "pin":
        if (
          !(
            await query(
              sql`update tasks set is_top3_for_date=${a.day} where id=${a.id} and user_id=${owner} and (select count(*) from tasks where user_id=${owner} and is_top3_for_date=${a.day} and id<>${a.id})<3 returning id`,
            )
          ).length
        )
          return "Unpin a priority to make room.";
        break;
      case "order":
        if (a.ids.length)
          await query(
            sql`update tasks set sort_order=case id ${sql.join(
              a.ids.map((k, i) => sql`when ${k} then ${sql.raw(String(i))}`),
              sql.raw(" "),
            )} else sort_order end where user_id=${owner}`,
          );
        break;
      case "habit":
        await query(
          a.id
            ? sql`update habits set title=${a.title},minimum_version_text=${a.min || ""},cue_text=${a.cue || ""} where id=${a.id} and user_id=${owner}`
            : sql`insert into habits(id,user_id,title,minimum_version_text,cue_text) values(${id},${owner},${a.title},${a.min || ""},${a.cue || ""})`,
        );
        break;
      case "log":
        if (a.level === "clear")
          await query(
            sql`delete from habit_logs where user_id=${owner} and habit_id=${a.id} and day_key=${day}`,
          );
        else {
          if (
            a.level === "freeze" &&
            (
              await query(
                sql`select id from habit_logs where user_id=${owner} and level='freeze' and habit_id=${a.id} and substr(cast(day_key as text),1,7)=${day.slice(0, 7)}`,
              )
            ).length >= u.preferences.freezes
          )
            return "All freezes used this month.";
          await query(
            sql`insert into habit_logs(id,user_id,habit_id,day_key,level) select ${id},${owner},id,${day},${a.level} from habits where id=${a.id} and user_id=${owner} on conflict(habit_id,day_key) do update set level=excluded.level,updated_at=${now} where habit_logs.user_id=${owner}`,
          );
        }
        break;
      case "goal":
        await query(
          a.id
            ? sql`update goals set title=${a.title},why=${a.why || ""},target_date=${a.date},category=${a.category} where id=${a.id} and user_id=${owner}`
            : sql`insert into goals(id,user_id,title,why,target_date,category) values(${id},${owner},${a.title},${a.why || ""},${a.date},${a.category})`,
        );
        break;
      case "step":
        await query(
          sql`insert into milestones(id,user_id,goal_id,title,target_date,sort_order) values(${id},${owner},${a.goal},${a.title},${a.date},1000)`,
        );
        break;
      case "mark":
        await query(
          sql`update milestones set done=${a.done},done_at=${a.done ? now : null} where user_id=${owner} and id=${a.id}`,
        );
        break;
      case "day":
        await query(
          sql`insert into daily_logs(id,user_id,day_key,mood,energy,note,closed_at) values(${id},${owner},${day},${a.mood},${a.energy},${a.note || ""},${a.close ? now : null}) on conflict(user_id,day_key) do update set mood=excluded.mood,energy=excluded.energy,note=excluded.note,closed_at=coalesce(excluded.closed_at,daily_logs.closed_at)`,
        );
        break;
      case "focus":
        if (
          a.task &&
          !(
            await query(
              sql`select id from tasks where id=${a.task} and user_id=${owner}`,
            )
          ).length
        )
          return "Unknown task.";
        await query(
          sql`insert into study_sessions(id,user_id,day_key,minutes,task_id) values(${a.id},${owner},${day},${a.minutes},${a.task}) on conflict do nothing`,
        );
    }
  } catch {
    return "Could not save. Retry shortly.";
  }
  revalidatePath("/", "layout");
  return "";
}
