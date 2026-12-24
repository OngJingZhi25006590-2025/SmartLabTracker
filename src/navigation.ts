export type Screen = 'login' | 'map' | 'route' | 'booking' | 'admin' | 'my-bookings' | 'campus-map'
export type AdminSection = 'Rooms' | 'Reservations' | 'Floor Maps' | 'Timetable'
export type Navigation = {
  screen: Screen
  floor: string
  room: number
  start: number
  duration: number
  step: number
  from: 'map' | 'campus-map'
  section: AdminSection
  reservation?: string
  place?: number
}

const screens: Screen[] = ['login', 'map', 'route', 'booking', 'admin', 'my-bookings', 'campus-map']
const sections: AdminSection[] = ['Rooms', 'Reservations', 'Floor Maps', 'Timetable']
export const defaultNavigation: Navigation = {
  screen: 'login', floor: 'B2', room: 4, start: 780, duration: 60,
  step: 0, from: 'campus-map', section: 'Rooms',
}

// Hash routes work in static hosting and Figma previews without server rewrite rules.
export function parseNavigation(hash: string): Navigation {
  const [path, query] = hash.replace(/^#\/?/, '').split('?')
  const params = new URLSearchParams(query)
  const screen = screens.find(value => value === path) ?? 'login'
  const floor = params.get('floor') ?? ''
  const number = (key: string, fallback: number, valid: (n: number) => boolean) => {
    const value = Number(params.get(key))
    return params.has(key) && Number.isInteger(value) && valid(value) ? value : fallback
  }
  return {
    screen,
    floor: /^[AB][123]$/.test(floor) ? floor : 'B2',
    room: number('room', 4, n => n >= 1 && n <= 6),
    start: number('start', 780, n => n >= 480 && n < 1200 && n % 15 === 0),
    duration: number('duration', 60, n => [30, 60, 120].includes(n)),
    step: number('step', 0, n => n >= 0 && n <= 2),
    from: params.get('from') === 'map' ? 'map' : 'campus-map',
    section: sections.find(value => value === params.get('section')) ?? 'Rooms',
    reservation: params.get('reservation') || undefined,
    place: params.has('place') ? number('place', -1, n => n >= 0 && n <= 100) : undefined,
  }
}

export function navigationHash(route: Navigation): string {
  const params = new URLSearchParams()
  if (route.screen !== 'login') params.set('floor', route.floor)
  if (['map', 'route', 'booking', 'my-bookings', 'admin'].includes(route.screen)) params.set('room', String(route.room))
  if (route.screen === 'booking') {
    params.set('start', String(route.start))
    params.set('duration', String(route.duration))
    if (route.reservation) params.set('reservation', route.reservation)
  }
  if (route.screen === 'route') params.set('step', String(route.step))
  if (route.screen === 'my-bookings') params.set('from', route.from)
  if (route.screen === 'admin') params.set('section', route.section)
  if (route.screen === 'campus-map' && route.place !== undefined && route.place >= 0) params.set('place', String(route.place))
  return `#/${route.screen}${params.size ? `?${params}` : ''}`
}
