import assert from 'node:assert/strict'
import { before, after, test } from 'node:test'
import { createServer } from 'node:http'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createBackend, appBase } from '../server/backend.mjs'
import { openDatabase, createAccount } from '../server/database.mjs'
import { testUsers } from '../server/test-users.mjs'

let backend, server, origin
before(async () => {
  backend = await createBackend({ filename: ':memory:', seed: true })
  server = createServer((req, res) => { void backend.handle(req, res).then(handled => { if (!handled) { res.writeHead(404); res.end() } }) })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  origin = `http://127.0.0.1:${server.address().port}`
})
after(async () => {
  await new Promise(resolve => server.close(resolve))
  backend.close()
})

async function request(path, { method = 'GET', cookie, body, requestOrigin = origin } = {}) {
  const headers = { Origin: requestOrigin }
  if (cookie) headers.Cookie = cookie
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const response = await fetch(`${origin}${appBase}api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  return { status: response.status, headers: response.headers, body: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] }
}
const login = (index = 0) => request('/login', { method: 'POST', body: { identifier: testUsers[index].matricNo, password: testUsers[index].password } })

test('the requested matric/password signs in through a database-backed HttpOnly session', async () => {
  const result = await login()
  assert.equal(result.status, 200)
  assert.equal(result.body.user.matricNo, '25006590')
  assert.equal(result.body.user.role, 'Student')
  assert.match(result.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/)
  assert.match(result.headers.get('set-cookie'), /Path=\/SmartLabTracker\/fsktm\//)
  assert.equal(JSON.stringify(result.body).includes('password'), false)
  const session = await request('/session', { cookie: result.cookie })
  assert.equal(session.body.user.id, result.body.user.id)
})

test('all four example accounts work, including Siswamail and the admin role', async () => {
  for (let index = 1; index < testUsers.length; index++) {
    const result = await login(index)
    assert.equal(result.status, 200)
    assert.equal(result.body.user.role, testUsers[index].role)
  }
  const email = await request('/login', { method: 'POST', body: { identifier: '25006590@SISWA.UM.EDU.MY', password: 'SmartLab1' } })
  assert.equal(email.status, 200)
})

test('passwords and session tokens are hashed in SQLite, never stored as their original values', async () => {
  const row = backend.db.prepare('SELECT * FROM users WHERE matric_no = ?').get('25006590')
  assert.match(row.password_hash, /^scrypt\$131072\$8\$1\$/)
  assert.notEqual(row.password_hash, 'SmartLab1')
  assert.equal(Object.hasOwn(row, 'password'), false)
  const result = await login()
  const rawToken = result.cookie.split('=')[1]
  const stored = backend.db.prepare('SELECT token_hash FROM sessions WHERE user_id = ?').all(result.body.user.id)
  assert.ok(stored.length)
  assert.ok(stored.every(session => session.token_hash !== rawToken))
})

test('wrong credentials and unknown identifiers fail without a role-selection bypass', async () => {
  const wrong = await request('/login', { method: 'POST', body: { identifier: '25006590', password: 'WrongPassword', role: 'Faculty Admin' } })
  const unknown = await request('/login', { method: 'POST', body: { identifier: '99999999', password: 'WrongPassword' } })
  assert.equal(wrong.status, 401)
  assert.equal(unknown.status, 401)
  assert.equal(wrong.body.error, unknown.body.error)
  assert.equal((await request('/session')).body.user, null)
  assert.equal((await request('/state')).status, 401)
  const injected = await request('/login', { method: 'POST', body: { identifier: "' OR 1=1 --", password: 'WrongPassword' } })
  assert.equal(injected.status, 401)
})

test('cross-origin sign-in is rejected', async () => {
  const result = await request('/login', { method: 'POST', requestOrigin: 'https://unrelated.example', body: { identifier: '25006590', password: 'SmartLab1' } })
  assert.equal(result.status, 403)
  assert.equal(result.cookie, undefined)
})

test('shared bookings retain their owner and another student cannot cancel them', async () => {
  const first = await login(0)
  const second = await login(1)
  const requestBody = { id: 'A2-04', start: 780, duration: 60, owner: second.body.user.id }
  const created = await request('/reservations', { method: 'POST', cookie: first.cookie, body: requestBody })
  assert.equal(created.status, 201)
  const booking = created.body.state.reservations.find(r => r.key === created.body.key)
  assert.equal(booking.owner, first.body.user.id)
  assert.equal(booking.ownerName, 'Test Student 1')
  const duplicate = await request('/reservations', { method: 'POST', cookie: second.cookie, body: requestBody })
  assert.equal(duplicate.status, 409)
  const forbidden = await request(`/reservations/${booking.key}/cancel`, { method: 'POST', cookie: second.cookie })
  assert.equal(forbidden.status, 403)
  const cancelled = await request(`/reservations/${booking.key}/cancel`, { method: 'POST', cookie: first.cookie })
  assert.equal(cancelled.status, 200)
  assert.equal(cancelled.body.state.reservations.find(r => r.key === booking.key).cancelled, true)
  const released = await request('/reservations', { method: 'POST', cookie: second.cookie, body: requestBody })
  assert.equal(released.status, 201)
  await request(`/reservations/${released.body.key}/cancel`, { method: 'POST', cookie: second.cookie })
})

test('room edits require a server-verified admin and are shared with students', async () => {
  const student = await login(0)
  const admin = await login(3)
  const state = await request('/state', { cookie: admin.cookie })
  const room = { ...state.body.state.inventory.B2[3], label: 'Shared Study Room' }
  const forbidden = await request('/rooms/B2/4', { method: 'PATCH', cookie: student.cookie, body: room })
  assert.equal(forbidden.status, 403)
  const allowed = await request('/rooms/B2/4', { method: 'PATCH', cookie: admin.cookie, body: room })
  assert.equal(allowed.status, 200)
  const shared = await request('/state', { cookie: student.cookie })
  assert.equal(shared.body.state.inventory.B2[3].label, 'Shared Study Room')
  const invalid = await request('/rooms/B2/4', { method: 'PATCH', cookie: admin.cookie, body: { ...room, cap: 0 } })
  assert.equal(invalid.status, 400)
})

test('logout invalidates the existing server session', async () => {
  const loggedIn = await login(0)
  assert.equal((await request('/logout', { method: 'POST', cookie: loggedIn.cookie })).status, 200)
  assert.equal((await request('/session', { cookie: loggedIn.cookie })).body.user, null)
  assert.equal((await request('/state', { cookie: loggedIn.cookie })).status, 401)
})

test('expired server sessions cannot read account data', async () => {
  const loggedIn = await login(0)
  backend.db.prepare('UPDATE sessions SET expires_at = ? WHERE user_id = ?').run(Date.now() - 1000, loggedIn.body.user.id)
  assert.equal((await request('/session', { cookie: loggedIn.cookie })).body.user, null)
  assert.equal((await request('/state', { cookie: loggedIn.cookie })).status, 401)
})

test('repeated failed sign-ins are rate limited', async () => {
  for (let index = 0; index < 5; index++) {
    assert.equal((await request('/login', { method: 'POST', body: { identifier: '25006592', password: 'incorrect' } })).status, 401)
  }
  const blocked = await login(2)
  assert.equal(blocked.status, 429)
  assert.equal(blocked.headers.get('retry-after'), '900')
})

test('accounts survive reopening the database and seeding cannot overwrite an existing password', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'smartlab-accounts-'))
  const filename = join(directory, 'accounts.sqlite')
  let db = openDatabase(filename)
  try {
    assert.equal(await createAccount(db, testUsers[0]), true)
    const original = db.prepare('SELECT password_hash FROM users WHERE matric_no = ?').get('25006590').password_hash
    db.close()
    db = openDatabase(filename)
    assert.equal(await createAccount(db, { ...testUsers[0], password: 'AnotherPassword' }), false)
    assert.equal(db.prepare('SELECT password_hash FROM users WHERE matric_no = ?').get('25006590').password_hash, original)
    assert.equal(db.prepare('SELECT count(*) AS total FROM users').get().total, 1)
  } finally {
    db.close()
    if (!directory.startsWith(join(tmpdir(), 'smartlab-accounts-'))) throw new Error('Unexpected temporary directory')
    await rm(directory, { recursive: true, force: true })
  }
})
