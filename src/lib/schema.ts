import {
  pgTable,pgSchema,
  text,
  integer,
  date,
  timestamp,
  jsonb,
  boolean,
  bigint,
  index,
  uniqueIndex,
  numeric,
} from "drizzle-orm/pg-core";
const id = () => text().primaryKey();
const time = () => timestamp({ withTimezone: true });
const dates = () => ({
  created_at: time().defaultNow().notNull(),
  updated_at: time().defaultNow().notNull(),
});
export const users = pgTable("users", {
  id: id(),
  username: text().notNull().unique(),
  password_hash: text().notNull(),
  display_name: text().notNull(),
  timezone: text().notNull(),
  ...dates(),
});
const base = () => ({
  id: id(),
  user_id: text()
    .notNull()
    .references(() => users.id),
  ...dates(),
});
export const sessions = pgTable("sessions", {
  ...base(),
  expires_at: time().notNull(),
});
export const attempts = pgTable("login_attempts", {
  key: id(),
  count: integer().notNull(),
  locked_until: bigint({ mode: "number" }).notNull(),
});
export const settings = pgTable("user_settings", {
  ...base(),
  user_id: text()
    .notNull()
    .unique()
    .references(() => users.id),
  theme: jsonb().notNull(),
  preferences: jsonb().notNull(),
});
export const themes = pgTable("saved_themes", {
  ...base(),
  name: text().notNull(),
  config: jsonb().notNull(),
  is_active: boolean().default(false),
});
const title = () => text().notNull();
const order = () => integer().default(0).notNull();
export const goals = pgTable("goals", {
  ...base(),
  title: title(),
  why: text(),
  category: text(),
  target_date: date(),
  status: text().default("active"),
  color_token: text(),
  sort_order: order(),
});
export const milestones = pgTable("milestones", {
  ...base(),
  goal_id: text().references(() => goals.id),
  title: title(),
  done: boolean().default(false),
  done_at: time(),
  target_date: date(),
  weight: integer().default(1),
  sort_order: order(),
  is_prerequisite_done: boolean().default(false),
});
export const tasks = pgTable(
  "tasks",
  {
    ...base(),
    title: title(),
    notes: text(),
    goal_id: text().references(() => goals.id),
    due_at: time(),
    priority: integer().default(2),
    status: text().default("inbox"),
    sort_order: order(),
    estimate_min: integer(),
    cue_text: text(),
    completed_at: time(),
    is_top3_for_date: date(),
  },
  (t) => [index("tasks_status").on(t.user_id, t.status)],
);
export const habits = pgTable("habits", {
  ...base(),
  title: title(),
  icon: text(),
  color_token: text(),
  cadence: jsonb(),
  minimum_version_text: text(),
  cue_text: text(),
  target_value: integer(),
  unit: text(),
  archived: boolean().default(false),
});
export const logs = pgTable(
  "habit_logs",
  {
    ...base(),
    habit_id: text()
      .notNull()
      .references(() => habits.id),
    day_key: date().notNull(),
    value: numeric(),
    level: text().notNull(),
    note: text(),
  },
  (t) => [
    uniqueIndex("habit_day").on(t.habit_id, t.day_key),
    index("log_day").on(t.user_id, t.day_key),
  ],
);
export const freezes = pgTable("streak_freezes", {
  ...base(),
  habit_id: text(),
  month_key: text(),
  used_on: date(),
});
export const jobs = pgTable("job_applications", {
  ...base(),
  company: text(),
  role: text(),
  url: text(),
  stage: text(),
  applied_on: date(),
  follow_up_on: date(),
  salary_range: text(),
  location: text(),
  notes: text(),
  sort_order: order(),
});
export const events = pgTable("job_events", {
  ...base(),
  application_id: text().references(() => jobs.id),
  type: text(),
  at: time(),
  note: text(),
});
export const topics = pgTable("study_topics", {
  ...base(),
  area: text(),
  title: title(),
  status: text(),
  confidence: integer(),
});
export const study = pgTable(
  "study_sessions",
  {
    ...base(),
    topic_id: text().references(() => topics.id),
    task_id: text().references(() => tasks.id),
    minutes: integer(),
    day_key: date(),
    note: text(),
  },
  (t) => [index("study_day").on(t.user_id, t.day_key)],
);
export const counters = pgTable("leetcode_counters", {
  ...base(),
  day_key: date(),
  easy: integer(),
  medium: integer(),
  hard: integer(),
});
const money = () => bigint({ mode: "number" });
export const transactions = pgTable(
  "transactions",
  {
    ...base(),
    amount_paise: money(),
    kind: text(),
    category: text(),
    day_key: date(),
    note: text(),
  },
  (t) => [index("money_day").on(t.user_id, t.day_key)],
);
export const jars = pgTable("money_goals", {
  ...base(),
  name: text(),
  target_paise: money(),
  saved_paise: money(),
  deadline: date(),
  goal_id: text().references(() => goals.id),
});
export const rdr = pgTable("rdr_items", {
  ...base(),
  kind: text(),
  name: text(),
  stage: text(),
  next_action: text(),
  next_action_on: date(),
  value_paise: money(),
  notes: text(),
});
export const captures = pgTable("captures", {
  ...base(),
  text: text(),
  processed: boolean().default(false),
});
export const daily = pgTable(
  "daily_logs",
  {
    ...base(),
    day_key: date().notNull(),
    mood: integer(),
    energy: integer(),
    note: text(),
    closed_at: time(),
    highlights: jsonb(),
  },
  (t) => [uniqueIndex("daily_owner").on(t.user_id, t.day_key)],
);
export const reviews = pgTable(
  "reviews",
  { ...base(), week_key: date(), answers: jsonb(), summary: jsonb() },
  (t) => [uniqueIndex("review_owner").on(t.user_id, t.week_key)],
);
export const rewards = pgTable("rewards", {
  ...base(),
  key: text(),
  unlocked_at: time(),
});
export const activity = pgTable(
  "activity_events",
  {
    ...base(),
    type: text(),
    ref_id: text(),
    at: time().defaultNow(),
    meta: jsonb(),
  },
  (t) => [index("activity_owner").on(t.user_id, t.at)],
);

export const core=pgSchema('core')
export const assets=core.table('assets',{...base(),kind:text().notNull(),storage_url:text().notNull(),mime:text().notNull(),bytes:integer().notNull(),sha256:text().notNull(),width:integer().notNull(),height:integer().notNull(),alt:text().notNull()},t=>[index('asset_owner').on(t.user_id,t.kind,t.created_at)])

export const landing=core.table("landing",{...base(),published:boolean().notNull().default(true),author:text().notNull(),bio:text().notNull(),link:text().notNull().default(""),reviewed:boolean().notNull().default(false)})
