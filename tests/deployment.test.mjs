import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'

test('production hosting serves the app, health checks, and secure same-origin sessions behind HTTPS', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'smartlab-hosting-'))
  const child = spawn(process.execPath, ['server/start.mjs'], {
    cwd: resolve(import.meta.dirname, '..'),
    env: { ...process.env, HOST: '127.0.0.1', PORT: '0', RENDER: 'true', PUBLIC_ORIGIN: '',
      RENDER_EXTERNAL_URL: 'https://smartlab-hosting-test.example', SEED_TEST_USERS: '1',
      SMARTLAB_DB_PATH: join(directory, 'hosting.sqlite') },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let errors = ''
  child.stderr.on('data', chunk => { errors += chunk })
  try {
    const port = await new Promise((resolvePort, reject) => {
      const timeout = setTimeout(() => reject(new Error(`Hosting startup timed out: ${errors}`)), 25000)
      const finish = (problem, value) => { clearTimeout(timeout); problem ? reject(problem) : resolvePort(value) }
      let output = ''
      child.stdout.on('data', chunk => { output += chunk; const match = output.match(/http:\/\/127\.0\.0\.1:(\d+)/); if (match) finish(null, Number(match[1])) })
      child.once('error', problem => finish(problem))
      child.once('exit', code => finish(new Error(`Hosting process exited (${code}): ${errors}`)))
    })
    const base = `http://127.0.0.1:${port}`
    const path = '/SmartLabTracker/fsktm/'
    const health = await fetch(`${base}/healthz`)
    assert.equal(health.status, 200)
    assert.deepEqual(await health.json(), { ok: true })
    assert.equal((await fetch(`${base}/healthz`, { method: 'HEAD' })).status, 200)
    const redirect = await fetch(base, { redirect: 'manual' })
    assert.equal(redirect.status, 302); assert.equal(redirect.headers.get('location'), path)
    const page = await fetch(`${base}${path}`)
    assert.equal(page.status, 200); assert.match(await page.text(), /<div id="root"><\/div>/)
    const login = origin => fetch(`${base}${path}api/login`, { method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '25006590', password: 'SmartLab1' }) })
    assert.equal((await login('https://unrelated.example')).status, 403)
    const response = await login('https://smartlab-hosting-test.example')
    assert.equal(response.status, 200)
    const cookie = response.headers.get('set-cookie')
    assert.match(cookie, /HttpOnly/); assert.match(cookie, /; Secure/)
    const session = await fetch(`${base}${path}api/session`, { headers: { Cookie: cookie.split(';')[0] } })
    assert.equal((await session.json()).user.matricNo, '25006590')
    const privateFile = await fetch(`${base}${path}../data/hosting.sqlite`)
    assert.equal(privateFile.status, 404)
  } finally {
    if (child.exitCode === null) { child.kill(); await once(child, 'exit') }
    assert.equal(dirname(resolve(directory)), resolve(tmpdir()))
    assert.ok(basename(directory).startsWith('smartlab-hosting-'))
    await rm(directory, { recursive: true, force: true })
  }
})
