import { z } from "zod";
export const preferences = z.object({
  weekStart: z.enum(["Monday", "Sunday"]).default("Monday"),
  weeklyTarget: z.number().int().min(1).max(500).default(10),
  freezes: z.number().int().min(0).max(10).default(2),
  scene: z.boolean().default(true),
  quietStart: z.iso.time().default("22:00"),
  quietEnd: z.iso.time().default("07:00"),
});
export type Preferences = z.infer<typeof preferences>;
export function getPreferences(value: unknown) {
  const result = preferences.safeParse(
    typeof value === "string" ? JSON.parse(value) : value,
  );
  return result.success ? result.data : preferences.parse({});
}
export function quiet(time: string, p: Preferences) {
  return p.quietStart < p.quietEnd
    ? time >= p.quietStart && time < p.quietEnd
    : p.quietStart === p.quietEnd
      ? false
      : time >= p.quietStart || time < p.quietEnd;
}
