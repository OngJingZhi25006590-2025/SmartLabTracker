import { openDatabase } from '../server/database.mjs'
import { seedTestUsers, testUsers } from '../server/test-users.mjs'

if (process.env.NODE_ENV === 'production' && process.env.SEED_TEST_USERS !== '1') throw new Error('Test accounts are disabled in production. Use the account import command for real accounts.')
const db = openDatabase()
try {
  const created = await seedTestUsers(db)
  console.log(`Created ${created} testing accounts. Existing accounts were left unchanged.`)
  console.table(testUsers.map(({ matricNo, name, role }) => ({ matricNo, name, role })))
} finally { db.close() }
