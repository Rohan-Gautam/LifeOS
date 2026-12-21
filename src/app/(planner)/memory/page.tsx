import Markdown from 'react-markdown'
import {query,sql} from '@/lib/db'
import {requireUser} from '@/lib/auth'
import {types,sensitivity,sources} from '@/lib/contract'
import {remember,decideMemory,entity} from './actions'
import {Select} from '@/components/ui/Kit'
import {dayKey} from '@/lib/time'
import Link from 'next/link'
type Row={id:string,content_md:string,source:string,confirmed_at:string|null,sensitivity:string,type:string,occurred_at:string}
function options(name:string,items:readonly string[],v?:string,all=false){
return <label>{name}<Select name={name} defaultValue={v}>{all&&<option value="">All</option>}{items.map(s=><option key={s}>{s}</option>)}</Select></label>}
function editor(m?:Row){return <form action={remember}><input type="hidden" name="id" value={m?.id||''}/><label>Memory<textarea name="content" required maxLength={20000} defaultValue={m?.content_md}/></label><div className="row">{options('type',types,m?.type)}{options('sensitivity',sensitivity,m?.sensitivity)}<button className="primary">{m?'Update memory':'Remember'}</button></div></form>}
export default async function Memory({searchParams}:{searchParams:Promise<Record<string,string>>}){
const u=await requireUser(),f=await searchParams,day=dayKey(new Date(),u.timezone)
const pending=f.inbox==='yes'
let where=sql`user_id=${u.id} and deleted_at is null`
if(pending)where=sql`${where} and source='inferred' and confirmed_at is null`
if(f.q)where=sql`${where} and (to_tsvector('simple',content_md) @@ plainto_tsquery('simple',${f.q}) or content_md ilike ${'%'+f.q+'%'})`
for(const k of ['type','sensitivity','source'])if(f[k])where=sql`${where} and ${sql.identifier(k)}=${f[k]}`
const [list,timeline,entities,relations,same,waiting]=await Promise.all([
query<Row>(sql`select * from ${sql.raw(pending?'mem.memories':'mem.recall')} where ${where} order by occurred_at desc limit 100`),
query<{title:string,occurred_at:string}>(sql`select title,occurred_at from mem.timeline where user_id=${u.id} order by occurred_at desc limit 30`),
query<{name:string,id:string}>(sql`select name,id from mem.entities where user_id=${u.id} and deleted_at is null order by name`),
query<{src:string,dst:string,type:string}>(sql`select src,dst,type from mem.relations where user_id=${u.id} and deleted_at is null`),
query<Row>(sql`select * from mem.on_this_day(${u.id},${Number(day.slice(5,7))},${Number(day.slice(8))}) where occurred_at<${day}::date order by occurred_at desc`),
query(sql`select id from mem.memories where user_id=${u.id} and source='inferred' and confirmed_at is null and deleted_at is null`)])
return <><h1>Memory Explorer</h1><div className="row"><Link className="badge" href="/memory">Recall</Link><Link className="badge" href="/memory?inbox=yes">Needs confirmation · {waiting.length}</Link><Link href="/settings/agent">Agent settings ↗</Link></div>
<div className="columns"><section className="glass"><h2>Keep a thought</h2>{editor()}</section><section className="glass"><h2>On this day</h2>{!same.length&&<p>Earlier years will appear here.</p>}{same.map(m=><p key={m.id}>{new Date(m.occurred_at).getFullYear()} · {m.content_md}</p>)}<div className="row"><a href="/memory/export?format=md" download>Export Markdown</a><a href="/memory/export" download>Export JSON</a></div></section></div>
<section className="glass"><h2>{pending?'Confirm before recall':'Search memories'}</h2><form key={JSON.stringify(f)}><input type="hidden" name="inbox" value={pending?'yes':'no'}/><input aria-label="Search memories" name="q" defaultValue={f.q} placeholder="Find words or phrases"/><div className="row">{options('type',types,f.type,true)}{options('source',sources,f.source,true)}{options('sensitivity',sensitivity,f.sensitivity,true)}<button>Search</button></div></form>
{!list.length&&<p>No matching memories.</p>}{list.map(m=><article key={m.id} className="tile memory"><small>{m.type} · {m.source} · {m.sensitivity} · {new Date(m.occurred_at).toLocaleDateString('en-GB',{timeZone:u.timezone})}</small>
<Markdown skipHtml disallowedElements={['img']}>{m.content_md}</Markdown>
<details><summary>Edit</summary>{editor(m)}</details><form action={decideMemory}><input type="hidden" name="id" value={m.id}/><div className="row">{pending&&<button className="primary" name="action" value="confirm">Confirm memory</button>}<label><input name="confirm" type="checkbox"/> Confirm removal</label><button name="action" value="remove">Remove from recall</button></div></form></article>)}</section>
<div className="columns"><section className="glass"><h2>Entities</h2><form action={entity}><input required name="name" aria-label="Topic"/><button>Add topic</button></form>{entities.map(e=><span key={e.id} className="badge">{e.name}</span>)}
{entities.length>1&&<form action={entity}>{['src','dst'].map(n=><label key={n}>{n==='src'?'From':'To'}<Select name={n}>{entities.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</Select></label>)}<input name="name" aria-label="Relationship" required/><button>Link entities</button></form>}
{relations.map((r,i)=><p key={i}>{entities.find(e=>e.id===r.src)?.name} → {r.type} → {entities.find(e=>e.id===r.dst)?.name}</p>)}</section>
<section className="glass"><h2>Timeline</h2>{timeline.map((row,i)=><p key={i}>{new Date(row.occurred_at).toLocaleDateString('en-GB',{timeZone:u.timezone})} · {row.title}</p>)}</section></div></>
}