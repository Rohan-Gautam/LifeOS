import { shift } from "./time";
export type Task = {
  id: string;
  title: string;
  status: string;
  completed: string | null;
  goal_id: string | null;
  estimate_min: number | null;
  priority: number;
  cue_text: string | null;
  due: string | null;
  top: string | null;
  sort_order: number;
};
export type Goal = {
  id: string;
  title: string;
  category: string;
  target_date: string | null;
  why: string | null;
};
export type Step = {
  id: string;
  title: string;
  goal_id: string;
  done: boolean;
  target_date: string | null;
};
export type Habit = {
  id: string;
  title: string;
  minimum_version_text: string;
  cue_text: string;
};
export type Log = { habit_id: string; day_key: string; level: string };
export type Day = {
  day_key: string;
  mood: number;
  energy: number;
  note: string;
  closed_at: string | null;
};
export type Data = {
  tasks: Task[];
  goals: Goal[];
  steps: Step[];
  habits: Habit[];
  logs: Log[];
  days: Day[];
  sessions: { minutes: number; day_key: string }[];
};
export function parseTask(title: string, today: string) {
  const date = title
    .match(/\b(today|tomorrow|\d{4}-\d{2}-\d{2})\b/i)?.[0]
    .toLowerCase();
  return {
    title:
      title
        .replace(
          /\b(today|tomorrow|\d{4}-\d{2}-\d{2})\b|!([123])\b|\b\d+m\b/gi,
          "",
        )
        .trim() || title,
    due:
      date === "today"
        ? today
        : date === "tomorrow"
          ? shift(today, 1)
          : date || null,
    estimate_min: Number(title.match(/\b(\d+)m\b/)?.[1]) || null,
    priority: Number(title.match(/!([123])\b/)?.[1]) || 2,
  };
}
export function streak(logs: Log[], today: string) {
  const days = new Map(logs.map((l) => [l.day_key, l.level]));
  let best = 0,
    current = 0,
    prev = "";
  for (const d of [...days.keys()].sort()) {
    if (prev && shift(prev, 1) !== d) current = 0;
    if (days.get(d) !== "freeze") current++;
    best = Math.max(best, current);
    prev = d;
  }
  return { best, current: prev >= shift(today, -1) ? current : 0 };
}
export function suggest(data: Data, today: string) {
  const tasks = data.tasks.filter((t) => t.status !== "done");
  const late = tasks.find(
    (t) => t.top && t.top <= today && t.due && t.due < today,
  );
  if (late)
    return {
      title: late.title,
      reason: "A priority is past its due date.",
      task: late.id,
    };
  const goal = data.goals.find(
    (g) =>
      g.target_date &&
      g.target_date >= today &&
      g.target_date <= shift(today, 7) &&
      !data.steps.some((s) => s.goal_id === g.id && s.done),
  );
  if (goal)
    return {
      title: goal.title,
      reason: "The deadline is within a week.",
      goal: goal.id,
    };
  const habit = data.habits.find(
    (h) =>
      data.logs.some((l) => l.habit_id === h.id) &&
      !data.logs.some(
        (l) => l.habit_id === h.id && l.day_key >= shift(today, -1),
      ),
  );
  if (habit)
    return {
      title: habit.minimum_version_text || habit.title,
      reason: "A small way back into " + habit.title + ".",
      habit: habit.id,
    };
  const task =
    tasks.find((t) => t.top === today) ||
    tasks.find((t) => t.estimate_min && t.estimate_min < 10) ||
    tasks[0];
  return task
    ? {
        title: task.title,
        reason:
          task.top === today
            ? "One of your priorities."
            : "A next step from your inbox.",
        task: task.id,
      }
    : { title: "Take a breather", reason: "No open tasks right now." };
}
