import { query, sql } from "./db";
import type { Task, Goal, Step, Habit, Log, Day, Data } from "./core";
export async function loadData(id: string): Promise<Data> {
  const [tasks, goals, steps, habits, logs, days, sessions] = await Promise.all(
    [
      query<Task>(
        sql`select id,title,status,substr(cast(completed_at as text),1,10) as completed,goal_id,estimate_min,priority,cue_text,substr(cast(due_at as text),1,10) as due,cast(is_top3_for_date as text) as top,sort_order from tasks where user_id=${id} order by sort_order,priority,created_at desc,id`,
      ),
      query<Goal>(
        sql`select id,title,category,cast(target_date as text) as target_date,why from goals where user_id=${id} order by target_date,sort_order`,
      ),
      query<Step>(
        sql`select id,title,goal_id,done,cast(target_date as text) as target_date from milestones where user_id=${id} order by sort_order,created_at,id`,
      ),
      query<Habit>(
        sql`select id,title,minimum_version_text,cue_text from habits where user_id=${id} and not archived order by created_at,id`,
      ),
      query<Log>(
        sql`select habit_id,cast(day_key as text) as day_key,level from habit_logs where user_id=${id}`,
      ),
      query<Day>(
        sql`select cast(day_key as text) as day_key,mood,energy,note,closed_at from daily_logs where user_id=${id}`,
      ),
      query<{ minutes: number; day_key: string }>(
        sql`select minutes,cast(day_key as text) as day_key from study_sessions where user_id=${id}`,
      ),
    ],
  );
  return { tasks, goals, steps, habits, logs, days, sessions };
}
