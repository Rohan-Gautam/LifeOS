'use client'
import {useState} from 'react'
const cards=[['Today','Pick three things','Outline an idea','Go outside','Make dinner'],['Journey','A path into the mountains','Choose a trail','Plan a route','Reach the summit'],['Habits','A quiet daily rhythm','Read a page','Stretch','Write a line'],['Finance','A little closer each month','Travel fund','Emergency reserve','New studio'],['Theme Studio','Find your light','Dusk Violet','Misty Forest','Twilight Peach'],['Memory','A preview of future recall','A note from last spring','A decision worth keeping','A question for Alice']]
export default function Tour(){
const [i,set]=useState(0)
return <section className="glass" id="tour"><h2>Inside LifeOS</h2><div className="row">{cards.map(([n],j)=><button key={n} aria-pressed={i===j} onClick={()=>set(j)}>{n}</button>)}</div><div className="columns" key={i}><div className="tourArt" style={{backgroundImage:'url(/art/scene'+[0,2,5,8,6,12][i]+'.webp)'}}/><div><h3>{cards[i][1]}</h3>{cards[i].slice(2).map((s,j)=><p className="tile" key={s}>{s} {i===3?<progress value={75-j*20} max={100}/>:j===0?'✓':''}</p>)}</div></div></section>
}