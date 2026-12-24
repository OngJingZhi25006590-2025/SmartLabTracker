import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import CampusMap from './CampusMap'

const icons: Record<string, ReactNode> = {
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></>,
  eye: <><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  back: <path d="m14 6-6 6 6 6"/>,
  chevron: <path d="m7 10 5 5 5-5"/>,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/></>,
  user: <><circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></>,
  nav: <path d="m3 10 18-7-7 18-3-8-8-3Z"/>,
  temp: <><path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0Z"/><path d="M12 11v6"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  pin: <><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  locate: <><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/></>,
  straight: <path d="M12 20V4m-6 6 6-6 6 6"/>,
  stairs: <path d="M3 20h6v-6h6V8h6M16 4h5v5"/>,
  left: <path d="M19 20v-6a4 4 0 0 0-4-4H5m5-5-5 5 5 5"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  shield: <><path d="m12 3 8 3v5c0 5-4 8-8 10-4-2-8-5-8-10V6l8-3Z"/><path d="m8 12 3 3 5-5"/></>,
  spark: <path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/>,
}
function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">{icons[name]}</svg>
}

const blue = 'bg-[#2563EB] text-white hover:bg-blue-700'
const primary = `flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold ${blue}`
const secondary = 'flex min-h-12 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 text-sm font-bold text-blue-800 hover:bg-blue-100'
const iconButton = 'grid size-11 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-blue-50'
const statuses = {
  available: { label: 'Available', dot: '#10B981', fill: '#DDF7ED', line: '#77C8AB', text: '#115E49' },
  warm: { label: 'Warm', dot: '#F59E0B', fill: '#FFF1D5', line: '#E7BD73', text: '#854D0E' },
  occupied: { label: 'Occupied', dot: '#EF4444', fill: '#FDE5E7', line: '#E7A0A6', text: '#9F2637' },
  locked: { label: 'Locked', dot: '#64748B', fill: '#E9EEF5', line: '#AAB9CC', text: '#475569' },
} as const
type Status = keyof typeof statuses
type Room = { n: number; kind: 'Lab' | 'Discussion'; label: string; status: Status; temp: number; people: number; cap: number; x: number; y: number; w: number; h: number }
const rooms: Room[] = [
  { n: 1, kind: 'Lab', label: 'Computing Lab', status: 'available', temp: 23, people: 8, cap: 28, x: 23, y: 46, w: 88, h: 65 },
  { n: 2, kind: 'Lab', label: 'Systems Lab', status: 'warm', temp: 26.8, people: 22, cap: 24, x: 114, y: 46, w: 92, h: 65 },
  { n: 3, kind: 'Lab', label: 'Network Lab', status: 'occupied', temp: 24, people: 24, cap: 24, x: 209, y: 46, w: 110, h: 65 },
  { n: 4, kind: 'Discussion', label: 'Discussion Room', status: 'available', temp: 22.5, people: 3, cap: 12, x: 23, y: 145, w: 88, h: 73 },
  { n: 5, kind: 'Discussion', label: 'Project Room', status: 'available', temp: 23.2, people: 2, cap: 10, x: 114, y: 145, w: 72, h: 73 },
  { n: 6, kind: 'Lab', label: 'Research Lab', status: 'locked', temp: 24, people: 0, cap: 16, x: 256, y: 145, w: 63, h: 73 },
]
type Screen = 'login' | 'map' | 'route' | 'booking' | 'admin' | 'my-bookings' | 'campus-map'
type Reservation = { key: string; id: string; start: number; end: number; owner: string; cancelled?: boolean }
const student = 'Demo student'
const demoTime = 780
const floorIds = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3']
const codeFor = (floorId: string, room: Room) => `${floorId}-${String(room.n).padStart(2, '0')}`
const courseSource = 'https://fsktm.um.edu.my/fsktm/doc/undergraduate/UGKit/UGKitS2425.pdf'
// Course codes and titles are from the UM FSKTM 2024/2025 kit. Room assignments and times are fictional.
const timetable = [
  { id: 'B2-04', code: 'WIX1001', title: 'Computing Mathematics I', start: 540, end: 630 },
  { id: 'B2-04', code: 'WIA1002', title: 'Data Structure', start: 720, end: 780 },
  { id: 'B2-04', code: 'WIA2005', title: 'Algorithm Design and Analysis', start: 840, end: 930 },
  { id: 'B2-04', code: 'WIA1005', title: 'Network Technology Foundation', start: 990, end: 1050 },
  { id: 'B2-01', code: 'WIX1002', title: 'Fundamentals of Programming', start: 600, end: 720 },
  { id: 'A1-05', code: 'WIA2001', title: 'Database', start: 870, end: 930 },
]
const sampleReservations: Reservation[] = [
  { key: 'demo-1', id: 'B2-05', start: 900, end: 960, owner: student },
  { key: 'demo-2', id: 'B2-04', start: 660, end: 690, owner: 'Demo study group' },
  { key: 'demo-3', id: 'A1-04', start: 810, end: 870, owner: 'Demo project team' },
]
const filters = ['All', 'Labs', 'Discussion', 'Cool AC']
const roomMatches = (filter: string, room: Room) => filter === 'All'
  || (filter === 'Labs' && room.kind === 'Lab')
  || (filter === 'Discussion' && room.kind === 'Discussion')
  || (filter === 'Cool AC' && room.temp >= 21 && room.temp <= 24 && room.status !== 'locked')
