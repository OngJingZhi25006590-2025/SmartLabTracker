import { useRef, useState } from 'react'
import StudentNav from './StudentNav'

type Point = [number, number]
type Shape = Point[] | [number, number, number, number]
type Place = [name: string, shape: Shape, code?: string]
type Floor = { outline: Shape; places: Place[] }
type FloorId = 'A1' | 'A2' | 'A3' | 'B1' | 'B2' | 'B3'

const arc = (radius: number, start: number, end: number, segments = 14): Point[] =>
  Array.from({ length: segments + 1 }, (_, i) => {
    const angle = (start + (end - start) * i / segments) * Math.PI / 180
    return [400 + radius * Math.cos(angle), 300 + radius * Math.sin(angle)]
  })
const wedge = (from: number, to: number) => [...arc(245, from, to, 6), ...arc(300, to, from, 6)]

// Geometry and room names from the linked public FSKTM Faculty Floor Plan.
const floors: Record<FloorId, Floor> = {
  A1: { outline: [80,268,805,1010], places: [
    ['Office',[80,268,300,560]], ['Office',[300,268,577,440]], ['Office',[577,268,805,560]],
    ['Lobby',[300,445,577,738]], ['Exit to Block B',[80,560,300,605]], ['Bilik Kuliah 1',[80,605,300,855],'BK1'],
    ['The Cube',[577,605,805,855]], ['Exit',[577,560,805,605]], ['Stairs',[330,742,550,862]],
    ["Ladies' Toilet",[80,862,185,1010]], ["Men's Toilet",[185,880,300,1010]], ['Main Entrance',[330,875,550,1005]],
  ] },
  A2: { outline: [[80,262],[805,262],[805,490],[880,490],[880,625],[805,625],[805,1010],[80,1010],[80,690],[63,690],[63,600],[80,600]], places: [
    ['CCNA Lab',[85,262,305,515],'CCNA'], ['Makmal Mikro 2',[350,262,452,500],'MM2'], ['Makmal Lanjutan',[455,262,557,500],'ML'],
    ['Makmal Mikro 1',[600,262,805,510],'MM1'], ['Bridge Landing',[90,550,305,600]], ['Postgraduate Lounge',[105,605,305,870]],
    ['Stairs',[63,600,105,690]], ['Stairs',[805,490,880,625]], ['Void',[357,587,548,733]], ['Stairs',[410,780,500,878]],
    ['Foyer',[355,880,550,1005]], ["Ladies' Toilet",[85,872,185,930]], ['Surau (Ladies)',[85,930,235,1010]],
    ['Computer Technology Research Lab',[595,605,805,1010],'CTRL'],
  ] },
  A3: { outline: [90,262,830,1010], places: [
    ["Lecturer's Room",[90,262,830,400]], ["Lecturer's Room",[90,400,230,880]], ["Lecturer's Room",[665,400,830,490]],
    ['Seminar Room 2',[665,490,780,690],'BS2'], ["Lecturer's Room",[780,490,830,690]], ["Lecturer's Room",[665,690,830,880]],
    ['Foyer',[235,405,660,1005]], ['Void',[370,565,550,715]], ['Stairs',[415,790,500,880]], ['Seminar Room 1',[500,790,580,880],'BS1'],
    ["Men's Toilet",[95,885,190,940]], ['Surau (Men)',[95,940,250,1010]], ['Bilik Kuliah 2',[640,885,805,1010],'BK2'],
  ] },
  B1: { outline: [[200,145],[415,145],[415,130],[790,130],[790,145],[1000,145],[1000,290],[980,290],[980,335],[1000,335],[1000,565],[845,565],[845,590],[322,590],...arc(300,105,195,20),[110,222],[200,222]], places: [
    ['Makmal Mikro 4',[305,210,355,292],'MM4'], ['Makmal Mikro 3',[358,210,410,292],'MM3'], ['Stairs',[415,130,470,185]],
    ['Entrance from KK8 Bus Stop',[470,130,520,185]], ['Makmal Mikro 5',[520,145,652,215],'MM5'], ["Men's Toilet",[520,215,652,292]],
    ["Ladies' Toilet",[485,320,640,378]], ['Bilik Teknikal',[485,378,640,432]], ['Lecturer Rooms',[780,145,1000,218]],
    ['Makmal Mikro 6',[780,218,1000,292],'MM6'], ['Exit to Block A',[880,292,1000,335]], ['Lecturer Rooms',[845,335,1000,450]],
    ['Meeting Room',[845,450,1000,565],'MR'], ['Landscape Courtyard',[[652,215],[810,215],[810,515],[690,515],[690,290],[652,290]]],
    ['Pondok',[715,445,785,495]], ['Side Entrance',[415,454,470,565]], ['Exit',[415,565,470,590]], ['Stairs',[540,470,610,545]], ['Lift',[475,480,535,540]],
    ['Dewan Kuliah 2',[[150,210],[302,210],[302,454],...arc(245,141,198)],'DK2'], ['Landscape',[415,395,470,454]],
    ['Dewan Kuliah 1',[[415,454],...arc(245,141,105,10),[337,590],[415,590]],'DK1'],
    ['Bilik Tutorial 5',wedge(195,177),'BT5'], ['Bilik Tutorial 4',wedge(177,159),'BT4'], ['Bilik Tutorial 3',wedge(159,141),'BT3'],
    ['Bilik Tutorial 2',wedge(141,123),'BT2'], ['Bilik Tutorial 1',wedge(123,105),'BT1'], ['Main Entrance',[650,505,840,588]],
  ] },
  B2: { outline: [70,140,940,735], places: [
    ["Lecturer's Room",[70,140,170,455]], ['Bilik Seminar 3',[70,490,170,590],'BS3'], ["Lecturer's Room",[70,590,170,735]],
    ['Toilet',[355,255,425,340]], ['Student Lounge',[355,385,590,535]], ['Stairs',[300,155,410,225]],
    ['Stairs',[300,580,410,650]], ['Stairs',[800,555,858,622]], ['Lift',[195,665,258,735]],
    ['Makmal Mikro 7',[450,140,940,240],'MM7'], ['Makmal Mikro 8',[780,240,940,535],'MM8'],
  ] },
  B3: { outline: [70,140,885,720], places: [
    ['Toilet',[430,205,510,305]], ['Stroustrup Lab 2',[430,305,510,450],'SL2'], ['Stroustrup Lab 1',[430,450,650,550],'SL1'],
    ['Bridge to Block A',[670,425,880,468]], ['Stairs',[172,205,288,275]], ['Stairs',[310,650,422,715]],
    ['Stairs',[738,470,880,532]], ['Lift',[170,660,282,715]],
  ] },
}
const floorIds = Object.keys(floors) as FloorId[]
const floorName = (id: FloorId) => `Block ${id[0]} · Level ${id[1]}`
const bridges: Partial<Record<FloorId, FloorId>> = { A1: 'B1', B1: 'A1', A2: 'B3', B3: 'A2' }
const toPoints = (shape: Shape): Point[] => {
  if (typeof shape[0] !== 'number') return shape as Point[]
  const [x, y, right, bottom] = shape as [number, number, number, number]
  return [[x,y],[right,y],[right,bottom],[x,bottom]]
}
const pointString = (shape: Shape) => toPoints(shape).map(([x,y]) => `${x},${y}`).join(' ')
const bounds = (points: Point[]) => {
  const xs = points.map(p => p[0]), ys = points.map(p => p[1])
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}
const colors = {
  Lab: ['#d8e8ff', '#315f9f'], Teaching: ['#e8e2fb', '#66529c'],
  Amenities: ['#d8f1e8', '#317661'], Circulation: ['#f2f6fb', '#5f7893'], Other: ['#f9eed7', '#856021'],
}
function category(name: string): keyof typeof colors {
  if (/makmal|lab\b/.test(name.toLowerCase())) return 'Lab'
  if (/kuliah|tutorial|seminar|meeting/i.test(name)) return 'Teaching'
  if (/toilet|surau|landscape|pondok/i.test(name)) return 'Amenities'
  if (/foyer|lobby|exit|entrance|stairs|lift|bridge|void/i.test(name)) return 'Circulation'
  return 'Other'
}
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50'
const roomTypes = ['All places', 'Labs', 'Classrooms', 'Facilities'] as const
const typeLabel = { Lab: 'Lab', Teaching: 'Teaching space', Amenities: 'Facility', Circulation: 'Access & circulation', Other: 'Campus space' }
function SmallIcon({ name, size = 18 }: { name: 'search' | 'close' | 'pin' | 'arrow'; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
    {name === 'search' ? <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></> : name === 'close' ? <path d="m6 6 12 12M18 6 6 18"/> : name === 'arrow' ? <path d="M4 12h16m-6-6 6 6-6 6"/> : <><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>}
  </svg>
}

export default function CampusMap({ initialFloor, selectedPlace, selectPlace, openBookingDemo, openReservations, signOut }: {
  initialFloor: string; selectedPlace?: number; selectPlace: (place: number | undefined, floor: FloorId) => void;
  openBookingDemo: (floor: FloorId) => void; openReservations: (floor: FloorId) => void; signOut: () => void;
}) {
  const floor = floorIds.find(id => id === initialFloor) ?? 'B2'
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<(typeof roomTypes)[number]>('All places')
  const [zoom, setZoom] = useState(false)
  const mapTitle = useRef<HTMLHeadingElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const selected = selectedPlace ?? null
  const data = floors[floor]
  const needle = query.trim().toLowerCase()
  const matchesType = (place: Place) => kind === 'All places'
    || (kind === 'Labs' && category(place[0]) === 'Lab')
    || (kind === 'Classrooms' && category(place[0]) === 'Teaching')
    || (kind === 'Facilities' && ['Amenities', 'Circulation'].includes(category(place[0])))
  const matches = (place: Place) => matchesType(place) && `${place[0]} ${place[2] ?? ''}`.toLowerCase().includes(needle)
  const results = (needle ? floorIds : [floor]).flatMap(id => floors[id].places.flatMap((place, index) => matches(place) ? [{ id, index, place }] : []))
  const current = selected === null ? undefined : data.places[selected]
  const [x, y, right, bottom] = bounds(toPoints(data.outline))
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
          <div key={`${floor}-${zoom}`} className="mt-3 h-[300px] overflow-auto rounded-xl border border-blue-100 bg-[#edf3fb] bg-[radial-gradient(#b6c7da_0.8px,transparent_0.8px)] bg-size-[12px_12px] min-[900px]:h-[410px]" tabIndex={0} aria-label={zoom ? 'Zoomed floor diagram, scroll to pan' : 'Floor diagram'}>
            <svg role="group" aria-label={`Room layout for ${floorName(floor)}`} viewBox={`${x-30} ${y-30} ${right-x+60} ${bottom-y+60}`} className={zoom ? 'block h-auto w-[165%] max-w-none' : 'block h-full w-full'}>
              <polygon points={pointString(data.outline)} fill="white" stroke="#577597" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
              {data.places.map(([name, shape, code], index) => {
                const [left, top, far, low] = bounds(toPoints(shape))
                const [fill, ink] = colors[category(name)]
                const active = selected === index
                return <g key={index} role="button" tabIndex={0} aria-label={`${name}${code ? ` (${code})` : ''}`} aria-pressed={active} className="cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700" onClick={() => selectPlace(index, floor)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectPlace(index, floor) } }}>
                  <polygon points={pointString(shape)} fill={active ? '#bfdbfe' : fill} stroke={active ? '#1d4ed8' : ink} strokeWidth={active ? 2.5 : 0.75} vectorEffect="non-scaling-stroke"/>
                  {(code || /^(stairs|lift|foyer|lobby|toilet|office)$/i.test(name)) && <text x={(left+far)/2} y={name === 'Foyer' && floor === 'A3' ? 950 : (top+low)/2} dominantBaseline="central" textAnchor="middle" fill={active ? '#1e3a8a' : ink} className="pointer-events-none" fontSize={Math.min(42, (far-left) / ((code ?? name).length * 0.62))} fontWeight="800">{code ?? name}</text>}
                </g>
              })}
            </svg>
          </div>
          <div aria-live="polite" className="mt-3">
            {current ? <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4"><div className="flex items-start justify-between gap-2"><div><p className="text-xs font-extrabold tracking-wide text-blue-700">SELECTED PLACE</p><h3 className="mt-1 text-lg font-extrabold leading-tight">{current[0]}</h3><p className="mt-1 text-sm text-slate-600">{current[2] ? `${current[2]} · ` : ''}{floorName(floor)} · {typeLabel[category(current[0])]}</p></div><button className="grid size-10 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-white" aria-label="Clear selection" onClick={() => selectPlace(undefined, floor)}><SmallIcon name="close"/></button></div><button onClick={() => openBookingDemo(floor)} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700">Browse bookable spaces <SmallIcon name="arrow" size={17}/></button><p className="mt-2 text-xs leading-5 text-slate-500">Browse sample availability on this floor.</p></div> : <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-blue-600"><SmallIcon name="pin"/></span><p><strong className="block text-slate-800">Choose a room</strong>Use the map or the room list.</p></div>}
          </div>
          <details className="mt-3 rounded-xl border border-slate-100 px-3"><summary className="flex min-h-11 items-center text-xs font-bold text-slate-600">Map colours</summary><div className="flex flex-wrap gap-x-4 gap-y-2 pb-3">{Object.entries(colors).map(([title, [fill, ink]]) => <span key={title} className="flex items-center gap-1.5 text-xs font-semibold text-slate-600"><span className="size-2.5 rounded-sm border" style={{ background: fill, borderColor: ink }}/>{typeLabel[title as keyof typeof typeLabel]}</span>)}</div></details>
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
      <div className="mt-5 grid min-w-0 items-start gap-4 min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] min-[900px]:gap-5">
        {needle ? <>{directorySection}{mapSection}</> : <>{mapSection}{directorySection}</>}

      </div>
    </div>
    <StudentNav active="explore" onExplore={showMap} onBook={() => openBookingDemo(floor)} onReservations={() => openReservations(floor)}/>
  </div>
}
