import {put} from '@vercel/blob'
import {backup,drain} from '../src/lib/operations'
async function run(){
if(process.argv[2]==='webhooks')return drain()
if(process.argv[2]!=='backup'||!process.env.BLOB_READ_WRITE_TOKEN)throw Error()
const data=await backup()
await put('backups/'+Date.now()+'.json',data,{access:'private',contentType:'application/json'})
}
run().catch(()=>{console.error('Maintenance failed. Check configuration and service availability.');process.exitCode=1})