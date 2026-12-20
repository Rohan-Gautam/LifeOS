import {requireUser} from '@/lib/auth'
import {themeCSS} from '@/lib/theme'
import {Account} from '@/components/Account'
export default async function Home({searchParams}:{searchParams:Promise<{error?:string}>}){
const u=await requireUser()
return <main><style id="theme-vars">{themeCSS(u.theme)}</style>{(await searchParams).error&&<p role="alert">Password unchanged. Check your current password.</p>}<h1>Today · {u.name}</h1><Account/></main>}
