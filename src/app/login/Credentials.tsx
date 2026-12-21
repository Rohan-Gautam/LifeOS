'use client'
import {useState,useEffect} from 'react'
import {useFormStatus} from 'react-dom'
import {Eye,EyeOff} from 'lucide-react'
import {Switch} from '@/components/ui/Kit'
function Submit({wait}:{wait:number}){const {pending}=useFormStatus();return <button disabled={pending||wait>0} className="primary">{pending?'Opening…':wait>0?'Retry in '+wait+'s':'Sign in'}</button>}
export default function Credentials({action,error,wait}:{action:(f:FormData)=>Promise<void>,error:boolean,wait:number}){
const [visible,reveal]=useState(false),[caps,warn]=useState(false),[remaining,tick]=useState(wait)
useEffect(()=>{if(remaining>0){const t=setTimeout(()=>tick(remaining-1),1000);return()=>clearTimeout(t)}},[remaining])
return <form action={action} className={error?'shake':''}><label>Username<input name="username" autoComplete="username" maxLength={100} required/></label>
<div className="secret"><label>Password<input name="password" type={visible?'text':'password'} autoComplete="current-password" maxLength={256} required onKeyUp={e=>warn(e.getModifierState('CapsLock'))}/></label><button type="button" aria-label={visible?'Hide characters':'Show characters'} onClick={()=>reveal(!visible)}>{visible?<EyeOff/>:<Eye/>}</button></div>
{caps&&<small>Caps Lock is on</small>}<label className="row"><Switch name="remember"/>Remember this device</label>{error&&<p role="alert">Unable to sign in. Check your details and try again shortly.</p>}<Submit wait={remaining}/></form>
}