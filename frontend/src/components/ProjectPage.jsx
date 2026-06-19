import { useEffect, useState } from 'react'
import axios from 'axios'

const bankColors = {
  BRI: { bg: '#1a3a5c', color: '#60A5FA' },
  BNI: { bg: '#2d1f5e', color: '#A78BFA' },
  Mandiri: { bg: '#0f3d2e', color: '#34D399' },
  BCA: { bg: '#3d2a0a', color: '#FCD34D' }
}

const projectAccents = [
  '#7C3AED', '#059669', '#DB2777', '#D97706',
  '#2563EB', '#DC2626', '#0891B2', '#65A30D'
]

export default function ProjectPage() {

  const [grouped, setGrouped] = useState({})
  const [search, setSearch] = useState('')
  const [bankFilter, setBankFilter] = useState({})   // { [project]: 'Semua' | bankName }
  const [persentase, setPersentase] = useState({})    // { [project]: { p1, p2, p3 } }
  const [saving, setSaving] = useState({})            // { [project]: true/false }

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/payroll/grouped')
      setGrouped(res.data.grouped)

      // inisialisasi persentase dari data backend (ambil dari pegawai pertama tiap project)
      const initPersen = {}
      Object.entries(res.data.grouped).forEach(([project, rows]) => {
        const first = rows[0] || {}
        initPersen[project] = {
          p1: first.persentase1 || 0,
          p2: first.persentase2 || 0,
          p3: first.persentase3 || 0,
        }
      })
      setPersentase(initPersen)
    } catch (err) {
      console.log(err)
    }
  }

  const filteredProjects =
    Object.entries(grouped).filter(([project]) =>
      project.toLowerCase().includes(search.toLowerCase())
    )

  // Simpan perubahan persentase ke backend, berlaku untuk seluruh project
  const handleUbahPersentase = async (project, field, value) => {
    // compute new percentages and ensure total <= 100 by clamping others
    const current = persentase[project] || { p1: 0, p2: 0, p3: 0 }
    const newP = { ...current, [field]: Number(value) }

    // if sum > 100, reduce p3 then p2 to fit
    const sum = (newP.p1 || 0) + (newP.p2 || 0) + (newP.p3 || 0)
    if (sum > 100) {
      let excess = sum - 100
      // try reduce p3 first
      const reducibleP3 = Math.min(newP.p3, excess)
      newP.p3 = Math.max(0, newP.p3 - reducibleP3)
      excess -= reducibleP3
      if (excess > 0) {
        const reducibleP2 = Math.min(newP.p2, excess)
        newP.p2 = Math.max(0, newP.p2 - reducibleP2)
        excess -= reducibleP2
      }
      // if still excess (unlikely), reduce p1
      if (excess > 0) {
        newP.p1 = Math.max(0, newP.p1 - excess)
      }
    }

    const updated = newP
    setPersentase(prev => ({ ...prev, [project]: updated }))
    setSaving(prev => ({ ...prev, [project]: true }))
    try {
      await axios.put('http://localhost:5000/api/payroll/set-persentase', {
        project,
        persentase1: updated.p1,
        persentase2: updated.p2,
        persentase3: updated.p3,
      })
      await fetchData()
    } catch {
      alert('Gagal update persentase!')
    } finally {
      setSaving(prev => ({ ...prev, [project]: false }))
    }
  }

  // Helper to compute allowed options for a field based on current selections
  const baseOptions = [0,10,20,25,30,40,50,60,70,75,80,90,100]
  const getOptions = (project, field) => {
    const p = persentase[project] || { p1: 0, p2: 0, p3: 0 }
    if (field === 'p1') return baseOptions
    if (field === 'p2') {
      const max = Math.max(0, 100 - (p.p1 || 0))
      return baseOptions.filter(v => v <= max)
    }
    // p3
    const max3 = Math.max(0, 100 - (p.p1 || 0) - (p.p2 || 0))
    return baseOptions.filter(v => v <= max3)
  }

  const handleUnduhExcel = async (project, bank = 'Semua') => {
    try {
      const queryBank = bank !== 'Semua' ? `?bank=${encodeURIComponent(bank)}` : ''
      // Use arraybuffer to avoid issues when backend returns binary
      const res = await axios.get(
        `http://localhost:5000/api/payroll/export-project/${encodeURIComponent(project)}${queryBank}`,
        { responseType: 'arraybuffer' }
      )

      // Try to parse filename from Content-Disposition header
      let filename = bank !== 'Semua' ? `${project}_${bank}.xlsx` : `${project}_export.xlsx`
      const cd = res.headers && (res.headers['content-disposition'] || res.headers['Content-Disposition'])
      if (cd) {
        const match = cd.match(/filename\*=UTF-8''([^;\n\r]+)/) || cd.match(/filename="?([^";]+)"?/) || cd.match(/filename=([^;\n\r]+)/)
        if (match && match[1]) {
          try { filename = decodeURIComponent(match[1]) } catch { filename = match[1] }
        }
      }

      const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      const blob = new Blob([res.data], { type: mime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      // append to DOM for Firefox
      document.body.appendChild(a)
      a.click()
      a.remove()
      // revoke url after short delay
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      alert('Gagal export! Periksa backend atau koneksi.')
    }
  }

  return (
    <div style={{ padding: 20, background: '#0F0F1A', minHeight: '100%', color: '#E2E8F0' }}>

      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>Payroll Per Project</div>
          <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
            {filteredProjects.length} project ditemukan
          </div>
        </div>
        <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 280, width: '100%' }}>
          <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#64748B' }}>🔍</span>
          <input
            placeholder="Cari project..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              padding: '10px 14px 10px 32px',
              borderRadius: 10,
              border: '1px solid rgba(255,255,255,0.1)',
              width: '100%',
              background: '#1A1A2E',
              color: '#E2E8F0',
              fontSize: 12,
              outline: 'none'
            }}
          />
        </div>
      </div>

      {/* PROJECT CARDS */}
      {filteredProjects.map(([project, rows], idx) => {

        const total = rows.reduce(
          (sum, item) => sum + Number(item.jumlahBayar || 0), 0
        )

        const accent = projectAccents[idx % projectAccents.length]
        const banks = [...new Set(rows.map(r => r.bank).filter(Boolean))]
        const activeBank = bankFilter[project] || 'Semua'
        const visibleRows = activeBank === 'Semua' ? rows : rows.filter(r => r.bank === activeBank)
        const p = persentase[project] || { p1: 0, p2: 0, p3: 0 }

        // hitung total terbayar untuk summary box
        const totalP1 = rows.reduce((s, r) => s + Math.round(Number(r.jumlahBayar || 0) * p.p1 / 100), 0)
        const totalP2 = rows.reduce((s, r) => s + Math.round(Number(r.jumlahBayar || 0) * p.p2 / 100), 0)
        const totalP3 = rows.reduce((s, r) => s + Math.round(Number(r.jumlahBayar || 0) * p.p3 / 100), 0)
        const totalDibayar = totalP1 + totalP2 + totalP3
        const totalSisa = total - totalDibayar

        return (
          <details
            key={project}
            style={{
              background: '#1A1A2E',
              borderRadius: 14,
              marginBottom: 12,
              border: '1px solid rgba(255,255,255,0.08)',
              borderLeft: `4px solid ${accent}`,
              overflow: 'hidden'
            }}
          >
            <summary style={{ cursor: 'pointer', padding: '14px 18px', listStyle: 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>

                {/* Icon */}
                <div style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: `${accent}22`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 18, flexShrink: 0
                }}>
                  📁
                </div>

                {/* Info */}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, color: '#fff' }}>{project}</div>
                  <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                    {rows.length} pegawai
                  </div>
                </div>

                {/* Bank tags */}
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: 160 }}>
                  {banks.map(b => (
                    <span key={b} style={{
                      ...(bankColors[b] || { bg: '#1e1e2e', color: '#94A3B8' }),
                      fontSize: 9, padding: '2px 7px',
                      borderRadius: 10, fontWeight: 700
                    }}>{b}</span>
                  ))}
                </div>

                {/* Total */}
                <div style={{ textAlign: 'right', minWidth: 120 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#34D399' }}>
                    Rp {total.toLocaleString('id-ID')}
                  </div>
                </div>

                <span style={{ color: accent, fontSize: 20, marginLeft: 4 }}>›</span>
              </div>
            </summary>

            {/* EXPANDED CONTENT */}
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', padding: '14px 18px' }}>

              {/* PENGATURAN PERSENTASE — BERLAKU SELURUH PROJECT */}
              <div style={{ background: '#12122A', borderRadius: 12, padding: 16, marginBottom: 14, border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#A78BFA', marginBottom: 10 }}>
                  PENGATURAN PEMBAYARAN PROJECT — BERLAKU UNTUK SEMUA PEGAWAI {saving[project] && <span style={{ color: '#64748B', fontWeight: 400 }}>(menyimpan...)</span>}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px,1fr))', gap: 10 }}>
                  {['p1', 'p2', 'p3'].map((field, i) => (
                    <div key={field}>
                      <div style={{ fontSize: 10, color: '#64748B', marginBottom: 4 }}>Pembayaran {i + 1}</div>
                      <select
                        value={p[field]}
                        onChange={e => handleUbahPersentase(project, field, e.target.value)}
                        style={{
                          fontSize: 12, padding: '6px 10px', borderRadius: 8,
                          border: '1px solid rgba(255,255,255,0.1)', background: '#0F0F1A',
                          color: '#E2E8F0', width: '100%', fontWeight: 600, cursor: 'pointer'
                        }}>
                        {getOptions(project, field).map(val => (
                          <option key={val} value={val}>{val}%</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: 11 }}>
                  <span style={{ color: '#64748B' }}>Total project <strong style={{ color: '#fff' }}>Rp {total.toLocaleString('id-ID')}</strong></span>
                  <span style={{ color: '#64748B' }}>Sudah dibayar <strong style={{ color: '#34D399' }}>Rp {totalDibayar.toLocaleString('id-ID')}</strong></span>
                  <span style={{ color: '#64748B' }}>Sisa <strong style={{ color: '#F87171' }}>Rp {totalSisa.toLocaleString('id-ID')}</strong></span>
                </div>
              </div>

              {/* FILTER BANK + TOMBOL UNDUH */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span
                    onClick={() => setBankFilter(prev => ({ ...prev, [project]: 'Semua' }))}
                    style={{
                      fontSize: 11, fontWeight: 600, padding: '4px 11px', borderRadius: 8, cursor: 'pointer',
                      border: '1px solid rgba(255,255,255,0.08)',
                      background: activeBank === 'Semua' ? '#1D9E75' : 'rgba(255,255,255,0.04)',
                      color: activeBank === 'Semua' ? '#fff' : '#94A3B8',
                    }}>
                    Semua bank
                  </span>
                  {banks.map(b => {
                    const count = rows.filter(r => r.bank === b).length
                    return (
                      <span
                        key={b}
                        onClick={() => setBankFilter(prev => ({ ...prev, [project]: b }))}
                        style={{
                          fontSize: 11, fontWeight: 600, padding: '4px 11px', borderRadius: 8, cursor: 'pointer',
                          border: '1px solid rgba(255,255,255,0.08)',
                          background: activeBank === b ? '#1D9E75' : 'rgba(255,255,255,0.04)',
                          color: activeBank === b ? '#fff' : '#94A3B8',
                        }}>
                        {b} ({count})
                      </span>
                    )
                  })}
                </div>
                <button
                  onClick={() => handleUnduhExcel(project, activeBank)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6, fontSize: 11,
                    background: '#1D9E75', color: '#fff', border: 'none',
                    padding: '7px 13px', borderRadius: 8, cursor: 'pointer', fontWeight: 700
                  }}>
                  ↓ Unduh {activeBank === 'Semua' ? 'Semua Bank' : activeBank}
                </button>
              </div>

              {/* TABEL PEGAWAI */}
              <div style={{ overflowX: 'auto', background: '#1A1A2E', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr>
                      {['NOPEG', 'Nama', 'Unit', 'Bank', 'Jumlah', `Bayar 1 (${p.p1}%)`, `Bayar 2 (${p.p2}%)`, `Bayar 3 (${p.p3}%)`, 'Sisa'].map(h => (
                        <th key={h} style={{
                          padding: '8px 10px',
                          textAlign: ['Jumlah', `Bayar 1 (${p.p1}%)`, `Bayar 2 (${p.p2}%)`, `Bayar 3 (${p.p3}%)`, 'Sisa'].includes(h) ? 'right' : 'left',
                          color: '#A78BFA', fontWeight: 700, fontSize: 11, borderBottom: '1px solid rgba(255,255,255,0.06)'
                        }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.length === 0 ? (
                      <tr><td colSpan={9} style={{ padding: 24, textAlign: 'center', color: '#64748B' }}>Tidak ada data untuk bank ini</td></tr>
                    ) : visibleRows.map((item, i) => {
                      const jumlah = Number(item.jumlahBayar || 0)
                      const nomP1 = Math.round(jumlah * p.p1 / 100)
                      const nomP2 = Math.round(jumlah * p.p2 / 100)
                      const nomP3 = Math.round(jumlah * p.p3 / 100)
                      const sisa = jumlah - nomP1 - nomP2 - nomP3
                      return (
                        <tr key={i} style={{
                          background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)',
                          borderTop: '1px solid rgba(255,255,255,0.04)'
                        }}>
                          <td style={{ padding: '8px 10px', color: '#A78BFA', fontWeight: 600 }}>{item.nopeg}</td>
                          <td style={{ padding: '8px 10px', color: '#E2E8F0' }}>{item.nama}</td>
                          <td style={{ padding: '8px 10px', color: '#94A3B8' }}>{item.unit}</td>
                          <td style={{ padding: '8px 10px' }}>
                            <span style={{
                              ...(bankColors[item.bank] || { bg: '#1e1e2e', color: '#94A3B8' }),
                              borderRadius: 20, fontSize: 10, padding: '2px 8px', fontWeight: 600
                            }}>{item.bank}</span>
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', color: '#fff', fontWeight: 600 }}>
                            Rp {jumlah.toLocaleString('id-ID')}
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', color: nomP1 > 0 ? '#34D399' : '#475569', fontWeight: 600 }}>
                            {nomP1 > 0 ? `Rp ${nomP1.toLocaleString('id-ID')}` : '–'}
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', color: nomP2 > 0 ? '#34D399' : '#475569', fontWeight: 600 }}>
                            {nomP2 > 0 ? `Rp ${nomP2.toLocaleString('id-ID')}` : '–'}
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', color: nomP3 > 0 ? '#34D399' : '#475569', fontWeight: 600 }}>
                            {nomP3 > 0 ? `Rp ${nomP3.toLocaleString('id-ID')}` : '–'}
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', color: sisa > 0 ? '#F87171' : '#34D399', fontWeight: 700 }}>
                            Rp {sisa.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </details>
        )
      })}

    </div>
  )
}