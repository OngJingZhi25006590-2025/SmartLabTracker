import { useRef, useState } from 'react'
import StudentNav from './StudentNav'
import EnvironmentCard from './EnvironmentCard'
import { placeNodeId, roomForPlace } from './routing'
import { fmt } from './model'
import type { LocationNode, PlatformSnapshot } from './platform-types'

import { floors, floorIds, floorName, bridges, toPoints, pointString, bounds, colors, category, type FloorId, type Place } from './campus'
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50'
const roomTypes = ['All places', 'Discussion rooms', 'Labs', 'Restrooms', 'Offices', 'Water'] as const
const typeLabel = { Lab: 'Lab', Teaching: 'Teaching space', Amenities: 'Facility', Circulation: 'Access & circulation', Other: 'Campus space' }
function SmallIcon({ name, size = 18 }: { name: 'search' | 'close' | 'pin' | 'arrow'; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
    {name === 'search' ? <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></> : name === 'close' ? <path d="m6 6 12 12M18 6 6 18"/> : name === 'arrow' ? <path d="M4 12h16m-6-6 6 6-6 6"/> : <><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>}
  </svg>
}

export default function CampusMap({ initialFloor, selectedPlace, selectPlace, openBookingDemo, openReservations, signOut, platform, locations, origin, onOrigin, onNavigate, onNextClass, onTimetable, onEnvironment, onBookRoom }: {
  initialFloor: string; selectedPlace?: number; selectPlace: (place: number | undefined, floor: FloorId) => void;
  openBookingDemo: (floor: FloorId) => void; openReservations: (floor: FloorId) => void; signOut: () => void;
  platform: PlatformSnapshot|null; locations:LocationNode[]; origin:string; onOrigin:(id:string)=>void;onNavigate:(id:string)=>void;
  onNextClass:()=>void;onTimetable:()=>void;onEnvironment:()=>void;onBookRoom:(roomId:string)=>void;
}) {
  const floor = floorIds.find(id => id === initialFloor) ?? 'B2'
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<(typeof roomTypes)[number]>('All places')
  const [zoom, setZoom] = useState(false)
  const [overlay,setOverlay]=useState('Locations')
  const mapTitle = useRef<HTMLHeadingElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const selected = selectedPlace ?? null
  const data = floors[floor]
  const needle = query.trim().toLowerCase()
  const matchesType = (place: Place) => kind === 'All places'
    || (kind === 'Labs' && category(place[0]) === 'Lab')
    || (kind === 'Discussion rooms' && /discussion|meeting|seminar|lounge|cube/i.test(place[0]))
    || (kind === 'Restrooms' && /toilet|restroom/i.test(place[0]))
    || (kind === 'Offices' && /office|lecturer/i.test(place[0]))
    || (kind === 'Water' && /water/i.test(place[0]))
  const matches = (place: Place) => matchesType(place) && `${place[0]} ${place[2] ?? ''}`.toLowerCase().includes(needle)
  const results = (needle ? floorIds : [floor]).flatMap(id => floors[id].places.flatMap((place, index) => matches(place) ? [{ id, index, place }] : []))
  const current = selected === null ? undefined : data.places[selected]
  const selectedRoomId=selected===null?undefined:roomForPlace(floor,selected)
  const currentSample=selectedRoomId?platform?.readings[selectedRoomId]:undefined
  const [x, y, right, bottom] = bounds(toPoints(data.outline))
  const overlayLegend: [string,string][] = overlay==='Locations'?Object.entries(colors).map(([title,[fill]])=>[typeLabel[title as keyof typeof typeLabel],fill]):overlay==='Comfort'?[['Comfortable','#d1fae5'],['Fair','#fef3c7'],['Uncomfortable','#ffe4e6'],['No fresh data','#e2e8f0']]:overlay==='Occupancy'?[['Available','#d1fae5'],['Semi-Occupied','#fef3c7'],['Full','#ffe4e6'],['No fresh data','#e2e8f0']]:[['Unlocked','#d1fae5'],['Locked / no data','#e2e8f0'],['Maintenance','#ede9fe']]
  const bridge = bridges[floor]
  function switchFloor(id: FloorId) { selectPlace(undefined, id); setZoom(false); setQuery('') }
  function showMap() {
    mapTitle.current?.focus({ preventScroll: true })
    mapTitle.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  function choosePlace(index: number, id: FloorId) {
    selectPlace(index, id); setZoom(false)
    requestAnimationFrame(showMap)
  }
  function clearFilters() { setQuery(''); setKind('All places'); search.current?.focus() }
  const mapSection = <section key="floor-map" aria-labelledby="campus-floor-title" className="min-[900px]:order-first min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_8px_#0f172a03]">
          <div className="grid grid-cols-[0.9fr_1.3fr] gap-3">
            <div><p className="mb-1.5 text-xs font-bold text-slate-500">BLOCK</p><div role="group" aria-label="Choose a block" className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">{['A', 'B'].map(block => <button key={block} aria-label={`Block ${block}`} aria-pressed={floor[0] === block} onClick={() => switchFloor(`${block}${floor[1]}` as FloorId)} className={`min-h-11 rounded-lg text-sm font-extrabold ${floor[0] === block ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-blue-700'}`}>{block}</button>)}</div></div>
            <div><p className="mb-1.5 text-xs font-bold text-slate-500">LEVEL</p><div role="group" aria-label="Choose a level" className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">{['1', '2', '3'].map(level => <button key={level} aria-label={`Level ${level}`} aria-pressed={floor[1] === level} onClick={() => switchFloor(`${floor[0]}${level}` as FloorId)} className={`min-h-11 rounded-lg text-sm font-extrabold ${floor[1] === level ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-blue-700'}`}>{level}</button>)}</div></div>
          </div>
          <div className="mt-4 flex items-center justify-between gap-2"><h2 ref={mapTitle} id="campus-floor-title" tabIndex={-1} className="scroll-mt-4 text-lg font-extrabold">{floorName(floor)}</h2><button className={button} aria-pressed={zoom} onClick={() => setZoom(!zoom)}>{zoom ? 'Reset zoom' : 'Zoom in'}</button></div>
          <p className="mt-1 text-xs leading-5 text-slate-500">Tap a room on the map to see its details.{zoom && ' Scroll to move around.'}</p>
          <div role="group" aria-label="Map overlay" className="mt-3 flex flex-wrap gap-1">{['Locations','Comfort','Occupancy','Locks'].map(value=><button key={value} aria-pressed={overlay===value} className={`min-h-10 rounded-lg px-3 text-xs font-bold ${overlay===value?'bg-blue-600 text-white':'bg-slate-100 text-slate-600'}`} onClick={()=>setOverlay(value)}>{value}</button>)}</div>
          <div key={`${floor}-${zoom}`} className="mt-3 h-[300px] overflow-auto rounded-xl border border-blue-100 bg-[#edf3fb] bg-[radial-gradient(#b6c7da_0.8px,transparent_0.8px)] bg-size-[12px_12px] min-[900px]:h-[410px]" tabIndex={0} aria-label={zoom ? 'Zoomed floor diagram, scroll to pan' : 'Floor diagram'}>
            <svg role="group" aria-label={`Room layout for ${floorName(floor)}`} viewBox={`${x-30} ${y-30} ${right-x+60} ${bottom-y+60}`} className={zoom ? 'block h-auto w-[165%] max-w-none' : 'block h-full w-full'}>
              <polygon points={pointString(data.outline)} fill="white" stroke="#577597" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
              {data.places.map(([name, shape, code], index) => {
                const [left, top, far, low] = bounds(toPoints(shape))
                const [baseFill, ink] = colors[category(name)]
                const sensor=platform?.readings[roomForPlace(floor,index)??'']
                const fill=overlay==='Locations'?baseFill:!sensor||sensor.stale?'#e2e8f0':overlay==='Comfort'?(sensor.comfortScore>=80?'#d1fae5':sensor.comfortScore>=55?'#fef3c7':'#ffe4e6'):overlay==='Occupancy'?(sensor.occupancyLabel==='Full'?'#ffe4e6':sensor.occupancyLabel==='Semi-Occupied'?'#fef3c7':'#d1fae5'):(sensor.lockStatus==='Unlocked'?'#d1fae5':sensor.lockStatus==='Maintenance'?'#ede9fe':'#e2e8f0')
                const active = selected === index
                return <g key={index} role="button" tabIndex={0} aria-label={`${name}${code ? ` (${code})` : ''}`} aria-pressed={active} className="cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700" onClick={() => selectPlace(index, floor)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectPlace(index, floor) } }}>
                  <polygon points={pointString(shape)} fill={active ? '#bfdbfe' : fill} stroke={active ? '#1d4ed8' : ink} strokeWidth={active ? 2.5 : 0.75} vectorEffect="non-scaling-stroke"/>
                  {(code || /^(stairs|lift|foyer|lobby|toilet|office)$/i.test(name)) && <text x={(left+far)/2} y={name === 'Foyer' && floor === 'A3' ? 950 : (top+low)/2} dominantBaseline="central" textAnchor="middle" fill={active ? '#1e3a8a' : ink} className="pointer-events-none" fontSize={Math.min(42, (far-left) / ((code ?? name).length * 0.62))} fontWeight="800">{code ?? name}</text>}
                </g>
              })}
            </svg>
          </div>
          <div aria-live="polite" className="mt-3">
            {current ? <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4"><div className="flex items-start justify-between gap-2"><div><p className="text-xs font-extrabold tracking-wide text-blue-700">SELECTED PLACE</p><h3 className="mt-1 text-lg font-extrabold leading-tight">{current[0]}</h3><p className="mt-1 text-sm text-slate-600">{current[2] ? `${current[2]} · ` : ''}{floorName(floor)} · {typeLabel[category(current[0])]}</p></div><button className="grid size-10 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-white" aria-label="Clear selection" onClick={() => selectPlace(undefined, floor)}><SmallIcon name="close"/></button></div><div className="mt-3 grid grid-cols-2 gap-2"><button className={button} onClick={()=>onNavigate(placeNodeId(floor,selected!))}>Directions</button><button className={button} onClick={()=>onOrigin(placeNodeId(floor,selected!))}>Use as start</button></div>{selectedRoomId&&platform?.rules[selectedRoomId]?.bookable?<button className="mt-3 min-h-12 w-full rounded-xl bg-blue-600 px-3 text-sm font-bold text-white" onClick={()=>onBookRoom(selectedRoomId)}>Book this space</button>:<button className={`${button} mt-3 w-full`} onClick={()=>openBookingDemo(floor)}>Browse bookable spaces</button>}{currentSample&&<div className="mt-3"><EnvironmentCard sample={currentSample} compact/></div>}<p className="mt-2 text-xs leading-5 text-slate-500">Booking availability, sensors, and locks are simulated.</p></div> : <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-blue-600"><SmallIcon name="pin"/></span><p><strong className="block text-slate-800">Choose a room</strong>Use the map or the room list.</p></div>}
          </div>
          <details className="mt-3 rounded-xl border border-slate-100 px-3"><summary className="flex min-h-11 items-center text-xs font-bold text-slate-600">{overlay} colours</summary><div className="flex flex-wrap gap-x-4 gap-y-2 pb-3">{overlayLegend.map(([title,fill]) => <span key={title} className="flex items-center gap-1.5 text-xs font-semibold text-slate-600"><span className="size-2.5 rounded-sm border border-slate-300" style={{background:fill}}/>{title}</span>)}</div></details>
          {bridge && <button className={`${button} mt-3 w-full`} onClick={() => { switchFloor(bridge); requestAnimationFrame(showMap) }}>Go to {floorName(bridge)} <SmallIcon name="arrow" size={16}/></button>}
        </section>
  const directorySection = <section key="room-directory" aria-labelledby="campus-directory-title" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_8px_#0f172a03]">
          <div className="flex items-center justify-between gap-2"><h2 id="campus-directory-title" className="text-lg font-extrabold">{needle ? 'Search results' : 'Places on this floor'}</h2><span aria-live="polite" className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">{results.length} found</span></div>
          <div role="group" aria-label="Filter places" className="mt-3 flex flex-wrap gap-1.5">{roomTypes.map(type => <button key={type} aria-pressed={kind === type} onClick={() => setKind(type)} className={`min-h-10 rounded-full border px-3 text-xs font-bold ${kind === type ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50'}`}>{type}</button>)}</div>
          <p className="mt-3 text-xs text-slate-500">{needle ? 'Across all blocks and levels' : floorName(floor)}</p>
          {results.length ? <ul className="mt-2 max-h-[540px] divide-y divide-slate-100 overflow-auto">{results.map(({id,index,place}) => <li key={`${id}-${index}`}>
            <button aria-label={`Show ${place[0]}${place[2] ? ` (${place[2]})` : ''} on map, ${floorName(id)}`} aria-pressed={floor === id && selected === index} onClick={() => choosePlace(index, id)} className={`flex min-h-18 w-full items-center gap-3 rounded-xl px-2 py-3 text-left ${floor === id && selected === index ? 'bg-blue-50 text-blue-900' : 'text-slate-800 hover:bg-slate-50'}`}>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{background:colors[category(place[0])][0],color:colors[category(place[0])][1]}}><SmallIcon name="pin"/></span>
              <span className="min-w-0 flex-1"><strong className="block break-words text-sm leading-5">{place[0]}</strong><span className="mt-1 block text-xs text-slate-500">{place[2] ? `${place[2]} · ` : ''}{needle ? floorName(id) : typeLabel[category(place[0])]}</span></span><span className="shrink-0 text-slate-400"><SmallIcon name="arrow" size={16}/></span>
            </button>
          </li>)}</ul> : <div role="status" className="my-4 rounded-xl bg-slate-50 px-4 py-6 text-center"><span className="mx-auto grid size-11 place-items-center rounded-xl bg-white text-slate-400"><SmallIcon name="search" size={23}/></span><h3 className="mt-3 text-sm font-bold">No matching places</h3><p className="mt-1 text-sm leading-6 text-slate-500">Try another room name or code, or clear your filters.</p><button className={`${button} mt-3`} onClick={clearFilters}>Clear filters</button></div>}
        </section>
  return <div className="flex min-h-full flex-col bg-[#f7f9fc] text-[#0f172a]">
    <header className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-5 py-3">
      <span className="flex items-center gap-2 text-sm font-extrabold tracking-wide text-blue-800"><span className="grid size-8 place-items-center rounded-xl bg-blue-50"><SmallIcon name="pin"/></span>FSKTM Campus</span>
      <button className={button} onClick={signOut}>Sign Out</button>
    </header>
    <div className="flex-1 px-4 py-5 min-[900px]:px-7 min-[900px]:py-6">
      <div className="grid items-end gap-4 min-[900px]:grid-cols-2 min-[900px]:gap-8">
        <div><p className="text-xs font-extrabold tracking-[.12em] text-blue-700">YOUR FACULTY, AT A GLANCE</p><h1 className="mt-1 text-[30px] font-extrabold tracking-[-.045em]">Explore FSKTM</h1><p className="mt-1 text-sm leading-6 text-slate-600">Find a room, explore a floor, or book a space.</p></div>
        <div><label htmlFor="campus-search" className="text-sm font-bold text-slate-700">Search rooms and facilities</label>
          <div className="mt-2 flex min-h-13 items-center gap-2 rounded-2xl border border-slate-300 bg-white pl-4 shadow-sm focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
            <span className="text-slate-400"><SmallIcon name="search" size={20}/></span><input id="campus-search" ref={search} type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Room name or code, e.g. CCNA" className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"/>
            {query ? <button className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-50" aria-label="Clear search" onClick={() => { setQuery(''); search.current?.focus() }}><SmallIcon name="close"/></button> : <span className="w-3"/>}
          </div><p className="mt-1.5 text-xs text-slate-500">Searches across all six floors.</p>
        </div>
      </div>
      <section aria-label="Next class guidance" className={`mt-4 rounded-2xl border border-blue-200 bg-blue-50 p-4 ${needle?'hidden':''}`}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-extrabold text-blue-900">{platform?.nextClass?'Your next class':'Plan your campus visit'}</h2><span className="rounded-full bg-white px-2 py-1 text-[11px] font-bold text-blue-700">Simulated · {fmt(platform?.simulation.minute??780)}</span></div>{platform?.nextClass?<><p className="mt-2 font-extrabold">{platform.nextClass.code} · {platform.nextClass.title}</p><p className="mt-1 text-sm text-slate-600">{fmt(platform.nextClass.start)} · {platform.nextClass.roomId} · {platform.nextClass.lecturer}</p><button className="mt-3 min-h-12 w-full rounded-xl bg-blue-600 px-3 text-sm font-bold text-white" onClick={onNextClass}>Guide me to next class</button></>:<p className="mt-2 text-sm text-slate-600">No upcoming classes are assigned at this simulation time.</p>}<div className="mt-3 grid grid-cols-2 gap-2"><button className={button} onClick={onTimetable}>My timetable</button><button className={button} onClick={onEnvironment}>Room environment</button></div><label className="mt-3 block text-xs font-bold text-slate-600">Start point<select className="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2 text-sm font-medium" value={origin} onChange={event=>onOrigin(event.target.value)}>{locations.filter(node=>node.kind!=='corridor').map(node=><option key={node.id} value={node.id}>{node.floor} · {node.label}</option>)}</select></label></section>
      <div className="mt-5 grid min-w-0 items-start gap-4 min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] min-[900px]:gap-5">
        {needle ? <>{directorySection}{mapSection}</> : <>{mapSection}{directorySection}</>}

      </div>
    </div>
    <StudentNav active="explore" onExplore={showMap} onBook={() => openBookingDemo(floor)} onReservations={() => openReservations(floor)}/>
  </div>
}
