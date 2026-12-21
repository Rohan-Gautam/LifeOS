import {query,sql} from './db'
export async function landingCopy(){
const [copy]=await query<{author:string,bio:string,link:string,published:boolean,reviewed:boolean}>(sql`select author,bio,link,published,reviewed from core.landing where id='home'`)
return copy
}