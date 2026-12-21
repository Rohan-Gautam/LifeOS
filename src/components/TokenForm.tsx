'use client'
import {useActionState,useState} from 'react'
import {issue} from '@/app/(planner)/settings/agent/actions'
import {scopes} from '@/lib/contract'
import {Checkbox} from './ui/Kit'
export default function TokenForm(){
const [value,action,busy]=useActionState(issue,''),[visible,show]=useState(true)
return <form action={action} onSubmit={()=>show(true)}><label>Token name<input name="name" maxLength={80} required autoComplete="off"/></label>
<div className="tiles">{scopes.map(s=><label key={s}><Checkbox aria-label={s} name="scope" value={s}/>{s}</label>)}</div>
<button disabled={busy} className="primary">Create token</button>{visible&&value&&<div className="tile"><p>{value.startsWith('life_')?'Copy once and store securely. Expires in 30 days.':value}</p>{value.startsWith('life_')&&<><input aria-label="New token" type="password" readOnly value={value}/><button type="button" onClick={()=>navigator.clipboard.writeText(value)}>Copy</button><button type="button" onClick={()=>show(false)}>Hide</button></>}</div>}</form>
}