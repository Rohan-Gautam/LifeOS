import type { Action } from "@/app/actions";
import type { Data } from "./core";
export function preview(
  data: Data,
  { a, today, id }: { a: Action; today: string; id: string },
): Data {
  switch (a.kind) {
    case "complete":
      return {
        ...data,
        tasks: data.tasks.map((t) =>
          t.id === a.id
            ? {
                ...t,
                status: a.done ? "done" : "inbox",
                completed: a.done ? today : null,
              }
            : t,
        ),
      };
    case "pin":
      return {
        ...data,
        tasks: data.tasks.map((t) =>
          t.id === a.id ? { ...t, top: a.day } : t,
        ),
      };
    case "order":
      return {
        ...data,
        tasks: [...data.tasks].sort(
          (x, y) => a.ids.indexOf(x.id) - a.ids.indexOf(y.id),
        ),
      };
    case "mark":
      return {
        ...data,
        steps: data.steps.map((s) =>
          s.id === a.id ? { ...s, done: a.done } : s,
        ),
      };
    case "log": {
      const logs = data.logs.filter(
        (l) => l.habit_id !== a.id || l.day_key !== today,
      );
      if (a.level !== "clear")
        logs.push({ habit_id: a.id, day_key: today, level: a.level });
      return { ...data, logs };
    }
    case "task": {
      const row = {
        title: a.title,
        due: a.due,
        priority: a.priority,
        goal_id: a.goal_id ?? null,
        cue_text: a.cue_text ?? null,
        estimate_min: a.estimate_min ?? null,
      };
      return {
        ...data,
        tasks: a.id
          ? data.tasks.map((t) => (t.id === a.id ? { ...t, ...row } : t))
          : [
              {
                ...row,
                id,
                status: "inbox",
                completed: null,
                top: null,
                sort_order: 0,
              },
              ...data.tasks,
            ],
      };
    }
    case "goal": {
      const row = {
        id: a.id || id,
        title: a.title,
        category: a.category,
        target_date: a.date,
        why: a.why || null,
      };
      return {
        ...data,
        goals: a.id
          ? data.goals.map((g) => (g.id === a.id ? row : g))
          : [...data.goals, row],
      };
    }
    case "habit": {
      const row = {
        id: a.id || id,
        title: a.title,
        minimum_version_text: a.min || "",
        cue_text: a.cue || "",
      };
      return {
        ...data,
        habits: a.id
          ? data.habits.map((h) => (h.id === a.id ? row : h))
          : [...data.habits, row],
      };
    }
    case "step":
      return {
        ...data,
        steps: [
          ...data.steps,
          {
            id,
            title: a.title,
            goal_id: a.goal,
            done: false,
            target_date: a.date,
          },
        ],
      };
    case "day":
      return {
        ...data,
        days: [
          {
            day_key: today,
            mood: a.mood,
            energy: a.energy,
            note: a.note || "",
            closed_at: a.close ? today : null,
          },
          ...data.days.filter((d) => d.day_key !== today),
        ],
      };
    case "focus":
      return {
        ...data,
        sessions: [...data.sessions, { day_key: today, minutes: a.minutes }],
      };
  }
}