const routeSteps = [{ icon: 'straight', title: 'Walk 25m straight', detail: 'From Main Foyer, follow the corridor' }, { icon: 'stairs', title: 'Stairs to Level 2', detail: 'Take the central staircase' }, { icon: 'left', title: 'Turn left', detail: 'Your room is along the corridor' }]
const fmt = (m: number) => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'AM' : 'PM'}`

function StatusBar() {
  return <div aria-hidden="true" className="flex h-10 shrink-0 items-center justify-between px-7 pt-1 text-[15px] font-bold">
    <span>9:41</span><svg width="65" height="15" viewBox="0 0 65 15" fill="currentColor"><rect x="1" y="9" width="3" height="5" rx="1"/><rect x="6" y="7" width="3" height="7" rx="1"/><rect x="11" y="4" width="3" height="10" rx="1"/><rect x="16" y="1" width="3" height="13" rx="1"/><path d="M24 5a11 11 0 0 1 15 0l-2 2a8 8 0 0 0-11 0Zm3 3a7 7 0 0 1 9 0l-2 2a4 4 0 0 0-5 0Zm3 3a2 2 0 0 1 3 0l-1.5 2Z"/><rect x="44" y="3" width="18" height="10" rx="2" fill="none" stroke="currentColor"/><rect x="46" y="5" width="14" height="6" rx="1"/><path d="M64 6v4"/></svg>
  </div>
}
function Brand({ small = false }: { small?: boolean }) {
  return <span className={`${small ? 'size-10 rounded-xl' : 'size-15 rounded-[18px]'} inline-grid shrink-0 place-items-center bg-[#2563EB] text-white shadow-[0_5px_13px_#2563eb36]`}><Icon name="layers" size={small ? 23 : 32}/></span>
}
function Login({ enter }: { enter: (role: string) => void }) {
  const [show, setShow] = useState(false)
  const [demo, setDemo] = useState(false)
  function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); enter('Student') }
  return <div className="relative flex min-h-full flex-col bg-white">
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[362px] overflow-hidden bg-linear-to-b from-[#edf4ff] via-[#f5f8ff] to-white">
      <svg className="absolute -right-[28px] top-1 text-blue-200/65" width="238" height="236" viewBox="0 0 238 236" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="m163-12 98 57-98 57-98-57 98-57Zm0 30 98 57-98 57-98-57 98-57Zm0 30 98 57-98 57-98-57 98-57Zm0 30 98 57-98 57-98-57 98-57Zm0 30 98 57-98 57-98-57 98-57ZM65 45v120m98-120v177m98-177v120M114 17v176m98-176v176"/>
        <path d="m114 73 49-28 49 28-49 29Z" fill="#dbeafe" opacity=".55"/>
      </svg>
    </div>
    <div className="relative"><StatusBar/></div>
    <div className="relative px-7 pt-8">
      <Brand/>
      <p className="mt-5 text-sm font-extrabold tracking-[.15em] text-blue-700">FSKTM</p>
      <h1 className="mt-2 text-[37px] leading-[1.06] font-extrabold tracking-[-.055em]">Smart Lab &<br/>Space Tracker</h1>
      <p className="mt-4 max-w-[294px] text-[15px] leading-6 text-slate-600">Find, navigate and book spaces across your faculty, all in one place.</p>
    </div>
    <form onSubmit={submit} className="relative mt-6 space-y-3 px-7">
      <label className="block text-sm font-bold">Matric No. / Siswamail
        <span className="mt-2 flex min-h-[52px] items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 text-slate-600"><Icon name="mail" size={19}/><input required autoComplete="username" className="w-full min-w-0 py-3 text-sm text-slate-900 placeholder:text-slate-500" placeholder="Enter matric no. or email"/></span>
      </label>
      <div><label htmlFor="demo-password" className="block text-sm font-bold">Password</label>
        <div className="mt-2 flex min-h-[52px] items-center gap-3 rounded-xl border border-slate-300 bg-white pl-3 pr-1 text-slate-600"><Icon name="lock" size={19}/><input id="demo-password" required autoComplete="off" type={show ? 'text' : 'password'} className="w-full min-w-0 py-3 text-sm text-slate-900 placeholder:text-slate-500" placeholder="Enter a demo password"/><button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className="grid size-11 shrink-0 place-items-center rounded-lg"><Icon name="eye" size={19}/></button></div>
      </div>
      <button className={`${primary} mt-5 min-h-[52px] w-full`} type="submit">Sign In <Icon name="arrow" size={17}/></button>
    </form>
    <div className="relative mt-4 px-7 text-center">
      <button onClick={() => setDemo(!demo)} aria-expanded={demo} className="mx-auto flex min-h-11 items-center justify-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-700"><Icon name="spark" size={15}/> Demo Quick-Login <Icon name="chevron" size={15}/></button>
      {demo ? <div className="mt-2 flex justify-center gap-2">{['Student', 'Faculty Admin'].map(role => <button key={role} onClick={() => enter(role)} className={secondary}>{role}</button>)}</div> : <p className="mt-2 text-sm text-slate-600">Student / Faculty Admin</p>}
    </div>
    <div className="mt-auto px-4 pt-4 pb-6 text-center text-sm font-medium text-slate-600">Demo only. Don’t enter your real password.</div>
  </div>
}

