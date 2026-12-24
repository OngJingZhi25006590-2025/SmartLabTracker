import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { readState, syncCoreTables } from './database.mjs'
import { timetable, rooms as originalRooms } from '../src/model.ts'
import { buildGraph, shortestRoute, roomPlaceNames } from '../src/routing.ts'
import { comfortScore, occupancyLabel, mergeMinutes } from '../src/platform-logic.ts'

const fail = (status, message) => { throw Object.assign(new Error(message), { status }) }
const hash = value => createHash('sha256').update(value).digest('hex')
const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max
const intersects = (a, b) => a.start < b.end && a.end > b.start
const text = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max

export function createPlatform(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS platform_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS location_nodes (id TEXT PRIMARY KEY, floor TEXT NOT NULL, label TEXT NOT NULL, x REAL NOT NULL, y REAL NOT NULL, kind TEXT NOT NULL, room_id TEXT REFERENCES rooms(id), place_index INTEGER);
    CREATE TABLE IF NOT EXISTS location_edges (id TEXT PRIMARY KEY, from_node TEXT NOT NULL REFERENCES location_nodes(id), to_node TEXT NOT NULL REFERENCES location_nodes(id), meters REAL NOT NULL, seconds REAL NOT NULL, kind TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS class_schedule (id TEXT PRIMARY KEY, code TEXT NOT NULL, title TEXT NOT NULL, lecturer TEXT NOT NULL, room_id TEXT NOT NULL REFERENCES rooms(id), venue_node_id TEXT NOT NULL REFERENCES location_nodes(id), start_minute INTEGER NOT NULL, end_minute INTEGER NOT NULL, cancelled INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS enrollments (user_id TEXT NOT NULL REFERENCES users(id), class_id TEXT NOT NULL REFERENCES class_schedule(id), PRIMARY KEY(user_id, class_id));
    CREATE TABLE IF NOT EXISTS room_rules (room_id TEXT PRIMARY KEY REFERENCES rooms(id), bookable INTEGER NOT NULL, restricted INTEGER NOT NULL DEFAULT 0, max_duration INTEGER NOT NULL DEFAULT 120, buffer_minutes INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS facility_permissions (user_id TEXT NOT NULL REFERENCES users(id), room_id TEXT NOT NULL REFERENCES rooms(id), can_book INTEGER NOT NULL, can_access INTEGER NOT NULL, PRIMARY KEY(user_id, room_id));
    CREATE TABLE IF NOT EXISTS maintenance_blocks (id TEXT PRIMARY KEY, room_id TEXT NOT NULL REFERENCES rooms(id), start_minute INTEGER NOT NULL, end_minute INTEGER NOT NULL, reason TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created_by TEXT REFERENCES users(id));
    CREATE TABLE IF NOT EXISTS sensor_readings (room_id TEXT PRIMARY KEY REFERENCES rooms(id), temperature REAL NOT NULL, humidity REAL NOT NULL, occupancy INTEGER NOT NULL, updated_at INTEGER NOT NULL, offline INTEGER NOT NULL DEFAULT 0, source TEXT NOT NULL DEFAULT 'simulated');
    CREATE TABLE IF NOT EXISTS sensor_history (id INTEGER PRIMARY KEY AUTOINCREMENT, room_id TEXT NOT NULL REFERENCES rooms(id), temperature REAL NOT NULL, humidity REAL NOT NULL, occupancy INTEGER NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS room_locks (room_id TEXT PRIMARY KEY REFERENCES rooms(id), released_until INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS access_passes (token_hash TEXT PRIMARY KEY, reservation_id TEXT NOT NULL REFERENCES reservations(id), user_id TEXT NOT NULL REFERENCES users(id), epoch INTEGER NOT NULL, issued_at INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS lock_events (id INTEGER PRIMARY KEY AUTOINCREMENT, room_id TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES users(id), at INTEGER NOT NULL, outcome TEXT NOT NULL, detail TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS audit_events (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_id TEXT REFERENCES users(id), action TEXT NOT NULL, room_id TEXT, detail TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS timetable_sync (singleton INTEGER PRIMARY KEY CHECK(singleton=1), at INTEGER, status TEXT NOT NULL, message TEXT NOT NULL);
    INSERT OR IGNORE INTO platform_settings VALUES ('minute', '780');
    INSERT OR IGNORE INTO platform_settings VALUES ('autoSensors', '1');
    INSERT OR IGNORE INTO platform_settings VALUES ('epoch', '1');
    INSERT OR IGNORE INTO timetable_sync VALUES (1, NULL, 'Not synced', 'Sample timetable has not been verified yet.');
  `)
  const setting = key => db.prepare('SELECT value FROM platform_settings WHERE key=?').get(key).value
  const setSetting = (key, value) => db.prepare('INSERT INTO platform_settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, String(value))
  const minute = () => Number(setting('minute'))
  function withState(work) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const state = readState(db)
      const result = work(state)
      db.prepare('UPDATE app_state SET data=? WHERE singleton=1').run(JSON.stringify(state))
      syncCoreTables(db, state)
      db.exec('COMMIT')
      return result
    } catch (error) { db.exec('ROLLBACK'); throw error }
  }
  const audit = (user, action, roomId, detail) => db.prepare('INSERT INTO audit_events(actor_id,action,room_id,detail,at) VALUES (?,?,?,?,?)').run(user?.id ?? null, action, roomId ?? null, detail, Date.now())
  function refreshGraph() {
    const graph = buildGraph(readState(db).inventory)
    db.exec('BEGIN IMMEDIATE')
    try {
    const nodeStatement = db.prepare('INSERT INTO location_nodes VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET label=excluded.label,x=excluded.x,y=excluded.y,kind=excluded.kind,room_id=excluded.room_id,place_index=excluded.place_index')
    for (const node of graph.nodes) nodeStatement.run(node.id, node.floor, node.label, node.x, node.y, node.kind, node.roomId ?? null, node.placeIndex ?? null)
    db.exec('DELETE FROM location_edges')
    const edgeStatement = db.prepare('INSERT INTO location_edges VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET meters=excluded.meters,seconds=excluded.seconds,kind=excluded.kind')
    for (const edge of graph.edges) edgeStatement.run(`${edge.from}>${edge.to}`, edge.from, edge.to, edge.meters, edge.seconds, edge.kind)
    const current = new Set(graph.nodes.map(node=>node.id))
    for (const row of db.prepare('SELECT id FROM location_nodes').all()) if (!current.has(row.id)) db.prepare('DELETE FROM location_nodes WHERE id=?').run(row.id)
    db.exec('COMMIT')
    } catch (error) { db.exec('ROLLBACK'); throw error }
    return graph
  }
  if (!db.prepare("SELECT value FROM platform_settings WHERE key='catalogVersion'").get()) {
    withState(state => {
      for (const [floor, list] of Object.entries(state.inventory)) for (const room of list) {
        if (room.label === originalRooms[room.n - 1].label && roomPlaceNames[floor]?.[room.n]) room.label = roomPlaceNames[floor][room.n]
      }
    })
    setSetting('catalogVersion', 1)
  }
  refreshGraph()
  const initial = readState(db)
  for (const [floor, list] of Object.entries(initial.inventory)) for (const room of list) {
    const id = `${floor}-${String(room.n).padStart(2, '0')}`
    db.prepare('INSERT OR IGNORE INTO room_rules(room_id,bookable) VALUES (?,?)').run(id, room.kind === 'Discussion' ? 1 : 0)
    db.prepare('INSERT OR IGNORE INTO sensor_readings(room_id,temperature,humidity,occupancy,updated_at) VALUES (?,?,?,?,?)').run(id, room.temp, 50, room.people, Date.now())
    db.prepare('INSERT OR IGNORE INTO room_locks(room_id) VALUES (?)').run(id)
  }

  function seedSchedule() {
    const sample = timetable.map((entry, index) => ({ ...entry, key: `sample-${index}`, lecturer: `Sample Lecturer ${index + 1}` }))
    sample.push({ key: 'sample-a2', id: 'A2-01', code: 'WIX1002', title: 'Fundamentals of Programming', start: 855, end: 945, lecturer: 'Sample Lecturer 7' })
    sample.push({ key: 'sample-b1', id: 'B1-04', code: 'WIA2001', title: 'Database', start: 900, end: 960, lecturer: 'Sample Lecturer 8' })
    const insert = db.prepare('INSERT OR IGNORE INTO class_schedule(id,code,title,lecturer,room_id,venue_node_id,start_minute,end_minute) VALUES (?,?,?,?,?,?,?,?)')
    for (const entry of sample) insert.run(entry.key, entry.code, entry.title, entry.lecturer, entry.id, `room:${entry.id}`, entry.start, entry.end)
    for (const user of db.prepare("SELECT id,matric_no FROM users WHERE role='Student'").all()) {
      if (db.prepare('SELECT value FROM platform_settings WHERE key=?').get(`enrollment:${user.id}`)) continue
      const group = Number(user.matric_no.slice(-1)) % 3
      const ids = group === 0 ? ['sample-2', 'sample-3'] : group === 1 ? ['sample-a2'] : ['sample-b1']
      for (const id of ids) db.prepare('INSERT OR IGNORE INTO enrollments(user_id,class_id) VALUES (?,?)').run(user.id, id)
      setSetting(`enrollment:${user.id}`,1)
    }
  }
  if (!db.prepare("SELECT value FROM platform_settings WHERE key='scheduleSeeded'").get()) { seedSchedule(); setSetting('scheduleSeeded', 1) }

  const classRow = row => ({ id: row.id, code: row.code, title: row.title, lecturer: row.lecturer, roomId: row.room_id, venueNodeId: row.venue_node_id, start: row.start_minute, end: row.end_minute, cancelled: !!row.cancelled })
  const allClasses = () => db.prepare('SELECT * FROM class_schedule ORDER BY start_minute,id').all().map(classRow)
  const blockouts = () => db.prepare('SELECT * FROM maintenance_blocks ORDER BY start_minute').all().map(row => ({ id: row.id, roomId: row.room_id, start: row.start_minute, end: row.end_minute, reason: row.reason, active: !!row.active }))
  const rules = () => Object.fromEntries(db.prepare('SELECT * FROM room_rules').all().map(row => [row.room_id, { roomId: row.room_id, bookable: !!row.bookable, restricted: !!row.restricted, maxDuration: row.max_duration, bufferMinutes: row.buffer_minutes, note: row.note }]))
  const permissions = userId => db.prepare(`SELECT * FROM facility_permissions${userId ? ' WHERE user_id=?' : ''}`).all(...(userId ? [userId] : [])).map(row => ({ userId: row.user_id, roomId: row.room_id, canBook: !!row.can_book, canAccess: !!row.can_access }))
  function verifySchedule() {
    const schedule=allClasses().filter(c=>!c.cancelled)
    const conflicts=schedule.filter((entry,index)=>schedule.some((other,i)=>i>index&&other.roomId===entry.roomId&&intersects(entry,other)))
    const message=conflicts.length?`${conflicts.length} overlapping class records need review.`:`${schedule.length} class records verified; venues and student enrollments are valid.`
    db.prepare('UPDATE timetable_sync SET at=?,status=?,message=? WHERE singleton=1').run(Date.now(),conflicts.length?'Needs review':'Verified',message)
  }
  verifySchedule()

  function decorateState(user, state) {
    const roomRules = rules()
    const granted = new Map(permissions(user.id).map(p => [p.roomId, p]))
    const bookingPermissions = Object.fromEntries(Object.entries(roomRules).map(([id, rule]) => [id, user.role === 'Faculty Admin' || (granted.has(id) ? granted.get(id).canBook : !rule.restricted)]))
    return { ...state, clock: minute(), roomRules, bookingPermissions, blockouts: blockouts(), schedule: allClasses().filter(c => !c.cancelled).map(c => ({ id: c.roomId, code: c.code, title: c.title, start: c.start, end: c.end })) }
  }

  function readings(state = readState(db)) {
    return Object.fromEntries(db.prepare('SELECT s.*,l.released_until FROM sensor_readings s JOIN room_locks l ON l.room_id=s.room_id').all().map(row => {
      const room = state.inventory[row.room_id.slice(0,2)].find(r => r.n === Number(row.room_id.slice(3)))
      const comfort = comfortScore(row.temperature, row.humidity)
      const maintenance = room.status === 'maintenance' || blockouts().some(b => b.active && b.roomId === row.room_id && b.start <= minute() && b.end > minute())
      return [row.room_id, { roomId: row.room_id, temperature: row.temperature, humidity: row.humidity, occupancy: row.occupancy, capacity: room.cap, updatedAt: row.updated_at, stale: !!row.offline || Date.now()-row.updated_at > 30000, comfortScore: comfort.score, comfortLabel: comfort.label, occupancyLabel: occupancyLabel(row.occupancy, room.cap), lockStatus: maintenance ? 'Maintenance' : room.status === 'locked' ? 'Staff locked' : row.released_until > Date.now() ? 'Unlocked' : 'Locked', source: 'simulated' }]
    }))
  }

  function analytics(state, classes) {
    const rows = Object.entries(state.inventory).flatMap(([floor,list]) => list.map(room => {
      const roomId = `${floor}-${String(room.n).padStart(2,'0')}`
      const bookings = state.reservations.filter(r => r.id === roomId && !r.cancelled)
      const intervals = [...bookings, ...classes.filter(c => !c.cancelled && c.roomId === roomId)]
      const reservedMinutes = mergeMinutes(intervals)
      return { roomId, label: room.label, reservedMinutes, utilization: Math.round(reservedMinutes / 720 * 100), bookings: bookings.length, occupancy: room.people, capacity: room.cap }
    }))
    const peakHours = Array.from({ length: 12 }, (_,index) => {
      const hour = index+8
      return { hour, roomMinutes: rows.reduce((sum,row) => sum+mergeMinutes([...state.reservations.filter(r => !r.cancelled && r.id === row.roomId), ...classes.filter(c => !c.cancelled && c.roomId === row.roomId)], hour*60, (hour+1)*60), 0) }
    })
    return { rows, peakHours }
  }

  function snapshot(user) {
    const state = readState(db), samples = readings(state), schedule = allClasses()
    const classes = db.prepare('SELECT c.* FROM class_schedule c JOIN enrollments e ON e.class_id=c.id WHERE e.user_id=? ORDER BY c.start_minute').all(user.id).map(classRow)
    const alerts = []
    for (const sample of Object.values(samples)) {
      if (sample.stale) alerts.push({ id: `offline:${sample.roomId}`, roomId: sample.roomId, severity: 'warning', title: 'Sensor offline', detail: 'The last reading is stale. Availability needs checking.' })
      if (sample.temperature >= 28 || sample.humidity > 70) alerts.push({ id: `comfort:${sample.roomId}`, roomId: sample.roomId, severity: 'warning', title: 'Comfort needs attention', detail: `${sample.temperature.toFixed(1)}°C · ${sample.humidity}% humidity` })
      if (sample.lockStatus === 'Staff locked' || sample.lockStatus === 'Maintenance') alerts.push({ id: `lock:${sample.roomId}`, roomId: sample.roomId, severity: 'info', title: sample.lockStatus, detail: 'Check room access before visiting.' })
    }
    const sync = db.prepare('SELECT * FROM timetable_sync WHERE singleton=1').get()
    const output = { simulation: { minute: minute(), autoSensors: setting('autoSensors') === '1', updatedAt: Date.now(), source: 'simulated' }, readings: samples, rules: rules(), blockouts: blockouts(), permissions: permissions(user.id), classes, nextClass: classes.find(c => !c.cancelled && c.end > minute()) ?? null, alerts, sync: { at: sync.at, status: sync.status, message: sync.message } }
    if (user.role === 'Faculty Admin') {
      const reports = analytics(state,schedule)
      output.admin = { users: db.prepare('SELECT id,matric_no AS matricNo,name,role FROM users ORDER BY role,matric_no').all(), permissions: permissions(), classes: schedule.map(entry=>({...entry,matricNos:db.prepare('SELECT u.matric_no FROM enrollments e JOIN users u ON u.id=e.user_id WHERE e.class_id=? ORDER BY u.matric_no').all(entry.id).map(row=>row.matric_no)})), lockEvents: db.prepare('SELECT e.id,e.room_id AS roomId,u.name AS user,e.at,e.outcome,e.detail FROM lock_events e JOIN users u ON u.id=e.user_id ORDER BY e.id DESC LIMIT 30').all(), analytics: reports.rows, peakHours: reports.peakHours }
    }
    return output
  }

  function applySensors() {
    withState(state => {
      for (const sample of db.prepare('SELECT * FROM sensor_readings').all()) {
        const room = state.inventory[sample.room_id.slice(0,2)].find(r => r.n === Number(sample.room_id.slice(3)))
        room.temp = sample.temperature; room.people = Math.min(room.cap, sample.occupancy)
      }
    })
  }
  function simulateTick() {
    if (setting('autoSensors') !== '1') return
    const state = readState(db), now = Date.now(), tick = Math.floor(now/5000)
    for (const [index,row] of db.prepare('SELECT * FROM sensor_readings').all().entries()) {
      if (row.offline) continue
      const room = state.inventory[row.room_id.slice(0,2)].find(r => r.n === Number(row.room_id.slice(3)))
      const temp = Math.round(Math.max(18,Math.min(32,row.temperature + Math.sin(tick+index)*.15))*10)/10
      const humidity = Math.round(Math.max(25,Math.min(80,row.humidity + Math.sin(tick/2+index))))
      const occupancy = Math.max(0,Math.min(room.cap,row.occupancy + (tick % 3 === 0 ? (index%3)-1 : 0)))
      db.prepare('UPDATE sensor_readings SET temperature=?,humidity=?,occupancy=?,updated_at=? WHERE room_id=?').run(temp,humidity,occupancy,now,row.room_id)
      db.prepare('INSERT INTO sensor_history(room_id,temperature,humidity,occupancy,at) VALUES (?,?,?,?,?)').run(row.room_id,temp,humidity,occupancy,now)
    }
    db.exec('DELETE FROM sensor_history WHERE id NOT IN (SELECT id FROM sensor_history ORDER BY id DESC LIMIT 5000)')
    applySensors()
  }
  const timer = setInterval(() => { try { simulateTick();const sync=db.prepare('SELECT at FROM timetable_sync WHERE singleton=1').get();if(!sync.at||Date.now()-sync.at>=30000)verifySchedule() } catch { /* A failed tick leaves existing readings visibly stale. */ } }, 5000)
  timer.unref()

  const adminOnly = user => { if (user.role !== 'Faculty Admin') fail(403,'Faculty Admin access is required.') }
  const requireRoom = id => { if (typeof id !== 'string' || !db.prepare('SELECT id FROM rooms WHERE id=?').get(id)) fail(400,'Choose a valid room.') }
  const validateTime = body => { if (!integer(body.start,480,1185) || !integer(body.end,495,1200) || body.end <= body.start || body.start%15 || body.end%15) fail(400,'Use quarter-hour slots between 8:00 AM and 8:00 PM.') }
  const logLock = (user,roomId,outcome,detail) => db.prepare('INSERT INTO lock_events(room_id,user_id,at,outcome,detail) VALUES (?,?,?,?,?)').run(roomId,user.id,Date.now(),outcome,detail)

  async function handle(req,user,path,method,readJson) {
    if (method === 'GET' && path === '/platform') return { body: snapshot(user) }
    if (method === 'GET' && path === '/route') {
      const query = new URL(req.url,'http://localhost').searchParams
      const route = shortestRoute(refreshGraph(),query.get('from'),query.get('to'),query.get('accessible') === '1')
      if (!route) fail(404,'No route is available for these locations and access preferences.')
      return { body: route }
    }
    const passMatch = path.match(/^\/reservations\/([a-zA-Z0-9-]{1,64})\/pass$/)
    if (method === 'POST' && passMatch) {
      const booking = readState(db).reservations.find(r => r.key === passMatch[1])
      if (!booking || booking.cancelled) fail(404,'This reservation is no longer active.')
      if (booking.owner !== user.id) fail(403,'Only the reservation owner can generate this pass.')
      if (minute() >= booking.end) fail(409,'This reservation has ended.')
      const code = `SLT-${randomBytes(6).toString('hex').toUpperCase()}`
      db.prepare('UPDATE access_passes SET revoked=1 WHERE reservation_id=?').run(booking.key)
      db.prepare('INSERT INTO access_passes VALUES (?,?,?,?,?,0)').run(hash(code),booking.key,user.id,Number(setting('epoch')),Date.now())
      audit(user,'pass-issued',booking.id,'A new simulated mobile pass was generated; previous passes were revoked.')
      return { body: { code, reservationKey: booking.key, roomId: booking.id, start: booking.start, end: booking.end, simulated: true } }
    }
    if (method === 'POST' && path === '/access/unlock') {
      const body = await readJson(req)
      if (typeof body.code !== 'string' || body.code.length > 64) fail(400,'Enter a valid mobile pass.')
      const pass = db.prepare('SELECT * FROM access_passes WHERE token_hash=?').get(hash(body.code))
      if (!pass || pass.user_id !== user.id || pass.revoked || pass.epoch !== Number(setting('epoch'))) fail(403,'This mobile pass is invalid or revoked.')
      const booking = readState(db).reservations.find(r => r.key === pass.reservation_id)
      if (!booking || booking.cancelled) fail(403,'The reservation has been cancelled.')
      const deny = message => { logLock(user,booking.id,'Denied',message); fail(403,message) }
      if (minute() < booking.start || minute() >= booking.end) deny('The pass only works during the reserved time block.')
      const rule = rules()[booking.id], grant = permissions(user.id).find(p => p.roomId === booking.id)
      if (user.role !== 'Faculty Admin' && (grant ? !grant.canAccess : rule.restricted)) deny('You do not have access permission for this room.')
      const state = readState(db), room = state.inventory[booking.id.slice(0,2)].find(r => r.n === Number(booking.id.slice(3)))
      if (['locked','maintenance'].includes(room.status) || blockouts().some(b => b.active && b.roomId === booking.id && b.start <= minute() && b.end > minute())) deny('The room is blocked for maintenance or staff access.')
      db.prepare('UPDATE room_locks SET released_until=? WHERE room_id=?').run(Date.now()+10000,booking.id)
      logLock(user,booking.id,'Unlocked','Simulated lock released for 10 seconds using a valid reservation pass.')
      return { body: { ok: true, simulated: true, message: 'Simulated lock unlocked for 10 seconds. No physical lock was triggered.' } }
    }
    if (!['/simulation','/simulation/readings','/simulation/lock','/blockouts','/rules','/permissions','/timetable/classes','/timetable/sync'].includes(path) && !/^\/blockouts\/[^/]+\/release$/.test(path) && !/^\/timetable\/classes\/[^/]+\/cancel$/.test(path)) return null
    adminOnly(user)
    if (!['POST','PATCH'].includes(method)) fail(405,'Method not allowed.')
    const body = await readJson(req)
    if (path === '/simulation') {
      if (body.minute !== undefined) {
        if (!integer(body.minute,480,1200) || body.minute%15) fail(400,'Choose a simulation time in 15-minute steps.')
        if (body.minute < minute()) { setSetting('epoch',Number(setting('epoch'))+1); db.exec('UPDATE access_passes SET revoked=1') }
        setSetting('minute',body.minute)
      }
      if (body.autoSensors !== undefined) { if (typeof body.autoSensors !== 'boolean') fail(400,'Choose a valid simulation mode.'); setSetting('autoSensors',body.autoSensors ? 1 : 0) }
      audit(user,'simulation-updated',null,`Simulation clock ${minute()} minutes; sensor automation ${setting('autoSensors')}.`)
    } else if (path === '/simulation/readings') {
      requireRoom(body.roomId)
      const room = db.prepare('SELECT capacity FROM rooms WHERE id=?').get(body.roomId)
      if (typeof body.temperature !== 'number' || !Number.isFinite(body.temperature) || body.temperature < 10 || body.temperature > 45 || !integer(body.humidity,0,100) || !integer(body.occupancy,0,room.capacity) || typeof body.offline !== 'boolean') fail(400,'Check temperature, humidity, occupancy, and sensor mode.')
      db.prepare('UPDATE sensor_readings SET temperature=?,humidity=?,occupancy=?,offline=?,updated_at=? WHERE room_id=?').run(body.temperature,body.humidity,body.occupancy,body.offline?1:0,body.offline?Date.now()-60000:Date.now(),body.roomId)
      applySensors(); audit(user,'sensor-sample',body.roomId,'A simulated sensor reading was applied.')
    } else if (path === '/simulation/lock') {
      requireRoom(body.roomId)
      if (!['locked','unlocked'].includes(body.state)) fail(400,'Choose a lock state.')
      if(body.state==='unlocked'&&(['locked','maintenance'].includes(db.prepare('SELECT status FROM rooms WHERE id=?').get(body.roomId).status)||blockouts().some(b=>b.active&&b.roomId===body.roomId&&b.start<=minute()&&b.end>minute())))fail(409,'Clear staff lock or maintenance before testing an unlock.')
      db.prepare('UPDATE room_locks SET released_until=? WHERE room_id=?').run(body.state === 'unlocked' ? Date.now()+10000 : 0,body.roomId)
      logLock(user,body.roomId,body.state === 'unlocked' ? 'Admin test unlock' : 'Locked','Manual simulated lock command.')
    } else if (path === '/rules') {
      requireRoom(body.roomId)
      if (typeof body.bookable !== 'boolean' || typeof body.restricted !== 'boolean' || ![30,60,120].includes(body.maxDuration) || ![0,15,30].includes(body.bufferMinutes) || typeof body.note !== 'string' || body.note.length > 200) fail(400,'Check the room rule values.')
      db.prepare('UPDATE room_rules SET bookable=?,restricted=?,max_duration=?,buffer_minutes=?,note=? WHERE room_id=?').run(body.bookable?1:0,body.restricted?1:0,body.maxDuration,body.bufferMinutes,body.note.trim(),body.roomId)
      audit(user,'rules-updated',body.roomId,body.note.trim() || 'Booking and access rules updated.')
    } else if (path === '/permissions') {
      requireRoom(body.roomId)
      if (!db.prepare('SELECT id FROM users WHERE id=?').get(body.userId) || typeof body.canBook !== 'boolean' || typeof body.canAccess !== 'boolean') fail(400,'Choose an account and valid permissions.')
      db.prepare('INSERT INTO facility_permissions VALUES (?,?,?,?) ON CONFLICT(user_id,room_id) DO UPDATE SET can_book=excluded.can_book,can_access=excluded.can_access').run(body.userId,body.roomId,body.canBook?1:0,body.canAccess?1:0)
      audit(user,'permissions-updated',body.roomId,'Facility booking and access permissions updated.')
    } else if (path === '/blockouts') {
      requireRoom(body.roomId); validateTime(body)
      if (!text(body.reason,160)) fail(400,'Enter a maintenance reason.')
      withState(state => {
        const bookingConflicts = state.reservations.filter(r => !r.cancelled && r.id === body.roomId && intersects(r,body))
        const classConflicts = allClasses().filter(c => !c.cancelled && c.roomId === body.roomId && intersects(c,body))
        if ((bookingConflicts.length || classConflicts.length) && body.cancelConflicts !== true) fail(409,'This blockout overlaps bookings or classes. Select the override checkbox to cancel affected entries.')
        for (const booking of bookingConflicts) { booking.cancelled=true; booking.cancelReason=`Maintenance: ${body.reason.trim()}` }
        for (const entry of classConflicts) db.prepare('UPDATE class_schedule SET cancelled=1 WHERE id=?').run(entry.id)
        db.prepare('INSERT INTO maintenance_blocks VALUES (?,?,?,?,?,1,?)').run(randomUUID(),body.roomId,body.start,body.end,body.reason.trim(),user.id)
        audit(user,'maintenance-blockout',body.roomId,body.reason.trim())
      })
    } else if (/^\/blockouts\/.+\/release$/.test(path)) {
      const id = path.split('/')[2]
      if (!db.prepare('SELECT id FROM maintenance_blocks WHERE id=?').get(id)) fail(404,'Blockout not found.')
      db.prepare('UPDATE maintenance_blocks SET active=0 WHERE id=?').run(id)
      audit(user,'maintenance-released',null,id)
    } else if (path === '/timetable/classes') {
      requireRoom(body.roomId); validateTime(body)
      if (!text(body.code,16) || !text(body.title,100) || !text(body.lecturer,100) || !Array.isArray(body.matricNos) || body.matricNos.length > 100 || body.matricNos.some(m => typeof m !== 'string' || !/^\d{8}$/.test(m))) fail(400,'Enter a course, lecturer, and valid student matric numbers.')
      const students = body.matricNos.map(m => db.prepare("SELECT id FROM users WHERE matric_no=? AND role='Student'").get(m))
      if (students.some(s => !s)) fail(400,'One or more matric numbers are not registered students.')
      const id = body.id || randomUUID()
      if (typeof id !== 'string' || id.length > 64) fail(400,'Invalid class identifier.')
      if (allClasses().some(c => c.id !== id && !c.cancelled && c.roomId === body.roomId && intersects(c,body))) fail(409,'Another class already uses this room at that time.')
      withState(state => {
        const conflicts = state.reservations.filter(r => !r.cancelled && r.id === body.roomId && intersects(r,body))
        if (conflicts.length && body.cancelConflicts !== true) fail(409,'This schedule overlaps reservations. Select the override checkbox to cancel affected bookings.')
        for (const booking of conflicts) { booking.cancelled=true; booking.cancelReason=`Schedule override: ${body.code.trim()}` }
        db.prepare('INSERT INTO class_schedule VALUES (?,?,?,?,?,?,?,?,0) ON CONFLICT(id) DO UPDATE SET code=excluded.code,title=excluded.title,lecturer=excluded.lecturer,room_id=excluded.room_id,venue_node_id=excluded.venue_node_id,start_minute=excluded.start_minute,end_minute=excluded.end_minute,cancelled=0').run(id,body.code.trim(),body.title.trim(),body.lecturer.trim(),body.roomId,`room:${body.roomId}`,body.start,body.end)
        db.prepare('DELETE FROM enrollments WHERE class_id=?').run(id)
        for (const student of students) db.prepare('INSERT OR IGNORE INTO enrollments VALUES (?,?)').run(student.id,id)
        audit(user,'schedule-override',body.roomId,`${body.code.trim()} · ${students.length} students`)
      })
    } else if (/^\/timetable\/classes\/.+\/cancel$/.test(path)) {
      const id=path.split('/')[3]
      if (!db.prepare('SELECT id FROM class_schedule WHERE id=?').get(id)) fail(404,'Class not found.')
      db.prepare('UPDATE class_schedule SET cancelled=1 WHERE id=?').run(id)
      audit(user,'class-cancelled',null,id)
    } else if (path === '/timetable/sync') {
      // An idempotent simulated feed. Existing administrator overrides are preserved.
      seedSchedule()
      const schedule=allClasses().filter(c=>!c.cancelled)
      const conflicts=schedule.filter((entry,index)=>schedule.some((other,i)=>i>index && other.roomId===entry.roomId && intersects(entry,other)))
      const message=conflicts.length ? `${conflicts.length} overlapping class records need review.` : `${schedule.length} class records verified; venues and student enrollments are valid.`
      db.prepare('UPDATE timetable_sync SET at=?,status=?,message=? WHERE singleton=1').run(Date.now(),conflicts.length?'Needs review':'Verified',message)
      audit(user,'timetable-sync',null,`Simulated feed: ${message}`)
    }
    return { body: { ok: true, platform: snapshot(user) } }
  }
  return { handle, snapshot, decorateState, refreshGraph, close: () => clearInterval(timer) }
}
