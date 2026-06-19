const express = require('express')
const router = express.Router()
const Roles = require('../models/Roles')
const History = require('../models/History')
const jwt = require('jsonwebtoken')
const { extractUserInfo, logActivity } = require('../utils/activityLogger')

const JWT_SECRET = 'SECRET_PAYROLL'

// Middleware auth
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ error: 'Token tidak ada' })
  try {
    req.user = jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    res.status(401).json({ error: 'Token tidak valid' })
  }
}

// Middleware admin only
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Hanya admin' })
  next()
}

const defaultRoles = {
  admin: {
    dashboard: true,
    import: true,
    project: true,
    bank: true,
    export: true,
    history: true,
    manageRole: true,
    editPayroll: true,
    deletePayroll: true,
    editTahap: true,
    alurKerja: true
  },

  sdm: {
    dashboard: true,
    import: true,
    project: true,
    bank: true,
    export: true,
    history: true,
    manageRole: true,
    editPayroll: true,
    deletePayroll: true,
    editTahap: true,
    alurKerja: true
  },

  akuntansi: {
    dashboard: true,
    import: false,
    project: true,
    bank: true,
    export: true,
    history: true,
    manageRole: false,
    editPayroll: false,
    deletePayroll: false,
    editTahap: false,
    alurKerja: true
  },

  bendahara: {
    dashboard: true,
    import: false,
    project: false,
    bank: true,
    export: true,
    history: true,
    manageRole: false,
    editPayroll: false,
    deletePayroll: false,
    editTahap: false,
    alurKerja: true
  },

  billing: {
    dashboard: true,
    import: false,
    project: true,
    bank: false,
    export: false,
    history: false,
    manageRole: false,
    editPayroll: false,
    deletePayroll: false,
    editTahap: true,
    alurKerja: true
  }
}

// GET roles tanpa autentikasi - untuk load permissions saat initial load
router.get('/', async (req, res) => {
  try {
    let data = await Roles.findOne()

    if (!data) {
      data = await Roles.create({
        roles: defaultRoles
      })
    }

    res.json({
      success: true,
      roles: data.roles
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/', authMiddleware, adminOnly, async (req, res) => {
  try {
    await Roles.findOneAndUpdate(
      {},
      { roles: req.body.roles },
      { upsert: true }
    )

    // Log aktivitas
    const userInfo = extractUserInfo(req);
    await logActivity({
      ...userInfo,
      activity: 'UBAH_ROLE',
      description: 'Update konfigurasi permissions semua role',
      details: {
        newRoles: req.body.roles
      }
    });

    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router