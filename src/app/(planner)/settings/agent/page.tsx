import {requireUser} from '@/lib/auth'
import {query,sql} from '@/lib/db'
import {configure} from './actions'
import TokenForm from '@/components/TokenForm'
import {Select} from '@/components/ui/Kit'
import Link from 'next/link'
export default async function Agent(){
const u=await requireUser()
const [tokens,versions,pending,adapters,tools,rules,links]=await Promise.all([
query<{id:string,name:string,scopes:string[],expires_at:string}>(sql`select id,name,scopes,expires_at from agent.api_tokens where user_id=${u.id} and deleted_at is null`),
query<{id:string,prompt:string}>(sql`select id,prompt from agent.persona_versions where user_id=${u.id} order by created_at desc`),
query<{id:string,action:string,details:Record<string,string>}>(sql`select id,action,details from agent.pending_actions where user_id=${u.id} and status='pending'`),
query<{id:string,model:string,provider:string,priority:number}>(sql`select id,model,provider,priority from agent.model_adapters where user_id=${u.id} and enabled order by priority`),
query<{name:string,risk_level:string,enabled:boolean,requires_confirmation:boolean}>(sql`select name,risk_level,enabled,requires_confirmation from agent.tools where user_id=${u.id}`),
query<{id:string,name:string,cron:string,enabled:boolean}>(sql`select id,name,cron,enabled from agent.triggers where user_id=${u.id}`),
query<{provider:string,status:string}>(sql`select provider,status from core.integrations where user_id=${u.id}`)])
function control(id:string,op:string,label:string){return <form action={configure}><input type="hidden" name="id" value={id}/><button name="op" value={op}>{label}</button></form>}
return <><h1>Agent settings</h1><div className="row"><Link href="/memory">Memory Explorer</Link><Link href="/docs/api">API reference ↗</Link></div>
<p>Configuration for Alice. No model runs or messages are sent from this screen.</p>
<div className="columns"><section className="glass"><h2>Persona</h2><form action={configure}><label>Instructions<textarea name="prompt" rows={6} required defaultValue={versions[0]?.prompt||'Help me reflect on my day. Ask before acting.'}/></label><button name="op" value="persona">Save version</button></form><details><summary>History · {versions.length}</summary>{versions.map(v=><p key={v.id}>{v.prompt}</p>)}</details></section>
<section className="glass"><h2>Approval queue</h2>{!pending.length&&<p>Nothing awaiting review.</p>}{pending.map(p=><article key={p.id}><b>{p.action}</b>{Object.entries(p.details).map(([k,v])=><p key={k}>{k} · {v}</p>)}<div className="row">{control(p.id,'approved','Approve')}{control(p.id,'rejected','Reject')}</div></article>)}</section></div>
<details className="glass"><summary>API tokens</summary>{tokens.map(t=><div className="between" key={t.id}><p>{t.name} · {t.scopes.join(', ')} · expires {new Date(t.expires_at).toLocaleDateString()}</p>{control(t.id,'revoke','Revoke')}</div>)}<TokenForm/></details>
<details className="glass"><summary>Model priority</summary><p>Provider and model identifiers only. Keep credentials out of these fields.</p>{adapters.map(a=><div className="between" key={a.id}>{a.priority} · {a.provider} / {a.model}{control(a.id,'disable','Remove')}</div>)}
<form action={configure}><label>Provider<input name="provider" required/></label><label>Model<input name="model" required/></label><label>Priority<input name="priority" type="number" min="1" defaultValue="1"/></label><button name="op" value="adapter">Add model</button></form></details>
<details className="glass"><summary>Tool registry</summary>{tools.map(t=><p key={t.name}>{t.name} · {t.risk_level} · {t.enabled?'Enabled':'Off'} {t.requires_confirmation?'· Approval required':''}</p>)}
<form action={configure}><label>Tool name<input name="name" required/></label><label>Risk<Select name="risk"><option>high</option><option>medium</option><option>low</option></Select></label><label><input type="checkbox" name="confirm" defaultChecked/>Require confirmation</label><label><input type="checkbox" name="enabled"/>Enable</label><button name="op" value="tool">Save tool by name</button></form></details>
<details className="glass"><summary>Notification rules & integrations</summary><Link href="/settings/theme">Quiet hours · {u.preferences.quietStart} to {u.preferences.quietEnd} · Edit in Preferences</Link>
{rules.map(r=><div className="between" key={r.id}>{r.name} · {r.cron}{control(r.id,'pause',r.enabled?'Pause':'Enable')}</div>)}
<form action={configure}><label>Rule name<input required name="name"/></label><label>Cron schedule<input required name="cron"/></label><button name="op" value="rule">Add schedule</button></form>{links.length?links.map(l=><p key={l.provider}>{l.provider} · {l.status}</p>):<p>No integrations connected.</p>}</details></>
}