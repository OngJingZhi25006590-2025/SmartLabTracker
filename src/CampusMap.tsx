import { useRef, useState } from 'react'

type Point = [number, number]
type Shape = Point[] | [number, number, number, number]
type Place = [name: string, shape: Shape, code?: string]
type Floor = { outline: Shape; places: Place[] }
type FloorId = 'A1' | 'A2' | 'A3' | 'B1' | 'B2' | 'B3'

const source = 'https://fsktm-floorplan.netlify.app/'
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
const button = 'inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-bold text-slate-800 hover:border-blue-400 hover:bg-blue-50'

export default function CampusMap({ initialFloor, selectedPlace, selectPlace, openBookingDemo, openReservations, signOut }: {
  initialFloor: string; selectedPlace?: number; selectPlace: (place: number | undefined, floor: FloorId) => void;
  openBookingDemo: (floor: FloorId) => void; openReservations: (floor: FloorId) => void; signOut: () => void;
}) {
  const floor = floorIds.find(id => id === initialFloor) ?? 'B2'
  const [query, setQuery] = useState('')
  const selected = selectedPlace ?? null
  const [zoom, setZoom] = useState(false)
  const mapTitle = useRef<HTMLHeadingElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const data = floors[floor]
  const needle = query.trim().toLowerCase()
  const matches = (place: Place) => `${place[0]} ${place[2] ?? ''}`.toLowerCase().includes(needle)
  const results = (needle ? floorIds : [floor]).flatMap(id => floors[id].places.flatMap((place, index) => matches(place) ? [{ id, index, place }] : []))
  const current = selected === null ? undefined : data.places[selected]
  const [x, y, right, bottom] = bounds(toPoints(data.outline))
  const bridge = bridges[floor]
  function switchFloor(id: FloorId) { selectPlace(undefined, id); setZoom(false); setQuery('') }
  return <div className="min-h-full bg-[#eef3fa] text-[#0f172a]">
    <header className="border-b border-slate-200 bg-white"><div className="flex items-center justify-between gap-2 px-4 py-3">
      <span className="text-sm font-extrabold tracking-wide text-blue-800">FSKTM · Student View</span><button className={button} onClick={signOut}>Sign Out</button>
    </div></header>
    <div className="px-4 py-4">
      <h1 className="text-3xl font-extrabold tracking-[-.045em]">Full FSKTM Map</h1>
      <p className="mt-1 text-sm leading-6 text-slate-600">Choose a floor and tap a room to see its details.</p>
      <nav aria-label="Campus floors" className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-white p-1">
        {floorIds.map(id => <button key={id} aria-current={floor === id ? 'page' : undefined} onClick={() => switchFloor(id)} className={`min-h-11 rounded-lg px-2 text-sm font-extrabold ${floor === id ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-blue-50'}`}>Block {id[0]} · L{id[1]}</button>)}
      </nav>
      <div className="mt-3 grid min-w-0 gap-4">
        <section aria-labelledby="campus-floor-title" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between gap-2"><h2 ref={mapTitle} id="campus-floor-title" tabIndex={-1} className="text-lg font-extrabold">{floorName(floor)}</h2><button className={button} onClick={() => setZoom(!zoom)}>{zoom ? 'Fit map' : 'Zoom in'}</button></div>
          <div key={`${floor}-${zoom}`} className="mt-3 h-[260px] overflow-auto rounded-xl border border-blue-100 bg-[#edf3fb] bg-[radial-gradient(#a6bdd7_0.8px,transparent_0.8px)] bg-size-[12px_12px]" tabIndex={0} aria-label={zoom ? 'Zoomed floor diagram, scroll to pan' : 'Floor diagram'}>
            <svg role="group" aria-label={`Room layout for ${floorName(floor)}`} viewBox={`${x-30} ${y-30} ${right-x+60} ${bottom-y+60}`} className={zoom ? 'block h-auto w-[165%] max-w-none' : 'block h-full w-full'}>
              <polygon points={pointString(data.outline)} fill="white" stroke="#577597" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
              {data.places.map(([name, shape, code], index) => {
                const [left, top, far, low] = bounds(toPoints(shape))
                const [fill, ink] = colors[category(name)]
                const active = selected === index
                return <g key={index} role="button" tabIndex={0} aria-label={`${name}${code ? ` (${code})` : ''}`} aria-pressed={active} className="cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700" onClick={() => selectPlace(index, floor)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectPlace(index, floor) } }}>
                  <polygon points={pointString(shape)} fill={active ? '#bfdbfe' : fill} stroke={active ? '#1d4ed8' : ink} strokeWidth={active ? 2 : 0.75} vectorEffect="non-scaling-stroke"/>
                  {(code || /^(stairs|lift|foyer|lobby|toilet|office)$/i.test(name)) && <text x={(left+far)/2} y={name === 'Foyer' && floor === 'A3' ? 950 : (top+low)/2} dominantBaseline="central" textAnchor="middle" fill={active ? '#1e3a8a' : ink} className="pointer-events-none" fontSize={Math.min(29, (far-left) / ((code ?? name).length * 0.62))} fontWeight="800">{code ?? name}</text>}
                </g>
              })}
            </svg>
          </div>
          {current && <div className="my-3 rounded-xl border border-slate-200 p-3"><p className="text-sm leading-6 text-slate-600">Explore sample availability and booking on this floor. The booking demo uses a separate schematic and fictional rooms.</p><button className={`${button} mt-2 w-full`} onClick={() => openBookingDemo(floor)}>Open Booking Demo · {floor}</button></div>}
          <div aria-live="polite" className="my-3 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-sm text-blue-900">
            {current ? <><strong>{current[0]}{current[2] ? ` · ${current[2]}` : ''}</strong><p>{floorName(floor)} · {category(current[0])}</p></> : 'Tap a room or search the directory.'}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">{Object.entries(colors).map(([title, [fill, ink]]) => <span key={title} className="flex items-center gap-1.5 text-sm font-semibold text-slate-700"><span className="size-2.5 rounded-sm border" style={{ background: fill, borderColor: ink }}/>{title}</span>)}</div>
          {bridge && <div className="mt-3"><button className={button} onClick={() => { switchFloor(bridge); mapTitle.current?.focus() }}>Cross bridge to {floorName(bridge)} →</button></div>}
        </section>
        <section aria-labelledby="campus-directory-title" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 id="campus-directory-title" className="text-lg font-extrabold">Room Directory</h2>
          <label className="mt-3 block text-sm font-bold">Search all floors<input ref={search} type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="e.g. CCNA, Surau, MM7" className="mt-1.5 block min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"/></label>
          <p className="mt-3 mb-1 text-sm font-semibold text-slate-600">{results.length} {results.length === 1 ? 'place' : 'places'} {needle ? 'found' : 'on this floor'}</p>
          {results.length ? <ul className="max-h-[390px] overflow-auto divide-y divide-slate-100">{results.map(({id,index,place}) => <li key={`${id}-${index}`}>
            <button aria-pressed={floor === id && selected === index} onClick={() => { selectPlace(index, id); setZoom(false); mapTitle.current?.focus() }} className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-sm ${floor === id && selected === index ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-50'}`}>
              <span className="py-1.5 font-bold">{place[0]}{needle && <span className="block font-medium text-slate-600">{floorName(id)}</span>}</span>
              {place[2] && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-extrabold text-slate-700">{place[2]}</span>}
            </button>
          </li>)}</ul> : <p className="mt-2 text-sm text-slate-700">No rooms match this search.</p>}
        </section>
      </div>
      <p className="mt-4 text-sm text-slate-600">Map geometry and room labels from the linked <a className="font-bold text-blue-800 underline" href={source} target="_blank" rel="noopener noreferrer">FSKTM 3D Faculty Floor Plan</a>.</p>
    </div>
    <nav aria-label="Student actions" className="sticky bottom-0 z-10 grid grid-cols-3 gap-1 border-t border-slate-200 bg-white px-2 py-1">
      <button className={button} onClick={() => search.current?.focus()}>Find a room</button>
      <button className={button} onClick={() => openBookingDemo(floor)}>Booking Demo</button>
      <button className={button} onClick={() => openReservations(floor)}>My Reservations</button>
    </nav>
  </div>
}
