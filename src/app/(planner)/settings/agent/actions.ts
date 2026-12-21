'use server'
import {requireUser} from '@/lib/auth'
import {sql,query,atomic} from '@/lib/db'
import {sha} from '@/lib/api'
import {scopes} from '@/lib/contract'
import {randomBytes} from 'node:crypto'
import {z} from 'zod'
import {revalidatePath} from 'next/cache'
export async function issue(_:string,f:FormData){
const u=await requireUser(),name=String(f.get('name')||'').trim(),selected=scopes.filter(s=>f.getAll('scope').includes(s))
if(!selected.length||!name||name.length>80)return 'Choose a label and at least one permission.'
const token='life_'+randomBytes(32).toString('hex')
await query(sql`insert into agent.api_tokens(user_id,name,token_hash,scopes,expires_at) values(${u.id},${name},${sha(token)},array[${sql.join(selected.map(s=>sql`${s}`),sql.raw(','))}]::text[],now()+interval '30 days')`)
revalidatePath('/settings/agent')
return token
}
export async function configure(f:FormData){
const u=await requireUser(),op=f.get('op'),id=String(f.get('id')||''),name=z.string().trim().min(1).max(150)
if(op==='revoke')await query(sql`update agent.api_tokens set deleted_at=now() where user_id=${u.id} and id=${id}`)
if(op==='approved'||op==='rejected')await query(sql`update agent.pending_actions set status=${op},resolved_at=now() where user_id=${u.id} and id=${id} and status='pending'`)
if(op==='persona'){
const prompt=z.string().trim().min(1).max(6000).parse(f.get('prompt'))
await atomic([sql`insert into agent.agents(user_id,name,persona) values(${u.id},'Alice',${JSON.stringify({prompt})}) on conflict(user_id,name) do update set persona=excluded.persona`,sql`insert into agent.persona_versions(user_id,agent_id,prompt) select user_id,id,${prompt} from agent.agents where user_id=${u.id} and name='Alice'`])
}
if(op==='adapter')await query(sql`insert into agent.model_adapters(user_id,provider,model,priority,enabled) values(${u.id},${name.parse(f.get('provider'))},${name.parse(f.get('model'))},${z.coerce.number().int().min(1).parse(f.get('priority'))},true)`)
if(op==='disable')await query(sql`update agent.model_adapters set enabled=false,deleted_at=now() where id=${id} and user_id=${u.id}`)
if(op==='tool'){
const risk=z.enum(['low','medium','high']).parse(f.get('risk'))
await query(sql`insert into agent.tools(user_id,name,risk_level,requires_confirmation,enabled) values(${u.id},${name.parse(f.get('name'))},${risk},${risk!=='low'||f.has('confirm')},${f.has('enabled')}) on conflict(user_id,name) do update set risk_level=excluded.risk_level,requires_confirmation=excluded.requires_confirmation,enabled=excluded.enabled`)
}
if(op==='rule')await query(sql`insert into agent.triggers(user_id,name,cron,enabled) values(${u.id},${name.parse(f.get('name'))},${name.parse(f.get('cron'))},true)`)
if(op==='pause')await query(sql`update agent.triggers set enabled=not enabled where user_id=${u.id} and id=${id}`)
revalidatePath('/settings/agent')
}