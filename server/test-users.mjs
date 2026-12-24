import { createAccount } from './database.mjs'

// Deliberately published testing accounts. Never seeded automatically in production.
export const testUsers = [
  { matricNo: '25006590', name: 'Test Student 1', password: 'SmartLab1', email: '25006590@siswa.um.edu.my', role: 'Student' },
  { matricNo: '25006591', name: 'Test Student 2', password: 'SmartLab2', email: '25006591@siswa.um.edu.my', role: 'Student' },
  { matricNo: '25006592', name: 'Test Student 3', password: 'SmartLab3', email: '25006592@siswa.um.edu.my', role: 'Student' },
  { matricNo: '90000001', name: 'Test Faculty Admin', password: 'FacultyLab1', role: 'Faculty Admin' },
]

export async function seedTestUsers(db) {
  let created = 0
  for (const account of testUsers) if (await createAccount(db, account)) created++
  return created
}
