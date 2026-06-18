const express = require('express')
const router = express.Router()
const Roles = require('../models/Roles')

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

router.post('/', async (req, res) => {
  try {
    await Roles.findOneAndUpdate(
      {},
      { roles: req.body.roles },
      { upsert: true }
    )

    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router