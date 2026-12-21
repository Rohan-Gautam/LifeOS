import {handle} from '@/lib/api'
async function dispatch(req:Request,{params}:{params:Promise<{path:string[]}>}){return handle(req,(await params).path)}
export {dispatch as GET,dispatch as POST,dispatch as PATCH,dispatch as DELETE}