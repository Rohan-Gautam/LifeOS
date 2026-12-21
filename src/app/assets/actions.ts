'use server'
import {requireUser} from '@/lib/auth'
import {query,sql} from '@/lib/db'
import {saveImage} from '@/lib/storage'
export async function libraryImages(){
const u=await requireUser()
return query<{id:string,kind:string}>(sql`select id,kind from core.assets where user_id=${u.id} order by created_at desc`)
}
export async function uploadImage(url:string,kind:'avatar'|'wallpaper'){
const u=await requireUser()
if(kind!=='avatar'&&kind!=='wallpaper')throw Error('Unknown asset')
return saveImage(u.id,url,kind)
}