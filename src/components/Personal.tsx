'use client'
import {useRef,useState,useSyncExternalStore,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {Switch,Select} from './ui/Kit'
import {type Preferences,type Layout,defaultLayout} from '@/lib/preferences'
import {personalize} from '@/app/settings/actions'
import type {Data} from '@/lib/core'
import type {Action} from '@/app/actions'
import {Focus} from './Focus'
import {ArrowUp,ArrowDown,GripVertical} from 'lucide-react'
import {useRouter} from 'next/navigation'
function subscribe(change:()=>void){
const observer=new MutationObserver(change)
observer.observe(document.body,{childList:true,subtree:true})
return ()=>observer.disconnect()
}
export function Capsule({data,p,today,total,send,score,follow}:{data:Data,p:Preferences,today:string,total:number,send:(a:Action,b?:Action)=>void,score:number,follow:number}){
const host=useSyncExternalStore(subscribe,()=>document.getElementById("capsule"),()=>null),dialog=useRef<HTMLDialogElement>(null),router=useRouter()

if(!host)return null
const open=data.tasks.filter(t=>t.status!=='done'),top=open.filter(t=>t.top===today),left=data.habits.filter(h=>!data.logs.some(l=>l.habit_id===h.id&&l.day_key===today))
const counts=[[2,open.filter(t=>t.due&&t.due<=today).length],[3,left.length],[5,follow]]
return <>{p.badges&&counts.map(([i,n])=>{const el=document.getElementById('badge'+i);return n&&el?createPortal(<small className="count">{n}</small>,el,String(i)):null})}
{createPortal(<button className="capsule" aria-label="Day capsule" onClick={()=>dialog.current?.showModal()}><i style={{background:'conic-gradient(var(--success) '+score+'%,var(--tint) 0)'}}/>{top.length} priorities · {left.length} habits · {Math.max(0,50-total)} min left</button>,host)}
<dialog ref={dialog} className="glass"><div className="between"><h2>Left today</h2><button onClick={()=>dialog.current?.close()}>Close</button></div><div className="tiles">{top.map(t=><button key={t.id} onClick={()=>send({kind:'complete',id:t.id,done:true},{kind:'complete',id:t.id,done:false})}>{t.title}</button>)}{left.map(h=><button key={h.id} onClick={()=>send({kind:'log',id:h.id,level:'full'},{kind:'log',id:h.id,level:'clear'})}>{h.title}</button>)}
<button onClick={()=>{dialog.current?.close();router.push('/today#focus')}}>{Math.max(0,50-total)} minutes of focus</button></div></dialog></>
}
export function FocusMode({title,task,owner,total,save}:{title:string,task:string|null,owner:string,total:number,save:(a:Action)=>Promise<boolean>}){
const ref=useRef<HTMLDialogElement>(null)
return <><button onClick={()=>ref.current?.showModal()}>Focus mode</button><dialog ref={ref} className="glass immersive"><h1>{title}</h1><Focus embedded task={task} save={save} total={total} owner={owner}/><button onClick={()=>ref.current?.close()}>Leave focus</button></dialog></>
}
export function Customize({p}:{p:Preferences}){
const [draft,set]=useState<Layout>(p.layouts.find(l=>l.name===p.activeLayout)||defaultLayout),[status,say]=useState('')
function move(from:number,to:number){const blocks=[...draft.blocks];blocks.splice(to,0,...blocks.splice(from,1));set({...draft,blocks})}
async function persist(){
const layouts=[draft,...p.layouts.filter(l=>l.name!==draft.name)]
if(layouts.length>10||!draft.name.trim()){say('Name a layout or reuse one of your ten names.');return}
try{say(await personalize({layouts,activeLayout:draft.name})?'Layout active':'Check the layout name.')}catch{say('Could not save. Retry.')}
}
const guide=['Update your display name in Preferences.','Try a colour in Theme studio.','Add your first destination on Journey.','Choose a minimum version for a habit.','Review your public byline, then export a private backup.']
return <details className="glass"><summary>Make LifeOS yours</summary>
<h3>Walkthrough · {Math.min(p.tour+1,5)} / 5</h3><p>{guide[p.tour]||'All set. Revisit these steps whenever you like.'}</p>
<div className="row"><button onClick={()=>personalize({tour:(p.tour+1)%6})}>{p.tour===5?'Restart':'Next'}</button><button onClick={()=>personalize({tour:5})}>Skip tour</button></div>
<h3>Today layouts</h3>
<div className="row"><Select value={draft.name} onChange={e=>set(p.layouts.find(l=>l.name===e.target.value)||defaultLayout)}>{p.layouts.map(l=><option key={l.name}>{l.name}</option>)}</Select>
<label>Layout name<input value={draft.name} maxLength={32} onChange={e=>set({...draft,name:e.target.value})}/></label></div>
{draft.blocks.map((b,i)=><div key={b.name} draggable onDragStart={e=>e.dataTransfer.setData('text/plain',String(i))} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const n=Number(e.dataTransfer.getData('text/plain'));if(Number.isInteger(n)&&draft.blocks[n])move(n,i)}} className="row"><GripVertical/><b className="grow">{b.name}</b>
{(['show','wide'] as const).map(k=><label key={k}><Switch checked={b[k]} onCheckedChange={v=>set({...draft,blocks:draft.blocks.map(x=>x===b?{...x,[k]:v}:x)})}/>{k}</label>)}
<button disabled={!i} aria-label={'Raise '+b.name} onClick={()=>move(i,i-1)}><ArrowUp size={15}/></button><button disabled={i===draft.blocks.length-1} aria-label={'Lower '+b.name} onClick={()=>move(i,i+1)}><ArrowDown size={15}/></button></div>)}
<button className="primary" onClick={persist}>Save and activate</button><p role="status">{status}</p></details>
}
export function Blocks({p,children,data}:{p:Preferences,children:ReactNode[],data:Data}){
const layout=p.layouts.find(l=>l.name===p.activeLayout)||defaultLayout
const items=[...children,<section key="quote" className="glass"><h3>One thought</h3>What would make tomorrow easier?</section>,<section key="year" className="glass"><h3>Year pixels</h3><div className="pixels">{data.days.map(d=><i key={d.day_key} title={d.day_key} style={{background:'var(--accent)',opacity:d.mood/5}}/>)}</div>{!data.days.length&&'Close a day to start.'}</section>,<section key="balance" className="glass"><h3>Balance</h3>{data.goals.map(g=>{const steps=data.steps.filter(s=>s.goal_id===g.id);return <p key={g.id}>{g.title} <progress value={steps.filter(s=>s.done).length} max={steps.length||1}/></p>})}</section>]
return <div className="widgets">{layout.blocks.map(b=>{const item=items[defaultLayout.blocks.findIndex(x=>x.name===b.name)];return b.show&&item?<div className={b.wide?'wide':'half'} key={b.name}>{item}</div>:null})}</div>
}
export function Remaining({total,left,label,onClick}:{total:number,left:number,label:string,onClick:()=>void}){return <div className="remaining row"><span>{left} {label} left</span><progress className="grow" max={Math.max(1,total)} value={total-left}/><button onClick={onClick}>Next step →</button></div>}