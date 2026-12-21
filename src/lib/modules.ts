import { z } from "zod";
export const stages = [
  "Saved",
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Rejected",
] as const;
export const areas = [
  "DSA",
  "Java/Spring",
  "GATE",
  "System Design",
  "German",
] as const;
export const statuses = ["New", "Learning", "Review", "Mastered"] as const;
export const kinds = ["Income", "Expense", "Saving"] as const;
export const pipeline = [
  "Lead",
  "Proposal",
  "Client",
  "Project",
  "Delivered",
  "Closed",
] as const;
const title = z.string().trim().min(1).max(180),
  text = z.string().max(1800),
  date = z.iso.date(),
  optionalDate = date.nullable(),
  count = z.number().int().min(0).max(99999),
  money = z.number().int().min(0).max(1e13);
export const records = {
  job_applications: z.object({
    company: title,
    role: title,
    url: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]),
    stage: z.enum(stages),
    applied_on: optionalDate,
    follow_up_on: optionalDate,
    salary_range: text,
    location: text,
    notes: text,
  }),
  study_topics: z.object({
    title,
    area: z.enum(areas),
    confidence: z.number().int().min(1).max(5),
    status: z.enum(statuses),
  }),
  study_sessions: z.object({
    minutes: count.min(1).max(1440),
    day_key: date,
    note: text,
  }),
  leetcode_counters: z.object({
    day_key: date,
    easy: count,
    medium: count,
    hard: count,
  }),
  transactions: z.object({
    kind: z.enum(kinds),
    amount_paise: money.min(1),
    category: title,
    day_key: date,
    note: text,
  }),
  money_goals: z.object({
    name: title,
    target_paise: money.min(1),
    saved_paise: money,
    deadline: optionalDate,
  }),
  rdr_items: z.object({
    name: title,
    stage: z.enum(pipeline),
    next_action: text,
    next_action_on: optionalDate,
    value_paise: money,
    notes: text,
  }),
  reviews: z.object({
    week_key: date,
    answers: z.array(text).length(4),
    summary: z.array(text).max(10),
  }),
};
export type Table = keyof typeof records;
export type Entry<T extends Table> = z.infer<(typeof records)[T]> & {
  id: string;
  updated_at: string;
};
export type Modules = { [T in Table]: Entry<T>[] };
export function rupees(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}
export function paise(input: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(input)) return NaN;
  const [a, b = ""] = input.split(".");
  return Number(a) * 100 + Number(b.padEnd(2, "0"));
}
export const tabs = ["Job Search", "Study", "Finance", "RDR", "Weekly Review"];
