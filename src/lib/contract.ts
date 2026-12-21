import {z} from 'zod'
const text=z.string().trim().min(1).max(20000),name=text.max(240),date=z.iso.date(),stamp=z.iso.datetime({offset:true}),tags=z.array(name).max(40)
export const types=['fact','preference','episode','reflection','instruction','decision','summary'] as const
export const sensitivity=['normal','private','secret'] as const
export const sources=['user_stated','observed','inferred','imported','system'] as const
export const memory=z.strictObject({content_md:text,type:z.enum(types),summary:text.optional(),source:z.enum(sources).default('inferred'),source_ref:name.optional(),occurred_at:stamp.optional(),valid_from:stamp.optional(),valid_to:stamp.optional(),importance:z.number().int().min(1).max(10).optional(),confidence:z.number().min(0).max(1).optional(),sensitivity:z.enum(sensitivity).default('normal'),tags:tags.optional()})
const title={title:name},note=text.optional()
export const resources={
memories:['mem.memories','memory',memory],
entities:['mem.entities','memory',z.strictObject({name,kind:z.enum(['person','org','project','place','topic','device','goal','habit']),aliases:tags.optional()})],
relations:['mem.relations','memory',z.strictObject({src:name,dst:name,type:name,strength:z.number().min(0).max(1).optional()})],
timeline:['mem.timeline','timeline',null],
conversations:['mem.conversations','conversation',z.strictObject({channel:z.enum(['web','voice','chat','cli','system']),summary:note,model_used:name.optional()})],
messages:['mem.messages','conversation',z.strictObject({conversation_id:name,role:z.enum(['user','assistant','system','tool']),content:text,model:name.optional(),tokens:z.number().int().nonnegative().optional()})],
tasks:['public.tasks','tasks',z.strictObject({...title,notes:note,priority:z.number().int().min(1).max(3).optional(),due_at:stamp.optional(),estimate_min:z.number().int().positive().optional(),status:z.enum(['inbox','done']).optional()})],
habits:['public.habits','habits',z.strictObject({...title,minimum_version_text:note,cue_text:note})],
goals:['public.goals','goals',z.strictObject({...title,why:note,target_date:date.optional()})],
digests:['mem.daily_digests','memory',z.strictObject({day_key:date,summary_md:text})],
'pending-actions':['agent.pending_actions','agent',z.strictObject({action:name,details:z.record(z.string(),z.string().max(2000)).optional()})],
notifications:['agent.notifications','agent',z.strictObject({channel:z.enum(['push','email','whatsapp']),content:text,scheduled_for:stamp,dedupe_key:name})],
checkins:['agent.checkins','agent',z.strictObject({day_key:date,questions:z.array(name).length(3),answers:z.array(text).length(3)})],
documents:['mem.documents','documents',z.strictObject({...title,kind:z.enum(['html','md','pdf']),summary:note,tags:tags.optional()})],
calendar:['cal.events','calendar',null]
} as const
export type Resource=keyof typeof resources
export const editable=new Set(['memories','tasks','habits','goals','entities','relations','documents','digests'])
export const scopes=[...new Set(Object.values(resources).flatMap(([,scope,shape])=>[scope+':read',...(shape?[scope+':write']:[])]).concat(['agent:run','memory:private']))]
export const approval=z.strictObject({status:z.enum(['approved','rejected'])})
export function openapi(){
const paths:Record<string,unknown>={}
for(const [key,[,scope,shape]] of Object.entries(resources)){
 const base='/'+key
 function method(verb:string){
 const read=verb==='get'||verb==='list',params=verb==='list'?['cursor','limit','q','on_this_day','source','type','sensitivity'].map(name=>({name,in:'query',schema:{type:'string'}})):verb==='post'?[]:[{name:'id',in:'path',required:true,schema:{type:'string'}}]
 const input=verb==='patch'?(key==='pending-actions'?approval:shape?.partial()):shape
 return {operationId:verb+key.replaceAll('-','_'),description:'Required scope '+(key==='pending-actions'&&verb==='patch'?'agent:run':scope+(read?':read':':write')),parameters:[...params,...(read?[]:[{name:'Idempotency-Key',in:'header',required:true,schema:{type:'string'}}]),...(['patch','delete'].includes(verb)?[{name:'If-Match',in:'header',required:true,schema:{type:'string'}}]:[])],...(!read&&verb!=='delete'&&input?{requestBody:{required:true,content:{'application/json':{schema:z.toJSONSchema(input,{io:'input'})}}}}:{}),responses:{'200':{description:'Owner-scoped result',content:{'application/json':{schema:{type:'object',properties:{data:verb==='list'?{type:'array',items:{$ref:'#/components/schemas/'+key}}:{$ref:'#/components/schemas/'+key},next:{type:['string','null']}}}}}},default:{description:'Request failed'}}}
 }
 paths[base]={get:method('list'),...(shape?{post:method('post')}:{})}
 paths[base+'/{id}']={get:method('get'),...(editable.has(key)||key==='pending-actions'?{patch:method('patch')}:{ }),...(key==='memories'?{delete:method('delete')}:{})}
}
const schemas=Object.fromEntries(Object.entries(resources).map(([k,[,,s]])=>[k,{type:'object',properties:{id:{type:'string'},version:{type:'integer'},...(s?z.toJSONSchema(s).properties:{})}}]))
return {openapi:'3.1.0',info:{title:'LifeOS',version:'1.0.0'},servers:[{url:'/api/v1'}],security:[{bearer:[]}],components:{securitySchemes:{bearer:{type:'http',scheme:'bearer'}},schemas},paths}
}