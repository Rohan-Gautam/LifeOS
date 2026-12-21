import {currentUser} from '@/lib/auth'
import {loadImage} from '@/lib/storage'
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
const u=await currentUser()
const file=u&&await loadImage(u.id,(await params).id)
if(!file)return new Response(null,{status:404})
return new Response(file as BodyInit,{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store'}})
}