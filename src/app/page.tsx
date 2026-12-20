import {requireUser} from '@/lib/auth'
import {themeCSS} from '@/lib/theme'
import {loadData} from '@/lib/data'
import {dayKey} from '@/lib/time'
import Dashboard from '@/components/Dashboard'
export default async function Home({searchParams}:{searchParams:Promise<{error?:string}>}){
const u=await requireUser(),now=new Date()
const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:u.timezone,hour:'2-digit'}).format(now))
return <main><style id="theme-vars">{themeCSS(u.theme)}</style>{(await searchParams).error&&<p role="alert">Password unchanged. Check your current password.</p>}<Dashboard user={u} data={await loadData(u.id)} today={dayKey(now,u.timezone)} hour={hour}/></main>}
