import {requireUser} from '@/lib/auth'
import {query,sql} from '@/lib/db'
import {migrateTheme,themeCSS} from '@/lib/theme'
import {loadData} from '@/lib/data'
import {dayKey} from '@/lib/time'
import Dashboard from '@/components/Dashboard'
export default async function Home({searchParams}:{searchParams:Promise<{error?:string,settings?:string}>}){
const u=await requireUser(),now=new Date()
const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:u.timezone,hour:'2-digit'}).format(now))
const library=await query<{id:string,config:unknown}>(sql`select id,config from saved_themes where user_id=${u.id} order by created_at`)
return <main><style id="theme-vars">{themeCSS(u.theme)}</style>{(await searchParams).error&&<p role="alert">Password unchanged. Check your current password.</p>}<Dashboard settings={!!(await searchParams).settings} library={library.map(t=>({id:t.id,config:migrateTheme(t.config)}))} user={u} data={await loadData(u.id)} today={dayKey(now,u.timezone)} hour={hour}/></main>}

