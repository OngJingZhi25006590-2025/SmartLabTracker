import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from './api'
import { floors, floorName, pointString, bounds, toPoints, labelPosition, category, colors, type FloorId } from './campus'
import { buildGraph, routeInstruction } from './routing'
import type { AppData } from './model'
import type { RouteResult } from './platform-types'

const field='mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm'
const buttonBase='min-h-11 rounded-xl border border-slate-200 px-4 text-sm font-bold disabled:opacity-50'
const button=`${buttonBase} bg-white`
export default function RouteView({ data, origin, destination, accessible, index, onChange, onStep, onBack, onDestination }: {
  data:AppData;origin:string;destination:string;accessible:boolean;index:number;
  onChange:(from:string,to:string,accessible:boolean)=>void;onStep:(index:number)=>void;onBack:()=>void;onDestination:(nodeId:string)=>void;
}) {
  const graph=useMemo(()=>buildGraph(data.inventory),[data.inventory])
  const choices=graph.nodes.filter(node=>node.kind!=='corridor')
  const [route,setRoute]=useState<RouteResult|null>(null)
  const [error,setError]=useState('')
  const [loading,setLoading]=useState(false)
  const [viewFloor,setViewFloor]=useState('B1')
  useEffect(()=>{
    let active=true;setLoading(true);setError('')
    const query=new URLSearchParams({from:origin,to:destination,accessible:accessible?'1':'0'})
    void apiRequest<RouteResult>(`/route?${query}`).then(result=>{if(active){setRoute(result);setViewFloor(result.nodes[0].floor)}}).catch(problem=>{if(active){setRoute(null);setError(problem.message)}}).finally(()=>{if(active)setLoading(false)})
    return()=>{active=false}
  },[origin,destination,accessible])
  const step=route?Math.min(index,Math.max(0,route.edges.length-1)):0
  useEffect(()=>{if(route)setViewFloor(route.nodes[Math.min(index,route.nodes.length-1)].floor)},[route,index])
  const floor=floors[viewFloor as FloorId]
  const box=floor?bounds(toPoints(floor.outline)):[0,0,1000,1000]
  const segments:typeof choices[]=[]
  if(route) for(const node of route.nodes){if(node.floor===viewFloor){if(!segments.length||segments[segments.length-1].length===0)segments.push([]);segments[segments.length-1].push(node)}else if(segments.length&&segments[segments.length-1].length)segments.push([])}
  return <div className="app-page page-content">
    <button className={`${button} self-start`} onClick={onBack}>← Back to map</button><h1 className="page-title mt-4">Indoor directions</h1><p className="mt-2 text-sm leading-6 text-slate-600">Choose your starting point. Routes use a simulated corridor graph, including stairs, lifts, and bridges.</p>
    <div className="mt-4 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 min-[900px]:grid-cols-2">
      <label className="text-sm font-bold">Start point<select className={field} value={origin} onChange={event=>onChange(event.target.value,destination,accessible)}>{choices.map(node=><option key={node.id} value={node.id}>{node.floor} · {node.label}</option>)}</select></label>
      <label className="text-sm font-bold">Destination<select className={field} value={destination} onChange={event=>onChange(origin,event.target.value,accessible)}>{choices.map(node=><option key={node.id} value={node.id}>{node.floor} · {node.label}</option>)}</select></label>
      <label className="flex min-h-11 items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={accessible} onChange={event=>onChange(origin,destination,event.target.checked)}/>Avoid stairs · use lifts where available</label>
    </div>
    {loading&&<p role="status" className="mt-4">Calculating the shortest route…</p>}
    {error&&<p role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{error} Try another start point or change the stairs preference.</p>}
    {route&&!loading&&<>
      <div className="mt-4 flex flex-wrap gap-2 text-sm font-bold"><span className="rounded-full bg-blue-50 px-3 py-2 text-blue-800">≈ {route.meters} m · {Math.max(1,Math.ceil(route.seconds/60))} min</span><span className="rounded-full bg-slate-100 px-3 py-2 text-slate-600">Simulated route</span></div>
      <div className="page-grid mt-5"><section className="rounded-2xl border border-slate-200 bg-white p-4">
        <label className="text-sm font-bold">View route floor<select className={field} value={viewFloor} onChange={event=>setViewFloor(event.target.value)}>{[...new Set(route.nodes.map(n=>n.floor))].map(id=><option key={id} value={id}>{floorName(id as FloorId)}</option>)}</select></label>
        {floor&&<svg role="img" aria-label={`Route diagram for ${floorName(viewFloor as FloorId)}`} viewBox={`${box[0]-30} ${box[1]-30} ${box[2]-box[0]+60} ${box[3]-box[1]+60}`} className="mt-3 h-[340px] w-full rounded-xl bg-blue-50">
          <polygon points={pointString(floor.outline)} fill="white" stroke="#94a3b8" strokeWidth="2"/>
          {floor.places.map(([name,shape,code],i)=>{const [left,top,right,bottom]=bounds(toPoints(shape));const [fill,ink]=colors[category(name)];const [labelX,labelY]=labelPosition(shape);return <g key={i}><title>{name}</title><polygon points={pointString(shape)} fill={fill} stroke={ink} strokeWidth="1"/>{(code||/^(stairs|lift|foyer|lobby|toilet|office)$/i.test(name))&&<text x={labelX} y={name==='Foyer'&&viewFloor==='A3'?950:labelY} dominantBaseline="central" textAnchor="middle" fill={ink} fontSize={Math.min(36,(right-left-8)/((code??name).length*.85),(bottom-top)*.6)} fontWeight="800">{code??name}</text>}</g>})}
          {segments.filter(s=>s.length).map((segment,i)=><polyline key={i} points={segment.map(node=>`${node.x},${node.y}`).join(' ')} fill="none" stroke="#2563eb" strokeWidth="5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round"/>)}
          {route.nodes.filter(node=>node.floor===viewFloor).map((node,i)=><circle key={`${node.id}-${i}`} cx={node.x} cy={node.y} r="9" fill={node.id===route.nodes[Math.min(index,route.nodes.length-1)].id?'#10b981':'#2563eb'} stroke="white" strokeWidth="2"><title>{node.label}</title></circle>)}
        </svg>}
        <p className="mt-2 text-xs leading-5 text-slate-500">Illustrative floor coordinates and walking estimates. Confirm campus signage; this is not live indoor positioning.</p>
      </section><section className="rounded-2xl border border-slate-200 bg-white p-4"><h2 className="text-lg font-extrabold">Route steps</h2>
        {route.edges.length?<><p className="mt-2 text-sm text-blue-800">Step {step+1} of {route.edges.length}</p><ol className="mt-3 max-h-[340px] space-y-2 overflow-auto">{route.edges.map((edge,i)=><li key={i}><button aria-current={step===i?'step':undefined} className={`w-full rounded-xl p-3 text-left text-sm ${step===i?'bg-blue-50 font-bold text-blue-900':'bg-slate-50 text-slate-600'}`} onClick={()=>onStep(i)}><span className="mr-2 font-extrabold">{i+1}.</span>{routeInstruction(edge,route.nodes[i+1],route.nodes[i],route.nodes[i-1])}<span className="mt-1 block text-xs font-normal">{route.nodes[i].floor} → {route.nodes[i+1].floor}</span></button></li>)}</ol><div className="mt-4 grid grid-cols-2 gap-2"><button disabled={step===0} className={button} onClick={()=>onStep(step-1)}>Previous</button><button className={`${buttonBase} bg-blue-600 text-white`} onClick={()=>step<route.edges.length-1?onStep(step+1):onDestination(destination)}>{step<route.edges.length-1?'Next step':'View destination'}</button></div></>:<p className="mt-3 text-sm text-emerald-700">You selected the same start and destination.</p>}
        <button className={`${button} mt-3 w-full`} onClick={()=>onDestination(destination)}>Show destination details</button>
      </section></div>
    </>}
  </div>
}
