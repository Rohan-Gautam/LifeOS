import {night} from '@/app/(planner)/memory/actions'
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
  const day=dayKey(now,u.timezone)
const [library, data, modules,follow,memories,checkins] = await Promise.all([
    page === 4
      ? query<{ id: string; config: unknown }>(
          sql`select id,config from saved_themes where user_id=${u.id} order by created_at`,
        )
      : [],
    loadData(u.id),
    page >= 5 ? fetchModules(page) : undefined,
query<{n:number}>(sql`select cast(count(*) as integer) n from job_applications where user_id=${u.id} and follow_up_on<=${dayKey(now,u.timezone)} and stage not in ('Rejected','Offer')`),
page===0?query<{id:string,content_md:string}>(sql`select id,content_md from mem.on_this_day(${u.id},${Number(day.slice(5,7))},${Number(day.slice(8))}) where extract(year from occurred_at at time zone ${u.timezone})<${Number(day.slice(0,4))} and sensitivity='normal' limit 5`):[],
page===0?query(sql`select id from agent.checkins where user_id=${u.id} and day_key=${day} limit 1`):[]
  ]);
  return (<>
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
{page===0&&<div className="columns"><section className="glass"><h2>On this day</h2>{memories.length?memories.map(m=><p key={m.id}>{m.content_md}</p>):<p>No anniversaries in your memory yet.</p>}</section><details className="glass"><summary>Night check-in</summary>{checkins.length?<p>Tonight’s reflection is saved.</p>:<form action={night}>{['A win','A lesson','Tomorrow’s first step'].map(q=><label key={q}>{q}<input name="answer" maxLength={500} required/></label>)}<button>Save reflection</button></form>}</details></div>}</>
  );
}