function Plan({ block, floor, selected, select, thermal = false, filter = 'All', routeStep, statusFor, tall = false, planRooms }: {
  block: string; floor: string; selected?: Room; select?: (r: Room) => void; thermal?: boolean; filter?: string; routeStep?: number; statusFor: (r: Room) => Status; tall?: boolean; planRooms: Room[];
}) {
  const suffix = floor.slice(1)
  const upper = !!selected && selected.y < 120
  const routeY = upper ? 126 : 133
  const targetX = selected ? selected.x + selected.w / 2 : 220
  const targetY = selected ? (upper ? selected.y + selected.h - 7 : selected.y + 9) : routeY
  const currentY = [228, 174, routeY][routeStep ?? 0]
  return <svg role="group" aria-label={`Schematic floor plan, Block ${block}, ${floor}`} viewBox="0 19 342 246" className={`w-full ${tall ? 'max-h-[225px]' : 'max-h-[213px]'}`} fontFamily="inherit">
    <rect x="18" y="41" width="306" height="182" rx="4" fill="#fff" stroke="#8da1ba" strokeWidth="2"/>
    <path d="M189 138h63v100h-63z" fill="white" stroke="#8da1ba" strokeWidth="2"/>
    <path d="M19 113h304v29H19zM188 140h65v19h-65z" fill="#e8eef7"/>
    <path d="M24 128h292" stroke="#a4b5cc" strokeDasharray="3 4"/>
    <path d="M186 222h69M95 41v5m56-5v5m26-5v5m94-5v5" stroke="#8da1ba" strokeWidth="2"/>
    <rect x="193" y="160" width="55" height="55" rx="3" fill="#eef2f7" stroke="#a8b7c9"/>
    {[168, 175, 182, 189].map(y => <path key={y} d={`M207 ${y}h27`} stroke="#8295af"/>)}
    <text x="220" y="205" textAnchor="middle" fontSize="13" fill="#475569" fontWeight="700">Stairs</text>
    {planRooms.map(r => {
      const current = statusFor(r)
      const look = statuses[thermal && current !== 'locked' ? (r.temp < 21 || r.temp > 24 || r.people / r.cap > .8 ? 'warm' : 'available') : current]
      const active = selected?.n === r.n
      const match = roomMatches(filter, r)
      const code = codeFor(`${block}${suffix}`, r)
      return <g key={r.n} role={select && match ? 'button' : undefined} tabIndex={select && match ? 0 : undefined} aria-label={select && match ? `${r.label} ${code}, ${statuses[current].label}` : undefined} aria-pressed={select && match ? active : undefined} onClick={select && match ? () => select(r) : undefined} onKeyDown={select && match ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(r) } } : undefined} className={select && match ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700' : ''}>
        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="3" fill={match ? look.fill : '#f1f5f9'} stroke={match && active ? '#2563EB' : match ? look.line : '#cad5e2'} strokeWidth={match && active ? 2.6 : 1}/>
        <text x={r.x+r.w/2} y={r.y+27} textAnchor="middle" fontSize="15" fill={match ? look.text : '#475569'} fontWeight="800">{code}</text>
        <text x={r.x+r.w/2} y={r.y+46} textAnchor="middle" fontSize="13" fill={match ? look.text : '#475569'} fontWeight="600">{thermal ? `${r.temp.toFixed(1)}°` : r.kind === 'Discussion' ? 'Discuss' : 'Lab'}</text>
        <path d={`M${r.x+r.w/2-8} ${r.y < 120 ? r.y+r.h : r.y}h16`} stroke="white" strokeWidth="3"/>
      </g>
    })}
    <path d="M28 34v-9m-4 4 4-4 4 4" stroke="#486283" strokeWidth="1.4" fill="none"/><text x="37" y="32" fill="#475569" fontSize="13" fontWeight="700">N</text>
    <path d="M193 237h55" stroke="#a8b7c9" strokeDasharray="3 4"/><text x="220" y="255" textAnchor="middle" fill="#475569" fontSize="13" fontWeight="700">MAIN FOYER</text>
    {routeStep !== undefined && <g pointerEvents="none"><path d={`M220 228V${routeY}H${targetX}V${targetY}`} fill="none" stroke="white" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/><path d={`M220 228V${routeY}H${targetX}V${targetY}`} fill="none" stroke="#2563EB" strokeWidth="4" strokeDasharray="5 6" strokeLinecap="round" strokeLinejoin="round"/><circle cx="220" cy={currentY} r="9" fill="#bfdbfe"/><circle cx="220" cy={currentY} r="5" fill="#2563EB" stroke="white" strokeWidth="2"/><circle cx={targetX} cy={targetY} r="6" fill="#2563EB" stroke="white" strokeWidth="2"/></g>}
  </svg>
}

