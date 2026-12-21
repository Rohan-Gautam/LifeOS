import {beforeAll,afterAll,test,expect} from 'vitest'
import {randomBytes,randomUUID} from 'node:crypto'
import {migrate} from 'drizzle-orm/pglite/migrator'
import {drizzle} from 'drizzle-orm/pglite'
import {PGlite} from '@electric-sql/pglite'
import {openapi} from '../../src/lib/contract'
const db=new PGlite()
const alice='life_'+randomBytes(32).toString('hex'),bob='life_'+randomBytes(32).toString('hex'),reader='life_'+randomBytes(32).toString('hex')
let api:typeof import('../../src/lib/api')
beforeAll(async()=>{
process.env.TEST_DB='.local/test-abc'
Object.assign(globalThis,{pgTest:db})
api=await import('../../src/lib/api')
await migrate(drizzle(db),{migrationsFolder:'drizzle'})
for(const id of ['a','b'])await db.query("insert into users(id,username,password_hash,display_name,timezone) values($1,$1,'unused','demo','Asia/Kolkata')",[id])
for(const token of [alice,bob,reader])await db.query("insert into agent.api_tokens(user_id,name,token_hash,scopes,expires_at) values($1,'test',$2,$3,now()+interval '1 day')",[token===bob?'b':'a',api.sha(token),token===reader?['memory:read']:['memory:read','memory:write','tasks:write','tasks:read']])
},60000)
afterAll(async()=>{await db.close()})
function call(token:string,path:string,body?:object,method=body?'POST':'GET',key:string=randomUUID()){
return api.handle(new Request('http://localhost/api/v1/'+path,{headers:{Authorization:'Bearer '+token,'Idempotency-Key':key,'If-Match':'"1"'},method,body:body?JSON.stringify(body):undefined}),path.split('?')[0].split('/'))
}
test('OpenAPI contains typed operations',()=>{expect(openapi().paths).toHaveProperty('/memories')})
test('memory scope, confirmation, day boundary, ownership and atomic outbox',async()=>{
const memory={content_md:'My orchid bloomed',type:'episode',occurred_at:'2025-01-01T20:30:00Z',tags:['nature']}
expect((await call(reader,'memories',memory)).status).toBe(403)
const result=await call(alice,'memories',memory,'POST','unique')
expect(result.status).toBe(200)
const {data}=await result.json()
expect((await (await call(alice,'memories',memory,'POST','unique')).json()).data).toEqual(data)
expect((await (await call(reader,'memories')).json()).data).toHaveLength(0)
await db.query('update mem.memories set confirmed_at=now() where user_id=$1',['a'])
expect((await (await call(reader,'memories?q=orchid&on_this_day=01-02')).json()).data).toHaveLength(1)
expect((await call(bob,'memories/'+data.id)).status).toBe(404)
expect((await db.query("select id from core.events where topic='memory.created'")).rows).toHaveLength(1)
expect((await db.query("select id from core.audit_log where actor like 'token:%'")).rows).toHaveLength(1)
})
test('cross-owner writes and stale versions fail',async()=>{
const r=await call(alice,'tasks',{title:'Owner A'})
expect(r.status).toBe(200)
const {data}=await r.json(),path='tasks/'+data.id
expect((await call(bob,path,{title:'Foreign'},'PATCH')).status).toBe(409)
expect((await call(alice,path,{status:'done'},'PATCH')).status).toBe(200)
expect((await call(alice,path,{title:'Stale'},'PATCH')).status).toBe(409)
expect((await (await call(alice,path)).json()).data.title).toBe('Owner A')
})