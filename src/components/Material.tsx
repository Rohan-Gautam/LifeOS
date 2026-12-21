'use client'
import {useEffect} from 'react'
import {usePathname} from 'next/navigation'
export default function Material(){
const path=usePathname()
useEffect(()=>{
const root=document.documentElement
let raf=0
function sync(){
const css=getComputedStyle(root),mode=css.getPropertyValue('--quality').trim()
root.dataset.light=css.getPropertyValue('--lighting').trim()
root.dataset.lite=String(mode==='Lite'||(mode==='Auto'&&navigator.hardwareConcurrency<=4))
if(css.getPropertyValue('--lighting').trim()==='Clock')root.style.setProperty('--clock-angle',15*new Date().getHours()+'deg')
const cap=innerWidth<740?6:12
document.querySelectorAll<HTMLElement>('.glass').forEach((el,i)=>el.dataset.flat=String(i>=cap))
}
function move(e:PointerEvent){
cancelAnimationFrame(raf)
raf=requestAnimationFrame(()=>{
if(root.dataset.motion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
const target=(e.target as HTMLElement).closest<HTMLElement>('.glass')
if(!target)return
const rect=target.getBoundingClientRect()
target.style.setProperty('--sheen-x',(e.clientX-rect.left-rect.width/2)+'px')
if(getComputedStyle(root).getPropertyValue('--lighting').trim()==='Pointer')target.style.setProperty('--pointer-angle',Math.round(e.clientX/innerWidth*180)+'deg')
})
}
sync()
const observer=new MutationObserver(sync)
observer.observe(document.head,{childList:true,subtree:true});observer.observe(document.body,{subtree:true,childList:true})
const timer=setInterval(sync,60000)
window.addEventListener('pointermove',move)
return()=>{observer.disconnect();clearInterval(timer);cancelAnimationFrame(raf);window.removeEventListener('pointermove',move)}
},[path])
return null
}