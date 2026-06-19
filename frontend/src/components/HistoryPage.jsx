import { useEffect, useState } from 'react'
import axios from 'axios'

export default function HistoryPage() {
  const [history, setHistory] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [filterActivity, setFilterActivity] = useState('Semua')
  const [filterUser, setFilterUser] = useState('Semua')
  const [searchText, setSearchText] = useState('')
  const perPage = 10
  const [showCleanup, setShowCleanup] = useState(false)
  const [cleanupRange, setCleanupRange] = useState({ start: '', end: '' })
  const [userList, setUserList] = useState([])

  useEffect(() => { fetchHistory() }, [])

  const fetchHistory = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/payroll/history')
      setHistory(res.data.data || [])
      // Extract unique users - dengan null check
      const users = [...new Set(res.data.data?.map(h => h.userName || 'Unknown') || [])]
      setUserList(users)
    } catch (err) { console.log(err) }
  }

  // Get unique activity types - dengan null check and fallback to legacy `type`
  const activityTypes = [...new Set(history.map(h => h.activity || h.type || 'UNKNOWN').filter(Boolean))]

  // Filter logic
  const filtered = history.filter(item => {
    const matchActivity = filterActivity === 'Semua' || item.activity === filterActivity
    const matchUser = filterUser === 'Semua' || (item.userName || 'Unknown') === filterUser
    const matchSearch = searchText === '' || 
      (item.description || '').toLowerCase().includes(searchText.toLowerCase()) ||
      (item.userName || '').toLowerCase().includes(searchText.toLowerCase())
    return matchActivity && matchUser && matchSearch
  })

  const totalPages = Math.ceil(filtered.length / perPage)
  const paginated = filtered.slice((currentPage - 1) * perPage, currentPage * perPage)

  const handleBersihkanRiwayat = async () => {
    if (!cleanupRange.start || !cleanupRange.end) {
      alert('Pilih bulan awal dan akhir terlebih dahulu')
      return
    }
    if (cleanupRange.start > cleanupRange.end) {
      alert('Bulan awal tidak boleh lebih besar dari bulan akhir')
      return
    }
    const confirmed = window.confirm(
      `Hapus semua riwayat dari ${cleanupRange.start} sampai ${cleanupRange.end}? Tindakan ini tidak bisa dibatalkan.`
    )
    if (!confirmed) return

    try {
      await axios.delete('http://localhost:5000/api/payroll/history', {
        params: { startMonth: cleanupRange.start, endMonth: cleanupRange.end }
      })
      setShowCleanup(false)
      setCleanupRange({ start: '', end: '' })
      fetchHistory()
    } catch (err) {
      console.log(err)
      alert('Gagal membersihkan riwayat')
    }
  }

  // Color mapping untuk activity types
  const activityColors = {
    'IMPORT_FILE': { bg: 'rgba(59, 130, 246, 0.2)', color: '#60A5FA', icon: '📥' },
    'EXPORT_FILE': { bg: 'rgba(34, 197, 94, 0.2)', color: '#4ADE80', icon: '📤' },
    'TAMBAH_KARYAWAN': { bg: 'rgba(168, 85, 247, 0.2)', color: '#D8B4FE', icon: '➕' },
    'EDIT_KARYAWAN': { bg: 'rgba(251, 191, 36, 0.2)', color: '#FBBF24', icon: '✏️' },
    'HAPUS_KARYAWAN': { bg: 'rgba(239, 68, 68, 0.2)', color: '#FCA5A5', icon: '🗑️' },
    'VERIFIKASI_NOREK': { bg: 'rgba(34, 197, 94, 0.2)', color: '#4ADE80', icon: '✅' },
    'VERIFIKASI_KEUANGAN': { bg: 'rgba(59, 130, 246, 0.2)', color: '#60A5FA', icon: '💰' },
    'BUAT_USER': { bg: 'rgba(168, 85, 247, 0.2)', color: '#D8B4FE', icon: '👤' },
    'HAPUS_USER': { bg: 'rgba(239, 68, 68, 0.2)', color: '#FCA5A5', icon: '❌' },
    'UBAH_ROLE': { bg: 'rgba(251, 191, 36, 0.2)', color: '#FBBF24', icon: '🔐' },
    'LOGIN': { bg: 'rgba(34, 197, 94, 0.2)', color: '#4ADE80', icon: '🔓' }
  }

  const getActivityStyle = (activity) => {
    return activityColors[activity] || { bg: 'rgba(107, 114, 128, 0.2)', color: '#9CA3AF', icon: '📝' }
  }

  const roleColors = {
    admin: '#FF6B6B',
    sdm: '#4ECDC4',
    akuntansi: '#45B7D1',
    bendahara: '#96CEB4',
    billing: '#FFEAA7'
  }

  const formatDate = (date) => {
    if (!date) return 'Tanggal tidak tersedia'
    const d = new Date(date)
    if (isNaN(d)) return 'Tanggal tidak valid'
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div style={{ padding: 20, background: '#0F0F1A', minHeight: '100%', color: '#E2E8F0' }}>

      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>Log Aktivitas Sistem</div>
          <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
            {filtered.length} aktivitas · halaman {currentPage} dari {totalPages || 1}
          </div>
        </div>

        <button
          onClick={() => setShowCleanup(prev => !prev)}
          style={{
            background: showCleanup ? '#7C3AED' : 'rgba(124,58,237,0.2)',
            color: showCleanup ? '#fff' : '#A78BFA',
            border: '1px solid rgba(124,58,237,0.4)',
            borderRadius: 8, fontSize: 11, fontWeight: 700,
            padding: '8px 14px', cursor: 'pointer'
          }}
        >
          🗑 Bersihkan Log
        </button>
      </div>

      {showCleanup && (
        <div style={{
          background: '#1A1A2E', border: '1px solid rgba(124,58,237,0.3)',
          borderRadius: 12, padding: 16, marginBottom: 16, marginTop: 12,
          display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end'
        }}>
          <div>
            <div style={{ fontSize: 11, color: '#94A3B8', marginBottom: 4 }}>Dari bulan</div>
            <input type="month" value={cleanupRange.start}
              onChange={e => setCleanupRange(r => ({ ...r, start: e.target.value }))}
              style={{ background: '#0F0F1A', color: '#E2E8F0', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '8px 10px', fontSize: 12 }} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#94A3B8', marginBottom: 4 }}>Sampai bulan</div>
            <input type="month" value={cleanupRange.end}
              onChange={e => setCleanupRange(r => ({ ...r, end: e.target.value }))}
              style={{ background: '#0F0F1A', color: '#E2E8F0', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '8px 10px', fontSize: 12 }} />
          </div>
          <button onClick={handleBersihkanRiwayat}
            style={{ background: '#DC2626', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            Hapus Log
          </button>
          <div style={{ fontSize: 10, color: '#64748B', flexBasis: '100%' }}>
            Contoh: pilih Mei 2026 dan Juni 2026 untuk menghapus semua log di periode tersebut.
          </div>
        </div>
      )}

      {/* SEARCH */}
      <div style={{ marginBottom: 16, marginTop: 12 }}>
        <input 
          type="text" 
          placeholder="🔍 Cari aktivitas, user, atau deskripsi..."
          value={searchText}
          onChange={e => { setSearchText(e.target.value); setCurrentPage(1) }}
          style={{
            width: '100%', padding: '10px 14px', borderRadius: 8,
            background: '#1A1A2E', color: '#E2E8F0',
            border: '1px solid rgba(255,255,255,0.1)',
            fontSize: 12, outline: 'none'
          }}
        />
      </div>

      {/* FILTER TABS - Activity */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, color: '#94A3B8', marginBottom: 8, fontWeight: 600 }}>Jenis Aktivitas:</div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
          {['Semua', ...activityTypes].map(f => (
            <span key={f} onClick={() => { setFilterActivity(f); setCurrentPage(1) }}
              style={{
                background: filterActivity === f ? 'rgba(124,58,237,0.2)' : 'rgba(255,255,255,0.05)',
                color: filterActivity === f ? '#A78BFA' : '#64748B',
                border: filterActivity === f ? '1px solid rgba(124,58,237,0.3)' : '1px solid rgba(255,255,255,0.08)',
                borderRadius: 20, fontSize: 11, padding: '4px 12px',
                cursor: 'pointer', fontWeight: filterActivity === f ? 700 : 400,
                whiteSpace: 'nowrap'
              }}>{f}</span>
          ))}
        </div>
      </div>

      {/* FILTER TABS - User */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, color: '#94A3B8', marginBottom: 8, fontWeight: 600 }}>Filter User:</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['Semua', ...userList].map(f => (
            <span key={f} onClick={() => { setFilterUser(f); setCurrentPage(1) }}
              style={{
                background: filterUser === f ? 'rgba(124,58,237,0.2)' : 'rgba(255,255,255,0.05)',
                color: filterUser === f ? '#A78BFA' : '#64748B',
                border: filterUser === f ? '1px solid rgba(124,58,237,0.3)' : '1px solid rgba(255,255,255,0.08)',
                borderRadius: 20, fontSize: 11, padding: '4px 12px',
                cursor: 'pointer', fontWeight: filterUser === f ? 700 : 400,
                whiteSpace: 'nowrap'
              }}>{f}</span>
          ))}
        </div>
      </div>

      {/* LIST */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {paginated.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#475569' }}>Tidak ada log aktivitas</div>
        ) : paginated.map((item, i) => {
          const activityStyle = getActivityStyle(item.activity)
          const roleColor = roleColors[item.userRole] || '#9CA3AF'

          return (
            <div key={i} style={{
              background: '#1A1A2E', borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.07)',
              borderLeft: `4px solid ${activityStyle.color}`,
              padding: '14px 16px',
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                {/* Icon */}
                <div style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: activityStyle.bg,
                  display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 18, flexShrink: 0,
                  color: activityStyle.color
                }}>{activityStyle.icon}</div>

                {/* Main Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
                    <span style={{
                      background: activityStyle.bg, color: activityStyle.color,
                      borderRadius: 20, fontSize: 10,
                      padding: '3px 10px', fontWeight: 700, letterSpacing: 0.5
                    }}>{item.activity || item.type || 'UNKNOWN'}</span>

                    {item.userRole && item.userRole !== 'unknown' && (
                      <span style={{
                        background: `rgba(255,255,255,0.1)`, color: roleColor,
                        borderRadius: 20, fontSize: 10,
                        padding: '3px 10px', fontWeight: 600
                      }}>👤 {(item.userRole || 'unknown').toUpperCase()}</span>
                    )}
                  </div>

                  <div style={{ fontSize: 13, color: '#E2E8F0', fontWeight: 500, marginBottom: 6 }}>
                    {item.description || '(Tidak ada deskripsi)'}
                  </div>

                  <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ fontSize: 11, color: '#94A3B8' }}>
                      👤 <strong>{item.userName || 'Unknown'}</strong> ({item.userNopeg || '-'})
                    </div>
                    {item.createdAt && (
                      <div style={{ fontSize: 11, color: '#CBD5E1' }}>
                        📅 {formatDate(item.createdAt)}
                      </div>
                    )}
                  </div>

                  {item.details && Object.keys(item.details).length > 0 && (
                    <div style={{ marginTop: 10, padding: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: 8, fontSize: 10, color: '#94A3B8' }}>
                      <pre style={{ margin: 0, overflow: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                        {JSON.stringify(item.details, null, 2).substring(0, 300)}...
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 20, alignItems: 'center', flexWrap: 'wrap' }}>
          <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
            style={{ background: 'rgba(124,58,237,0.2)', color: '#A78BFA', border: 'none', borderRadius: 6, padding: '6px 12px', cursor: 'pointer', opacity: currentPage === 1 ? 0.4 : 1, fontSize: 11, fontWeight: 600 }}>← Prev</button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
            const start = Math.max(1, currentPage - 2)
            return start + i
          }).map(p => (
            <button key={p} onClick={() => setCurrentPage(p)}
              style={{ background: p === currentPage ? '#7C3AED' : 'rgba(124,58,237,0.2)', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 10px', cursor: 'pointer', fontSize: 11, fontWeight: p === currentPage ? 700 : 400 }}>
              {p}
            </button>
          ))}
          {totalPages > 5 && currentPage < totalPages - 2 && <span style={{ color: '#64748B' }}>...</span>}
          <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
            style={{ background: 'rgba(124,58,237,0.2)', color: '#A78BFA', border: 'none', borderRadius: 6, padding: '6px 12px', cursor: 'pointer', opacity: currentPage === totalPages ? 0.4 : 1, fontSize: 11, fontWeight: 600 }}>Next →</button>
          <span style={{ fontSize: 11, color: '#475569', marginLeft: 8 }}>{paginated.length} dari {filtered.length} ditampilkan</span>
        </div>
      )}
    </div>
  )
}