const mongoose = require('mongoose')

const payrollSchema = new mongoose.Schema({
  no: Number,
  nopeg: String,
  nama: String,
  project: String,
  unit: String,
  jumlahBayar: Number,
  rekening: String,
  bank: String,
  tahap: String,
  status: {
    type: String,
    enum: ['belum_diproses', 'tahap_diisi', 'siap_ekspor', 'sudah_dikirim'],
    default: 'belum_diproses'
  },
  verifikasiNorek: { type: Boolean, default: false },
  catatanBendahara: { type: String, default: '' },
  persentase1: { type: Number, default: 0 },
  persentase2: { type: Number, default: 0 },
  persentase3: { type: Number, default: 0 },
}, { timestamps: true })

module.exports = mongoose.model('Payroll', payrollSchema)