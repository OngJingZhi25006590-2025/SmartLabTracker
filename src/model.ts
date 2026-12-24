import type { RoomRule, Blockout } from './platform-types.ts'

const statuses = {
  available: { label: 'Available', dot: '#10B981', fill: '#DDF7ED', line: '#77C8AB', text: '#115E49' },
  warm: { label: 'Warm', dot: '#F59E0B', fill: '#FFF1D5', line: '#E7BD73', text: '#854D0E' },
  occupied: { label: 'Occupied', dot: '#EF4444', fill: '#FDE5E7', line: '#E7A0A6', text: '#9F2637' },
  locked: { label: 'Locked', dot: '#64748B', fill: '#E9EEF5', line: '#AAB9CC', text: '#475569' },
  maintenance: { label: 'Maintenance', dot: '#7C3AED', fill: '#F0E7FF', line: '#C4A9EF', text: '#5B21B6' },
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
type Reservation = { key: string; id: string; start: number; end: number; owner: string; ownerName?: string; cancelled?: boolean; cancelReason?: string; createdAt?: number }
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


export { statuses, rooms, student, demoTime, floorIds, codeFor, courseSource, timetable, sampleReservations, filters, roomMatches, routeSteps, fmt }
export type { Status, Room, Reservation }

export type AppData = {
  version: 1; inventory: Record<string, Room[]>; reservations: Reservation[];
  clock?: number;
  schedule?: { id: string; code: string; title: string; start: number; end: number }[];
  blockouts?: Blockout[];
  roomRules?: Record<string, RoomRule>;
  bookingPermissions?: Record<string, boolean>;
}
export type BookingRequest = { id: string; start: number; duration: number }
export function createAppData(): AppData {
  return {
    version: 1,
    inventory: Object.fromEntries(floorIds.map(f => [f, rooms.map(room => ({ ...room }))])),
    reservations: sampleReservations.map(reservation => ({ ...reservation })),
  }
}

export function roomBookingProblem(data: AppData, id: string): string {
  const room = data.inventory[id.slice(0, 2)]?.find(r => codeFor(id.slice(0, 2), r) === id)
  const rule = data.roomRules?.[id]
  if (!room || !(rule?.bookable ?? room.kind === 'Discussion') || ['locked', 'occupied', 'maintenance'].includes(room.status)) return 'This room is not available for booking.'
  if (data.bookingPermissions?.[id] === false) return 'You do not have permission to book this room.'
  return ''
}

export function bookingProblem(data: AppData, request: BookingRequest): string {
  const { id, start, duration } = request
  const eligibility = roomBookingProblem(data, id)
  if (eligibility) return eligibility
  const rule = data.roomRules?.[id]
  const now = data.clock ?? demoTime
  if (!Number.isInteger(start) || start % 15 !== 0 || ![30, 60, 120].includes(duration)) return 'Choose a valid start time and duration.'
  if (start < now) return `Choose ${fmt(now)} or later on the simulated day.`
  if (duration > (rule?.maxDuration ?? 120)) return `This room allows bookings up to ${rule!.maxDuration} minutes.`
  if (start + duration > 1200) return 'Choose an earlier time. Booking closes at 8:00 PM.'
  const blockout = data.blockouts?.find(b => b.active && b.roomId === id && start < b.end && start + duration > b.start)
  if (blockout) return `Maintenance blockout · ${fmt(blockout.start)} – ${fmt(blockout.end)} · ${blockout.reason}`
  const room = data.inventory[id.slice(0, 2)].find(r => codeFor(id.slice(0, 2), r) === id)!
  if (start <= now && room.people >= room.cap) return 'This room is full at the selected start time.'
  const busy = [...(data.schedule ?? timetable), ...data.reservations.filter(r => !r.cancelled)]
  const buffer = rule?.bufferMinutes ?? 0
  const overlap = busy.find(b => b.id === id && start < b.end + buffer && start + duration + buffer > b.start)
  return overlap ? `${'code' in overlap ? 'Class' : 'Reservation'} clash · ${fmt(overlap.start)} – ${fmt(overlap.end)}` : ''
}

export function reserve(data: AppData, request: BookingRequest, key: string, owner = student): AppData {
  if (data.reservations.some(r => r.key === key) || bookingProblem(data, request)) return data
  return { ...data, reservations: [...data.reservations, { key, id: request.id, start: request.start, end: request.start + request.duration, owner, createdAt: Date.now() }] }
}

export function cancelReservation(data: AppData, key: string): AppData {
  return { ...data, reservations: data.reservations.map(r => r.key === key ? { ...r, cancelled: true } : r) }
}

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
const finite = (value: unknown, min: number, max: number) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
export function isAppData(value: unknown): value is AppData {
  if (!record(value) || value.version !== 1 || !record(value.inventory) || !Array.isArray(value.reservations)) return false
  const inventory = value.inventory
  if (!floorIds.every(f => {
    const list = inventory[f]
    return Array.isArray(list) && list.length === 6 && list.every((r, index) => record(r)
      && r.n === index + 1 && typeof r.label === 'string' && r.label.trim().length > 0 && r.label.length <= 42
      && (r.kind === 'Lab' || r.kind === 'Discussion') && typeof r.status === 'string' && Object.hasOwn(statuses, r.status)
      && finite(r.cap, 1, 250) && Number.isInteger(r.cap) && finite(r.people, 0, Number(r.cap)) && Number.isInteger(r.people)
      && finite(r.temp, 10, 45) && finite(r.x, 18, 319) && finite(r.y, 41, 218)
      && finite(r.w, 1, 306) && finite(r.h, 1, 177))
  })) return false
  const keys = new Set<string>()
  return value.reservations.every(r => {
    if (!record(r) || typeof r.key !== 'string' || !r.key || keys.has(r.key)
      || typeof r.id !== 'string' || !/^[AB][123]-0[1-6]$/.test(r.id)
      || !finite(r.start, 480, 1199) || !Number.isInteger(r.start)
      || !finite(r.end, Number(r.start) + 1, 1200) || !Number.isInteger(r.end)
      || typeof r.owner !== 'string' || !r.owner || (r.cancelled !== undefined && typeof r.cancelled !== 'boolean')) return false
    keys.add(r.key)
    return true
  })
}
