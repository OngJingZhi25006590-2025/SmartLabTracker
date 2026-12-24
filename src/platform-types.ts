export type RoomRule = { roomId: string; bookable: boolean; restricted: boolean; maxDuration: number; bufferMinutes: number; note: string }
export type Blockout = { id: string; roomId: string; start: number; end: number; reason: string; active: boolean }
export type ClassEntry = { id: string; code: string; title: string; lecturer: string; roomId: string; venueNodeId: string; start: number; end: number; cancelled: boolean; matricNos?: string[] }
export type SensorSample = { roomId: string; temperature: number; humidity: number; occupancy: number; capacity: number; updatedAt: number; stale: boolean; comfortScore: number; comfortLabel: string; occupancyLabel: string; lockStatus: string; source: 'simulated' }
export type Permission = { userId: string; roomId: string; canBook: boolean; canAccess: boolean }
export type Alert = { id: string; roomId: string; severity: 'warning' | 'info'; title: string; detail: string }
export type LocationNode = { id: string; floor: string; label: string; x: number; y: number; kind: string; roomId?: string; placeIndex?: number }
export type RouteEdge = { from: string; to: string; meters: number; seconds: number; kind: 'walk' | 'stairs' | 'lift' | 'bridge' }
export type RouteResult = { nodes: LocationNode[]; edges: RouteEdge[]; meters: number; seconds: number; accessible: boolean; simulated: true }
export type PassResult = { code: string; reservationKey: string; roomId: string; start: number; end: number; simulated: true }
export type PlatformSnapshot = {
  simulation: { minute: number; autoSensors: boolean; updatedAt: number; source: 'simulated' }
  readings: Record<string, SensorSample>
  rules: Record<string, RoomRule>
  blockouts: Blockout[]
  permissions: Permission[]
  classes: ClassEntry[]
  nextClass: ClassEntry | null
  alerts: Alert[]
  sync: { at: number | null; status: string; message: string }
  admin?: {
    users: { id: string; matricNo: string; name: string; role: string }[]
    permissions: Permission[]
    classes: ClassEntry[]
    lockEvents: { id: number; roomId: string; user: string; at: number; outcome: string; detail: string }[]
    analytics: { roomId: string; label: string; reservedMinutes: number; utilization: number; bookings: number; occupancy: number; capacity: number }[]
    peakHours: { hour: number; roomMinutes: number }[]
  }
}
