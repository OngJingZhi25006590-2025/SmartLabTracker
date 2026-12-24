import { useState } from 'react'
import { fmt, type AppData } from './model'
import type { PlatformSnapshot } from './platform-types'
import StudentNav from './StudentNav'
import EnvironmentCard from './EnvironmentCard'

const button='min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold'
export default function CampusActivity({ mode, data, platform, onMap, onBook, onBookings, onRoom, onNavigate }: {
  mode:'timetable'|'environment';data:AppData;platform:PlatformSnapshot|null;onMap:()=>void;onBook:()=>void;onBookings:()=>void;onRoom:(id:string)=>void;onNavigate:(nodeId:string)=>void;
}){
  const [filter,setFilter]=useState('All rooms')
  const [sort,setSort]=useState('Room code')
  const list=Object.entries(data.inventory).flatMap(([floor,rooms])=>rooms.map(room=>({id:`${floor}-${String(room.n).padStart(2,'0')}`,room}))).filter(({room})=>filter==='All rooms'||room.kind===filter)
  if(sort==='Comfort first')list.sort((a,b)=>(platform?.readings[b.id]?.comfortScore??0)-(platform?.readings[a.id]?.comfortScore??0))
  if(sort==='Least occupied')list.sort((a,b)=>(platform?.readings[a.id]?.occupancy??0)/a.room.cap-(platform?.readings[b.id]?.occupancy??0)/b.room.cap)
  return <div className="flex min-h-full flex-col bg-[#f7f9fc]"><div className="flex-1 p-4 min-[900px]:p-7">
    <button className={button} onClick={onMap}>← Campus map</button><h1 className="mt-4 text-3xl font-extrabold">{mode==='timetable'?'My timetable':'Room environment'}</h1><p className="mt-2 text-sm leading-6 text-slate-600">{mode==='timetable'?'Your enrolled classes and their venues.':'Compare room comfort, occupancy, and lock status.'} <strong>Simulated data · {fmt(platform?.simulation.minute??780)}</strong></p>
    {!platform?<p role="status" className="mt-5">Loading campus data…</p>:mode==='timetable'?<div className="mt-5 space-y-3">{platform.classes.length?platform.classes.map(entry=><section key={entry.id} className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-blue-800">{entry.code} · {entry.roomId}</strong><span className={`rounded-full px-2 py-1 text-xs font-bold ${entry.cancelled?'bg-rose-50 text-rose-800':entry.id===platform.nextClass?.id?'bg-emerald-50 text-emerald-800':'bg-slate-100 text-slate-600'}`}>{entry.cancelled?'Cancelled':entry.id===platform.nextClass?.id?'Current / next class':entry.end<=platform.simulation.minute?'Finished':'Upcoming'}</span></div><h2 className="mt-2 text-lg font-extrabold">{entry.title}</h2><p className="mt-2 text-sm text-slate-600">{fmt(entry.start)}–{fmt(entry.end)} · {entry.lecturer}</p>{!entry.cancelled&&<button className={"mt-3 min-h-11 rounded-xl border border-blue-100 bg-blue-50 px-4 text-sm font-bold text-blue-800"} onClick={()=>onNavigate(entry.venueNodeId)}>Guide me to this class</button>}</section>):<p className="rounded-xl bg-white p-5 text-sm text-slate-600">No classes are assigned to this account. A faculty admin can assign your matric number to a class.</p>}</div>:<>
      <div className="mt-4 grid grid-cols-2 gap-3"><label className="text-sm font-bold">Room type<select className="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2" value={filter} onChange={e=>setFilter(e.target.value)}><option>All rooms</option><option value="Lab">Labs</option><option value="Discussion">Discussion rooms</option></select></label><label className="text-sm font-bold">Sort by<select className="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2" value={sort} onChange={e=>setSort(e.target.value)}>{['Room code','Comfort first','Least occupied'].map(value=><option key={value}>{value}</option>)}</select></label></div>
      <div className="mt-4 grid gap-4 min-[900px]:grid-cols-3">{list.map(({id,room})=><section key={id} className="rounded-2xl border border-slate-200 bg-white p-3"><h2 className="text-sm font-extrabold text-blue-800">{id} · {room.label}</h2><div className="mt-3"><EnvironmentCard sample={platform.readings[id]} compact/></div><div className="mt-3 grid grid-cols-2 gap-2"><button className={button} onClick={()=>onRoom(id)}>View room</button><button className={button} onClick={()=>onNavigate(`room:${id}`)}>Directions</button></div></section>)}</div>
    </>}
  </div><StudentNav active="explore" onExplore={onMap} onBook={onBook} onReservations={onBookings}/></div>
}
