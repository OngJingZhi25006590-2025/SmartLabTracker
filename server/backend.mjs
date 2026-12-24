import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { openDatabase, hashPassword, verifyPassword, publicUser, readState, changeState } from './database.mjs'
import { seedTestUsers } from './test-users.mjs'
import { bookingProblem, reserve, cancelReservation, isAppData } from '../src/model.ts'
import { createPlatform } from './platform.mjs'

export const appBase = '/SmartLabTracker/fsktm/'
const sessionSeconds = 8 * 60 * 60
const windowMs = 15 * 60 * 1000
const tokenHash = value => createHash('sha256').update(value).digest('hex')
const failure = (status, message) => Object.assign(new Error(message), { status })
const json = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw failure(415, 'Use application/json.')
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > 8192) throw failure(413, 'Request is too large.')
    chunks.push(chunk)
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error()
    return body
  } catch { throw failure(400, 'Enter valid form data.') }
}

function validRoomGeometry(room, list) {
  const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  return room.x >= 23 && room.x + room.w <= 319
    && (room.y < 120 ? room.y >= 46 && room.y + room.h <= 111 : room.y >= 145 && room.y + room.h <= 218)
    && !overlaps(room, { x: 189, y: 145, w: 63, h: 73 })
    && !list.some(other => other.n !== room.n && overlaps(room, other))
}

