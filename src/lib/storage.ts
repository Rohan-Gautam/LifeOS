import {put,get} from '@vercel/blob'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {query,sql} from './db'
interface Storage{write:(id:string,b:Buffer)=>Promise<string>;read:(url:string)=>Promise<Uint8Array|ReadableStream|null>}
const blob:Storage={
async write(id,b){return (await put('lifeos/'+id+'.webp',b,{access:'private',contentType:'image/webp'})).url},
async read(url){return (await get(url,{access:'private'}))?.stream||null}}
const disk:Storage={
async write(id,b){await mkdir('.local/assets',{recursive:true});await writeFile('.local/assets/'+id,b,{flag:'wx'});return id},
async read(id){return /^[a-f0-9-]{36}$/.test(id)?new Uint8Array(await readFile('.local/assets/'+id)):null}}
const store=process.env.VERCEL||(!process.env.TEST_DB&&process.env.BLOB_READ_WRITE_TOKEN)?blob:disk
export async function saveImage(owner:string,url:string,kind:'avatar'|'wallpaper'){
if(url.length>820000||!url.startsWith('data:image/webp;base64,'))throw Error('Invalid image')
const id=crypto.randomUUID(),size=kind==='avatar'?384:1920
const {data,info}=await sharp(Buffer.from(url.split(',')[1],'base64'),{limitInputPixels:4000000}).resize(size,size,{fit:'inside',withoutEnlargement:true}).webp({quality:80}).toBuffer({resolveWithObject:true})
const location=await store.write(id,data)
await query(sql`insert into core.assets(id,user_id,kind,storage_url,mime,bytes,sha256,width,height,alt) values(${id},${owner},${kind},${location},'image/webp',${data.length},${createHash('sha256').update(data).digest('hex')},${info.width},${info.height},${kind})`)
return '/assets/'+id
}
export async function loadImage(owner:string,id:string){
const [a]=await query<{storage_url:string}>(sql`select storage_url from core.assets where user_id=${owner} and id=${id}`)
return a?store.read(a.storage_url):null
}