const express = require('express');
const router = express.Router();
const multer = require('multer');
const XLSX = require('xlsx');
const Payroll = require('../models/Payroll');
const History = require('../models/History');

const upload = multer({ storage: multer.memoryStorage() });

const getValue = (row, keys) => {
  const normalize = (text) => text?.toString().toLowerCase().replace(/\s+/g, '').trim()
  const foundKey = Object.keys(row).find(k => keys.some(key => normalize(k) === normalize(key)))
  return foundKey ? row[foundKey] : ''
}

// ── IMPORT ────────────────────────────────────────────────────
router.post('/import', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'File tidak ditemukan' })
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' })
    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    const data = XLSX.utils.sheet_to_json(sheet)
    if (!data.length) return res.status(400).json({ error: 'Excel kosong atau format salah' })

    const formatted = data.map(row => {
      const tahapValue = getValue(row, ['tahap', 'billing tahap', 'biilng', 'stage']) ? String(getValue(row, ['tahap', 'billing tahap', 'biilng', 'stage'])).trim() : ''
      // Convert "01" -> "1", "02" -> "2", dst. Terima angka 0-9 atau lebih
      const validTahap = tahapValue && /^\d+$/.test(tahapValue) ? String(parseInt(tahapValue)) : ''
      
      return {
        no: getValue(row, ['no']),
        nopeg: getValue(row, ['nopeg']),
        nama: getValue(row, ['nama pegawai', 'nama']),
        project: getValue(row, ['project']),
        unit: getValue(row, ['unit']),
        jumlahBayar: getValue(row, ['jumbyar', 'jumlah bayar', 'jumlahbayar']),
        rekening: getValue(row, ['rekening']),
        bank: getValue(row, ['bank']),
        tahap: validTahap,
        status: 'belum_diproses',
        verifikasiNorek: false,
      }
    })

    await Payroll.deleteMany({})
    await Payroll.insertMany(formatted)
    await History.create({ type: 'IMPORT', fileName: req.file.originalname })
    res.json({ success: true, total: formatted.length, data: formatted })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── TAMBAH MANUAL ─────────────────────────────────────────────
