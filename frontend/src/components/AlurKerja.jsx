import { useEffect, useState } from 'react'
import axios from 'axios'

const statusConfig = {
  belum_diproses: { label: 'Belum Diproses', color: '#64748B', bg: 'rgba(100,116,139,0.15)', icon: '⏳', step: 1 },
  tahap_diisi: { label: 'Tahap Diisi', color: '#F59E0B', bg: 'rgba(245,158,11,0.15)', icon: '✏️', step: 2 },
  siap_ekspor: { label: 'Siap Ekspor', color: '#3B82F6', bg: 'rgba(59,130,246,0.15)', icon: '📤', step: 3 },
  sudah_dikirim: { label: 'Sudah Dikirim', color: '#10B981', bg: 'rgba(16,185,129,0.15)', icon: '✅', step: 4 },
}

const generatePDF = (data, judul, subtitle) => {
  const now = new Date().toLocaleString('id-ID')
  const rows = data.map((r, i) => `
    <tr style="background:${i % 2 === 0 ? '#f9f9f9' : '#fff'}">
      <td>${i + 1}</td>
      <td>${r.nopeg || '-'}</td>
      <td>${r.nama || '-'}</td>
      <td>${r.project || '-'}</td>
      <td>${r.bank || '-'}</td>
      <td>${r.rekening || '-'}</td>
      <td>Tahap ${r.tahap || '-'}</td>
      <td style="color:#059669;font-weight:700">Rp ${Number(r.jumlahBayar || 0).toLocaleString('id-ID')}</td>
      <td style="color:${r.verifikasiNorek ? '#059669' : '#dc2626'};font-weight:700">${r.verifikasiNorek ? '✓ Terverifikasi' : '✗ Belum'}</td>
      <td style="color:#059669;font-weight:700">✓ Dikirim</td>
    </tr>`).join('')

  const total = data.reduce((s, r) => s + Number(r.jumlahBayar || 0), 0)

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Bukti Pengiriman Gaji</title>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family: Arial, sans-serif; font-size: 11px; color: #1a1a1a; }
    .header { background: #1E1B4B; color: #fff; padding: 20px 30px; }
    .header h1 { font-size: 18px; font-weight: 700; margin-bottom: 4px; }
    .header p { font-size: 11px; color: #A78BFA; }
    .meta { padding: 16px 30px; background: #F5F3FF; border-bottom: 2px solid #7C3AED; display: flex; justify-content: space-between; }
    .meta-item .label { font-size: 10px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.5px; }
    .meta-item .value { font-size: 13px; font-weight: 700; color: #1E1B4B; margin-top: 2px; }
    .content { padding: 20px 30px; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; margin-bottom: 20px; }
    th { background: #1E1B4B; color: #fff; padding: 8px 6px; text-align: left; font-size: 10px; }
    td { padding: 6px; border-bottom: 1px solid #E5E7EB; }
    .total-box { background: #F0FDF4; border: 2px solid #10B981; border-radius: 8px; padding: 14px 20px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
    .total-box .label { font-size: 12px; color: #059669; font-weight: 600; }
    .total-box .amount { font-size: 20px; font-weight: 700; color: #059669; }
    .footer { padding: 20px 30px; border-top: 1px solid #E5E7EB; display: flex; justify-content: space-between; }
    .sign-box { text-align: center; }
    .sign-box .role { font-size: 11px; color: #6B7280; margin-bottom: 60px; }
    .sign-box .name { font-size: 11px; font-weight: 700; border-top: 1px solid #1E1B4B; padding-top: 4px; }
    .watermark { text-align: center; font-size: 9px; color: #9CA3AF; padding: 10px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>BUKTI PENGIRIMAN GAJI</h1>
    <p>PT Swabina Gatra — Sistem Informasi Payroll</p>
  </div>
  <div class="meta">
    <div class="meta-item"><div class="label">Keterangan</div><div class="value">${judul}</div></div>
    <div class="meta-item"><div class="label">Detail</div><div class="value">${subtitle}</div></div>
    <div class="meta-item"><div class="label">Total Pegawai</div><div class="value">${data.length} orang</div></div>
    <div class="meta-item"><div class="label">Tanggal Cetak</div><div class="value">${now}</div></div>
  </div>
  <div class="content">
    <table>
      <thead>
        <tr>
          <th>No</th><th>NOPEG</th><th>Nama Pegawai</th><th>Project</th>
          <th>Bank</th><th>No. Rekening</th><th>Tahap</th>
          <th>Jumlah Bayar</th><th>Verifikasi</th><th>Status</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="total-box">
      <div class="label">Total Penggajian yang Dikirim</div>
      <div class="amount">Rp ${total.toLocaleString('id-ID')}</div>
    </div>
  </div>
  <div class="footer">
    <div class="sign-box"><div class="role">Bendahara</div><div class="name">( _________________ )</div></div>
    <div class="sign-box"><div class="role">Mengetahui, Kepala Keuangan</div><div class="name">( _________________ )</div></div>
    <div class="sign-box"><div class="role">Direktur</div><div class="name">( _________________ )</div></div>
  </div>
  <div class="watermark">Dokumen ini dicetak secara otomatis oleh Sistem Informasi Payroll PT Swabina Gatra • ${now}</div>
</body>
</html>`

  const win = window.open('', '_blank')
  if (!win) { alert('Popup diblok browser!'); return }
  win.document.write(html)
  win.document.close()
  setTimeout(() => win.print(), 500)
}

export default function AlurKerja({ user }) {
  const role = user?.role
  const [ringkasan, setRingkasan] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalTahap, setModalTahap] = useState(null)
  const [inputTahap, setInputTahap] = useState('1')
  const [modalVerif, setModalVerif] = useState(null)
  const [detailData, setDetailData] = useState([])
  const [detailDataBank, setDetailDataBank] = useState([])
  const [modalVerifBank, setModalVerifBank] = useState(null)
  const [allData, setAllData] = useState([])
  const [bendaharaView, setBendaharaView] = useState('project')
  const [loadingVerif, setLoadingVerif] = useState(null)

  useEffect(() => { fetchRingkasan(); fetchAllData() }, [])

  const fetchRingkasan = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/payroll/ringkasan-project')
      setRingkasan(res.data.data)
    } catch { console.error('Gagal fetch ringkasan') }
  }

  const fetchAllData = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/payroll/grouped')
      setAllData(Object.values(res.data.grouped).flat())
    } catch { console.error('Gagal fetch all data') }
  }

  const fetchDetail = async (project) => {
    try {
      const res = await axios.get('http://localhost:5000/api/payroll/grouped')
      const all = Object.values(res.data.grouped).flat()
      setDetailData(all.filter(d => d.project === project))
    } catch { console.error('Gagal fetch detail') }
  }

  const handleCekNorekBank = (bank, tahap, rows) => {
    setModalVerifBank({ bank, tahap })
    setDetailDataBank(rows)
  }

  const handleIsiTahap = async () => {
    if (!modalTahap) return
    setLoading(true)
    try {
      await axios.put('http://localhost:5000/api/payroll/project-status', {
        project: modalTahap.project,
        tahap: inputTahap,
        status: 'tahap_diisi'
      })
      setModalTahap(null)
      await fetchRingkasan()
      await fetchAllData()
    } catch { alert('Gagal update tahap!') }
    finally { setLoading(false) }
  }

  const handleTandaiSiap = async (project) => {
    if (!window.confirm(`Tandai project "${project}" sebagai Siap Ekspor?`)) return
    try {
      await axios.put(`http://localhost:5000/api/payroll/tandai-siap/${encodeURIComponent(project)}`)
      await fetchRingkasan()
    } catch { alert('Gagal update!') }
  }

  // Verifikasi untuk modal PROJECT
  const handleVerifikasi = async (id, verified) => {
    try {
      await axios.put(
        `http://localhost:5000/api/payroll/verifikasi/${id}`,
        { verifikasiNorek: verified, catatanBendahara: '' }
      )
      if (modalVerif?.project) {
        await fetchDetail(modalVerif.project)
      }
      await fetchRingkasan()
      await fetchAllData()
    } catch (err) {
      console.error(err)
      alert('Gagal verifikasi!')
    }
  }

  // Verifikasi untuk modal BANK — state terpisah, update real-time
const handleVerifikasiBank = async (id, verified) => {
  setLoadingVerif(id)
  try {
    await axios.put(
      `http://localhost:5000/api/payroll/verifikasi/${id}`,
      { verifikasiNorek: verified, catatanBendahara: '' }
    )
    // Update state lokal terlebih dahulu untuk UI responsif
    setDetailDataBank(prev =>
      prev.map(row =>
        row._id === id ? { ...row, verifikasiNorek: verified } : row
      )
    )
    // Update allData juga agar tabel utama terupdate
    setAllData(prev =>
      prev.map(row =>
        row._id === id ? { ...row, verifikasiNorek: verified } : row
      )
    )
    // Fetch ulang ringkasan untuk update counter
    await fetchRingkasan()
  } catch (err) {
    console.error(err)
    alert('Gagal verifikasi!')
  } finally {
    setLoadingVerif(null)
  }
}

  const handleTandaiKirimProject = async (project) => {
    if (!window.confirm(`Tandai project "${project}" sebagai Sudah Dikirim?`)) return
    try {
      await axios.put(`http://localhost:5000/api/payroll/tandai-kirim/${encodeURIComponent(project)}`)
      await fetchRingkasan()
      await fetchAllData()
    } catch (err) {
      console.error(err)
      alert('Gagal update!')
    }
  }

  const handleTandaiKirimBank = async (bank, tahap, dataRows) => {
    const label = `${bank} Tahap ${tahap}`
    if (!window.confirm(`Tandai pengiriman ${label} sebagai Sudah Dikirim?`)) return
    try {
      await Promise.all(
        dataRows.map(row =>
          axios.put(`http://localhost:5000/api/payroll/verifikasi/${row._id}`, {
            verifikasiNorek: row.verifikasiNorek,
            catatanBendahara: row.catatanBendahara || '',
            status: 'sudah_dikirim'
          })
        )
      )
      await fetchRingkasan()
      await fetchAllData()
      alert('Pengiriman berhasil!')
    } catch (err) {
      console.error(err)
      alert('Gagal update!')
    }
  }

  const handleExport = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/payroll/export-bank', { responseType: 'blob' })
      const url = URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = `payroll_export.xlsx`
      a.click()
    } catch { alert('Gagal export!') }
  }

  const bankTahapGroups = {}
  allData.forEach(r => {
    const key = `${r.bank || 'UNKNOWN'}_tahap${r.tahap || '0'}`
    if (!bankTahapGroups[key]) bankTahapGroups[key] = []
    bankTahapGroups[key].push(r)
  })

  const roleInfo = {
    sdm: { title: '👥 SDM — Import & Kelola Data', desc: 'Import file Excel penggajian, tambah/edit/hapus data pegawai. Setelah selesai, notifikasi Tim Billing untuk mengisi tahap.' },
    billing: { title: '🧾 Billing — Isi Tahap Pembayaran', desc: 'Isi tahap pembayaran untuk setiap project. Kamu bisa edit tahap kapan saja sebelum ditandai Siap Ekspor.' },
    akuntansi: { title: '📊 Akuntansi — Export Laporan', desc: 'Export data penggajian yang sudah ditandai Siap Ekspor oleh Billing.' },
    bendahara: { title: '💰 Bendahara — Verifikasi & Kirim', desc: 'Verifikasi nomor rekening, tandai pengiriman per project atau per bank & tahap, lalu cetak bukti PDF otomatis.' },
  }
  const info = roleInfo[role] || { title: 'Alur Kerja', desc: '' }

  return (
    <div style={{ padding: 20, background: '#0F0F1A', minHeight: '100%', color: '#E2E8F0' }}>

      {/* HEADER ROLE */}
      <div style={{ background: '#1A1A2E', borderRadius: 14, padding: 16, marginBottom: 20, border: '1px solid rgba(255,255,255,0.08)', borderLeft: '4px solid #7C3AED' }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 4 }}>{info.title}</div>
        <div style={{ fontSize: 12, color: '#94A3B8' }}>{info.desc}</div>
      </div>

      {/* PROGRESS ALUR KERJA */}
      <div style={{ background: '#1A1A2E', borderRadius: 14, padding: 16, marginBottom: 20, border: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: '#A78BFA', marginBottom: 14 }}>📋 Alur Kerja Penggajian</div>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {[
            { role: 'sdm', label: 'Import Data', icon: '📥', color: '#7C3AED' },
            { role: 'billing', label: 'Isi Tahap', icon: '✏️', color: '#F59E0B' },
            { role: 'akuntansi', label: 'Export', icon: '📤', color: '#3B82F6' },
            { role: 'bendahara', label: 'Verifikasi & Kirim', icon: '✅', color: '#10B981' },
          ].map((s, i) => (
            <div key={s.role} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
              <div style={{ flex: 1, textAlign: 'center' }}>
                <div style={{
                  width: 44, height: 44, borderRadius: '50%', margin: '0 auto 8px',
                  background: s.role === role ? s.color : 'rgba(255,255,255,0.06)',
                  border: `2px solid ${s.role === role ? s.color : 'rgba(255,255,255,0.1)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18
                }}>{s.icon}</div>
                <div style={{ fontSize: 11, fontWeight: 700, color: s.role === role ? s.color : '#94A3B8' }}>{s.label}</div>
                <div style={{ fontSize: 10, color: '#4B5563', marginTop: 2 }}>Tim {s.role.charAt(0).toUpperCase() + s.role.slice(1)}</div>
              </div>
              {i < 3 && <div style={{ width: 40, height: 2, background: 'rgba(255,255,255,0.1)', flexShrink: 0 }} />}
            </div>
          ))}
        </div>
      </div>

      {/* TAB SWITCHER BENDAHARA */}
      {role === 'bendahara' && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, background: '#1A1A2E', borderRadius: 12, padding: 6, border: '1px solid rgba(255,255,255,0.08)', width: 'fit-content' }}>
          {[
            { key: 'project', label: '📁 Per Project' },
            { key: 'bank', label: '🏦 Per Bank & Tahap' },
          ].map(tab => (
            <button key={tab.key} onClick={() => setBendaharaView(tab.key)}
              style={{
                padding: '8px 20px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
                background: bendaharaView === tab.key ? (tab.key === 'bank' ? '#10B981' : '#7C3AED') : 'transparent',
                color: bendaharaView === tab.key ? '#fff' : '#64748B',
                transition: 'all 0.15s'
              }}>
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* TABEL STATUS PER PROJECT */}
      {(role !== 'bendahara' || bendaharaView === 'project') && (
        <div style={{ background: '#1A1A2E', borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden', marginBottom: 20 }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>📁 Status per Project</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#12122A' }}>
                  {['Project', 'Total', 'Tahap', 'Status', 'Verifikasi', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#A78BFA', fontWeight: 700, fontSize: 11 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ringkasan.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>Belum ada data. Import data terlebih dahulu.</td></tr>
                ) : ringkasan.map((r, i) => {
                  let dominanStatus = 'belum_diproses'
                  if (r.sudah_dikirim === r.total) dominanStatus = 'sudah_dikirim'
                  else if (r.siap_ekspor > 0) dominanStatus = 'siap_ekspor'
                  else if (r.tahap_diisi > 0) dominanStatus = 'tahap_diisi'
                  const cfg = statusConfig[dominanStatus]

                  return (
                    <tr key={i} style={{ background: i % 2 === 0 ? '#1A1A2E' : '#16213E', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '10px 12px', color: '#A78BFA', fontWeight: 600 }}>{r.project}</td>
                      <td style={{ padding: '10px 12px', color: '#E2E8F0' }}>{r.total}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 6, padding: '2px 8px', color: '#94A3B8' }}>
                          {r.tahap ? `Tahap ${r.tahap}` : '-'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{ background: cfg.bg, color: cfg.color, borderRadius: 20, fontSize: 10, padding: '3px 10px', fontWeight: 700 }}>
                          {cfg.icon} {cfg.label}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div style={{ width: 60, height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 3 }}>
                            <div style={{ width: `${r.total > 0 ? (r.terverifikasi / r.total * 100) : 0}%`, height: '100%', background: '#10B981', borderRadius: 3 }} />
                          </div>
                          <span style={{ fontSize: 10, color: '#64748B' }}>{r.terverifikasi}/{r.total}</span>
                        </div>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          {role === 'billing' && dominanStatus === 'belum_diproses' && (
                            <button onClick={() => { setModalTahap(r); setInputTahap('1') }}
                              style={{ background: 'rgba(245,158,11,0.2)', color: '#FCD34D', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 10, fontWeight: 700 }}>
                              ✏️ Isi Tahap
                            </button>
                          )}
                          {role === 'billing' && dominanStatus === 'tahap_diisi' && (
                            <div style={{ display: 'flex', gap: 5 }}>
                              <button onClick={() => { setModalTahap(r); setInputTahap(r.tahap || '1') }}
                                style={{ background: 'rgba(245,158,11,0.15)', color: '#FCD34D', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 10, fontWeight: 700 }}>
                                ✏️ Edit Tahap
                              </button>
                              <button onClick={() => handleTandaiSiap(r.project)}
                                style={{ background: 'rgba(59,130,246,0.2)', color: '#60A5FA', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 10, fontWeight: 700 }}>
                                📤 Siap Ekspor
                              </button>
                            </div>
                          )}
                          {role === 'akuntansi' && (dominanStatus === 'siap_ekspor' || dominanStatus === 'sudah_dikirim') && (
                            <button onClick={handleExport}
                              style={{ background: 'rgba(59,130,246,0.2)', color: '#60A5FA', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 10, fontWeight: 700 }}>
                              ↓ Export Excel
                            </button>
                          )}
                          {role === 'akuntansi' && dominanStatus === 'belum_diproses' && (
                            <span style={{ fontSize: 10, color: '#4B5563' }}>Tunggu Billing</span>
                          )}
                          {role === 'akuntansi' && dominanStatus === 'tahap_diisi' && (
                            <span style={{ fontSize: 10, color: '#F59E0B' }}>Tunggu Siap Ekspor</span>
                          )}
                          {role === 'bendahara' && (
                            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                              <button onClick={async () => { setModalVerif(r); await fetchDetail(r.project) }}
                                style={{ background: 'rgba(16,185,129,0.2)', color: '#34D399', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 10, fontWeight: 700 }}>
                                🔍 Cek Norek
                              </button>
                              {(dominanStatus === 'siap_ekspor' || dominanStatus === 'tahap_diisi') && (
                                <button onClick={() => handleTandaiKirimProject(r.project)}
                                  style={{ background: 'rgba(16,185,129,0.15)', color: '#34D399', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 10, fontWeight: 700 }}>
                                  ✅ Kirim Per Project
                                </button>
                              )}
                            </div>
                          )}
                          {role === 'sdm' && (
                            <span style={{ fontSize: 10, color: cfg.color, fontWeight: 600 }}>{cfg.icon} {cfg.label}</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TABEL PER BANK & TAHAP */}
      {role === 'bendahara' && bendaharaView === 'bank' && Object.keys(bankTahapGroups).length > 0 && (
        <div style={{ background: '#1A1A2E', borderRadius: 14, border: '1px solid rgba(16,185,129,0.2)', overflow: 'hidden', marginBottom: 20 }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#34D399' }}>🏦 Pengiriman Per Bank & Tahap</span>
            <span style={{ fontSize: 11, color: '#64748B' }}>Klik "Kirim Per Bank" untuk tandai & cetak bukti</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#12122A' }}>
                  {['Bank', 'Tahap', 'Jumlah Pegawai', 'Total Bayar', 'Terverifikasi', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#34D399', fontWeight: 700, fontSize: 11 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const sorted = Object.entries(bankTahapGroups).sort(([a], [b]) => {
                    const tahapA = Number(a.split('_tahap')[1] || 0)
                    const tahapB = Number(b.split('_tahap')[1] || 0)
                    if (tahapA !== tahapB) return tahapA - tahapB
                    return a.split('_tahap')[0].localeCompare(b.split('_tahap')[0])
                  })

                  let lastTahap = null
                  const rows_out = []

                  sorted.forEach(([key, rows], i) => {
                    const [bank, tahapRaw] = key.split('_tahap')
                    const tahap = tahapRaw || '-'
                    const totalBayar = rows.reduce((s, r) => s + Number(r.jumlahBayar || 0), 0)
                    const terverif = rows.filter(r => r.verifikasiNorek).length
                    const sudahKirim = rows.every(r => r.status === 'sudah_dikirim')

                    if (tahap !== lastTahap) {
                      lastTahap = tahap
                      rows_out.push(
                        <tr key={`header-tahap-${tahap}`}>
                          <td colSpan={6} style={{
                            padding: '8px 14px',
                            background: 'linear-gradient(90deg, rgba(245,158,11,0.25) 0%, rgba(245,158,11,0.05) 100%)',
                            borderTop: '2px solid rgba(245,158,11,0.4)',
                            borderBottom: '1px solid rgba(245,158,11,0.2)',
                          }}>
                            <span style={{ fontSize: 12, fontWeight: 700, color: '#FCD34D' }}>📋 Tahap {tahap}</span>
                            <span style={{ fontSize: 10, color: '#64748B', marginLeft: 10 }}>
                              {sorted.filter(([k]) => k.split('_tahap')[1] === tahap).length} bank
                            </span>
                          </td>
                        </tr>
                      )
                    }

                    rows_out.push(
                      <tr key={key} style={{ background: i % 2 === 0 ? '#1A1A2E' : '#16213E', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '10px 12px' }}>
                          <span style={{ background: 'rgba(16,185,129,0.15)', color: '#34D399', borderRadius: 20, fontSize: 10, padding: '3px 10px', fontWeight: 700 }}>{bank}</span>
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          <span style={{ background: 'rgba(245,158,11,0.15)', color: '#FCD34D', borderRadius: 6, padding: '2px 8px', fontSize: 11 }}>Tahap {tahap}</span>
                        </td>
                        <td style={{ padding: '10px 12px', color: '#E2E8F0' }}>{rows.length} pegawai</td>
                        <td style={{ padding: '10px 12px', color: '#34D399', fontWeight: 700 }}>Rp {totalBayar.toLocaleString('id-ID')}</td>
                        <td style={{ padding: '10px 12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div style={{ width: 60, height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 3 }}>
                              <div style={{ width: `${rows.length > 0 ? (terverif / rows.length * 100) : 0}%`, height: '100%', background: '#10B981', borderRadius: 3 }} />
                            </div>
                            <span style={{ fontSize: 10, color: '#64748B' }}>{terverif}/{rows.length}</span>
                          </div>
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                            <button onClick={() => handleCekNorekBank(bank, tahap, rows)}
                              style={{ background: 'rgba(16,185,129,0.2)', color: '#34D399', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 10, fontWeight: 700 }}>
                              🔍 Cek Norek
                            </button>
                            {sudahKirim ? (
                              <span style={{ fontSize: 10, color: '#10B981', fontWeight: 700 }}>✅ Sudah Dikirim</span>
                            ) : (
                              <button onClick={() => handleTandaiKirimBank(bank, tahap, rows)}
                                style={{ background: 'rgba(16,185,129,0.15)', color: '#34D399', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 10, fontWeight: 700 }}>
                                ✅ Kirim Per Bank
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })

                  return rows_out
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL BILLING — ISI / EDIT TAHAP */}
      {modalTahap && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999 }}>
          <div style={{ background: '#1A1A2E', padding: 28, borderRadius: 16, width: 420, border: '1px solid rgba(245,158,11,0.3)' }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 4 }}>
              ✏️ {modalTahap.tahap ? 'Edit' : 'Isi'} Tahap Pembayaran
            </div>
            <div style={{ fontSize: 12, color: '#64748B', marginBottom: 20 }}>
              Project: <span style={{ color: '#A78BFA', fontWeight: 600 }}>{modalTahap.project}</span>
              <br />Semua <strong style={{ color: '#fff' }}>{modalTahap.total} pegawai</strong> akan mendapat tahap ini
              {modalTahap.tahap && (
                <span style={{ marginLeft: 8, background: 'rgba(245,158,11,0.15)', color: '#FCD34D', borderRadius: 6, padding: '2px 6px', fontSize: 10 }}>
                  Tahap saat ini: {modalTahap.tahap}
                </span>
              )}
            </div>
            <label style={{ fontSize: 11, color: '#94A3B8', display: 'block', marginBottom: 8 }}>Pilih Tahap Pembayaran</label>
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              {[1, 2, 3, 4, 5].map(n => (
                <div key={n} onClick={() => setInputTahap(String(n))}
                  style={{
                    flex: 1, padding: '12px 0', textAlign: 'center', borderRadius: 10, cursor: 'pointer',
                    fontWeight: 700, fontSize: 16,
                    background: inputTahap === String(n) ? '#F59E0B' : 'rgba(255,255,255,0.06)',
                    color: inputTahap === String(n) ? '#fff' : '#64748B',
                    border: `1.5px solid ${inputTahap === String(n) ? '#F59E0B' : 'rgba(255,255,255,0.08)'}`,
                    transition: 'all 0.15s'
                  }}>
                  {n}
                </div>
              ))}
            </div>
            <div style={{ padding: '10px 14px', background: 'rgba(245,158,11,0.08)', borderRadius: 8, fontSize: 11, color: '#FCD34D', marginBottom: 20 }}>
              ⚠️ Seluruh {modalTahap.total} pegawai di project <strong>{modalTahap.project}</strong> akan diset ke Tahap {inputTahap}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setModalTahap(null)}
                style={{ flex: 1, padding: 10, background: 'rgba(255,255,255,0.06)', color: '#94A3B8', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
                Batal
              </button>
              <button onClick={handleIsiTahap} disabled={loading}
                style={{ flex: 1, padding: 10, background: '#F59E0B', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 700 }}>
                {loading ? 'Menyimpan...' : '✓ Simpan Tahap'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL VERIFIKASI NOREK — PER PROJECT */}
      {modalVerif && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999 }}>
          <div style={{ background: '#1A1A2E', padding: 24, borderRadius: 16, width: 720, border: '1px solid rgba(16,185,129,0.3)', maxHeight: '85vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>🔍 Verifikasi Nomor Rekening</div>
              <button onClick={() => setModalVerif(null)}
                style={{ background: 'rgba(255,255,255,0.08)', color: '#94A3B8', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6, width: 28, height: 28, cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                ✕
              </button>
            </div>
            <div style={{ fontSize: 12, color: '#64748B', marginBottom: 16 }}>
              Project: <span style={{ color: '#A78BFA', fontWeight: 600 }}>{modalVerif.project}</span>
              {' · '}
              <span style={{ color: '#34D399' }}>{detailData.filter(d => d.verifikasiNorek).length}/{detailData.length} terverifikasi</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 16 }}>
              <thead>
                <tr style={{ background: '#12122A' }}>
                  {['NOPEG', 'Nama', 'Bank', 'No. Rekening', 'Tahap', 'Status', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: '#A78BFA', fontWeight: 700 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {detailData.map((row, i) => (
                  <tr key={i} style={{ background: i % 2 === 0 ? '#1A1A2E' : '#16213E', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '8px 10px', color: '#A78BFA', fontWeight: 600 }}>{row.nopeg}</td>
                    <td style={{ padding: '8px 10px', color: '#E2E8F0' }}>{row.nama}</td>
                    <td style={{ padding: '8px 10px', color: '#94A3B8' }}>{row.bank}</td>
                    <td style={{ padding: '8px 10px', color: '#E2E8F0', fontFamily: 'monospace' }}>{row.rekening}</td>
                    <td style={{ padding: '8px 10px', color: '#94A3B8' }}>Tahap {row.tahap}</td>
                    <td style={{ padding: '8px 10px' }}>
                      <span style={{ background: row.verifikasiNorek ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.06)', color: row.verifikasiNorek ? '#34D399' : '#64748B', borderRadius: 20, fontSize: 10, padding: '2px 8px', fontWeight: 600 }}>
                        {row.verifikasiNorek ? '✓ Terverifikasi' : '○ Belum'}
                      </span>
                    </td>
                    <td style={{ padding: '8px 10px' }}>
                      <button onClick={() => handleVerifikasi(row._id, !row.verifikasiNorek)}
                        style={{ background: row.verifikasiNorek ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.2)', color: row.verifikasiNorek ? '#F87171' : '#34D399', border: 'none', borderRadius: 6, padding: '3px 8px', cursor: 'pointer', fontSize: 10, fontWeight: 600 }}>
                        {row.verifikasiNorek ? '✕ Batal' : '✓ Verif'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => generatePDF(detailData, modalVerif.project, 'Laporan Verifikasi Rekening')}
                style={{ flex: 1, padding: 10, background: 'rgba(124,58,237,0.2)', color: '#A78BFA', border: '1px solid rgba(124,58,237,0.3)', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 12 }}>
                🖨️ Cetak PDF
              </button>
              <button onClick={() => setModalVerif(null)}
                style={{ flex: 1, padding: 10, background: '#7C3AED', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 700 }}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL VERIFIKASI NOREK — PER BANK */}
      {modalVerifBank && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999 }}>
          <div style={{ background: '#1A1A2E', padding: 24, borderRadius: 16, width: 720, border: '1px solid rgba(16,185,129,0.3)', maxHeight: '85vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>🔍 Verifikasi Nomor Rekening</div>
              <button onClick={() => setModalVerifBank(null)}
                style={{ background: 'rgba(255,255,255,0.08)', color: '#94A3B8', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6, width: 28, height: 28, cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                ✕
              </button>
            </div>
            <div style={{ fontSize: 12, color: '#64748B', marginBottom: 16 }}>
              Bank: <span style={{ color: '#34D399', fontWeight: 700 }}>{modalVerifBank.bank}</span>
              {' · '}Tahap {modalVerifBank.tahap}
              {' · '}
              <span style={{ color: '#A78BFA' }}>{detailDataBank.filter(d => d.verifikasiNorek).length}/{detailDataBank.length} terverifikasi</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 16 }}>
              <thead>
                <tr style={{ background: '#12122A' }}>
                  {['NOPEG', 'Nama', 'Project', 'No. Rekening', 'Status', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: '#34D399', fontWeight: 700 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {detailDataBank.map((row, i) => (
                  <tr key={row._id} style={{ background: i % 2 === 0 ? '#1A1A2E' : '#16213E', borderTop: '1px solid rgba(255,255,255,0.04)', opacity: loadingVerif === row._id ? 0.6 : 1, transition: 'opacity 0.2s' }}>
                    <td style={{ padding: '8px 10px', color: '#A78BFA', fontWeight: 600 }}>{row.nopeg}</td>
                    <td style={{ padding: '8px 10px', color: '#E2E8F0' }}>{row.nama}</td>
                    <td style={{ padding: '8px 10px', color: '#94A3B8' }}>{row.project}</td>
                    <td style={{ padding: '8px 10px', color: '#E2E8F0', fontFamily: 'monospace' }}>{row.rekening}</td>
                    <td style={{ padding: '8px 10px' }}>
                      <span style={{ background: row.verifikasiNorek ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.06)', color: row.verifikasiNorek ? '#34D399' : '#64748B', borderRadius: 20, fontSize: 10, padding: '2px 8px', fontWeight: 600 }}>
                        {row.verifikasiNorek ? '✓ Terverifikasi' : '○ Belum'}
                      </span>
                    </td>
                    <td style={{ padding: '8px 10px' }}>
                      <button onClick={() => handleVerifikasiBank(row._id, !row.verifikasiNorek)} disabled={loadingVerif === row._id}
                        style={{ background: row.verifikasiNorek ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.2)', color: row.verifikasiNorek ? '#F87171' : '#34D399', border: 'none', borderRadius: 6, padding: '3px 8px', cursor: loadingVerif === row._id ? 'not-allowed' : 'pointer', fontSize: 10, fontWeight: 600, opacity: loadingVerif === row._id ? 0.7 : 1 }}>
                        {loadingVerif === row._id ? '⏳' : (row.verifikasiNorek ? '✕ Batal' : '✓ Verif')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => generatePDF(detailDataBank, `${modalVerifBank.bank} Tahap ${modalVerifBank.tahap}`, 'Laporan Verifikasi Rekening')}
                style={{ flex: 1, padding: 10, background: 'rgba(124,58,237,0.2)', color: '#A78BFA', border: '1px solid rgba(124,58,237,0.3)', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 12 }}>
                🖨️ Cetak PDF
              </button>
              <button onClick={() => setModalVerifBank(null)}
                style={{ flex: 1, padding: 10, background: '#7C3AED', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 700 }}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
