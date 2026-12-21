import {drizzle} from 'drizzle-orm/neon-http'
import {PgDialect} from 'drizzle-orm/pg-core'
import {sql,type SQL} from 'drizzle-orm'
import {neon,neonConfig} from '@neondatabase/serverless'
import {Agent} from 'undici'
import type {DatabaseSync} from 'node:sqlite'
export {sql}
export const local=process.env.LIFEOS_LOCAL==='true'&&!process.env.VERCEL
let db: DatabaseSync|undefined
export async function sqlite(){
 if(!local) throw Error('Local mode disabled')
 if(!db){
 const {DatabaseSync}=await import('node:sqlite')
 db??=new DatabaseSync(process.env.TEST_DB||'.local/lifeos.sqlite')
 db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON')
 }
 return db
}
if(process.env.NEON_DOH==='true'&&!local){
const dispatcher=new Agent({connect:{lookup(host,opts,cb){
 if(!host.endsWith('.neon.tech'))throw Error('Unsupported database host')
 fetch('https://dns.google/resolve?type=A&name='+encodeURIComponent(host)).then(r=>r.json()).then(r=>{
 const rows=r.Answer.filter((a:{type:number})=>a.type===1).map((a:{data:string})=>({address:a.data,family:4}))
 if(opts.all)cb(null,rows);else cb(null,rows[0].address,4)
 }).catch(e=>cb(e,""))
}}})
neonConfig.fetchFunction=(url:string,options:RequestInit)=>fetch(url,{...options,dispatcher} as RequestInit)
}
export function postgres(){
 if(local||!process.env.DATABASE_URL?.startsWith('postgresql://'))throw Error('Configure DATABASE_URL')
 return drizzle(neon(process.env.DATABASE_URL))
}
export async function query<T=Record<string,unknown>>(statement:SQL):Promise<T[]>{
 if(!local)return (await postgres().execute(statement)).rows as T[]
 const q=new PgDialect().sqlToQuery(statement)
 const params=q.params.map(p=>typeof p==='boolean'?Number(p):p)
 return (await sqlite()).prepare(q.sql.replace(/\$\d+/g,'?')).all(...params as import("node:sqlite").SQLInputValue[]).map(row=>({...row})) as T[]
}



export async function atomic(statements:SQL[]){
const dialect=new PgDialect()
const queries=statements.map(s=>dialect.sqlToQuery(s))
if(!local){
 const client=neon(process.env.DATABASE_URL!)
 await client.transaction(queries.map(q=>client.query(q.sql,q.params)))
 return
}
const db=await sqlite()
db.exec('BEGIN IMMEDIATE')
try{
for(const q of queries)db.prepare(q.sql.replace(/\$\d+/g,'?')).run(...q.params.map(p=>typeof p==='boolean'?Number(p):p) as import('node:sqlite').SQLInputValue[])
db.exec('COMMIT')
}catch(e){db.exec('ROLLBACK');throw e}
}
