import { floors, floorIds, bounds, toPoints } from './campus.ts'
import type { LocationNode, RouteEdge, RouteResult } from './platform-types.ts'
import type { Room } from './model.ts'

export const roomPlaceNames: Record<string, Record<number, string>> = {
  A1: { 4: 'The Cube', 5: 'Bilik Kuliah 1' },
  A2: { 1: 'CCNA Lab', 2: 'Makmal Mikro 2', 3: 'Makmal Mikro 1', 4: 'Postgraduate Lounge', 6: 'Computer Technology Research Lab' },
  A3: { 4: 'Seminar Room 1', 5: 'Seminar Room 2' },
  B1: { 1: 'Makmal Mikro 4', 2: 'Makmal Mikro 3', 3: 'Makmal Mikro 5', 4: 'Meeting Room', 5: 'Bilik Tutorial 5', 6: 'Makmal Mikro 6' },
  B2: { 1: 'Makmal Mikro 7', 2: 'Makmal Mikro 8', 4: 'Bilik Seminar 3', 5: 'Student Lounge' },
  B3: { 1: 'Stroustrup Lab 1', 2: 'Stroustrup Lab 2' },
}
export const roomCode = (floor: string, n: number) => `${floor}-${String(n).padStart(2, '0')}`
export const placeNodeId = (floor: string, index: number) => `${floor}:place:${index}`
export function roomForPlace(floor: string, index: number) {
  const name = floors[floor as keyof typeof floors]?.places[index]?.[0]
  const entry = Object.entries(roomPlaceNames[floor] ?? {}).find(([, label]) => label === name)
  return entry ? roomCode(floor, Number(entry[0])) : undefined
}

export function buildGraph(inventory: Record<string, Room[]>): { nodes: LocationNode[]; edges: RouteEdge[] } {
  const nodes: LocationNode[] = []
  const edges: RouteEdge[] = []
  const addEdge = (from: string, to: string, kind: RouteEdge['kind'] = 'walk', fixedMeters?: number) => {
    const a = nodes.find(n => n.id === from), b = nodes.find(n => n.id === to)
    if (!a || !b) return
    const meters = Math.max(1, Math.round(fixedMeters ?? Math.hypot(a.x - b.x, a.y - b.y) * .04))
    const seconds = Math.ceil(meters / 1.1) + (kind === 'stairs' ? 18 : kind === 'lift' ? 30 : 0)
    edges.push({ from, to, kind, meters, seconds })
  }
  for (const floor of floorIds) {
    const data = floors[floor]
    const [left, top, right, bottom] = bounds(toPoints(data.outline))
    const cx = (left + right) / 2
    const ys = [top + (bottom - top) * .22, top + (bottom - top) * .53, top + (bottom - top) * .83]
    ys.forEach((y, index) => nodes.push({ id: `${floor}:corridor:${index}`, floor, label: `Block ${floor[0]} level ${floor[1]} corridor ${index + 1}`, x: cx, y, kind: 'corridor' }))
    const connect = (node: LocationNode) => {
      let junction = nodes.find(other => other.floor === floor && other.kind === 'corridor' && Math.abs(other.y-node.y)<.001)
      if (!junction) {
        junction = { id: `${node.id}:door`, floor, label: `Corridor near ${node.label}`, x: cx, y: node.y, kind: 'corridor' }
        nodes.push(junction)
      }
      nodes.push(node)
      addEdge(junction.id, node.id)
    }
    data.places.forEach(([label, shape], index) => {
      const [x, y, far, low] = bounds(toPoints(shape))
      connect({ id: placeNodeId(floor, index), floor, label, x: (x + far) / 2, y: (y + low) / 2, kind: /stairs/i.test(label) ? 'stairs' : /^lift$/i.test(label) ? 'lift' : /entrance/i.test(label) ? 'entrance' : /water/i.test(label) ? 'water' : 'place', placeIndex: index, roomId: roomForPlace(floor, index) })
    })
    for (const room of inventory[floor] ?? []) {
      const roomId = roomCode(floor, room.n)
      const actualName = roomPlaceNames[floor]?.[room.n]
      const mapped = nodes.find(n => n.floor === floor && n.label === actualName && n.placeIndex !== undefined)
      const node: LocationNode = { id: `room:${roomId}`, floor, label: `${room.label} · ${roomId}${mapped ? '' : ' (sample room)'}`, x: mapped?.x ?? left + ((room.x + room.w / 2) / 342) * (right - left), y: mapped?.y ?? top + ((room.y + room.h / 2) / 265) * (bottom - top), kind: room.kind === 'Discussion' ? 'discussion' : 'lab', roomId }
      if (mapped) { nodes.push(node); addEdge(mapped.id, node.id, 'walk', 1) }
      else connect(node)
    }
    // Connect junctions in walking order so the route can turn at a room's door.
    const corridor = nodes.filter(node => node.floor === floor && node.kind === 'corridor').sort((a,b)=>a.y-b.y)
    for (let i=1;i<corridor.length;i++) addEdge(corridor[i-1].id,corridor[i].id)
  }
  for (const block of ['A', 'B']) for (let level = 1; level < 3; level++) {
    const from = nodes.find(n => n.floor === `${block}${level}` && n.kind === 'stairs')
    const to = nodes.find(n => n.floor === `${block}${level + 1}` && n.kind === 'stairs')
    if (from && to) addEdge(from.id, to.id, 'stairs', 12)
  }
  for (const [a, b] of [['B1', 'B2'], ['B2', 'B3'], ['B1', 'B3']]) {
    const from = nodes.find(n => n.floor === a && n.kind === 'lift')
    const to = nodes.find(n => n.floor === b && n.kind === 'lift')
    if (from && to) addEdge(from.id, to.id, 'lift', a === 'B1' && b === 'B3' ? 8 : 4)
  }
  for (const [a, b] of [['A1', 'B1'], ['A2', 'B3']]) addEdge(`${a}:corridor:1`, `${b}:corridor:1`, 'bridge', 35)
  return { nodes, edges }
}

