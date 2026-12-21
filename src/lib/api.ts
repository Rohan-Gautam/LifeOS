import {createHash} from 'node:crypto'
import {v7} from 'uuid'
import {query,sql,atomic} from './db'
import {resources,editable,approval,type Resource} from './contract'
import {z} from 'zod'
export const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
const fail=(status:number,message:string)=>Response.json({error:{status,message}},{status})
const ok=(data:unknown,version?:unknown,next?:unknown)=>Response.json({data,next},{headers:{'Cache-Control':'private, no-store',...(version?{ETag:'"'+version+'"'}:{})}})
const comma=sql.raw(', ')
const filters=z.object({type:z.string().max(80).optional(),source:z.string().max(80).optional(),sensitivity:z.string().max(20).optional(),limit:z.coerce.number().int().min(1).max(100).default(40),cursor:z.string().max(180).optional(),q:z.string().max(250).optional(),on_this_day:z.string().regex(/^\d{2}-\d{2}$/).optional()})
type Key={id:string,user_id:string,scopes:string[],requests:number}
export async function handle(req:Request,path:string[]){
try{
const [key,id]=path as [Resource,string|undefined]
if(!Object.hasOwn(resources,key)||path.length>2)return fail(404,'Unknown resource')
const [table,scope,shape]=resources[key],read=req.method==='GET',edit=req.method==='PATCH',remove=req.method==='DELETE',decision=key==='pending-actions'&&edit
if(!read&&(!shape||remove&&key!=='memories'||edit&&!editable.has(key)&&!decision||!!id!==(edit||remove)))return fail(405,'Unsupported operation')
const bearer=req.headers.get('authorization')?.match(/^Bearer (life_[a-f0-9]{64})$/)?.[1]
if(!bearer)return fail(401,'Bearer token required')
const minute=Math.floor(Date.now()/60000)
const [token]=await query<Key>(sql`update agent.api_tokens set last_used=now(),requests=case when minute_key=${minute} then requests+1 else 1 end, minute_key=${minute} where token_hash=${sha(bearer)} and deleted_at is null and expires_at>now() returning id,user_id,scopes,requests`)
if(!token)return fail(401,'Invalid token')
if(token.requests>60)return fail(429,'Retry next minute')
const can=(s:string)=>token.scopes.includes(s)
if(!can(decision?'agent:run':scope+(read?':read':':write')))return fail(403,'Scope required')
const user=token.user_id,mem=key==='memories',timeline=key==='timeline'
const parsed=filters.safeParse(Object.fromEntries(new URL(req.url).searchParams))
if(!parsed.success)return fail(400,'Invalid filter')
const f=parsed.data
let from=sql.raw(mem&&read?'mem.recall':table)
let where=sql`user_id=${user}`
if(!timeline)where=sql`${where} and deleted_at is null`
if(id)where=sql`${where} and id=${id}`
if(mem){
where=sql`${where} and sensitivity in ('normal'${can('memory:private')?sql.raw(",'private'"):sql.raw('')})`
if(!read)where=sql`${where} and tombstoned_at is null and (source!='inferred' or confirmed_at is not null or created_by=${token.id})`
}
if(read){
if(mem){
if(f.on_this_day){const [month,day]=f.on_this_day.split('-').map(Number);from=sql`mem.on_this_day(${user},${month},${day})`}
for(const col of ['type','source','sensitivity'] as const)if(f[col])where=sql`${where} and ${sql.identifier(col)}=${f[col]}`
if(f.q)where=sql`${where} and (to_tsvector('simple',content_md) @@ plainto_tsquery('simple',${f.q}) or content_md ilike ${'%'+f.q+'%'})`
}
if(f.cursor)where=sql`${where} and id<${f.cursor}`
const rows=await query(sql`select * from ${from} where ${where} order by id desc limit ${f.limit+1}`)
if(id)return rows.length?ok(rows[0],rows[0].version):fail(404,'Missing record')
return ok(rows.slice(0,f.limit),undefined,rows.length>f.limit?rows[f.limit-1].id:null)
}
const idem=req.headers.get('Idempotency-Key')
if(!idem||idem.length>150)return fail(400,'Supply Idempotency-Key')
const raw=remove?'{}':await req.text()
if(raw.length>64000)return fail(413,'Payload too large')
const match=req.headers.get('if-match')
const signature=sha(JSON.stringify([req.method,path,raw,match]))
const find=()=>query<{signature:string,ref_id:string}>(sql`select signature,ref_id from agent.requests where token_id=${token.id} and user_id=${user} and key=${idem}`)
const [existing]=await find()
if(existing)return existing.signature===signature?ok({id:existing.ref_id}):fail(409,'Key already used')
let body:unknown
try{body=JSON.parse(raw)}catch{return fail(400,'Expected JSON')}
const valid=remove?z.object({}).safeParse(body):(decision?approval:edit?shape!.partial():shape!).safeParse(body)
if(!valid.success)return fail(422,'Invalid fields')
const values:Record<string,unknown>={...valid.data}
if(remove){values.tombstoned_at=new Date().toISOString();values.deleted_at=values.tombstoned_at;values.content_md='[removed]';values.summary=null}
if(mem&&!remove){
if(values.sensitivity==='secret'||values.sensitivity==='private'&&!can('memory:private'))return fail(403,'Sensitivity not permitted')
if(!edit){values.created_by=token.id;values.source='inferred'}
else {delete values.source;values.confirmed_at=null;values.source='inferred';values.created_by=token.id}
}
if(key==='tasks'&&values.status)values.completed_at=values.status==='done'?new Date().toISOString():null
if(decision){values.resolved_at=new Date().toISOString();where=sql`${where} and status='pending'`}
if(id){
if(!match?.match(/^"\d+"$/))return fail(428,'If-Match required')
where=sql`${where} and version=${Number(match.slice(1,-1))}`
}
const ref=id||v7()
if(!id){values.id=ref;values.user_id=user}
const entries=Object.entries(values).map(([k,v])=>[sql.identifier(k),k==='tags'||k==='aliases'?sql`array[${sql.join((v as string[]).map(s=>sql`${s}`),comma)}]::text[]`:sql`${v!==null&&typeof v==='object'?JSON.stringify(v):v}`] as const)
if(!entries.length)return fail(422,'Empty update')
const change=id?sql`update ${from} set ${sql.join(entries.map(([k,v])=>sql`${k}=${v}`),comma)} where ${where}`:sql`insert into ${from}(${sql.join(entries.map(([k])=>k),comma)}) values(${sql.join(entries.map(([,v])=>v),comma)})`
await atomic([sql`select set_config('app.actor',${'token:'+token.id},true)`,sql`with changed as (${change} returning id) insert into agent.requests(user_id,token_id,key,signature,resource,ref_id) select ${user},${token.id},${idem},${signature},${key},id from changed`])
const [record]=await find()
return record?.signature===signature?ok({id:record.ref_id}):fail(409,'Missing record or changed version')
}catch{return fail(409,'Request could not be applied')}
}