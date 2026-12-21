import { z } from "zod";
export const widgets=['Overview','Priorities','Habits','Horizon','Quote','Year pixels','Balance'] as const
export const layoutSchema=z.object({name:z.string().trim().min(1).max(32),blocks:z.array(z.object({name:z.enum(widgets),show:z.boolean(),wide:z.boolean()})).length(widgets.length)})
export type Layout=z.infer<typeof layoutSchema>
export const defaultLayout:Layout={name:'Daily',blocks:widgets.map((name,i)=>({name,show:i<4,wide:true}))}
export const preferences = z.object({
  weekStart: z.enum(["Monday", "Sunday"]).default("Monday"),
  weeklyTarget: z.number().int().min(1).max(500).default(10),
  freezes: z.number().int().min(0).max(10).default(2),
  layouts:z.array(layoutSchema).max(10).default([defaultLayout]),
 activeLayout:z.string().default("Daily"),
 badges:z.boolean().default(true),calm:z.boolean().default(false),breathing:z.boolean().default(false),audio:z.boolean().default(false),
 greeting:z.enum(['Time of day','Hello','Welcome']).default('Time of day'),
 home:z.enum(['today','tasks','habits','journey','study','finance','jobs','review','rdr']).default('today'),
 tour:z.number().int().min(0).max(5).default(0),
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
