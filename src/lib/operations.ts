import {createCipheriv,createDecipheriv,createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import {sql,query,atomic,local} from './db'
export function signature(secret:string,body:string){return createHmac('sha256',secret).update(body).digest('hex')}
function key(){
const bytes=Buffer.from(process.env.DATA_ENCRYPTION_KEY||'','base64')
if(bytes.length!==32)throw Error('Configure DATA_ENCRYPTION_KEY')
return bytes
}
export function encrypt(text:string,context:string){
const nonce=randomBytes(12),c=createCipheriv('aes-256-gcm',key(),nonce)
c.setAAD(Buffer.from(context))
const data=Buffer.concat([c.update(text,'utf8'),c.final()])
return Buffer.concat([nonce,c.getAuthTag(),data]).toString('base64')
}
export function decrypt(encoded:string,context:string){
const bytes=Buffer.from(encoded,'base64'),d=createDecipheriv('aes-256-gcm',key(),bytes.subarray(0,12))
d.setAAD(Buffer.from(context));d.setAuthTag(bytes.subarray(12,28))
return Buffer.concat([d.update(bytes.subarray(28)),d.final()]).toString()
}
export async function storeIntegration(owner:string,provider:string,credentials:string){
const ciphertext=encrypt(credentials,owner+':'+provider)
await query(sql`insert into core.integrations(user_id,provider,encrypted_credentials,status) values(${owner},${provider},${ciphertext},'connected') on conflict(user_id,provider) do update set encrypted_credentials=excluded.encrypted_credentials,status='connected'`)
}
export async function drain(){
const secret=process.env.WEBHOOK_SECRET,endpoint=new URL(process.env.WEBHOOK_URL||'')
if(endpoint.protocol!=='https:'||!secret||secret.length<32)throw Error('Check webhook settings')
const rows=await query(sql`update core.events set attempts=attempts+1,available_at=now()+interval '10 minutes' where id in (select id from core.events where sent_at is null and available_at<=now() order by created_at limit 25 for update skip locked) returning id,topic,payload,created_at`)
for(const event of rows){
const stamp=String(Date.now()),body=JSON.stringify(event)
try{
const r=await fetch(endpoint,{method:'POST',body,redirect:'error',signal:AbortSignal.timeout(5000),headers:{'Content-Type':'application/json','LifeOS-Timestamp':stamp,'LifeOS-Signature':signature(secret,stamp+'.'+body)}})
if(r.ok)await query(sql`update core.events set sent_at=now() where id=${event.id}`)
}catch{/* The lease expires and the next job retries. */}
}
}
async function tables(){
const rows=await query<{s:string,t:string}>(sql`select schemaname s,tablename t from pg_tables where schemaname in ('public','core','mem','agent','health','cal','plans') and tablename not in ('sessions','login_attempts','__drizzle_migrations') order by 1,2`)
return rows.map(({s,t})=>({name:s+'.'+t,ref:sql.identifier(s),table:sql.identifier(t)}))
}
function signingKey(){
if(!process.env.BACKUP_SECRET||process.env.BACKUP_SECRET.length<32)throw Error('Configure BACKUP_SECRET')
return process.env.BACKUP_SECRET
}
export async function backup(){
const list=await tables()
const rows=await query(sql.join(list.map(({name,ref,table})=>sql`select ${name}::text as name,coalesce(jsonb_agg(to_jsonb(r)),'[]')::text as data from ${ref}.${table} r`),sql.raw(' union all ')))
const body=encrypt(JSON.stringify(rows),'lifeos-backup-v1')
return JSON.stringify({body,mac:signature(signingKey(),body)})
}
export async function restoreEmptyTestDatabase(file:string){
if(!local)throw Error('Only isolated restore tests allowed')
const {body,mac}=JSON.parse(file)
if(!timingSafeEqual(Buffer.from(mac),Buffer.from(signature(signingKey(),body))))throw Error('Invalid signature')
const rows=JSON.parse(decrypt(body,'lifeos-backup-v1')) as {name:string,data:string}[]
const list=await tables()
if(list.length!==rows.length)throw Error('Schema mismatch')
for(const {ref,table} of list)if((await query(sql`select 1 from ${ref}.${table} limit 1`)).length)throw Error('Restore requires an empty database')
await atomic([sql`set local session_replication_role='replica'`,...list.map(({name,ref,table})=>{
const row=rows.find(r=>r.name===name)
if(!row)throw Error('Missing table')
return sql`insert into ${ref}.${table} select * from jsonb_populate_recordset(null::${ref}.${table},${row.data}::jsonb)`
})])
}