// Dijkstra searches an explicitly simulated, bidirectional indoor corridor graph.
export function shortestRoute(graph: { nodes: LocationNode[]; edges: RouteEdge[] }, from: string, to: string, accessible = false): RouteResult | null {
  const nodes = new Map(graph.nodes.map(node => [node.id, node]))
  if (!nodes.has(from) || !nodes.has(to)) return null
  const adjacency = new Map<string, RouteEdge[]>()
  for (const edge of graph.edges) {
    if (accessible && edge.kind === 'stairs') continue
    adjacency.set(edge.from, [...(adjacency.get(edge.from) ?? []), edge])
    adjacency.set(edge.to, [...(adjacency.get(edge.to) ?? []), { ...edge, from: edge.to, to: edge.from }])
  }
  const distance = new Map<string, number>([[from, 0]])
  const previous = new Map<string, RouteEdge>()
  const pending = new Set(nodes.keys())
  while (pending.size) {
    let current: string | undefined
    for (const id of pending) if (distance.has(id) && (!current || distance.get(id)! < distance.get(current)!)) current = id
    if (!current) break
    pending.delete(current)
    if (current === to) break
    for (const edge of adjacency.get(current) ?? []) {
      const nextDistance = distance.get(current)! + edge.seconds
      if (nextDistance < (distance.get(edge.to) ?? Infinity)) { distance.set(edge.to, nextDistance); previous.set(edge.to, edge) }
    }
  }
  if (!distance.has(to)) return null
  const edges: RouteEdge[] = []
  let current = to
  while (current !== from) {
    const edge = previous.get(current)
    if (!edge) return null
    edges.unshift(edge); current = edge.from
  }
  return { nodes: [nodes.get(from)!, ...edges.map(edge => nodes.get(edge.to)!)], edges, meters: edges.reduce((sum, edge) => sum + edge.meters, 0), seconds: distance.get(to)!, accessible, simulated: true }
}

export function routeInstruction(edge: RouteEdge, target: LocationNode, from?: LocationNode, previous?: LocationNode) {
  if (edge.kind === 'stairs') return `Take the stairs to Block ${target.floor[0]}, level ${target.floor[1]}`
  if (edge.kind === 'lift') return `Take the lift to level ${target.floor[1]}`
  if (edge.kind === 'bridge') return `Cross the bridge to Block ${target.floor[0]}, level ${target.floor[1]}`
  if (from && previous && previous.floor === from.floor && from.floor === target.floor) {
    const ax=from.x-previous.x, ay=from.y-previous.y, bx=target.x-from.x, by=target.y-from.y
    const lengths=Math.hypot(ax,ay)*Math.hypot(bx,by)
    if (lengths>1) {
      const angle=Math.acos(Math.max(-1,Math.min(1,(ax*bx+ay*by)/lengths)))*180/Math.PI
      // SVG coordinates increase downwards, so a positive cross product is a right turn.
      const turn=angle>145?'Turn around':angle>35?`Turn ${ax*by-ay*bx>0?'right':'left'}`:''
      if (turn) return target.kind === 'corridor' ? `${turn} and continue about ${edge.meters} m` : `${turn} toward ${target.label}`
    }
  }
  return target.kind === 'corridor' ? `Follow the corridor for about ${edge.meters} m` : `Continue to ${target.label}`
}
