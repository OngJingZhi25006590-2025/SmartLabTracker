import { bounds, category, colors, floorIds, floorName, floors, labelPosition, pointString, toPoints } from './campus'
import { codeFor, roomMatches, statuses, type Room, type Status } from './model'
import { roomForPlace } from './routing'

export default function FacultyPlan({ floorId, rooms, selected, onSelect, thermal = false, filter = 'All', statusFor, comfortFor }: {
  floorId: string; rooms: Room[]; selected?: Room; onSelect?: (room: Room) => void;
  thermal?: boolean; filter?: string; statusFor: (room: Room) => Status; comfortFor?: (room: Room) => number;
}) {
  const id = floorIds.find(value => value === floorId) ?? 'B2'
  const data = floors[id]
  const [x, y, right, bottom] = bounds(toPoints(data.outline))
  const mapped = new Map<number, Room>()
  data.places.forEach((_, index) => {
    const roomId = roomForPlace(id, index)
    const room = rooms.find(item => codeFor(id, item) === roomId)
    if (room) mapped.set(index, room)
  })
  const additional = rooms.filter(room => ![...mapped.values()].some(item => item.n === room.n) && roomMatches(filter, room))
  const sampleSelected = selected && ![...mapped.values()].some(room => room.n === selected.n)
  return <div className="min-w-0">
    <svg role="group" aria-label={`Faculty floor plan, ${floorName(id)}`} viewBox={`${x-30} ${y-30} ${right-x+60} ${bottom-y+60}`} className="block h-[330px] w-full min-[600px]:h-[410px]">
      <polygon points={pointString(data.outline)} fill="white" stroke="#577597" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
      {data.places.map(([name, shape, code], index) => {
        const room = mapped.get(index)
        const visible = !room || roomMatches(filter, room)
        const current = room ? statusFor(room) : undefined
        const comfort = room && thermal && current && !['locked', 'maintenance'].includes(current)
          ? (comfortFor ? comfortFor(room) >= 80 : room.temp >= 22 && room.temp <= 25) ? 'available' : 'warm' : current
        const look = comfort ? statuses[comfort] : undefined
        const [baseFill, ink] = colors[category(name)]
        const active = room && selected?.n === room.n
        const interactive = !!room && !!onSelect && visible
        const [left, top, far, low] = bounds(toPoints(shape))
        const [labelX, labelY] = labelPosition(shape)
        return <g key={index} role={interactive ? 'button' : undefined} tabIndex={interactive ? 0 : undefined}
          aria-label={interactive ? `${room.label} ${codeFor(id, room)}, ${statuses[current!].label}` : undefined}
          aria-pressed={interactive ? !!active : undefined}
          onClick={interactive ? () => onSelect(room) : undefined}
          onKeyDown={interactive ? event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(room) } } : undefined}
          className={interactive ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700' : ''}>
          <title>{name}{code ? ` · ${code}` : ''}{room ? ` · ${codeFor(id, room)}` : ''}</title>
          <polygon points={pointString(shape)} fill={!visible ? '#f1f5f9' : active ? '#bfdbfe' : look?.fill ?? baseFill}
            stroke={active ? '#1d4ed8' : look?.line ?? ink} strokeWidth={active ? 2.5 : .8} vectorEffect="non-scaling-stroke"/>
          {(code || /^(stairs|lift|foyer|lobby|toilet|office)$/i.test(name)) && <text
            x={labelX} y={name === 'Foyer' && id === 'A3' ? 950 : labelY}
            dominantBaseline="central" textAnchor="middle" fill={active ? '#1e3a8a' : look?.text ?? ink}
            fontSize={Math.min(36, (far-left-8)/((code ?? name).length*.85), (low-top)*.6)} fontWeight="800" className="pointer-events-none">{code ?? name}</text>}
        </g>
      })}
    </svg>
    {sampleSelected && <p className="mx-2 mb-2 rounded-lg bg-white p-2 text-xs leading-5 text-slate-600">{selected.label} is a sample space without a verified position on this faculty plan.</p>}
    {!!additional.length && onSelect && <div className="m-2 rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-xs font-bold text-slate-600">Other test spaces</p><div className="mt-2 flex flex-wrap gap-2">{additional.map(room => <button key={room.n}
        aria-label={`${room.label} ${codeFor(id, room)}, ${statuses[statusFor(room)].label}`} aria-pressed={selected?.n === room.n}
        className={`min-h-11 rounded-lg border px-3 text-xs font-bold ${selected?.n === room.n ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-200 bg-white text-slate-700'}`}
        onClick={() => onSelect(room)}>{codeFor(id, room)} · {room.label}</button>)}</div>
    </div>}
  </div>
}
