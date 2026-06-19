const mongoose = require('mongoose')
const History = require('../models/History')

const MONGO = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/payroll'

async function run() {
  await mongoose.connect(MONGO)
  console.log('Connected to', MONGO)

  const docs = await History.find({ $or: [ { activity: { $exists: false } }, { activity: null } ] })
  console.log('Found', docs.length, 'history docs without activity')
  let updated = 0

  for (const doc of docs) {
    let changed = false

    // Map legacy `type` -> `activity`
    if (!doc.activity && doc.type) {
      const t = String(doc.type).toUpperCase()
      if (t === 'EXPORT') doc.activity = 'EXPORT_FILE'
      else doc.activity = t
      changed = true 
    }

    // Ensure required-ish fields have defaults
    if (!doc.userName) { doc.userName = 'Unknown'; changed = true }
    if (!doc.userNopeg) { doc.userNopeg = '-'; changed = true }
    if (!doc.userRole || !['admin','sdm','akuntansi','bendahara','billing','unknown'].includes(doc.userRole)) {
      doc.userRole = 'unknown'; changed = true
    }

    if (!doc.description) {
      if (doc.fileName) doc.description = `Export file: ${doc.fileName}`
      else doc.description = '(Tidak ada deskripsi)'
      changed = true
    }

    if (changed) {
      await doc.save()
      updated++
    }
  }

  console.log('Updated', updated, 'documents')
  await mongoose.disconnect()
}

run().catch(err => {
  console.error(err)
  process.exit(1)
})
