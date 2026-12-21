import Link from 'next/link'
import {Orbit} from 'lucide-react'
import {currentUser} from '@/lib/auth'
import {landingCopy} from '@/lib/landing'
import {redirect} from 'next/navigation'
import Tour from '@/components/Tour'
export const metadata={metadataBase:new URL(process.env.SITE_URL||(process.env.VERCEL_PROJECT_PRODUCTION_URL?'https://'+process.env.VERCEL_PROJECT_PRODUCTION_URL:'http://localhost:3000')),title:'LifeOS · A little more room for today',description:'A private planner for daily priorities and long-term ambitions.',robots:{index:true,follow:false},openGraph:{images:['/alpine.webp']}}
export default async function Landing(){
const [u,copy]=await Promise.all([currentUser(),landingCopy()])
if(!copy?.published)redirect(u?'/today':'/login')
const enter=<Link className="cta" href={u?'/today':'/login'}>{u?'Open LifeOS':'Sign in'} ↗</Link>
return <main className="site"><header><h2><Orbit/> LifeOS</h2>{enter}</header>
<section className="vista"><div className="stars"/><div className="mist"/><small>ONE PRIVATE WORKSPACE</small><h1>Make room for <em>today.</em></h1><p>Choose your priorities, keep a rhythm and see how small steps add up.</p><a href="#tour" className="cta">Explore the planner ↓</a></section>
<Tour/>
<div className="columns"><section className="glass"><h2>Where it’s going</h2><p>Start with a day you can finish. Let each week leave a trail of decisions and progress you can revisit.</p><ol><li>01 · Daily planning and habits</li><li>02 · Personal themes and a visual roadmap</li><li>03 · Next, a memory layer for Alice, a future personal companion.</li></ol></section>
<section className="glass"><h2>Built by {copy.reviewed?copy.author:'an independent developer'}</h2><p>{copy.reviewed?copy.bio:'A personal project for keeping the important things in view.'}</p>{copy.reviewed&&copy.link&&<a href={copy.link} rel="noreferrer">Developer profile ↗</a>}</section></div>
<footer>Next.js · PostgreSQL · Single owner · No tracking</footer></main>
}