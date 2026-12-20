import type {ThemeConfig} from '@/lib/theme'
export function Scene({scene,phase}:{scene:ThemeConfig['background']['scene'],phase:number}){
const {variant,showStars,showClouds}=scene
const sky=['var(--third)','var(--info)','var(--second)','var(--base)'][phase]
return <svg className="scene" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMid slice" aria-hidden>
<defs><linearGradient id="sky" x2="0" y2="1"><stop stopColor="var(--base)"/><stop offset=".54" stopColor={sky}/><stop offset="1" stopColor="var(--warning)"/></linearGradient><radialGradient id="sun"><stop stopColor="var(--warning)"/><stop offset="1" stopColor="var(--warning)" stopOpacity="0"/></radialGradient><linearGradient id="lake" x2="0" y2="1"><stop stopColor={sky}/><stop offset="1" stopColor="var(--base)"/></linearGradient></defs>
<path fill="url(#sky)" d="M0 0H1200V340H0Z"/>
{showStars&&phase>=2&&Array.from({length:100},(_,i)=><circle key={i} cx={i*197%1200} cy={i*i*19%170} r={i%3*.6+.35} fill="var(--ink)" opacity=".65"/>)}
<g transform={'translate(806 '+[152,84,136,87][phase]+')'}><circle r="145" fill="url(#sun)"/><circle r="45" fill={phase===3?'var(--ink)':'var(--warning)'}/></g>
{showClouds&&<g className="drift" opacity=".27" fill="var(--ink)"><path d="M500 99q55 0 75-16t65 0q50-5 70 16zM870 65q48 0 63-11t55 0l44 11z"/></g>}
{variant!=='minimal'&&<>
<path fill="var(--accent)" opacity=".68" d="M0 195L220 80 400 152 575 118 751 205 897 159 968 179 1096 94 1200 155V340H0Z"/>
<path fill="var(--base)" opacity=".66" d="M0 195L300 149 455 185 563 151 726 201 818 220 1010 170 1150 141 1200 164V340H0Z"/>
{variant==='city'&&Array.from({length:40},(_,i)=><rect key={i} x={i*32} y={110+i*53%100} width="30" height="140" fill="var(--tint)"/>)}
<path fill="url(#lake)" d="M0 222H1200V340H0Z"/>
{Array.from({length:28},(_,i)=><rect key={i} x={751+(i*43%94)} y={224+i*4} width={15+i*7%52} height="1.5" fill="var(--warning)" opacity=".58"/>)}
<path fill="var(--tint)" opacity=".85" d="M0 170Q451 158 747 269L543 300 880 340H0ZM1200 186L895 262 1004 272 868 300 1200 337Z"/>
{variant!=='ocean'&&Array.from({length:50},(_,i)=>{const x=i<25?i*26:970+(i-25)*10;return <path key={i} transform={'translate('+x+' '+(i<25?205+i*2:266-(i-25)*2)+') scale('+((i*23%13+3)/(variant==='forest'?8:14))+')'} d="M0 -75L-14 -39H-7L-21 -14H-12L-26 6H26L12 -14H21L7 -39H14Z" fill="var(--tint)"/>})}</>}
</svg>}
