import {login} from '../auth'
import Link from 'next/link'
import {Orbit} from 'lucide-react'
import Credentials from './Credentials'
export default async function Login({searchParams}:{searchParams:Promise<{error?:string,wait?:string}>}){
const q=await searchParams,h=Number(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',timeZone:process.env.APP_TIMEZONE||'Asia/Kolkata'}).format(new Date()))
return <main className="welcome"><section className={'vista phase'+(h<6||h>=19?3:1)}><div className="stars"/><div className="mist"/><h2><Orbit/> LifeOS</h2><h1>Good {h<12?'morning':h<17?'afternoon':'evening'}.</h1><p>A little space to think ahead.</p></section><section className="glass"><Link href="/">← Back to home</Link><h2>Welcome back</h2><Credentials key={q.wait} action={login} error={!!q.error} wait={Math.min(900,Number(q.wait)||0)}/></section></main>
}