function Segment({ values, value, onChange, small = false }: { values: string[]; value: string; onChange: (s: string) => void; small?: boolean }) {
  return <div className={`flex min-w-0 items-center gap-0.5 rounded-xl p-[3px] ${small ? 'border border-slate-200 bg-white' : 'bg-slate-200/65'}`}>
    {values.map(v => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={`min-h-11 min-w-0 flex-1 rounded-lg px-1 text-sm font-bold leading-tight ${v === value ? small ? 'bg-blue-50 text-blue-800' : 'bg-white text-blue-800 shadow-sm' : 'text-slate-600 hover:text-blue-800'}`}>{v}</button>)}
  </div>
}
function RoomTitle({ room, id, status }: { room: Room; id: string; status: Status }) {
  return <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-sm font-bold text-blue-700">{id}</p><h3 className="text-[22px] leading-tight font-extrabold break-words tracking-[-.04em]">{room.label}</h3></div><span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold" style={{ background: statuses[status].fill, color: statuses[status].text }}><span className="size-1.5 rounded-full" style={{ background: statuses[status].dot }}/>{statuses[status].label}</span></div>
}
const field = 'mt-1.5 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900'
const adminSections = [['Rooms', 'layers'], ['Reservations', 'calendar'], ['Floor Maps', 'map'], ['Timetable', 'clock']] as const
function ReservationList({ entries, cancel }: { entries: Reservation[]; cancel: (key: string) => void }) {
  return entries.length ? <ul className="divide-y divide-slate-200">{entries.map(r => <li key={r.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
    <div><p className="font-extrabold">{r.id} <span className={`ml-1 rounded-full px-2 py-1 text-xs ${r.cancelled ? 'bg-slate-100 text-slate-700' : 'bg-emerald-50 text-emerald-800'}`}>{r.cancelled ? 'Cancelled' : 'Confirmed'}</span></p><p className="mt-1 text-sm text-slate-600">{fmt(r.start)} – {fmt(r.end)} · {r.owner}</p></div>
    {!r.cancelled && <button aria-label={`Cancel ${r.id} reservation at ${fmt(r.start)}`} className="min-h-11 rounded-lg border border-rose-200 bg-rose-50 px-3 text-sm font-bold text-rose-800 hover:bg-rose-100" onClick={() => cancel(r.key)}>Cancel reservation</button>}
  </li>)}</ul> : <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">No reservations match this view.</p>
}

function AdminWorkspace({ inventory, reservations, update, cancel, signOut }: {
  inventory: Record<string, Room[]>; reservations: Reservation[];
  update: (floorId: string, item: Room) => void; cancel: (key: string) => void; signOut: () => void;
}) {
  const [view, setView] = useState<(typeof adminSections)[number][0]>('Rooms')
  const [floorId, setFloorId] = useState('B2')
  const [roomNo, setRoomNo] = useState(4)
  const [courseRoom, setCourseRoom] = useState('All rooms')
  const [bookingFilter, setBookingFilter] = useState('All reservations')
  const [message, setMessage] = useState('')
  const list = inventory[floorId]
  const selected = list.find(r => r.n === roomNo) ?? list[0]
  const isMap = view === 'Floor Maps'
  const active = reservations.filter(r => !r.cancelled)
  const visibleReservations = reservations.filter(r => bookingFilter === 'All reservations' || (bookingFilter === 'Confirmed' ? !r.cancelled : r.cancelled))
  const visibleClasses = timetable.filter(c => courseRoom === 'All rooms' || c.id === courseRoom).sort((a, b) => a.start - b.start)
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const num = (name: string) => Number(data.get(name))
    const next: Room = isMap ? { ...selected, x: num('x'), y: num('y'), w: num('w'), h: num('h') } : {
      ...selected, label: String(data.get('label')).trim(), kind: data.get('kind') as Room['kind'], status: data.get('status') as Status,
      cap: num('cap'), temp: num('temp'), people: num('people'),
    }
    const overlaps = (a: Room, b: Pick<Room, 'x' | 'y' | 'w' | 'h'>) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
    if (!next.label || next.people > next.cap) { setMessage('Enter a room name and keep occupancy within capacity.'); return }
    if (isMap && (next.x + next.w > 319 || (next.y < 120 ? next.y + next.h > 111 : next.y + next.h > 218) || overlaps(next, { x: 189, y: 145, w: 63, h: 73 }) || list.some(r => r.n !== next.n && overlaps(next, r)))) {
      setMessage('Keep the room inside its row and clear of other rooms and stairs.'); return
    }
    update(floorId, next)
    setMessage(`${codeFor(floorId, next)} updated in the Student Booking Demo.`)
  }
  return <div className="min-h-full bg-[#eef3fa] text-[#0f172a]">
    <header className="border-b border-slate-200 bg-white"><div className="flex items-center justify-between gap-3 px-4 py-4">
      <div className="flex min-w-0 items-center gap-3"><Brand small/><div><p className="text-sm font-extrabold tracking-[.08em] text-blue-700">FSKTM CAMPUS</p><p className="text-sm font-bold text-slate-600">Space Tracker</p></div></div>
      <button className={secondary} onClick={signOut}>Sign Out</button>
    </div></header>
    <div className="px-4 py-5">
      <section className="relative isolate overflow-hidden rounded-2xl bg-[#11234a] px-5 py-6 text-white">
        <svg aria-hidden="true" viewBox="0 0 240 180" className="pointer-events-none absolute right-0 bottom-0 -z-10 h-full w-1/2 text-blue-400/30" fill="none" stroke="currentColor"><path d="m172 8 96 53-96 53-96-53 96-53Zm0 23 96 53-96 53-96-53 96-53Zm0 23 96 53-96 53-96-53 96-53Zm0 23 96 53-96 53-96-53 96-53ZM76 61v69m96-61v107m48-141v121m-96-121v121"/></svg>
        <span className="inline-flex items-center gap-2 rounded-full bg-blue-950 px-3 py-1 text-xs font-extrabold text-blue-100"><span className="size-2 rounded-full bg-emerald-400"/> DEMO WORKSPACE</span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-[-.045em]">Faculty Admin</h1>
        <p className="mt-2 text-sm leading-6 text-blue-100">Manage demo rooms, bookings, and layouts. Changes appear in the Student Booking Demo until you refresh.</p>
      </section>
      <div className="mt-4 grid grid-cols-3 gap-2">{[
        ['Rooms', Object.values(inventory).reduce((n, g) => n + g.length, 0)],
        ['Active bookings', active.length],
        ['Sample classes', timetable.length],
      ].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-3"><p className="text-xl font-extrabold">{value}</p><p className="text-sm font-semibold text-slate-600">{label}</p></div>)}</div>
      <nav aria-label="Admin sections" className="sticky top-0 z-10 mt-5 grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1">
        {adminSections.map(([label, icon]) => <button key={label} aria-current={view === label ? 'page' : undefined} onClick={() => { setView(label); setMessage('') }} className={`flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-sm font-extrabold ${view === label ? 'bg-blue-50 text-blue-800' : 'text-slate-600 hover:bg-slate-50'}`}><Icon name={icon} size={17}/>{label}</button>)}
      </nav>
      <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="text-[23px] font-extrabold tracking-[-.03em]">{{ Rooms: 'Room information', 'Floor Maps': 'Floor map layout', Reservations: 'Manage reservations', Timetable: 'Class timetable' }[view]}</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">{{ Rooms: 'Update details and availability shown to students.', 'Floor Maps': 'Select a room on the plan or from the list, then adjust its position and size.', Reservations: 'Review bookings or cancel one to release its time slot.', Timetable: 'Browse sample classes by room. Scheduled classes block the same slots in Student booking.' }[view]}</p>
        {message && view === 'Reservations' && <p role="status" className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-900">{message}</p>}
        {(view === 'Rooms' || isMap) && <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="min-w-0 text-sm font-bold">Floor<select className={field} value={floorId} onChange={e => { setFloorId(e.target.value); setMessage('') }}>{floorIds.map(f => <option key={f} value={f}>Block {f[0]} · L{f[1]}</option>)}</select></label>
            <label className="min-w-0 text-sm font-bold">Room<select className={field} value={roomNo} onChange={e => { setRoomNo(Number(e.target.value)); setMessage('') }}>{list.map(r => <option key={r.n} value={r.n}>{codeFor(floorId, r)} · {r.label}</option>)}</select></label>
          </div>
          <div className="mt-4 grid items-start gap-4">
            {isMap && <div className="min-w-0 rounded-xl border border-[#dce6f3] bg-[#edf3fb] bg-[radial-gradient(#afc2da_0.8px,transparent_0.8px)] bg-size-[12px_12px] p-3"><div className="mb-2 text-sm font-extrabold text-slate-700">Block {floorId[0]} · Level {floorId[1]}</div><Plan block={floorId[0]} floor={`L${floorId[1]}`} planRooms={list} selected={selected} select={r => { setRoomNo(r.n); setMessage('') }} statusFor={r => r.status} tall/></div>}
            <form className="grid min-w-0 grid-cols-2 gap-3 rounded-xl border border-slate-200 p-3" key={`${view}-${floorId}-${roomNo}`} onSubmit={save}>
              {isMap ? ([['x', 'Horizontal position', 23, 263], ['y', 'Vertical position', selected.y < 120 ? 46 : 145, selected.y < 120 ? 64 : 171], ['w', 'Room width', 56, 130], ['h', 'Room height', 47, 73]] as const).map(([key, label, min, max]) => <label key={key} className="min-w-0 text-sm font-bold">{label}<input className={field} name={key} type="number" min={min} max={max} required defaultValue={selected[key]}/></label>) : <>
                <label className="col-span-2 text-sm font-bold">Room name<input className={field} name="label" maxLength={42} required defaultValue={selected.label}/></label>
                <label className="min-w-0 text-sm font-bold">Room type<select className={field} name="kind" defaultValue={selected.kind}><option>Lab</option><option>Discussion</option></select></label>
                <label className="min-w-0 text-sm font-bold">Status<select className={field} name="status" defaultValue={selected.status}>{Object.entries(statuses).map(([key, state]) => <option key={key} value={key}>{state.label}</option>)}</select></label>
                {([['cap', 'Capacity', 1, 250, 1], ['people', 'Occupancy', 0, 250, 1], ['temp', 'Temperature (°C)', 10, 45, 0.1]] as const).map(([key, label, min, max, step]) => <label key={key} className="min-w-0 text-sm font-bold">{label}<input className={field} name={key} type="number" min={min} max={max} step={step} required defaultValue={selected[key]}/></label>)}
              </>}
              <button className={`${primary} col-span-2 justify-self-start`} type="submit">{isMap ? 'Save floor layout' : 'Save room details'}</button>
              {message && <p className="col-span-2 rounded-lg bg-blue-50 p-2 text-sm font-semibold text-blue-900" role="status">{message}</p>}
            </form>
          </div>
        </>}
        {view === 'Reservations' && <>
          <label className="mt-4 block max-w-64 text-sm font-bold">Status filter<select className={field} value={bookingFilter} onChange={e => setBookingFilter(e.target.value)}>{['All reservations', 'Confirmed', 'Cancelled'].map(s => <option key={s}>{s}</option>)}</select></label>
          <div className="mt-3"><ReservationList entries={visibleReservations} cancel={key => { cancel(key); setMessage('Reservation cancelled. Its time slot has been released.') }}/></div>
        </>}
        {view === 'Timetable' && <>
          <label className="mt-4 block max-w-64 text-sm font-bold">Filter by room<select className={field} value={courseRoom} onChange={e => setCourseRoom(e.target.value)}><option>All rooms</option>{floorIds.flatMap(f => inventory[f].map(r => <option key={codeFor(f, r)}>{codeFor(f, r)}</option>))}</select></label>
          <p className="mt-3 text-sm leading-6 text-slate-600">{visibleClasses.length} {visibleClasses.length === 1 ? 'class' : 'classes'} · Course codes and titles from the <a className="inline-flex min-h-11 items-center font-bold text-blue-800 underline underline-offset-4" href={courseSource} target="_blank" rel="noopener noreferrer">UM FSKTM 2024/2025 Undergraduate Kit (PDF)</a>. Room assignments and class times are demo data.</p>
          {visibleClasses.length ? <ul className="mt-2 divide-y divide-slate-200">{visibleClasses.map(c => <li key={`${c.id}-${c.start}`} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><p className="text-sm font-extrabold text-blue-700">{c.code} · {c.id}</p><p className="font-bold">{c.title}</p></div><span className="text-sm font-semibold text-slate-600">{fmt(c.start)} – {fmt(c.end)}</span></li>)}</ul> : <p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">No sample classes scheduled for this room.</p>}
        </>}
      </section>
    </div>
  </div>
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('login')
  const [block, setBlock] = useState('B')
  const [floor, setFloor] = useState('L2')
  const [thermal, setThermal] = useState(false)
  const [filter, setFilter] = useState('All')
  const [roomNo, setRoomNo] = useState(4)
  const [inventory, setInventory] = useState<Record<string, Room[]>>(() => Object.fromEntries(floorIds.map(f => [f, rooms])))
  const [expanded, setExpanded] = useState(false)
  const [duration, setDuration] = useState(60)
  const [start, setStart] = useState(780)
  const [reservations, setReservations] = useState<Reservation[]>(sampleReservations)
  const [confirmed, setConfirmed] = useState(false)
  const [bookingsFrom, setBookingsFrom] = useState<'map' | 'campus-map'>('campus-map')
  const [step, setStep] = useState(0)
  const frame = useRef<HTMLElement>(null)
  const floorId = `${block}${floor.slice(1)}`
  const planRooms = inventory[floorId]
  const room = planRooms.find(r => r.n === roomNo) ?? planRooms[3]
  const matchingRooms = planRooms.filter(r => roomMatches(filter, r))
  const showRoom = matchingRooms.includes(room)
  const idFor = (r: Room) => codeFor(floorId, r)
  const id = idFor(room)
  const confirmedBookings = reservations.filter(r => !r.cancelled)
  const busySlots = [...timetable, ...confirmedBookings]
  const statusFor = (r: Room): Status => r.status === 'locked' ? 'locked' : busySlots.some(b => b.id === idFor(r) && b.start <= demoTime && b.end > demoTime) ? 'occupied' : r.status
  const status = statusFor(room)
  const blocks = busySlots.filter(r => r.id === id)
  const canBook = room.kind === 'Discussion' && room.status !== 'locked' && room.status !== 'occupied'
  const overlap = blocks.find(b => start < b.end && start + duration > b.start)
  const clash = !canBook ? 'This room is not available for booking'
    : start + duration > 1200 ? 'Choose an earlier time. Booking closes at 8:00 PM.'
    : overlap ? `${'code' in overlap ? 'Class' : 'Reservation'} clash · ${fmt(overlap.start)} – ${fmt(overlap.end)}` : ''
  const freeUntil = Math.min(1200, ...blocks.filter(b => b.start >= demoTime).map(b => b.start))
  const go = (next: Screen) => {
    setScreen(next)
    requestAnimationFrame(() => {
      frame.current?.scrollTo(0, 0)
      frame.current?.focus({ preventScroll: true })
    })
  }
  const selectRoom = (r: Room) => { setRoomNo(r.n); setConfirmed(false); setStep(0); setExpanded(false) }
  const changeFilter = (value: string) => {
    setFilter(value)
    const first = planRooms.find(r => roomMatches(value, r))
    if (!roomMatches(value, room) && first) selectRoom(first)
  }
  const changeFloor = (next: string) => {
    setBlock(next[0]); setFloor(`L${next[1]}`)
    const nextRooms = inventory[next]
    const first = nextRooms.find(r => r.n === roomNo && roomMatches(filter, r)) ?? nextRooms.find(r => roomMatches(filter, r))
    if (first) selectRoom(first)
  }
  const route = () => { setStep(0); go('route') }
  const openBooking = () => {
    setConfirmed(false); setDuration(60)
    const candidate = Array.from({length: 45}, (_, i) => 480 + i * 15).filter(m => m >= demoTime).find(m => !blocks.some(b => m < b.end && m + 60 > b.start))
    setStart(candidate ?? demoTime); go('booking')
  }
  const enter = (value: string) => go(value === 'Faculty Admin' ? 'admin' : 'campus-map')
  const signOut = () => {
    setBlock('B'); setFloor('L2'); setRoomNo(4)
    setFilter('All'); setThermal(false); setExpanded(false)
    setConfirmed(false)
    go('login')
  }
  const confirm = () => {
    if (clash || confirmed) return
    setReservations(current => [...current, { key: crypto.randomUUID(), id, start, end: start + duration, owner: student }]); setConfirmed(true)
  }
  const cancel = (key: string) => setReservations(current => current.map(r => r.key === key ? { ...r, cancelled: true } : r))
  const updateRoom = (key: string, updated: Room) => setInventory(current => ({ ...current, [key]: current[key].map(r => r.n === updated.n ? updated : r) }))
  const mapLegend = thermal ? [['Optimal AC', '#10B981'], ['Outside range / crowded', '#F59E0B'], ['Locked', '#64748B']] : Object.values(statuses).map(s => [s.label, s.dot])
  const openReservations = (from: 'map' | 'campus-map') => { setBookingsFrom(from); go('my-bookings') }
  const navItems = [{ title: 'Campus Map', icon: 'map', fn: () => go('campus-map') }, { title: 'My Reservations', icon: 'calendar', fn: () => openReservations('map') }]
  const detailContent = status === 'available' || status === 'warm' ? `Free until ${fmt(freeUntil)}` : status === 'locked' ? 'Staff access only' : 'In use at the demo time'

  const mapView = <div className="relative flex min-h-full flex-col bg-[#F8FAFC]">
    <StatusBar/>
    <div className="flex items-center justify-between gap-3 px-5 pt-3">
      <div><p className="text-sm font-bold text-blue-700">SIMULATED DATA</p><h2 className="mt-0.5 text-[26px] leading-tight font-extrabold tracking-[-.05em]">Booking Demo</h2></div>
      <button type="button" onClick={signOut} className="min-h-11 shrink-0 rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-100">Sign Out</button>
    </div>
    <div className="mt-3 grid grid-cols-[1.06fr_1fr] gap-2 px-5">
      <Segment values={['Block A', 'Block B']} value={`Block ${block}`} onChange={v => changeFloor(`${v.slice(-1)}${floor[1]}`)} small/>
      <Segment values={['L1', 'L2', 'L3']} value={floor} onChange={v => changeFloor(`${block}${v[1]}`)} small/>
    </div>
    <div className="mt-2 px-5"><Segment values={['Availability', 'Thermal & Occupancy']} value={thermal ? 'Thermal & Occupancy' : 'Availability'} onChange={v => setThermal(v !== 'Availability')}/></div>
    <div className="mt-2 flex flex-wrap gap-1.5 px-5">{filters.map(f => <button key={f} aria-pressed={filter === f} onClick={() => changeFilter(f)} className={`min-h-11 rounded-full border px-2.5 text-sm font-semibold ${filter === f ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'}`}>{f}</button>)}</div>
    <div className="relative mx-5 mt-2 rounded-2xl border border-[#dce6f3] bg-[#edf3fb] bg-[radial-gradient(#afc2da_0.8px,transparent_0.8px)] bg-size-[12px_12px] px-1 pt-4 pb-1">
      <div className="absolute top-2 right-2 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-extrabold text-slate-600">BLOCK {block} · {floor}</div>
      <Plan block={block} floor={floor} planRooms={planRooms} selected={showRoom ? room : undefined} select={selectRoom} thermal={thermal} filter={filter} statusFor={statusFor}/>
    </div>
    <div className="mx-5 my-1 flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-1">{mapLegend.map(([label, dot]) => <span key={label} className="flex items-center gap-1.5 text-xs font-bold text-slate-700"><span className="size-2 rounded-full" style={{ background: dot }}/>{label}</span>)}</div>
    {!showRoom ? <div className="mt-auto rounded-t-3xl border border-slate-200 bg-white p-5"><p role="status" className="text-sm font-bold">No rooms match this filter on this floor.</p><button className={`${secondary} mt-2`} onClick={() => changeFilter('All')}>Show all rooms</button></div> : <div className="relative mt-auto rounded-t-[26px] border border-slate-200 bg-white px-5 pt-3 pb-3 shadow-[0_-5px_23px_#233a6410]">
      <RoomTitle room={room} id={id} status={status}/>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-slate-700"><span className="flex items-center gap-1.5"><Icon name="temp" size={16}/>{room.temp.toFixed(1)}°C</span><span className="flex items-center gap-1.5"><Icon name="user" size={16}/>{room.people}/{room.cap} pax</span></div>
      <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-slate-600"><Icon name="clock" size={15}/>{detailContent}</p>
      <button type="button" aria-expanded={expanded} aria-controls="room-details" onClick={() => setExpanded(!expanded)} className="flex min-h-11 items-center gap-1.5 text-sm font-bold text-blue-800"><Icon name="chevron" size={16}/>{expanded ? 'Hide room details' : 'Show room details'}</button>
      <p hidden={!expanded} id="room-details" className="mb-2 text-sm leading-5 text-slate-700">Block {block}, Level {floor[1]}. {room.kind === 'Lab' ? 'Only discussion rooms can be booked.' : room.status === 'locked' ? 'This room is locked.' : room.status === 'occupied' ? 'This room is marked occupied by staff.' : 'Choose a free slot to make a demo reservation.'}</p>
      <div className="mt-2 grid grid-cols-2 gap-2"><button onClick={route} className={secondary}><Icon name="nav" size={17}/>Navigate Here</button><button disabled={!canBook} onClick={openBooking} className={`${primary} disabled:bg-slate-200 disabled:text-slate-700`}><Icon name="calendar" size={17}/>{canBook ? 'Instant Book' : room.status === 'locked' ? 'Room locked' : room.kind === 'Lab' ? 'Not bookable' : 'Room occupied'}</button></div>
    </div>}
    <nav aria-label="App navigation" className="sticky bottom-0 z-10 grid grid-cols-2 border-t border-slate-200 bg-white px-3 py-1">{navItems.map(n => <button key={n.title} onClick={n.fn} className="flex min-h-12 items-center justify-center gap-1.5 rounded-lg text-sm font-bold text-blue-800 hover:bg-blue-50"><Icon name={n.icon} size={18}/>{n.title}</button>)}</nav>
  </div>
  const activeSteps = routeSteps.map((s, i) => i === 1 && floor !== 'L2' ? { ...s, title: floor === 'L1' ? 'Stay on Level 1' : `Stairs to Level ${floor.slice(1)}`, detail: floor === 'L1' ? 'Continue along the main corridor' : s.detail } : i === 2 && room.x > 205 ? { ...s, title: 'Turn right', detail: 'Your room is along the corridor' } : s)
  const routeView = <div className="flex min-h-full flex-col bg-[#F8FAFC]">
    <StatusBar/>
    <div className="flex items-center gap-3 px-5 pt-3"><button aria-label="Back to Booking Demo" className={iconButton} onClick={() => go('map')}><Icon name="back"/></button><div><p className="text-sm font-bold text-blue-700">DEMO DIRECTIONS</p><h2 className="text-[25px] font-extrabold tracking-[-.045em]">Indoor Wayfinding</h2></div></div>
    <div className="mt-4 flex items-center gap-2 self-start rounded-full border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-extrabold text-blue-800 ml-5"><Icon name="locate" size={17}/> {['Main Foyer · Node N01', 'Central Stairs · Node N02', `Level ${floor.slice(1)} Corridor · Node N03`][step]}</div>
    <div className="relative mx-5 mt-3 rounded-2xl border border-[#dce6f3] bg-[#edf3fb] bg-[radial-gradient(#afc2da_0.8px,transparent_0.8px)] bg-size-[12px_12px] px-1 pt-6 pb-2">
      <div className="absolute top-2 right-2 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-extrabold text-slate-600">BLOCK {block} · {floor}</div>
      <Plan block={block} floor={floor} planRooms={planRooms} selected={room} routeStep={step} statusFor={statusFor} tall/>
    </div>
    <div className="mx-5 mt-3 flex min-h-11 items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 text-sm font-semibold text-blue-900"><Icon name="pin" size={17}/> Destination: {room.label} {id}</div>
    <div className="mt-auto rounded-t-[26px] border border-slate-200 bg-white px-5 pt-3 pb-7 shadow-[0_-5px_23px_#233a6410]">
      <div aria-hidden="true" className="mx-auto mb-3 h-1 w-9 rounded-full bg-slate-300"/>
      <div className="flex items-center justify-between gap-2"><div><p className="text-sm font-bold text-blue-700">TURN-BY-TURN</p><h3 className="text-[24px] font-extrabold tracking-[-.04em]">Route Guide</h3></div><span className="flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-2 text-sm font-extrabold text-blue-800"><Icon name="clock" size={16}/> ~1m 40s</span></div>
      <ol className="mt-2 space-y-1">{activeSteps.map((s, i) => <li key={s.title}><button aria-current={step === i ? 'step' : undefined} className={`flex min-h-[56px] w-full items-center gap-3 rounded-xl px-2 text-left ${step === i ? 'bg-blue-50' : 'hover:bg-slate-50'}`} onClick={() => setStep(i)}><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${step === i ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}><Icon name={s.icon} size={19}/></span><span className="flex min-w-0 flex-col"><strong className="text-sm">{s.title}</strong><span className="text-sm leading-tight text-slate-600">{s.detail}</span></span>{step === i && <span className="ml-auto rounded-full bg-blue-100 px-2 py-1 text-xs font-extrabold text-blue-800">CURRENT</span>}</button></li>)}</ol>
      <button className={`${secondary} mt-2 min-h-11 w-full`} onClick={() => go('map')}>End Navigation</button>
    </div>
  </div>
  const bookingView = <div className="relative isolate flex min-h-full flex-col bg-[#e9f0fa] pt-20" onKeyDown={e => { if (e.key === 'Escape') go('map') }}>
    <div aria-hidden="true" className="absolute inset-0 -z-20"><StatusBar/><div className="px-5"><Plan block={block} floor={floor} planRooms={planRooms} selected={room} statusFor={statusFor}/></div></div>
    <div className="absolute inset-0 -z-10 bg-[#142443]/35"/>
    <section aria-label="Instant booking drawer" className="mt-auto rounded-t-[29px] border border-slate-200 bg-white px-5 pt-3 pb-8 shadow-[0_-10px_30px_#14244333]">
      <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon name="calendar" size={20}/></span><h2 className="text-[23px] font-extrabold tracking-[-.045em]">Instant Booking</h2></div><button aria-label="Close booking" className={iconButton} onClick={() => go('map')}><Icon name="close" size={18}/></button></div>
      <div className="mt-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3"><RoomTitle room={room} id={id} status={status}/><p className="mt-1 text-sm font-medium text-slate-600">Block {block} · Level {floor.slice(1)} · {room.cap} seats</p></div>
      <div className="mt-4"><h3 className="text-sm font-extrabold">Time-slot timeline</h3><div className="relative mt-3 h-5 overflow-hidden rounded-md bg-emerald-50" aria-label="Timeline from 8 AM to 8 PM"><div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0,transparent_calc(16.666%_-_1px),#a7c4bc_calc(16.666%_-_1px),#a7c4bc_16.666%)]"/>{blocks.map((b, i) => <span key={i} className="absolute inset-y-0 bg-[#fca5a5]" style={{ left: `${(b.start-480)/7.2}%`, width: `${(b.end-b.start)/7.2}%` }}/>)}
        <span className={`absolute inset-y-0 rounded-sm border-2 border-white ${clash && !confirmed ? 'bg-rose-700' : 'bg-blue-600'}`} style={{ left: `${(start-480)/7.2}%`, width: `${duration/7.2}%` }}/></div>
        <div className="mt-1 flex justify-between text-xs font-bold text-slate-600">{['8 AM','10 AM','12 PM','2 PM','4 PM','6 PM','8 PM'].map(t => <span key={t}>{t}</span>)}</div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-slate-600">{[['Available','#10B981'],['Class / booked','#EF4444'],['Selected','#2563EB']].map(([t,c]) => <span key={t} className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{background:c}}/>{t}</span>)}</div>
      </div>
      <label className="mt-3 flex items-center justify-between gap-2 text-sm font-extrabold">Start time<select disabled={confirmed} value={start} onChange={e => setStart(Number(e.target.value))} className="min-h-11 rounded-lg border border-slate-300 bg-white px-2 text-sm font-bold text-slate-800">{Array.from({ length: 48 }, (_, i) => 480 + i * 15).map(m => <option key={m} value={m}>{fmt(m)}</option>)}</select></label>
      <div className="mt-2"><p className="mb-1 text-sm font-extrabold">Duration</p><div className="grid grid-cols-3 gap-2">{[30,60,120].map((d,i) => <button disabled={confirmed} key={d} aria-pressed={d === duration} onClick={() => setDuration(d)} className={`min-h-11 rounded-lg border text-sm font-extrabold ${d === duration ? 'border-blue-300 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-700'}`}>{['30m','1h','2h'][i]}</button>)}</div></div>
      <div aria-live="polite" className={`mt-3 flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold ${!confirmed && clash ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-emerald-800'}`}><Icon name={!confirmed && clash ? 'clock' : 'check'} size={18}/>{confirmed ? `Reserved · ${fmt(start)} – ${fmt(start + duration)}` : clash || 'No timetable or booking clash'}</div>
      <button disabled={!confirmed && !!clash} onClick={confirmed ? () => openReservations('map') : confirm} className={`${primary} mt-3 min-h-[50px] w-full disabled:bg-slate-300 disabled:text-slate-700`}>{confirmed ? 'View My Reservations' : 'Confirm Reservation'}<Icon name={confirmed ? 'arrow' : 'check'} size={18}/></button>
    </section>
  </div>
  const myBookings = <div className="min-h-full bg-[#eef3fa] px-4 py-6 text-slate-900">
    <button className={secondary} onClick={() => go(bookingsFrom)}><Icon name="back" size={18}/>{bookingsFrom === 'map' ? 'Booking Demo' : 'Campus Map'}</button>
    <h1 className="mt-4 text-3xl font-extrabold tracking-[-.045em]">My Reservations</h1><p className="mt-1 text-sm text-slate-600">View or cancel your demo room bookings.</p>
    <section aria-label="Your bookings" className="mt-4 rounded-2xl border border-slate-200 bg-white px-4 py-2"><ReservationList entries={reservations.filter(r => r.owner === student)} cancel={cancel}/></section>
  </div>
  const content: Record<Screen, ReactNode> = {
    login: <Login enter={enter}/>,
    'campus-map': <CampusMap initialFloor={floorId} openBookingDemo={nextFloor => { changeFloor(nextFloor); go('map') }} openReservations={nextFloor => { changeFloor(nextFloor); openReservations('campus-map') }} signOut={signOut}/>,
    map: mapView,
    route: routeView,
    booking: bookingView,
    admin: <AdminWorkspace inventory={inventory} reservations={reservations} update={updateRoom} cancel={cancel} signOut={signOut}/>,
    'my-bookings': myBookings,
  }
  return <div className="grid min-h-dvh place-items-center bg-[#eaf0f8] text-[#0F172A]">
    <main key={screen} data-app-screen={screen} ref={frame} tabIndex={-1} className="relative h-[min(844px,100dvh)] w-full max-w-[390px] overflow-x-hidden overflow-y-auto overscroll-y-contain bg-white [scroll-padding-block:4rem] focus:outline-none min-[410px]:rounded-[24px] min-[410px]:shadow-[0_8px_36px_#1e3a5f29]">
      {content[screen]}
    </main>
  </div>
}
