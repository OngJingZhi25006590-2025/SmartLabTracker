import { readFile } from 'node:fs/promises'
import { openDatabase, validateAccount, createAccount } from '../server/database.mjs'

const filename = process.argv[2]
if (!filename) throw new Error('Usage: npm run db:import -- <private-accounts.json>')
const accounts = JSON.parse(await readFile(filename, 'utf8'))
if (!Array.isArray(accounts)) throw new Error('The input must be an array of account objects.')
for (const account of accounts) validateAccount(account)
const db = openDatabase()
try {
  let created = 0
  for (const account of accounts) if (await createAccount(db, account)) created++
  console.log(`Created ${created} accounts; skipped ${accounts.length - created} existing matric numbers. Passwords were hashed before insertion.`)
} finally { db.close() }
