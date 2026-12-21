import { fetchModules } from "@/app/modules";
import { requireUser } from "@/lib/auth";
import { query, sql } from "@/lib/db";
import { migrateTheme } from "@/lib/theme";
import { loadData } from "@/lib/data";
import { dayKey } from "@/lib/time";
import Dashboard from "@/components/Dashboard";
export default async function Planner({ page }: { page: number }) {
  const u = await requireUser(),
    now = new Date();
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: u.timezone,
      hour: "2-digit",
    }).format(now),
  );
  const [library, data, modules,follow] = await Promise.all([
    page === 4
      ? query<{ id: string; config: unknown }>(
          sql`select id,config from saved_themes where user_id=${u.id} order by created_at`,
        )
      : [],
    loadData(u.id),
    page >= 5 ? fetchModules(page) : undefined,
query<{n:number}>(sql`select cast(count(*) as integer) n from job_applications where user_id=${u.id} and follow_up_on<=${dayKey(now,u.timezone)} and stage not in ('Rejected','Offer')`),
  ]);
  return (
    <Dashboard
      follow={follow[0].n} modules={modules}
      page={page}
      library={library.map((t) => ({
        id: t.id,
        config: migrateTheme(t.config),
      }))}
      user={u}
      data={data}
      today={dayKey(now, u.timezone)}
      hour={hour}
    />
  );
}
