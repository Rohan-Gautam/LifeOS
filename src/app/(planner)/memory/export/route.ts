import {requireUser} from '@/lib/auth'
import {query,sql} from '@/lib/db'
export async function GET(req:Request){
const {id}=await requireUser(),md=new URL(req.url).searchParams.get('format')==='md'
const rows=await query(sql`select * from mem.recall where user_id=${id} order by occurred_at desc`)
return new Response(md?rows.map(r=>'## '+r.type+' · '+r.occurred_at+'\n\n'+r.content_md).join('\n\n'):JSON.stringify(rows),{headers:{'Content-Type':md?'text/markdown; charset=utf-8':'application/json','Content-Disposition':'attachment; filename=memories.'+(md?'md':'json'),'Cache-Control':'private, no-store'}})
}