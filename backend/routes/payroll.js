const express = require('express');
const router = express.Router();
const multer = require('multer');
const XLSX = require('xlsx');
const Payroll = require('../models/Payroll');
const History = require('../models/History');
const { logActivity, extractUserInfo } = require('../utils/activityLogger');
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'SECRET_PAYROLL';

// Middleware auth
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token tidak ada' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token tidak valid' });
  }
};

const upload = multer({ storage: multer.memoryStorage() });

const getValue = (row, keys) => {
  const normalize = (text) => text?.toString().toLowerCase().replace(/\s+/g, '').trim()
  const foundKey = Object.keys(row).find(k => keys.some(key => normalize(k) === normalize(key)))
  return foundKey ? row[foundKey] : ''
}

// ── IMPORT ────────────────────────────────────────────────────
router.post('/import', authMiddleware, upload.single('file'), async (req, res) => {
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
    
    // Log aktivitas
    const userInfo = extractUserInfo(req);
    await logActivity({
      ...userInfo,
      activity: 'IMPORT_FILE',
      description: `Import file payroll: ${req.file.originalname}`,
      details: {
        fileName: req.file.originalname,
        totalRows: formatted.length,
        fileSize: req.file.size
      }
    });

    res.json({ success: true, total: formatted.length, data: formatted })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── TAMBAH MANUAL ─────────────────────────────────────────────
router.post('/tambah', authMiddleware, async (req, res) => {
  try {
    const pegawai = new Payroll({
      no: req.body.no, nopeg: req.body.nopeg, nama: req.body.nama,
      project: req.body.project, unit: req.body.unit,
      jumlahBayar: req.body.jumlahBayar, rekening: req.body.rekening,
      bank: req.body.bank, tahap: req.body.tahap,
      status: 'belum_diproses', verifikasiNorek: false,
    })
    await pegawai.save()
    
    // Log aktivitas
    const userInfo = extractUserInfo(req);
    await logActivity({
      ...userInfo,
      activity: 'TAMBAH_KARYAWAN',
      description: `Tambah data karyawan manual: ${req.body.nama} (${req.body.nopeg})`,
      details: {
        pegawaiData: pegawai.toObject()
      }
    });

    res.json({ success: true, data: pegawai })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── EXPORT GROUP ──────────────────────────────────────────────
router.post('/export-group', authMiddleware, async (req, res) => {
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
    
    // Log aktivitas
    const userInfo = extractUserInfo(req);
    await logActivity({
      ...userInfo,
      activity: 'EXPORT_FILE',
      description: `Export file payroll: ${key}.xlsx`,
      details: {
        fileName: `${key}.xlsx`,
        totalRows: rows.length,
        groupKey: key
      }
    });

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
router.get('/export-grouped', authMiddleware, async (req, res) => {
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
    
    // Log aktivitas
    const userInfo = extractUserInfo(req);
    await logActivity({
      ...userInfo,
      activity: 'EXPORT_FILE',
      description: 'Export file payroll grouped by project',
      details: {
        fileName: 'payroll_grouped.xlsx',
        totalProjects: Object.keys(grouped).length,
        totalRows: data.length
      }
    });

    res.setHeader('Content-Disposition', 'attachment; filename=payroll_grouped.xlsx')
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.send(buffer)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── EXPORT BANK ───────────────────────────────────────────────
router.get('/export-bank', authMiddleware, async (req, res) => {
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
    
    // Log aktivitas
    const userInfo = extractUserInfo(req);
    await logActivity({
      ...userInfo,
      activity: 'EXPORT_FILE',
      description: 'Export file payroll grouped by bank and stage',
      details: {
        fileName: 'payroll_per_bank.xlsx',
        totalBanks: Object.keys(grouped).length,
        totalRows: data.length
      }
    });

    res.setHeader('Content-Disposition', 'attachment; filename=payroll_per_bank.xlsx')
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.send(buffer)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── WORKFLOW ROUTES (HARUS SEBELUM /:id) ─────────────────────

// Billing: Update tahap + status per project serentak
router.put('/project-status', authMiddleware, async (req, res) => {
  try {
    const { project, tahap } = req.body
    await Payroll.updateMany({ project }, { tahap, status: 'tahap_diisi' })
    
    // Log aktivitas
    const userInfo = extractUserInfo(req);
    await logActivity({
      ...userInfo,
      activity: 'EDIT_KARYAWAN',
      description: `Update tahap project: ${project} menjadi tahap ${tahap}`,
      details: {
        project,
        newTahap: tahap,
        newStatus: 'tahap_diisi'
      }
    });

    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Billing: Tandai siap ekspor
router.put('/tandai-siap/:project', authMiddleware, async (req, res) => {
  try {
    const project = decodeURIComponent(req.params.project)
    await Payroll.updateMany({ project }, { status: 'siap_ekspor' })
    
    // Log aktivitas
    const userInfo = extractUserInfo(req);
    await logActivity({
      ...userInfo,
      activity: 'EDIT_KARYAWAN',
      description: `Tandai project siap ekspor: ${project}`,
      details: {
        project,
        newStatus: 'siap_ekspor'
      }
    });

    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Bendahara: Tandai sudah dikirim
router.put('/tandai-kirim/:project', authMiddleware, async (req, res) => {
  try {
    const project = decodeURIComponent(req.params.project)
    await Payroll.updateMany({ project }, { status: 'sudah_dikirim' })
    
    // Log aktivitas
    const userInfo = extractUserInfo(req);
    await logActivity({
      ...userInfo,
      activity: 'VERIFIKASI_KEUANGAN',
      description: `Tandai project sudah dikirim: ${project}`,
      details: {
        project,
        newStatus: 'sudah_dikirim'
      }
    });

    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Bendahara: Verifikasi norek per pegawai
router.put('/verifikasi/:id', authMiddleware, async (req, res) => {
  try {
    const pegawai = await Payroll.findById(req.params.id);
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

    // Log aktivitas
    const userInfo = extractUserInfo(req);
    await logActivity({
      ...userInfo,
      activity: 'VERIFIKASI_NOREK',
      description: `Verifikasi nomor rekening karyawan: ${pegawai?.nama} (${pegawai?.nopeg})`,
      details: {
        karyawanId: req.params.id,
        karyawanNama: pegawai?.nama,
        karyawanNopeg: pegawai?.nopeg,
        verifikasi: req.body.verifikasiNorek,
        catatan: req.body.catatanBendahara
      }
    });

    res.json({ success: true })

  } catch (err) {

    console.error(err)

    res.status(500).json({
      error: err.message
    })

  }
})

// ── EDIT & DELETE (/:id HARUS PALING BAWAH) ──────────────────
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const before = await Payroll.findById(req.params.id);
    const updated = await Payroll.findByIdAndUpdate(
      req.params.id,
      { nama: req.body.nama, rekening: req.body.rekening, bank: req.body.bank, tahap: req.body.tahap },
      { new: true }
    )

    // Log aktivitas
    const userInfo = extractUserInfo(req);
    await logActivity({
      ...userInfo,
      activity: 'EDIT_KARYAWAN',
      description: `Edit data karyawan: ${updated?.nama} (${updated?.nopeg})`,
      details: {
        karyawanId: req.params.id,
        karyawanNama: updated?.nama,
        karyawanNopeg: updated?.nopeg,
        perubahan: {
          nama: { dari: before?.nama, ke: req.body.nama },
          rekening: { dari: before?.rekening, ke: req.body.rekening },
          bank: { dari: before?.bank, ke: req.body.bank },
          tahap: { dari: before?.tahap, ke: req.body.tahap }
        }
      }
    });

    res.json({ success: true, data: updated })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const deleted = await Payroll.findById(req.params.id);
    await Payroll.findByIdAndDelete(req.params.id)

    // Log aktivitas
    const userInfo = extractUserInfo(req);
    await logActivity({
      ...userInfo,
      activity: 'HAPUS_KARYAWAN',
      description: `Hapus data karyawan: ${deleted?.nama} (${deleted?.nopeg})`,
      details: {
        karyawanId: req.params.id,
        karyawanNama: deleted?.nama,
        karyawanNopeg: deleted?.nopeg,
        dataTerakhir: deleted?.toObject()
      }
    });

    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router;