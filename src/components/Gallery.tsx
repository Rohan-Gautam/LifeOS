'use client'
import {useState} from 'react'
import {Star} from 'lucide-react'
import {collections} from '@/lib/collections'
import {presets,applyTheme,type ThemeConfig} from '@/lib/theme'
import {Select} from './ui/Kit'
export default function Gallery({theme,change}:{theme:ThemeConfig,change:(t:ThemeConfig)=>void}){
const [query,set]=useState(''),[group,filter]=useState('All collections')
const filtered=presets.filter(t=>t.name.toLowerCase().includes(query.toLowerCase())&&(group==='All collections'||(group==='Favourites'?theme.favourites.includes(t.name):collections.find(c=>c.name===group)?.themes.some(([n])=>n===t.name))))
function pick(t:ThemeConfig){change({...t,favourites:theme.favourites})}
return <><label>Find a theme<input type="search" placeholder="Search 44 themes" value={query} onChange={e=>set(e.target.value)}/></label>
<div className="row"><Select value={group} onChange={e=>filter(e.target.value)}>{['All collections','Favourites',...collections.map(c=>c.name)].map(c=><option key={c}>{c}</option>)}</Select>
<button disabled={!filtered.length} onClick={()=>pick(filtered[Math.floor(Math.random()*filtered.length)])}>Surprise me</button></div>
<div className="gallery">{filtered.map(t=>{
const fav=theme.favourites.includes(t.name)
return <div key={t.name} className="sample"><button onMouseEnter={()=>applyTheme(t)} onMouseLeave={()=>applyTheme(theme)} onClick={()=>pick(t)}><span style={{background:'linear-gradient(115deg,'+t.background.stops.concat(t.colors.accent).join(',')+')'}}/>{t.name}</button>
<button aria-label={'Favourite '+t.name} aria-pressed={fav} onClick={()=>change({...theme,favourites:fav?theme.favourites.filter(n=>n!==t.name):[...theme.favourites,t.name]})}><Star size={16} fill={fav?'currentColor':'none'}/></button></div>})}</div>
{!filtered.length&&<p>No matches. Try another collection.</p>}
<details><summary>Schedule by local time</summary>
{theme.schedule.map((slot,i)=><div className="row" key={i}><label>Hour<input type="number" min={0} max={23} value={slot.hour} onChange={e=>{const n=Number(e.target.value);if(n>=0&&n<24&&Number.isInteger(n))change({...theme,schedule:theme.schedule.map((s,j)=>j===i?{...s,hour:n}:s)})}}/></label><Select value={slot.name} onChange={e=>change({...theme,schedule:theme.schedule.map((s,j)=>j===i?{...s,name:e.target.value}:s)})}>{presets.filter(p=>!p.schedule.length).map(p=><option key={p.name}>{p.name}</option>)}</Select><button onClick={()=>change({...theme,schedule:theme.schedule.filter((_,j)=>j!==i)})}>Remove</button></div>)}
<button disabled={theme.schedule.length>=12} onClick={()=>change({...theme,schedule:[...theme.schedule,{name:'Low-Blue Night',hour:22}]})}>Add time</button></details></>}