export async function createBackend({ filename, seed = false, basePath = appBase, publicOrigin = process.env.PUBLIC_ORIGIN } = {}) {
  const db = openDatabase(filename)
  if (seed) await seedTestUsers(db)
  const dummyHash = await hashPassword(randomBytes(32).toString('hex'))
  const platform = createPlatform(db)
  const apiPrefix = `${basePath}api`
  const cookieName = 'smartlab_session'
  let activeLogins = 0

  function sessionToken(req) {
    return req.headers.cookie?.split(';').map(c => c.trim()).find(c => c.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1) ?? ''
  }
  function currentUser(req) {
    const token = sessionToken(req)
    if (!/^[a-f0-9]{64}$/.test(token)) return null
    const row = db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1')
      .get(tokenHash(token), Date.now())
    return row ? publicUser(row) : null
  }
  function setCookie(req, res, token, maxAge) {
    const secure = req.socket.encrypted || publicOrigin?.startsWith('https://')
    res.setHeader('Set-Cookie', `${cookieName}=${token}; Path=${basePath}; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`)
  }
  function stateFor(user, data = readState(db)) {
    const names = new Map(db.prepare('SELECT id, name FROM users').all().map(row => [row.id, row.name]))
    return { ...platform.decorateState(user,data), reservations: data.reservations.map(r => ({ ...r, ownerName: names.has(r.owner) ? user.role === 'Faculty Admin' || r.owner === user.id ? names.get(r.owner) : 'Reserved' : r.owner })) }
  }

  async function handle(req, res) {
    try {
      const url = new URL(req.url, 'http://localhost')
      if (!url.pathname.startsWith(`${apiPrefix}/`)) return false
      const path = url.pathname.slice(apiPrefix.length)
      const method = req.method
      if (!['GET', 'POST', 'PATCH'].includes(method)) throw failure(405, 'Method not allowed.')
      if (method !== 'GET') {
        const expectedOrigin = publicOrigin || `${req.socket.encrypted ? 'https' : 'http'}://${req.headers.host}`
        if (req.headers.origin !== expectedOrigin) throw failure(403, 'Request origin is not allowed.')
      }
      if (method === 'GET' && path === '/session') {
        json(res, 200, { user: currentUser(req) })
        return true
      }
      if (method === 'POST' && path === '/login') {
        const body = await readJson(req)
        if (typeof body.identifier !== 'string' || typeof body.password !== 'string'
          || !body.identifier.trim() || body.identifier.length > 254 || Buffer.byteLength(body.password) > 256 || !body.password) throw failure(400, 'Enter your matric number and password.')
        const identifier = body.identifier.trim().toLowerCase()
        const now = Date.now()
        db.prepare('DELETE FROM login_attempts WHERE window_start < ?').run(now - windowMs)
        const attemptKeys = [tokenHash(`account:${identifier}`), tokenHash(`ip:${req.socket.remoteAddress}`)]
        const attempts = attemptKeys.map(key => db.prepare('SELECT failures FROM login_attempts WHERE attempt_key = ?').get(key)?.failures ?? 0)
        if (attempts[0] >= 5 || attempts[1] >= 30) {
          res.setHeader('Retry-After', '900')
          throw failure(429, 'Too many sign-in attempts. Try again in 15 minutes.')
        }
        if (activeLogins >= 2) throw failure(503, 'Sign-in is busy. Please try again shortly.')
        const row = db.prepare('SELECT * FROM users WHERE (matric_no = ? OR email = ?) AND active = 1').get(identifier, identifier)
        activeLogins++
        let valid
        try { valid = await verifyPassword(body.password, row?.password_hash ?? dummyHash) } finally { activeLogins-- }
        if (!valid || !row) {
          for (const key of attemptKeys) db.prepare('INSERT INTO login_attempts(attempt_key, failures, window_start) VALUES (?, 1, ?) ON CONFLICT(attempt_key) DO UPDATE SET failures = failures + 1').run(key, now)
          throw failure(401, 'Matric number or password is incorrect.')
        }
        db.prepare('DELETE FROM login_attempts WHERE attempt_key = ?').run(attemptKeys[0])
        db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now)
        const token = randomBytes(32).toString('hex')
        const old = sessionToken(req)
        if (old) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(old))
        db.prepare('INSERT INTO sessions(token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(tokenHash(token), row.id, now + sessionSeconds * 1000)
        setCookie(req, res, token, sessionSeconds)
        json(res, 200, { user: publicUser(row) })
        return true
      }
      if (method === 'POST' && path === '/logout') {
        const token = sessionToken(req)
        if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token))
        setCookie(req, res, '', 0)
        json(res, 200, { ok: true })
        return true
      }
      const user = currentUser(req)
      if (!user) throw failure(401, 'Please sign in to continue.')
      const advanced = await platform.handle(req,user,path,method,readJson)
      if (advanced) { json(res,advanced.status ?? 200,advanced.body); return true }
      if (method === 'GET' && path === '/state') {
        json(res, 200, { state: stateFor(user) })
        return true
      }
      if (method === 'POST' && path === '/reservations') {
        const request = await readJson(req)
        if (typeof request.id !== 'string' || !/^[AB][123]-0[1-6]$/.test(request.id)) throw failure(400, 'Choose a valid room.')
        const key = randomUUID()
        const state = changeState(db, current => {
          const context = platform.decorateState(user,current)
          const problem = bookingProblem(context, request)
          if (problem) throw failure(409, problem)
          return { ...current, reservations: reserve(context, request, key, user.id).reservations }
        })
        json(res, 201, { key, state: stateFor(user, state) })
        return true
      }
      const cancelMatch = path.match(/^\/reservations\/([a-zA-Z0-9-]{1,64})\/cancel$/)
      if (method === 'POST' && cancelMatch) {
        const state = changeState(db, current => {
          const booking = current.reservations.find(r => r.key === cancelMatch[1])
          if (!booking) throw failure(404, 'Reservation not found.')
          if (booking.owner !== user.id && user.role !== 'Faculty Admin') throw failure(403, 'You can only cancel your own reservations.')
          return cancelReservation(current, booking.key)
        })
        json(res, 200, { state: stateFor(user, state) })
        return true
      }
      const roomMatch = path.match(/^\/rooms\/([AB][123])\/([1-6])$/)
      if (method === 'PATCH' && roomMatch) {
        if (user.role !== 'Faculty Admin') throw failure(403, 'Faculty Admin access is required.')
        const item = await readJson(req)
        const floor = roomMatch[1]
        const number = Number(roomMatch[2])
        const state = changeState(db, current => {
          const room = Object.fromEntries(['kind', 'label', 'status', 'temp', 'people', 'cap', 'x', 'y', 'w', 'h'].map(key => [key, item[key]]))
          room.n = number
          const next = { ...current, inventory: { ...current.inventory, [floor]: current.inventory[floor].map(r => r.n === number ? room : r) } }
          if (!isAppData(next) || !validRoomGeometry(room, current.inventory[floor])) throw failure(400, 'Check room details, capacity, and floor layout.')
          return next
        })
        platform.refreshGraph()
        json(res, 200, { state: stateFor(user, state) })
        return true
      }
      throw failure(404, 'API route not found.')
    } catch (error) {
      if (!res.headersSent) json(res, error.status ?? 500, { error: error.status ? error.message : 'The server could not complete this request.' })
      else res.end()
      return true
    }
  }
  return { handle, close: () => { platform.close(); db.close() }, db }
}
