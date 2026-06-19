const mongoose = require('mongoose')

const historySchema = new mongoose.Schema({
  // User info
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: {
    type: String,
    required: true
  },
  userNopeg: {
    type: String,
    required: true
  },
  userRole: {
    type: String,
    enum: ['admin', 'sdm', 'akuntansi', 'bendahara', 'billing'],
    required: true
  },

  // Activity info
  activity: {
    type: String,
    required: true,
    enum: [
      'IMPORT_FILE',
      'EXPORT_FILE',
      'TAMBAH_KARYAWAN',
      'EDIT_KARYAWAN',
      'HAPUS_KARYAWAN',
      'VERIFIKASI_NOREK',
      'VERIFIKASI_KEUANGAN',
      'REJECT_DATA',
      'EDIT_USER',
      'BUAT_USER',
      'HAPUS_USER',
      'UBAH_ROLE',
      'LOGIN',
      'LOGOUT'
    ]
  },

  // Description
  description: {
    type: String,
    required: true
  },

  // Additional details
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },

  // Timestamp
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, { timestamps: false })

// Index untuk query cepat
historySchema.index({ userId: 1, createdAt: -1 })
historySchema.index({ userRole: 1, createdAt: -1 })
historySchema.index({ activity: 1, createdAt: -1 })

const History = mongoose.model('History', historySchema)

module.exports = History