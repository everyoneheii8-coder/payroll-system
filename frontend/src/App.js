import { useEffect, useState } from 'react'
import { Toaster } from 'react-hot-toast'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import ImportPage from './components/ImportPage'
import { Menu, X } from 'lucide-react'
import axios from 'axios'
import ProjectPage from './components/ProjectPage'
import BankPage from './components/BankPage'
import ProfilePage from './components/ProfilePage'
import HistoryPage from './components/HistoryPage'
import LoginPage from './components/LoginPage'
import ManageRolePage from './components/ManageRolePage'
import AdminKaryawan from './components/AdminKaryawan'
import AlurKerja from './components/AlurKerja'

const DEFAULT_ROLES = {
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

export default function App() {
  // State untuk user - ambil dari localStorage
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  // State untuk roles
  const [roles, setRoles] = useState(null)
  const [isLoadingRoles, setIsLoadingRoles] = useState(true)

  // State UI
  const [active, setActive] = useState(localStorage.getItem('active') || 'dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 768)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)

  // Update active di localStorage
  useEffect(() => {
    localStorage.setItem('active', active)
  }, [active])

  // Handle resize
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      if (!mobile) setSidebarOpen(true)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  console.log('[App] USER:', user)
  console.log('[App] ROLE:', user?.role)
  console.log('[App] IS_LOADING_ROLES:', isLoadingRoles)

  // Fetch roles saat component mount
  useEffect(() => {
    setIsLoadingRoles(true)
    const timeout = setTimeout(() => {
      console.warn('[App] Timeout 3s - using DEFAULT_ROLES')
      setRoles(DEFAULT_ROLES)
      setIsLoadingRoles(false)
    }, 3000)

    axios
      .get('http://localhost:5000/api/roles', { timeout: 2500 })
      .then(res => {
        clearTimeout(timeout)
        console.log('[App] Fetch roles success:', res.data)
        setRoles(res.data.roles || DEFAULT_ROLES)
        setIsLoadingRoles(false)
      })
      .catch(err => {
        clearTimeout(timeout)
        console.error('[App] Fetch roles error:', err?.message)
        setRoles(DEFAULT_ROLES)
        setIsLoadingRoles(false)
      })

    return () => clearTimeout(timeout)
  }, [])

  // Perbarui user di localStorage ketika berubah
  useEffect(() => {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user))
      localStorage.setItem('role', user.role)
    } else {
      localStorage.removeItem('user')
      localStorage.removeItem('role')
    }
  }, [user])

  const currentPermission = user && roles ? (roles[user.role] || roles['sdm']) : null
  const exportGrouped = async () => {
    const res = await axios.get('http://localhost:5000/api/payroll/export-grouped', { responseType: 'blob' })
    const url = URL.createObjectURL(new Blob([res.data]))
    const a = document.createElement('a'); a.href = url; a.download = 'payroll_grouped.xlsx'; a.click()
  }

  const exportBank = async () => {
    const res = await axios.get('http://localhost:5000/api/payroll/export-bank', { responseType: 'blob' })
    const url = URL.createObjectURL(new Blob([res.data]))
    const a = document.createElement('a'); a.href = url; a.download = 'payroll_per_bank.xlsx'; a.click()
  }
  const AccessDenied = () => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', background: '#0F0F1A', gap: 16, padding: 40 }}>
      <div style={{ fontSize: 48 }}>🚫</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>Akses Ditolak</div>
      <div style={{ fontSize: 13, color: '#64748B' }}>Kamu tidak memiliki izin untuk mengakses halaman ini.</div>
    </div>
  )
  const getPeriodeAktif = () => {
    const bulanIndo = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
    const now = new Date()
    return `${now.getDate()} ${bulanIndo[now.getMonth()]} ${now.getFullYear()}`
  }
  // Loading state - sedang fetch roles
  if (isLoadingRoles) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#0A0818' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 24, marginBottom: 20 }}>⏳</div>
          <div style={{ color: '#fff' }}>Loading permissions...</div>
        </div>
      </div>
    )
  }

  // Not authenticated - show login
  if (!user) {
    return <LoginPage setUser={setUser} />
  }
  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'Inter, sans-serif', position: 'relative' }}>
      <Toaster position="top-right" />
      <Sidebar active={active} setActive={setActive} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} permissions={currentPermission} user={user} />
      {sidebarOpen && isMobile && (
        <div onClick={() => setSidebarOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 15 }} />
      )}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#F0EFFF', overflow: 'hidden' }}>
        <div style={{ background: '#fff', padding: '10px 20px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, borderBottom: '0.5px solid #CECBF6' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button onClick={() => setSidebarOpen(prev => !prev)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#534AB7', color: '#fff', border: 'none', borderRadius: 8, padding: '10px', cursor: 'pointer' }}>
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#26215C' }}>
                {{
                  dashboard: 'Dashboard',
                  import: 'Import Data',
                  project: 'Per Project',
                  bank: 'Per Bank',
                  export: 'Export',
                  history: 'Riwayat',
                  profile: 'Profil',
                  'manage-role': 'Kelola Role',
                  'admin-karyawan': 'Kelola Karyawan'
                }[active] || 'Dashboard'}
              </div>
              <div style={{ fontSize: 11, color: '#7F77DD' }}>Periode aktif: {getPeriodeAktif()}</div>
            </div>
          </div>

        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {active === 'dashboard' && (
            currentPermission?.dashboard
              ? <Dashboard permissions={currentPermission} />
              : <AccessDenied />
          )}

          {active === 'project' && (
            currentPermission?.project
              ? <ProjectPage permissions={currentPermission} />
              : <AccessDenied />
          )}

          {active === 'bank' && (
            currentPermission?.bank
              ? <BankPage permissions={currentPermission} />
              : <AccessDenied />
          )}

          {active === 'import' && (
            currentPermission?.import
              ? <ImportPage permissions={currentPermission} />
              : <AccessDenied />
          )}

          {active === 'history' && (
            currentPermission?.history
              ? <HistoryPage permissions={currentPermission} />
              : <AccessDenied />
          )}
          {active === 'profile' && <ProfilePage />}
          {active === 'admin-karyawan' && user?.role === 'admin' && <AdminKaryawan />}
          {active === 'alur-kerja' && (
            currentPermission?.alurKerja
              ? <AlurKerja user={user} />
              : <AccessDenied />
          )}
          {active === 'manage-role' && (
            <ManageRolePage
              roles={roles}
              setRoles={setRoles}
            />
          )}
          {active === 'export' && (
            currentPermission?.export
              ? <div style={{ padding: 24, background: '#0F0F1A', minHeight: '100%' }}>
                <div style={{ marginBottom: 24 }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>Export Data</div>
                  <div style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>Pilih jenis export yang kamu butuhkan</div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, maxWidth: 900 }}>

                  {/* Card 1 - Export Per Project */}
                  <div style={{
                    background: '#1A1A2E', borderRadius: 16, padding: 24,
                    border: '1px solid rgba(255,255,255,0.08)', borderTop: '3px solid #7C3AED',
                    display: 'flex', flexDirection: 'column', gap: 12
                  }}>
                    <div style={{ fontSize: 32 }}>📁</div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 4 }}>Per Project</div>
                      <div style={{ fontSize: 11, color: '#64748B', lineHeight: 1.5 }}>
                        Export semua data dikelompokkan per project dalam satu file Excel dengan sheet terpisah
                      </div>
                    </div>
                    <div style={{ marginTop: 'auto' }}>
                      <button
                        onClick={exportGrouped}
                        style={{
                          width: '100%', padding: '10px 0',
                          background: 'rgba(124,58,237,0.2)',
                          color: '#A78BFA',
                          border: '1px solid rgba(124,58,237,0.4)',
                          borderRadius: 10, fontSize: 12, fontWeight: 700,
                          cursor: 'pointer', transition: 'all 0.2s'
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = '#7C3AED'
                          e.currentTarget.style.color = '#fff'
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = 'rgba(124,58,237,0.2)'
                          e.currentTarget.style.color = '#A78BFA'
                        }}
                      >
                        ↓ Export Per Project (.xlsx)
                      </button>
                    </div>
                  </div>


                  {/* Card 2 - Export Per Bank & Tahap */}
                  <div style={{
                    background: '#1A1A2E', borderRadius: 16, padding: 24,
                    border: '1px solid rgba(255,255,255,0.08)', borderTop: '3px solid #059669',
                    display: 'flex', flexDirection: 'column', gap: 12
                  }}>
                    <div style={{ fontSize: 32 }}>🏦</div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 4 }}>Per Bank & Tahap</div>
                      <div style={{ fontSize: 11, color: '#64748B', lineHeight: 1.5 }}>
                        Export semua data dikelompokkan per bank dan tahap, cocok untuk pengiriman gaji ke bank
                      </div>
                    </div>
                    <div style={{ marginTop: 'auto' }}>
                      <button
                        onClick={exportBank}
                        style={{
                          width: '100%', padding: '10px 0',
                          background: 'rgba(5,150,105,0.2)',
                          color: '#34D399',
                          border: '1px solid rgba(52,211,153,0.4)',
                          borderRadius: 10, fontSize: 12, fontWeight: 700,
                          cursor: 'pointer', transition: 'all 0.2s'
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = '#059669'
                          e.currentTarget.style.color = '#fff'
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = 'rgba(5,150,105,0.2)'
                          e.currentTarget.style.color = '#34D399'
                        }}
                      >
                        ↓ Export Per Bank & Tahap (.xlsx)
                      </button>
                    </div>
                  </div>

                  {/* Card 3 - Export Semua (gabungan) */}
                  <div style={{
                    background: '#1A1A2E', borderRadius: 16, padding: 24,
                    border: '1px solid rgba(255,255,255,0.08)', borderTop: '3px solid #D97706',
                    display: 'flex', flexDirection: 'column', gap: 12
                  }}>
                    <div style={{ fontSize: 32 }}>📊</div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 4 }}>Semua Data</div>
                      <div style={{ fontSize: 11, color: '#64748B', lineHeight: 1.5 }}>
                        Export semua data payroll dalam satu sheet tanpa pengelompokan, lengkap semua kolom
                      </div>
                    </div>
                    <div style={{ marginTop: 'auto' }}>
                      <button
                        onClick={exportGrouped}
                        style={{
                          width: '100%', padding: '10px 0',
                          background: 'rgba(217,119,6,0.2)',
                          color: '#FCD34D',
                          border: '1px solid rgba(252,211,77,0.4)',
                          borderRadius: 10, fontSize: 12, fontWeight: 700,
                          cursor: 'pointer', transition: 'all 0.2s'
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = '#D97706'
                          e.currentTarget.style.color = '#fff'
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = 'rgba(217,119,6,0.2)'
                          e.currentTarget.style.color = '#FCD34D'
                        }}
                      >
                        ↓ Export Semua Data (.xlsx)
                      </button>
                    </div>
                  </div>

                </div>

                {/* Info */}
                <div style={{
                  marginTop: 24, padding: 16, background: '#1A1A2E',
                  borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)',
                  maxWidth: 900, fontSize: 11, color: '#64748B', lineHeight: 1.8
                }}>
                  💡 <span style={{ color: '#A78BFA', fontWeight: 600 }}>Tips:</span> Untuk export per bank spesifik (misal hanya BRI tahap 1),
                  pergi ke halaman <span style={{ color: '#34D399', fontWeight: 600, cursor: 'pointer' }}
                    onClick={() => setActive('bank')}>Per Bank</span> dan klik tombol Export di tiap kelompok.
                </div>
              </div>
              : <AccessDenied />
          )}
        </div>
      </div>
    </div>
  )
}