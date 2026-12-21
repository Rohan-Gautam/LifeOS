import {requireUser} from '@/lib/auth'
import {landingCopy} from '@/lib/landing'
import {query,sql} from '@/lib/db'
import {redirect} from 'next/navigation'
import {z} from 'zod'
import Link from 'next/link'
async function publish(f:FormData){
'use server'
const u=await requireUser()
const v=z.object({author:z.string().trim().min(1).max(100),bio:z.string().trim().min(1).max(600),link:z.union([z.literal(''),z.url({protocol:/^https$/})])}).safeParse(Object.fromEntries(f))
if(!v.success)redirect('/settings/landing?invalid=true')
await query(sql`update core.landing set author=${v.data.author},bio=${v.data.bio},link=${v.data.link},reviewed=true,published=${f.has('published')},updated_at=current_timestamp where id='home' and user_id=${u.id}`)
redirect('/settings/landing?saved=true')
}
export default async function LandingEditor({searchParams}:{searchParams:Promise<{invalid?:string,saved?:string}>}){
await requireUser()
const copy=await landingCopy(),q=await searchParams
return <section className="glass"><h1>Public page</h1><p>{copy.reviewed?'Public profile':'Review before publishing your byline and bio.'}</p>
<form action={publish}><label>Byline<input required name="author" defaultValue={copy.author}/></label><label>Short bio<textarea required name="bio" defaultValue={copy.bio}/></label><label>Profile link<input type="url" name="link" placeholder="https://" defaultValue={copy.link}/></label>
<label><input type="checkbox" name="published" defaultChecked={copy.published}/> Show the landing page</label>
<button className="primary">Save reviewed copy</button></form><p role="status">{q.saved?'Saved':q.invalid?'Check fields and use HTTPS.':''}</p><Link href="/settings/theme">Back to settings</Link></section>
}