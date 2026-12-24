import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { createAppData } from '../src/model.ts'

const derive = promisify(scrypt)
const cost = { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }
export const defaultDatabasePath = resolve(import.meta.dirname, '../data/smartlab.sqlite')

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const hash = await derive(password, salt, 64, cost)
  return `scrypt$131072$8$1$${salt}$${hash.toString('hex')}`
}

export async function verifyPassword(password, encoded) {
  const [algorithm, n, r, p, salt, digest] = encoded.split('$')
  if (algorithm !== 'scrypt' || n !== '131072' || r !== '8' || p !== '1' || !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(digest)) return false
  const actual = await derive(password, salt, 64, cost)
  return timingSafeEqual(actual, Buffer.from(digest, 'hex'))
}

export function openDatabase(filename = process.env.SMARTLAB_DB_PATH || defaultDatabasePath) {
  if (filename !== ':memory:') mkdirSync(dirname(resolve(filename)), { recursive: true })
  const db = new DatabaseSync(filename)
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      matric_no TEXT NOT NULL UNIQUE COLLATE NOCASE,
      email TEXT UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('Student', 'Faculty Admin')),
      active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS login_attempts (
      attempt_key TEXT PRIMARY KEY,
      failures INTEGER NOT NULL,
      window_start INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS app_state (
      singleton INTEGER PRIMARY KEY CHECK(singleton = 1),
      data TEXT NOT NULL
    );
  `)
  db.prepare('INSERT OR IGNORE INTO app_state(singleton, data) VALUES (1, ?)').run(JSON.stringify(createAppData()))
  return db
}

export function validateAccount(account) {
  if (!account || typeof account !== 'object'
    || typeof account.matricNo !== 'string' || !/^\d{8}$/.test(account.matricNo)
    || typeof account.name !== 'string' || !account.name.trim() || account.name.length > 100
    || typeof account.password !== 'string' || account.password.length < 8 || Buffer.byteLength(account.password) > 256
    || !['Student', 'Faculty Admin'].includes(account.role ?? 'Student')
    || (account.email !== undefined && (typeof account.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email) || account.email.length > 254))) {
    throw new Error('Each account needs an 8-digit matricNo, name, password of 8–256 bytes, and a valid role/email.')
  }
}

// Existing accounts are never silently overwritten or assigned a new password.
export async function createAccount(db, account) {
  validateAccount(account)
  if (db.prepare('SELECT id FROM users WHERE matric_no = ?').get(account.matricNo)) return false
  const passwordHash = await hashPassword(account.password)
  db.prepare('INSERT INTO users(id, matric_no, email, name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(randomUUID(), account.matricNo, account.email?.trim().toLowerCase() || null, account.name.trim(), passwordHash, account.role ?? 'Student', Date.now())
  return true
}

export function publicUser(row) {
  return { id: row.id, matricNo: row.matric_no, name: row.name, role: row.role }
}

export function readState(db) {
  return JSON.parse(db.prepare('SELECT data FROM app_state WHERE singleton = 1').get().data)
}

export function changeState(db, change) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const next = change(readState(db))
    db.prepare('UPDATE app_state SET data = ? WHERE singleton = 1').run(JSON.stringify(next))
    db.exec('COMMIT')
    return next
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
