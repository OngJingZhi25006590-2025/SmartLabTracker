import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import CampusMap from './CampusMap'
import StudentNav from './StudentNav'
import EnvironmentCard from './EnvironmentCard'
import RouteView from './RouteView'
import SwipeBookingCard from './SwipeBookingCard'
import AccessPass from './AccessPass'
import AdminControlCenter, { type OperationsTab } from './AdminControlCenter'
import CampusActivity from './CampusActivity'
import { buildGraph } from './routing'
import { statuses, demoTime, floorIds, codeFor, timetable, filters, roomMatches, fmt, bookingProblem, roomBookingProblem, type AppData, type Status, type Room, type Reservation } from './model'
import { defaultNavigation, useAppData, useSession, useNavigation, usePlatform } from './hooks'
import { type Screen, type Navigation, type AdminSection } from './navigation'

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
function Brand({ small = false }: { small?: boolean }) {
  return <span className={`${small ? 'size-10 rounded-xl' : 'size-15 rounded-[18px]'} inline-grid shrink-0 place-items-center bg-[#2563EB] text-white shadow-[0_5px_13px_#2563eb36]`}><Icon name="layers" size={small ? 23 : 32}/></span>
}
function Login({ enter, serverError }: { enter: (identifier: string, password: string) => Promise<void>; serverError: string }) {
  const [show, setShow] = useState(false)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError('')
    try { await enter(identifier.trim(), password) }
    catch (problem) { setError(problem instanceof Error ? problem.message : 'Unable to sign in. Please try again.'); setBusy(false) }
  }
  return <div className="relative flex min-h-full flex-col bg-white">
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[362px] overflow-hidden bg-linear-to-b from-[#edf4ff] via-[#f5f8ff] to-white">
      <svg className="absolute -right-[28px] top-1 text-blue-200/65" width="238" height="236" viewBox="0 0 238 236" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="m163-12 98 57-98 57-98-57 98-57Zm0 30 98 57-98 57-98-57 98-57Zm0 30 98 57-98 57-98-57 98-57Zm0 30 98 57-98 57-98-57 98-57Zm0 30 98 57-98 57-98-57 98-57ZM65 45v120m98-120v177m98-177v120M114 17v176m98-176v176"/>
        <path d="m114 73 49-28 49 28-49 29Z" fill="#dbeafe" opacity=".55"/>
      </svg>
    </div>
    
    <div className="relative px-7 pt-8">
      <Brand/>
      <p className="mt-5 text-sm font-extrabold tracking-[.15em] text-blue-700">FSKTM</p>
      <h1 className="mt-2 text-[37px] leading-[1.06] font-extrabold tracking-[-.055em]">Smart Lab &<br/>Space Tracker</h1>
      <p className="mt-4 max-w-[294px] text-[15px] leading-6 text-slate-600">Find, navigate and book spaces across your faculty, all in one place.</p>
    </div>
    <form onSubmit={submit} className="relative mt-6 space-y-3 px-7">
      <label className="block text-sm font-bold">Matric No. / Siswamail
        <span className="mt-2 flex min-h-[52px] items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 text-slate-600"><Icon name="mail" size={19}/><input required maxLength={254} disabled={busy} value={identifier} onChange={e => setIdentifier(e.target.value)} autoComplete="username" autoCapitalize="none" className="w-full min-w-0 py-3 text-sm text-slate-900 placeholder:text-slate-500" placeholder="Enter matric no. or email"/></span>
      </label>
      <div><label htmlFor="account-password" className="block text-sm font-bold">Password</label>
        <div className="mt-2 flex min-h-[52px] items-center gap-3 rounded-xl border border-slate-300 bg-white pl-3 pr-1 text-slate-600"><Icon name="lock" size={19}/><input id="account-password" required maxLength={256} disabled={busy} value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" type={show ? 'text' : 'password'} className="w-full min-w-0 py-3 text-sm text-slate-900 placeholder:text-slate-500" placeholder="Enter your password"/><button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className="grid size-11 shrink-0 place-items-center rounded-lg"><Icon name="eye" size={19}/></button></div>
      </div>
      {(error || serverError) && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm font-semibold text-rose-800">{error || serverError}</p>}
      <button disabled={busy} className={`${primary} mt-5 min-h-[52px] w-full disabled:opacity-60`} type="submit">{busy ? 'Signing in…' : 'Sign In'} <Icon name="arrow" size={17}/></button>
    </form>
    <div className="mt-auto h-8"/>
  </div>
}

function Plan({ block, floor, selected, select, thermal = false, filter = 'All', routeStep, statusFor, tall = false, planRooms, comfortFor }: {
  block: string; floor: string; selected?: Room; select?: (r: Room) => void; thermal?: boolean; filter?: string; routeStep?: number; statusFor: (r: Room) => Status; tall?: boolean; planRooms: Room[];comfortFor?:(r:Room)=>number;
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
      const look = statuses[thermal && !['locked','maintenance'].includes(current) ? ((comfortFor?comfortFor(r)<80:r.temp<22||r.temp>25) || r.people / r.cap > .8 ? 'warm' : 'available') : current]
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
function ReservationList({ entries, cancel, openRoom, emptyMessage = 'No bookings match this view.', userId, onPass }: { entries: Reservation[]; cancel: (key: string) => Promise<void>; openRoom: (id: string, navigate?: boolean) => void; emptyMessage?: string; userId?:string; onPass?:(key:string)=>void }) {
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  async function cancelEntry(key: string) {
    setPending(key); setError('')
    try { await cancel(key) } catch (problem) { setError(problem instanceof Error ? problem.message : 'Unable to cancel this reservation.') }
    finally { setPending('') }
  }
  return <>{error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{entries.length ? <ul className="divide-y divide-slate-200">{entries.map(r => <li key={r.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
    <div><p className="font-extrabold">{r.id} <span className={`ml-1 rounded-full px-2 py-1 text-xs ${r.cancelled ? 'bg-slate-100 text-slate-700' : 'bg-emerald-50 text-emerald-800'}`}>{r.cancelled ? 'Cancelled' : 'Confirmed'}</span></p><p className="mt-1 text-sm text-slate-600">{fmt(r.start)} – {fmt(r.end)} · {r.ownerName ?? r.owner}</p>{r.cancelReason&&<p className="mt-1 text-xs text-rose-700">{r.cancelReason}</p>}</div>
    <div className="flex flex-wrap gap-2">
      {!r.cancelled&&r.owner===userId&&onPass&&<button className={secondary} onClick={()=>onPass(r.key)}>Mobile pass</button>}
      <button className={secondary} aria-label={`View room ${r.id}`} onClick={() => openRoom(r.id)}>View room</button>
      {!r.cancelled && <><button className={secondary} aria-label={`Navigate to ${r.id}`} onClick={() => openRoom(r.id, true)}>Navigate</button><button disabled={!!pending} aria-label={`Cancel ${r.id} reservation at ${fmt(r.start)}`} className="min-h-11 rounded-lg border border-rose-200 bg-rose-50 px-3 text-sm font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-60" onClick={() => void cancelEntry(r.key)}>{pending === r.key ? 'Cancelling…' : 'Cancel reservation'}</button></>}
    </div>
  </li>)}</ul> : <p role="status" className="rounded-xl bg-slate-50 p-5 text-sm leading-6 text-slate-600">{emptyMessage}</p>}</>
}

function AdminWorkspace({ inventory, reservations, update, cancel, signOut, preview, openRoom, view, setView, floorId, roomNo, changeSelection, schedule, operations }: {
  inventory: Record<string, Room[]>; reservations: Reservation[];
  update: (floorId: string, item: Room) => Promise<void>; cancel: (key: string) => Promise<void>; signOut: () => void;
  preview: () => void; openRoom: (id: string, navigate?: boolean) => void;
  view: AdminSection; setView: (view: AdminSection) => void;
  floorId: string; roomNo: number; changeSelection: (floor: string, room: number) => void;
  schedule:NonNullable<AppData['schedule']>;operations:(tab?:OperationsTab)=>void;
}) {
  const [courseRoom, setCourseRoom] = useState('All rooms')
  const [bookingFilter, setBookingFilter] = useState('All reservations')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const list = inventory[floorId]
  const selected = list.find(r => r.n === roomNo) ?? list[0]
  const isMap = view === 'Floor Maps'
  const active = reservations.filter(r => !r.cancelled)
  const visibleReservations = reservations.filter(r => bookingFilter === 'All reservations' || (bookingFilter === 'Confirmed' ? !r.cancelled : r.cancelled))
  const visibleClasses = schedule.filter(c => courseRoom === 'All rooms' || c.id === courseRoom).sort((a, b) => a.start - b.start)
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (saving) return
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
    setSaving(true)
    try { await update(floorId, next); setMessage(`${codeFor(floorId, next)} saved to the database.`) }
    catch (problem) { setMessage(problem instanceof Error ? problem.message : 'Unable to save this room.') }
    finally { setSaving(false) }
  }
  return <div className="min-h-full bg-[#eef3fa] text-[#0f172a]">
    <header className="border-b border-slate-200 bg-white"><div className="flex items-center justify-between gap-3 px-4 py-4">
      <div className="flex min-w-0 items-center gap-3"><Brand small/><div><p className="text-sm font-extrabold tracking-[.08em] text-blue-700">FSKTM CAMPUS</p><p className="text-sm font-bold text-slate-600">Space Tracker</p></div></div>
      <button className={secondary} onClick={signOut}>Sign Out</button>
    </div></header>
    <div className="px-4 py-5">
      <section className="relative isolate overflow-hidden rounded-2xl bg-[#11234a] px-5 py-6 text-white">
        <svg aria-hidden="true" viewBox="0 0 240 180" className="pointer-events-none absolute right-0 bottom-0 -z-10 h-full w-1/2 text-blue-400/30" fill="none" stroke="currentColor"><path d="m172 8 96 53-96 53-96-53 96-53Zm0 23 96 53-96 53-96-53 96-53Zm0 23 96 53-96 53-96-53 96-53Zm0 23 96 53-96 53-96-53 96-53ZM76 61v69m96-61v107m48-141v121m-96-121v121"/></svg>
        <span className="inline-flex items-center gap-2 rounded-full bg-blue-950 px-3 py-1 text-xs font-extrabold text-blue-100"><span className="size-2 rounded-full bg-emerald-400"/> FACULTY WORKSPACE</span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-[-.045em]">Faculty Admin</h1>
        <p className="mt-2 text-sm leading-6 text-blue-100">Manage rooms, bookings, and layouts. Changes are saved in the database and appear in the student view.</p>
        <button className={`${secondary} mt-4`} onClick={preview}>Preview Student View <Icon name="arrow" size={17}/></button>
        <button className={`${secondary} mt-3`} onClick={()=>operations()}>Operations & analytics <Icon name="arrow" size={17}/></button>
      </section>
      <div className="mt-4 grid grid-cols-3 gap-2">{[
        ['Rooms', Object.values(inventory).reduce((n, g) => n + g.length, 0)],
        ['Active bookings', active.length],
        ['Sample classes', schedule.length],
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
            <label className="min-w-0 text-sm font-bold">Floor<select className={field} value={floorId} onChange={e => { changeSelection(e.target.value, roomNo); setMessage('') }}>{floorIds.map(f => <option key={f} value={f}>Block {f[0]} · L{f[1]}</option>)}</select></label>
            <label className="min-w-0 text-sm font-bold">Room<select className={field} value={roomNo} onChange={e => { changeSelection(floorId, Number(e.target.value)); setMessage('') }}>{list.map(r => <option key={r.n} value={r.n}>{codeFor(floorId, r)} · {r.label}</option>)}</select></label>
          </div>
          <div className="mt-4 grid items-start gap-4">
            {isMap && <div className="min-w-0 rounded-xl border border-[#dce6f3] bg-[#edf3fb] bg-[radial-gradient(#afc2da_0.8px,transparent_0.8px)] bg-size-[12px_12px] p-3"><div className="mb-2 text-sm font-extrabold text-slate-700">Block {floorId[0]} · Level {floorId[1]}</div><Plan block={floorId[0]} floor={`L${floorId[1]}`} planRooms={list} selected={selected} select={r => { changeSelection(floorId, r.n); setMessage('') }} statusFor={r => r.status} tall/></div>}
            <form className="grid min-w-0 grid-cols-2 gap-3 rounded-xl border border-slate-200 p-3" key={`${view}-${floorId}-${roomNo}`} onSubmit={save}>
              {isMap ? ([['x', 'Horizontal position', 23, 263], ['y', 'Vertical position', selected.y < 120 ? 46 : 145, selected.y < 120 ? 64 : 171], ['w', 'Room width', 56, 130], ['h', 'Room height', 47, 73]] as const).map(([key, label, min, max]) => <label key={key} className="min-w-0 text-sm font-bold">{label}<input className={field} name={key} type="number" min={min} max={max} required defaultValue={selected[key]}/></label>) : <>
                <label className="col-span-2 text-sm font-bold">Room name<input className={field} name="label" maxLength={42} required defaultValue={selected.label}/></label>
                <label className="min-w-0 text-sm font-bold">Room type<select className={field} name="kind" defaultValue={selected.kind}><option>Lab</option><option>Discussion</option></select></label>
                <label className="min-w-0 text-sm font-bold">Status<select className={field} name="status" defaultValue={selected.status}>{Object.entries(statuses).map(([key, state]) => <option key={key} value={key}>{state.label}</option>)}</select></label>
                {([['cap', 'Capacity', 1, 250, 1], ['people', 'Occupancy', 0, 250, 1], ['temp', 'Temperature (°C)', 10, 45, 0.1]] as const).map(([key, label, min, max, step]) => <label key={key} className="min-w-0 text-sm font-bold">{label}<input className={field} name={key} type="number" min={min} max={max} step={step} required defaultValue={selected[key]}/></label>)}
              </>}
              <button disabled={saving} className={`${primary} col-span-2 justify-self-start disabled:opacity-60`} type="submit">{saving ? 'Saving…' : isMap ? 'Save floor layout' : 'Save room details'}</button>
              {message && <p className="col-span-2 rounded-lg bg-blue-50 p-2 text-sm font-semibold text-blue-900" role="status">{message}</p>}
            </form>
          </div>
        </>}
        {view === 'Reservations' && <>
          <label className="mt-4 block max-w-64 text-sm font-bold">Status filter<select className={field} value={bookingFilter} onChange={e => setBookingFilter(e.target.value)}>{['All reservations', 'Confirmed', 'Cancelled'].map(s => <option key={s}>{s}</option>)}</select></label>
          <div className="mt-3"><ReservationList entries={visibleReservations} openRoom={openRoom} cancel={async key => { await cancel(key); setMessage('Reservation cancelled. Its time slot has been released.') }}/></div>
        </>}
        {view === 'Timetable' && <>
          <label className="mt-4 block max-w-64 text-sm font-bold">Filter by room<select className={field} value={courseRoom} onChange={e => setCourseRoom(e.target.value)}><option>All rooms</option>{floorIds.flatMap(f => inventory[f].map(r => <option key={codeFor(f, r)}>{codeFor(f, r)}</option>))}</select></label>
          <p className="mt-3 text-sm leading-6 text-slate-600">{visibleClasses.length} {visibleClasses.length === 1 ? 'class' : 'classes'} · Simulated course and venue assignments.</p><button className={`${secondary} mt-3`} onClick={()=>operations('Timetable')}>Manage schedules & student enrollments</button>
          {visibleClasses.length ? <ul className="mt-2 divide-y divide-slate-200">{visibleClasses.map(c => <li key={`${c.id}-${c.start}`} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><p className="text-sm font-extrabold text-blue-700">{c.code} · {c.id}</p><p className="font-bold">{c.title}</p></div><span className="text-sm font-semibold text-slate-600">{fmt(c.start)} – {fmt(c.end)}</span></li>)}</ul> : <p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">No sample classes scheduled for this room.</p>}
        </>}
      </section>
    </div>
  </div>
}

export default function App() {
  const [navigation, navigate] = useNavigation()
  const session = useSession()
  const { user } = session
  const { data, loading: dataLoading, error: dataError, refresh, book, cancel: cancelBooking, updateRoom } = useAppData(user)
  const platform=usePlatform(user,refresh)
  const graph=useMemo(()=>buildGraph(data.inventory),[data.inventory])
  const origin=navigation.originNode??graph.nodes.find(node=>node.floor==='B1'&&node.label==='Main Entrance')?.id??graph.nodes.find(node=>node.kind==='entrance')!.id
  const role = user?.role ?? null
  const screen = !role ? 'login' : ['admin','operations'].includes(navigation.screen) && role !== 'Faculty Admin' ? 'campus-map' : navigation.screen
  const floorId = navigation.floor
  const block = floorId[0]
  const floor = `L${floorId[1]}`
  const roomNo = navigation.room
  const { inventory, reservations } = data
  const [thermal, setThermal] = useState(false)
  const [filter, setFilter] = useState('All')
  const [expanded, setExpanded] = useState(false)
  const duration = navigation.duration
  const start = navigation.start
  const clock=data.clock??demoTime
  const bookingsFrom = navigation.from
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [passKey,setPassKey]=useState<string|null>(null)
  const passBooking=reservations.find(r=>r.key===passKey&&r.owner===user?.id)
  const frame = useRef<HTMLElement>(null)
  const planRooms = inventory[floorId]
  const room = planRooms.find(r => r.n === roomNo) ?? planRooms[3]
  const matchingRooms = planRooms.filter(r => roomMatches(filter, r))
  const showRoom = matchingRooms.includes(room)
  const idFor = (r: Room) => codeFor(floorId, r)
  const id = idFor(room)
  const confirmed = reservations.some(r => r.key === navigation.reservation && r.owner === user?.id && !r.cancelled && r.id === id && r.start === start && r.end === start + duration)
  const confirmedBookings = reservations.filter(r => !r.cancelled)
  const busySlots = [...(data.schedule??timetable), ...confirmedBookings]
  const statusFor = (r: Room): Status => data.blockouts?.some(b=>b.active&&b.roomId===idFor(r)&&b.start<=clock&&b.end>clock)?'maintenance':r.status === 'locked' ? 'locked' : busySlots.some(b => b.id === idFor(r) && b.start <= clock && b.end > clock) ? 'occupied' : r.people>=r.cap?'occupied':r.status
  const status = statusFor(room)
  const blocks = busySlots.filter(r => r.id === id)
  const canBook = !roomBookingProblem(data,id)
  const clash = bookingProblem(data, { id, start, duration })
  const freeUntil = Math.min(1200, ...blocks.filter(b => b.start >= clock).map(b => b.start),...(data.blockouts??[]).filter(b=>b.active&&b.roomId===id&&b.start>=clock).map(b=>b.start))
  const go = (next: Screen, patch: Partial<Navigation> = {}, replace = false) => {
    navigate({ ...navigation, ...patch, screen: next }, replace)
  }
  useEffect(() => {
    frame.current?.scrollTo(0, 0)
    frame.current?.focus({ preventScroll: true })
    document.title = `${{ login: 'Sign In', 'campus-map': 'Explore FSKTM', map: 'Book a space', route: 'Directions', booking: 'Book this room', admin: 'Faculty Admin', 'my-bookings': 'My bookings', operations:'Campus operations', timetable:'My timetable', environment:'Room environment' }[screen]} · Smart Lab Tracker`
  }, [screen])
  const selectRoom = (r: Room) => {
    go(screen, { room: r.n, reservation: undefined, step: 0 }, true)
    setExpanded(false)
  }
  const setStart = (value: number) => go('booking', { start: value }, true)
  const setDuration = (value: number) => go('booking', { duration: value }, true)
  const changeFilter = (value: string) => {
    setFilter(value)
    const first = planRooms.find(r => roomMatches(value, r))
    if (!roomMatches(value, room) && first) selectRoom(first)
  }
  const changeFloor = (next: string) => {
    const nextRooms = inventory[next]
    const first = nextRooms.find(r => r.n === roomNo && roomMatches(filter, r)) ?? nextRooms.find(r => roomMatches(filter, r))
    go(screen, { floor: next, room: first?.n ?? roomNo, reservation: undefined, place: undefined, step: 0 }, true)
    setExpanded(false)
  }
  const navigateTo=(destinationNode:string)=>{
    const target=graph.nodes.find(node=>node.id===destinationNode)
    go('route',{originNode:origin,destinationNode,routeIndex:0,floor:target?.floor??floorId,place:target?.placeIndex})
  }
  const route = () => navigateTo(`room:${id}`)
  const openBookingFor = (roomId:string) => {
    setBookingError('')
    const bookingDuration=Math.min(60,data.roomRules?.[roomId]?.maxDuration??120)
    const candidate = Array.from({ length: 48 }, (_, i) => 480 + i * 15).find(m => !bookingProblem(data, { id:roomId, start: m, duration: bookingDuration }))
    go('booking', {floor:roomId.slice(0,2),room:Number(roomId.slice(3)),start:candidate??Math.min(1185,Math.ceil(clock/15)*15),duration:bookingDuration,reservation:undefined})
  }
  const openBooking=()=>openBookingFor(id)
  const enter = async (identifier: string, password: string) => {
    const account = await session.signIn(identifier, password)
    const value = account.role
    setActionError('')
    const next = navigation.screen
    go(next === 'login' || (['admin','operations'].includes(next) && value !== 'Faculty Admin') ? value === 'Faculty Admin' ? 'admin' : 'campus-map' : next, {}, true)
  }
  const signOut = async () => {
    try {
      await session.signOut()
      setFilter('All'); setThermal(false); setExpanded(false)
      setNotice(''); setActionError('')
      setPassKey(null)
      navigate(defaultNavigation, true)
    } catch (problem) { setActionError(problem instanceof Error ? problem.message : 'Unable to sign out. Please try again.') }
  }
  const confirm = async () => {
    if (clash || confirmed || confirming) return
    setConfirming(true); setBookingError('')
    try {
      const result = await book({ id, start, duration })
      go('booking', { reservation: result.key }, true)
    } catch (problem) { setBookingError(problem instanceof Error ? problem.message : 'Unable to reserve this room.') }
    finally { setConfirming(false) }
  }
  const cancel = async (key: string) => {
    await cancelBooking(key)
    setNotice('Reservation cancelled. Its time slot is available again.')
  }
  const mapLegend = thermal ? [['Comfortable', '#10B981'], ['Fair / crowded', '#F59E0B'], ['Locked', '#64748B'],['Maintenance','#7C3AED']] : Object.values(statuses).map(s => [s.label, s.dot])
  const openReservations = (from: 'map' | 'campus-map') => { setNotice(''); go('my-bookings', { from }) }
  const openRoom = (code: string, directions = false) => {
    setFilter('All'); setExpanded(false)
    if(directions){navigateTo(`room:${code}`);return}
    go('map', { floor: code.slice(0, 2), room: Number(code.slice(3)), reservation: undefined, place: undefined })
  }
  const browseRooms = () => { setFilter('All'); go('map', { reservation: undefined }) }
  const detailContent = status === 'available' || status === 'warm' ? `Free until ${fmt(freeUntil)}` : status === 'locked' ? 'Staff access only' : status==='maintenance'?'Maintenance blockout':'In use at the simulated time'
  const showDestination=(nodeId:string)=>{
    const node=graph.nodes.find(n=>n.id===nodeId)
    if(!node)return
    if(node.placeIndex!==undefined)go('campus-map',{floor:node.floor,place:node.placeIndex})
    else if(node.roomId)openRoom(node.roomId)
    else go('campus-map',{floor:node.floor,place:undefined})
  }
  const skipRoom=()=>{
    const next=planRooms.find(r=>r.n!==room.n&&!roomBookingProblem(data,idFor(r)))
    if(next)openBookingFor(idFor(next));else setBookingError('No other bookable rooms on this floor. Choose another floor to continue.')
  }

  const mapView = <div className="relative flex min-h-full flex-col bg-[#F8FAFC]">
    
    <div className="flex items-center justify-between gap-3 px-5 pt-3">
      <div><p className="text-xs font-bold text-blue-700">SIMULATED LIVE · {fmt(clock)}</p><h2 className="mt-0.5 text-[26px] leading-tight font-extrabold tracking-[-.05em]">Book a space</h2></div>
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
      <Plan block={block} floor={floor} planRooms={planRooms} selected={showRoom ? room : undefined} select={selectRoom} thermal={thermal} filter={filter} statusFor={statusFor} comfortFor={r=>platform.value?.readings[idFor(r)]?.comfortScore??100}/>
    </div>
    <div className="mx-5 my-1 flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-1">{mapLegend.map(([label, dot]) => <span key={label} className="flex items-center gap-1.5 text-xs font-bold text-slate-700"><span className="size-2 rounded-full" style={{ background: dot }}/>{label}</span>)}</div>
    {!showRoom ? <div className="mt-auto rounded-t-3xl border border-slate-200 bg-white p-5"><p role="status" className="text-sm font-bold">No rooms match this filter on this floor.</p><button className={`${secondary} mt-2`} onClick={() => changeFilter('All')}>Show all rooms</button></div> : <div className="relative mt-auto rounded-t-[26px] border border-slate-200 bg-white px-5 pt-3 pb-3 shadow-[0_-5px_23px_#233a6410]">
      <RoomTitle room={room} id={id} status={status}/>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-slate-700"><span className="flex items-center gap-1.5"><Icon name="temp" size={16}/>{room.temp.toFixed(1)}°C</span><span className="flex items-center gap-1.5"><Icon name="user" size={16}/>{room.people} of {room.cap} seats used</span></div>
      <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-slate-600"><Icon name="clock" size={15}/>{detailContent}</p>
      <div className="mt-3"><EnvironmentCard sample={platform.value?.readings[id]} compact/></div>
      {data.roomRules?.[id]?.note&&<p className="mt-2 rounded-lg bg-blue-50 p-2 text-xs text-blue-900">Room rules: {data.roomRules[id].note}</p>}
      {!canBook&&<p className="mt-2 text-xs text-rose-800">{roomBookingProblem(data,id)}</p>}
      <button type="button" aria-expanded={expanded} aria-controls="room-details" onClick={() => setExpanded(!expanded)} className="flex min-h-11 items-center gap-1.5 text-sm font-bold text-blue-800"><Icon name="chevron" size={16}/>{expanded ? 'Hide room details' : 'Show room details'}</button>
      <p hidden={!expanded} id="room-details" className="mb-2 text-sm leading-5 text-slate-700">Block {block}, Level {floor[1]}. {roomBookingProblem(data,id)||'Choose an available slot to reserve this space. Room rules and timetable conflicts are checked by the server.'}</p>
      <div className="mt-2 grid grid-cols-2 gap-2"><button onClick={route} className={secondary}><Icon name="nav" size={17}/>Get directions</button><button disabled={!canBook} onClick={openBooking} className={`${primary} disabled:bg-slate-200 disabled:text-slate-700`}><Icon name="calendar" size={17}/>{canBook ? 'Book this room' : room.status === 'locked' ? 'Room locked' : room.kind === 'Lab' ? 'Not bookable' : 'Room occupied'}</button></div>
    </div>}
    <StudentNav active="book" onExplore={() => go('campus-map')} onBook={browseRooms} onReservations={() => openReservations('map')}/>
  </div>
  const routeView = <RouteView data={data} origin={origin} destination={navigation.destinationNode??`room:${id}`} accessible={navigation.stepFree??false} index={navigation.routeIndex??0} onChange={(from,to,accessible)=>go('route',{originNode:from,destinationNode:to,stepFree:accessible,routeIndex:0},true)} onStep={routeIndex=>go('route',{routeIndex},true)} onBack={()=>go('campus-map')} onDestination={showDestination}/>
  const bookingView = <div className="relative isolate flex min-h-full flex-col bg-[#e9f0fa] pt-20" onKeyDown={e => { if (e.key === 'Escape' && !confirming) go('map') }}>
    <div aria-hidden="true" className="absolute inset-0 -z-20"><div className="px-5"><Plan block={block} floor={floor} planRooms={planRooms} selected={room} statusFor={statusFor}/></div></div>
    <div className="absolute inset-0 -z-10 bg-[#142443]/35"/>
    <section aria-label="Instant booking drawer" className="mt-auto rounded-t-[29px] border border-slate-200 bg-white px-5 pt-3 pb-8 shadow-[0_-10px_30px_#14244333]">
      <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon name="calendar" size={20}/></span><h2 className="text-[23px] font-extrabold tracking-[-.045em]">Book this room</h2></div><button disabled={confirming} aria-label="Close booking" className={iconButton} onClick={() => go('map')}><Icon name="close" size={18}/></button></div>
      <SwipeBookingCard disabled={confirming||confirmed||!!clash} onBook={()=>void confirm()} onSkip={skipRoom}><div className="rounded-xl bg-white"><RoomTitle room={room} id={id} status={status}/><p className="mt-1 text-sm font-medium text-slate-600">Block {block} · Level {floor.slice(1)} · {room.cap} seats</p></div><p className="mt-3 text-sm font-bold text-blue-800">{fmt(start)}–{fmt(start+duration)} · {duration} minutes</p></SwipeBookingCard>
      <div className="mt-3"><EnvironmentCard sample={platform.value?.readings[id]} compact/></div>
      <div className="mt-4"><h3 className="text-sm font-extrabold">Time-slot timeline</h3><div className="relative mt-3 h-5 overflow-hidden rounded-md bg-emerald-50" aria-label="Timeline from 8 AM to 8 PM"><div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0,transparent_calc(16.666%_-_1px),#a7c4bc_calc(16.666%_-_1px),#a7c4bc_16.666%)]"/>{blocks.map((b, i) => <span key={i} className="absolute inset-y-0 bg-[#fca5a5]" style={{ left: `${(b.start-480)/7.2}%`, width: `${(b.end-b.start)/7.2}%` }}/>)}
        <span className={`absolute inset-y-0 rounded-sm border-2 border-white ${clash && !confirmed ? 'bg-rose-700' : 'bg-blue-600'}`} style={{ left: `${(start-480)/7.2}%`, width: `${duration/7.2}%` }}/></div>
        <div className="mt-1 flex justify-between text-xs font-bold text-slate-600">{['8 AM','10 AM','12 PM','2 PM','4 PM','6 PM','8 PM'].map(t => <span key={t}>{t}</span>)}</div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-slate-600">{[['Available','#10B981'],['Class / booked','#EF4444'],['Selected','#2563EB']].map(([t,c]) => <span key={t} className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{background:c}}/>{t}</span>)}</div>
      </div>
      <label className="mt-3 flex items-center justify-between gap-2 text-sm font-extrabold">Start time<select disabled={confirmed || confirming} value={start} onChange={e => { setBookingError(''); setStart(Number(e.target.value)) }} className="min-h-11 rounded-lg border border-slate-300 bg-white px-2 text-sm font-bold text-slate-800">{Array.from({ length: 48 }, (_, i) => 480 + i * 15).map(m => <option key={m} value={m}>{fmt(m)}</option>)}</select></label>
      <div className="mt-2"><p className="mb-1 text-sm font-extrabold">Duration</p><div className="grid grid-cols-3 gap-2">{[30,60,120].map((d,i) => <button disabled={confirmed || confirming} key={d} aria-pressed={d === duration} onClick={() => { setBookingError(''); setDuration(d) }} className={`min-h-11 rounded-lg border text-sm font-extrabold ${d === duration ? 'border-blue-300 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-700'}`}>{['30 minutes','1 hour','2 hours'][i]}</button>)}</div></div>
      <div aria-live="polite" className={`mt-3 flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold ${!confirmed && clash ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-emerald-800'}`}><Icon name={!confirmed && clash ? 'clock' : 'check'} size={18}/>{confirmed ? `Booked · ${fmt(start)} – ${fmt(start + duration)}` : clash || 'This time is available'}</div>
      {bookingError && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm font-bold text-rose-800">{bookingError}</p>}
      <button disabled={confirming || (!confirmed && !!clash)} onClick={confirmed ? () => openReservations('map') : confirm} className={`${primary} mt-3 min-h-[50px] w-full disabled:bg-slate-300 disabled:text-slate-700`}>{confirming ? 'Booking…' : confirmed ? 'View my bookings' : 'Confirm booking'}<Icon name={confirmed ? 'arrow' : 'check'} size={18}/></button>
      {confirmed&&navigation.reservation&&<button className={`${secondary} mt-2 w-full`} onClick={()=>setPassKey(navigation.reservation!)}>Get mobile access pass</button>}
    </section>
  </div>
  const myBookings = <div className="flex min-h-full flex-col bg-[#f7f9fc] text-slate-900"><div className="flex-1 px-4 py-5 min-[900px]:px-7">
    <div className="flex items-center justify-between gap-3"><button className={secondary} onClick={() => go(bookingsFrom)}><Icon name="back" size={18}/>{bookingsFrom === 'map' ? 'Back to rooms' : 'Back to map'}</button><button className={secondary} onClick={signOut}>Sign Out</button></div>
    <h1 className="mt-5 text-3xl font-extrabold tracking-[-.045em]">My bookings</h1><p className="mt-1 text-sm leading-6 text-slate-600">Your spaces and plans, all in one place.</p>
    {notice && <p role="status" className="mt-3 rounded-lg bg-blue-50 p-3 text-sm font-bold text-blue-900">{notice}</p>}
    <section aria-label="Your bookings" className="mt-4 rounded-2xl border border-slate-200 bg-white px-4 py-2"><ReservationList entries={reservations.filter(r => r.owner === user?.id)} cancel={cancel} openRoom={openRoom} userId={user?.id} onPass={setPassKey} emptyMessage="No bookings yet. Find a space to make your first booking."/></section>
    <button className={`${primary} mt-4 w-full`} onClick={browseRooms}>Browse spaces <Icon name="arrow" size={17}/></button>
    </div><StudentNav active="reservations" onExplore={() => go('campus-map')} onBook={browseRooms} onReservations={() => openReservations(bookingsFrom)}/>
  </div>
  const content: Record<Screen, ReactNode> = {
    login: <Login enter={enter} serverError={session.error}/>,
    'campus-map': <CampusMap initialFloor={floorId} selectedPlace={navigation.place} selectPlace={(place, nextFloor) => go('campus-map', { floor: nextFloor, place }, true)} openBookingDemo={nextFloor => { setFilter('All'); go('map', { floor: nextFloor, room: 4, reservation: undefined }) }} openReservations={nextFloor => { setNotice(''); go('my-bookings', { floor: nextFloor, from: 'campus-map' }) }} signOut={signOut} platform={platform.value} locations={graph.nodes} origin={origin} onOrigin={originNode=>go('campus-map',{originNode},true)} onNavigate={navigateTo} onNextClass={()=>{if(platform.value?.nextClass)navigateTo(platform.value.nextClass.venueNodeId)}} onTimetable={()=>go('timetable')} onEnvironment={()=>go('environment')} onBookRoom={openBookingFor}/>,
    map: mapView,
    route: routeView,
    booking: bookingView,
    admin: <AdminWorkspace inventory={inventory} reservations={reservations} update={updateRoom} cancel={cancel} signOut={signOut} preview={() => { setFilter('All'); go('map') }} openRoom={openRoom} view={navigation.section} setView={section => go('admin', { section })} floorId={floorId} roomNo={roomNo} changeSelection={(nextFloor, nextRoom) => go('admin', { floor: nextFloor, room: nextRoom }, true)} schedule={data.schedule??timetable} operations={opsTab=>go('operations',{opsTab:opsTab??'Overview'})}/>,
    'my-bookings': myBookings,
    operations:platform.value?<AdminControlCenter data={data} platform={platform.value} tab={navigation.opsTab??'Overview'} onTab={opsTab=>go('operations',{opsTab})} command={platform.command} onBack={()=>go('admin')} onRoom={code=>go('admin',{floor:code.slice(0,2),room:Number(code.slice(3)),section:'Rooms'})}/>:<p role="status" className="p-6">Loading campus operations…</p>,
    timetable:<CampusActivity mode="timetable" data={data} platform={platform.value} onMap={()=>go('campus-map')} onBook={browseRooms} onBookings={()=>openReservations('campus-map')} onRoom={openRoom} onNavigate={navigateTo}/>,
    environment:<CampusActivity mode="environment" data={data} platform={platform.value} onMap={()=>go('campus-map')} onBook={browseRooms} onBookings={()=>openReservations('campus-map')} onRoom={openRoom} onNavigate={navigateTo}/>,
  }
  return <div className="grid min-h-dvh place-items-center bg-[#eaf0f8] text-[#0F172A]">
    <main key={screen} data-app-screen={screen} ref={frame} tabIndex={-1} className={`relative h-[min(844px,100dvh)] w-full max-w-[390px] overflow-x-hidden overflow-y-auto overscroll-y-contain bg-white [scroll-padding-block:4rem] focus:outline-none min-[410px]:rounded-[24px] min-[410px]:shadow-[0_8px_36px_#1e3a5f29] ${['campus-map','route','operations','environment','timetable'].includes(screen) ? 'min-[900px]:max-w-[1100px]' : screen === 'my-bookings' ? 'min-[900px]:max-w-[760px]' : ''}`}>
      {actionError && <p role="alert" className="bg-rose-50 p-3 text-sm font-semibold text-rose-800">{actionError}</p>}
      {user && screen !== 'login' && <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-100 bg-white px-4 py-2 text-xs font-semibold text-slate-600"><span>{user.name} · {user.matricNo}</span><span className="rounded-full bg-blue-50 px-2 py-1 text-blue-700">Simulated · {fmt(clock)}</span></div>}
      {user&&((dataError&&!dataLoading)||platform.error)&&<p role="status" className="bg-amber-50 px-4 py-2 text-xs text-amber-800">Updates are delayed. Showing the last available campus data.</p>}
      {role === 'Faculty Admin' && !['admin','operations','login'].includes(screen) && <div className="flex items-center justify-between gap-2 border-b border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-900"><span>Student preview</span><button className="min-h-11 rounded-lg px-3 underline" onClick={() => go('admin')}>Return to Admin</button></div>}
      {session.loading || (user && dataLoading && !dataError) ? <p role="status" className="p-8 text-center font-semibold text-slate-600">Loading your account…</p> : user && dataError&&dataLoading ? <div className="p-6"><p role="alert" className="text-sm text-rose-800">{dataError}</p><button className={`${secondary} mt-4`} onClick={() => void refresh().catch(problem => setActionError(problem.message))}>Try again</button></div> : content[screen]}
    </main>
    {passBooking&&user&&<AccessPass key={passBooking.key} booking={passBooking} minute={clock} onClose={()=>setPassKey(null)} onChanged={async()=>{await platform.refresh();await refresh()}}/>}
  </div>
}
