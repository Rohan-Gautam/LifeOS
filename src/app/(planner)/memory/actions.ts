'use server'
import {requireUser} from '@/lib/auth'
import {query,sql,atomic} from '@/lib/db'
import {memory} from '@/lib/contract'
import {revalidatePath} from 'next/cache'
import {dayKey} from '@/lib/time'
import {z} from 'zod'
function refresh(){revalidatePath('/','layout')}
export async function remember(f:FormData){
const u=await requireUser()
const input=memory.parse({type:f.get('type'),content_md:f.get('content'),source:'user_stated',sensitivity:f.get('sensitivity')})
const id=String(f.get('id')||'')
if(id)await query(sql`update mem.memories set content_md=${input.content_md},type=${input.type},sensitivity=${input.sensitivity} where user_id=${u.id} and id=${id} and deleted_at is null`)
else await query(sql`insert into mem.memories(user_id,content_md,type,sensitivity,source) values(${u.id},${input.content_md},${input.type},${input.sensitivity},'user_stated')`)
refresh()
}
export async function decideMemory(f:FormData){
const u=await requireUser(),id=String(f.get('id')),action=f.get('action')
if(action==='confirm')await query(sql`update mem.memories set confirmed_at=now() where user_id=${u.id} and id=${id} and deleted_at is null and source='inferred'`)
if(action==='remove'&&f.get('confirm'))await query(sql`update mem.memories set content_md='[removed]',summary=null,tombstoned_at=now(),deleted_at=now() where user_id=${u.id} and id=${id}`)
refresh()
}
export async function entity(f:FormData){
const u=await requireUser(),name=z.string().trim().min(1).max(150).parse(f.get('name'))
if(f.get('src'))await query(sql`insert into mem.relations(user_id,src,dst,type) values(${u.id},${String(f.get('src'))},${String(f.get('dst'))},${name})`)
else await query(sql`insert into mem.entities(user_id,kind,name) values(${u.id},'topic',${name})`)
refresh()
}
export async function night(f:FormData){
const u=await requireUser(),day=dayKey(new Date(),u.timezone)
const answers=z.array(z.string().trim().min(1).max(500)).length(3).parse(f.getAll('answer'))
const questions=['A win','A lesson','Tomorrow’s first step'],note=questions.map((q,i)=>q+' — '+answers[i]).join('\n\n')
await atomic([sql`insert into agent.checkins(user_id,day_key,questions,answers) values(${u.id},${day},${JSON.stringify(questions)},${JSON.stringify(answers)})`,
sql`insert into mem.memories(user_id,content_md,type,source,sensitivity) values(${u.id},${note},'reflection','user_stated','private')`,
sql`insert into daily_logs(id,user_id,day_key,note) values(core.new_id(),${u.id},${day},${note}) on conflict(user_id,day_key) do update set note=concat_ws(E'\\n',daily_logs.note,excluded.note)`])
refresh()
}