router.post('/tambah', async (req, res) => {
  try {
    const pegawai = new Payroll({
      no: req.body.no, nopeg: req.body.nopeg, nama: req.body.nama,
      project: req.body.project, unit: req.body.unit,
      jumlahBayar: req.body.jumlahBayar, rekening: req.body.rekening,
      bank: req.body.bank, tahap: req.body.tahap,
      status: 'belum_diproses', verifikasiNorek: false,
    })
    await pegawai.save()
    res.json({ success: true, data: pegawai })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── EXPORT GROUP ──────────────────────────────────────────────
router.post('/export-group', async (req, res) => {
  try {
    const { key, rows } = req.body
    const wb = XLSX.utils.book_new()
    const sheetData = rows.map(r => ({
      NOPEG: r.nopeg, 'NAMA PEGAWAI': r.nama, PROJECT: r.project,
      UNIT: r.unit, REKENING: r.rekening, BANK: r.bank,
      TAHAP: r.tahap, 'JUMLAH BAYAR': r.jumlahBayar,
    }))
    const ws = XLSX.utils.json_to_sheet(sheetData)
    XLSX.utils.book_append_sheet(wb, ws, key.substring(0, 31))
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
    res.setHeader('Content-Disposition', `attachment; filename=${key}.xlsx`)
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.send(buffer)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── GET GROUPED ───────────────────────────────────────────────
router.get('/grouped', async (req, res) => {
  try {
    const data = await Payroll.find({}).sort({ project: 1 })
    const grouped = {}
    data.forEach(item => {
      const key = item.project || 'Tanpa Project'
      if (!grouped[key]) grouped[key] = []
      grouped[key].push(item)
    })
    res.json({ success: true, grouped })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── STATS ─────────────────────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const data = await Payroll.find()
    res.json({
      success: true,
      totalPegawai: data.length,
      totalBayar: data.reduce((sum, item) => sum + Number(item.jumlahBayar || 0), 0),
      totalBank: [...new Set(data.map(i => i.bank).filter(Boolean))].length,
      totalProject: [...new Set(data.map(i => i.project).filter(Boolean))].length,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── HISTORY ───────────────────────────────────────────────────
router.get('/history', async (req, res) => {
  try {
    const data = await History.find().sort({ createdAt: -1 })
    res.json({ success: true, data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})
router.delete('/history', async (req, res) => {
  try {
    const { startMonth, endMonth } = req.query // format: "2026-05"
    if (!startMonth || !endMonth) {
      return res.status(400).json({ error: 'startMonth dan endMonth wajib diisi' })
    }

    const start = new Date(`${startMonth}-01T00:00:00`)
    const end = new Date(`${endMonth}-01T00:00:00`)
    end.setMonth(end.getMonth() + 1) // batas akhir = awal bulan setelah endMonth

    const result = await History.deleteMany({ createdAt: { $gte: start, $lt: end } })
    res.json({ success: true, deletedCount: result.deletedCount })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: err.message })
  }
})
// ── RINGKASAN PROJECT (workflow) ──────────────────────────────
router.get('/ringkasan-project', async (req, res) => {
  try {
    const data = await Payroll.find({})
    const ringkasan = {}
    data.forEach(item => {
      const key = item.project || 'Tanpa Project'
      if (!ringkasan[key]) {
        ringkasan[key] = {
          project: key, total: 0,
          belum_diproses: 0, tahap_diisi: 0,
          siap_ekspor: 0, sudah_dikirim: 0,
          tahap: item.tahap, terverifikasi: 0,
        }
      }
      ringkasan[key].total++
      ringkasan[key][item.status || 'belum_diproses']++
      if (item.verifikasiNorek) ringkasan[key].terverifikasi++
      // Update tahap jika ada yang sudah diisi
      if (item.tahap) ringkasan[key].tahap = item.tahap
    })
    res.json({ success: true, data: Object.values(ringkasan) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── EXPORT GROUPED ────────────────────────────────────────────
router.get('/export-grouped', async (req, res) => {
  try {
    const data = await Payroll.find({}).sort({ project: 1 })
    const wb = XLSX.utils.book_new()
    const grouped = {}
    data.forEach(item => {
      const key = item.project || 'Tanpa Project'
      if (!grouped[key]) grouped[key] = []
      grouped[key].push(item)
    })
    Object.entries(grouped).forEach(([project, rows]) => {
      const ws = XLSX.utils.json_to_sheet(rows.map(r => ({
        NO: r.no, NOPEG: r.nopeg, 'NAMA PEGAWAI': r.nama,
        PROJECT: r.project, UNIT: r.unit, 'JUMLAH BAYAR': r.jumlahBayar,
        REKENING: r.rekening, BANK: r.bank, TAHAP: r.tahap
      })))
      XLSX.utils.book_append_sheet(wb, ws, project.substring(0, 31))
    })
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
    res.setHeader('Content-Disposition', 'attachment; filename=payroll_grouped.xlsx')
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    await History.create({ type: 'EXPORT', fileName: 'payroll_grouped.xlsx' })
    res.send(buffer)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── EXPORT BANK ───────────────────────────────────────────────
router.get('/export-bank', async (req, res) => {
  try {
    const data = await Payroll.find({}).sort({ bank: 1, tahap: 1 })
    const wb = XLSX.utils.book_new()
    const grouped = {}
    data.forEach(item => {
      const key = `${item.bank || 'UNKNOWN'}_tahap${item.tahap || '0'}`
      if (!grouped[key]) grouped[key] = []
      grouped[key].push(item)
    })
    Object.entries(grouped).forEach(([key, rows]) => {
      const ws = XLSX.utils.json_to_sheet(rows.map(r => ({
        NO: r.no, NOPEG: r.nopeg, 'NAMA PEGAWAI': r.nama,
        PROJECT: r.project, UNIT: r.unit, 'JUMLAH BAYAR': r.jumlahBayar,
        REKENING: r.rekening, BANK: r.bank, TAHAP: r.tahap
      })))
      XLSX.utils.book_append_sheet(wb, ws, key.substring(0, 31))
    })
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
    res.setHeader('Content-Disposition', 'attachment; filename=payroll_per_bank.xlsx')
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    await History.create({ type: 'EXPORT', fileName: 'payroll_per_bank.xlsx' })
    res.send(buffer)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── WORKFLOW ROUTES (HARUS SEBELUM /:id) ─────────────────────
// ── Set persentase pembayaran per project (berlaku ke semua pegawai) ──
router.put('/set-persentase', async (req, res) => {
  try {
    const { project, persentase1, persentase2, persentase3 } = req.body
    if (!project) return res.status(400).json({ error: 'Project wajib diisi' })
    await Payroll.updateMany(
      { project },
      { persentase1: Number(persentase1) || 0, persentase2: Number(persentase2) || 0, persentase3: Number(persentase3) || 0 }
    )
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Export Excel per project, sheet terpisah per bank + ringkasan ──
router.get('/export-project/:project', async (req, res) => {
  try {
    const project = decodeURIComponent(req.params.project)
    const data = await Payroll.find({ project })
    if (!data.length) return res.status(404).json({ error: 'Project tidak ditemukan' })

    const wb = XLSX.utils.book_new()
    const grouped = {}
    data.forEach(item => {
      const bank = item.bank || 'UNKNOWN'
      if (!grouped[bank]) grouped[bank] = []
      grouped[bank].push(item)
    })

    let totalSemua = 0, totalP1 = 0, totalP2 = 0, totalP3 = 0

    Object.entries(grouped).forEach(([bank, rows]) => {
      const sheetData = rows.map(r => {
        const jumlah = Number(r.jumlahBayar || 0)
        const nomP1 = Math.round(jumlah * (r.persentase1 || 0) / 100)
        const nomP2 = Math.round(jumlah * (r.persentase2 || 0) / 100)
        const nomP3 = Math.round(jumlah * (r.persentase3 || 0) / 100)
        const sisa = jumlah - nomP1 - nomP2 - nomP3
        totalSemua += jumlah; totalP1 += nomP1; totalP2 += nomP2; totalP3 += nomP3
        return {
          NOPEG: r.nopeg,
          'NAMA PEGAWAI': r.nama,
          BANK: r.bank,
          REKENING: r.rekening,
          'TOTAL BAYAR': jumlah,
          'PEMBAYARAN 1 (%)': r.persentase1 || 0,
          'NOMINAL P1': nomP1,
          'PEMBAYARAN 2 (%)': r.persentase2 || 0,
          'NOMINAL P2': nomP2,
          'PEMBAYARAN 3 (%)': r.persentase3 || 0,
          'NOMINAL P3': nomP3,
          'SISA BAYAR': sisa,
        }
      })
      const ws = XLSX.utils.json_to_sheet(sheetData)
      XLSX.utils.book_append_sheet(wb, ws, bank.substring(0, 31))
    })

    // Sheet Ringkasan
    const ringkasanData = Object.entries(grouped).map(([bank, rows]) => {
      const totalBank = rows.reduce((s, r) => s + Number(r.jumlahBayar || 0), 0)
      const dibayarBank = rows.reduce((s, r) => {
        const j = Number(r.jumlahBayar || 0)
        return s + Math.round(j * (r.persentase1 || 0) / 100) + Math.round(j * (r.persentase2 || 0) / 100) + Math.round(j * (r.persentase3 || 0) / 100)
      }, 0)
      return {
        BANK: bank,
        'JUMLAH PEGAWAI': rows.length,
        'TOTAL BAYAR': totalBank,
        'SUDAH DIBAYAR': dibayarBank,
        'SISA BAYAR': totalBank - dibayarBank,
      }
    })
    const wsRingkasan = XLSX.utils.json_to_sheet(ringkasanData)
    XLSX.utils.book_append_sheet(wb, wsRingkasan, 'Ringkasan')

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
    res.setHeader('Content-Disposition', `attachment; filename=${project}_export.xlsx`)
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    await History.create({ type: 'EXPORT', fileName: `${project}_export.xlsx` })
    res.send(buffer)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})
// Billing: Update tahap + status per project serentak
router.put('/project-status', async (req, res) => {
  try {
    const { project, tahap } = req.body
    await Payroll.updateMany({ project }, { tahap, status: 'tahap_diisi' })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Billing: Tandai siap ekspor
router.put('/tandai-siap/:project', async (req, res) => {
  try {
    const project = decodeURIComponent(req.params.project)
    await Payroll.updateMany({ project }, { status: 'siap_ekspor' })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Bendahara: Tandai sudah dikirim
router.put('/tandai-kirim/:project', async (req, res) => {
  try {
    const project = decodeURIComponent(req.params.project)
    await Payroll.updateMany({ project }, { status: 'sudah_dikirim' })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Bendahara: Verifikasi norek per pegawai
router.put('/verifikasi/:id', async (req, res) => {
  try {

    const updateData = {
      verifikasiNorek: req.body.verifikasiNorek,
      catatanBendahara: req.body.catatanBendahara
    }

    // TAMBAHAN STATUS
    if (req.body.status) {
      updateData.status = req.body.status
    }

    await Payroll.findByIdAndUpdate(
      req.params.id,
      updateData
    )

    res.json({ success: true })

  } catch (err) {

    console.error(err)

    res.status(500).json({
      error: err.message
    })

  }
})

// ── EDIT & DELETE (/:id HARUS PALING BAWAH) ──────────────────
router.put('/:id', async (req, res) => {
  try {
    const updated = await Payroll.findByIdAndUpdate(
      req.params.id,
      { nama: req.body.nama, rekening: req.body.rekening, bank: req.body.bank, tahap: req.body.tahap },
      { new: true }
    )
    res.json({ success: true, data: updated })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    await Payroll.findByIdAndDelete(req.params.id)
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router;