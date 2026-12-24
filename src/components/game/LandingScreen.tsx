import { useState } from 'react'
import { ArrowRight, BarChart3, Lock, LogIn, LogOut, Play, UserCheck, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { UI_COPY } from '../../engine/i18n'
import { isSupabaseConfigured } from '../../lib/supabase'
import { useGameStore } from '../../store/useGameStore'
import RobloxDiorama from '../RobloxDiorama'
import { getSceneScrimGradient } from '../sceneGradient'

export default function LandingScreen() {
  const {
    game,
    runs,
    authProfile,
    savedActiveSession,
    setLanguage,
    setPlayerName,
    goToPersona,
    resumeSavedSession,
    signIn,
    signUp,
    signOut,
    joinClassCode,
  } = useGameStore()
  const isEn = game.language === 'en'
  const t = UI_COPY[game.language]

  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState(game.playerName === 'Mahasiswa' ? '' : game.playerName)
  const [classCodeInput, setClassCodeInput] = useState('')
  const [pdpConsent, setPdpConsent] = useState(false)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [authNotice, setAuthNotice] = useState<string | null>(null)

  const [classEditOpen, setClassEditOpen] = useState(false)
  const [classEditValue, setClassEditValue] = useState(authProfile?.classCode ?? '')

  const hasLockedActiveRun = Boolean(savedActiveSession && authProfile?.role !== 'educator')

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError(null)
    setAuthNotice(null)
    setAuthBusy(true)
    if (authTab === 'login') {
      const res = await signIn(email, password)
      if (res.error) setAuthError(res.error)
      else setAuthModalOpen(false)
    } else {
      if (!pdpConsent) {
        setAuthError(
          isEn
            ? 'Please confirm the UU PDP No. 27/2022 privacy consent before creating an account.'
            : 'Mohon centang persetujuan privasi UU PDP No. 27/2022 sebelum membuat akun.'
        )
        setAuthBusy(false)
        return
      }
      const res = await signUp({
        email,
        password,
        displayName: displayName.trim() || game.playerName || 'Mahasiswa',
        role: 'student',
        classCode: classCodeInput.trim() || undefined,
      })
      if (res.error) setAuthError(res.error)
      else if (res.needsEmailConfirm) {
        setAuthNotice(
          isEn
            ? 'Check your email to confirm your account, then sign in.'
            : 'Cek emailmu untuk konfirmasi akun, lalu masuk kembali.'
        )
      } else {
        setAuthModalOpen(false)
      }
    }
    setAuthBusy(false)
  }

  const handleSaveClassCode = async () => {
    setAuthBusy(true)
    await joinClassCode(classEditValue)
    setAuthBusy(false)
    setClassEditOpen(false)
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* Full-Height Campus Town 3D Diorama */}
      <RobloxDiorama sceneKey="campus-town" gender={game.profile.gender} fullBleed />

      {/* Scene-Matched Deep Pine-Black Top + Bottom Gradient */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: getSceneScrimGradient('campus-town'),
        }}
      />

      {/* Foreground */}
      <div
        className="animate-in"
        style={{
          position: 'relative',
          zIndex: 2,
          height: '100%',
          padding: '16px 18px 24px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Borderless Top Bar over Top Gradient */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            {(['id', 'en'] as const).map((lang) => {
              const active = game.language === lang
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: 2,
                    border: `1px solid ${active ? 'rgba(94,234,212,0.5)' : 'transparent'}`,
                    background: active ? 'rgba(15, 118, 110, 0.55)' : 'transparent',
                    color: active ? '#FFFFFF' : '#A1A1AA',
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {lang.toUpperCase()}
                </button>
              )
            })}
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            {isSupabaseConfigured && (
              authProfile ? (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  style={{
                    padding: '4px 7px',
                    borderRadius: 2,
                    border: '1px solid rgba(255,255,255,0.16)',
                    background: 'rgba(10, 18, 16, 0.55)',
                    color: '#D4D4D8',
                    fontSize: 11.5,
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    cursor: 'pointer',
                  }}
                  title={authProfile.email}
                >
                  <LogOut size={12} color="#5EEAD4" />
                  {isEn ? 'Sign Out' : 'Keluar'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: 2,
                    border: '1px solid rgba(94,234,212,0.4)',
                    background: 'rgba(15, 118, 110, 0.35)',
                    color: '#FFFFFF',
                    fontSize: 11.5,
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    cursor: 'pointer',
                  }}
                >
                  <LogIn size={12} color="#5EEAD4" />
                  {isEn ? 'Sign In' : 'Masuk Akun'}
                </button>
              )
            )}

            <Link
              to="/educator"
              style={{
                padding: '4px 6px',
                fontSize: 12,
                fontWeight: 500,
                color: '#D4D4D8',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                textDecoration: 'none',
              }}
            >
              <BarChart3 size={13} color="#5EEAD4" />
              Educator
            </Link>
          </div>
        </div>

        {/* Borderless Bottom Hero & Input over Deep Pine Gradient */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 28,
                fontWeight: 700,
                lineHeight: 1.1,
                letterSpacing: '-0.025em',
                color: '#FFFFFF',
              }}
            >
              In This Economy?
            </h1>
            <p
              style={{
                margin: '7px 0 0',
                fontSize: 13.5,
                fontWeight: 400,
                lineHeight: 1.5,
                color: '#D4D4D8',
              }}
            >
              {t.tagline}
            </p>
          </div>

          {/* Signed-in Account Status Strip */}
          {authProfile && (
            <div
              style={{
                padding: '8px 10px',
                borderRadius: 3,
                border: '1px solid rgba(94, 234, 212, 0.25)',
                background: 'rgba(10, 18, 16, 0.72)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                fontSize: 12,
                color: '#E4E4E7',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                <UserCheck size={13} color="#5EEAD4" style={{ flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  <strong>{authProfile.displayName}</strong>
                  {authProfile.classCode ? ` · ${authProfile.classCode}` : ''}
                </span>
              </div>
              {!classEditOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    setClassEditValue(authProfile.classCode ?? '')
                    setClassEditOpen(true)
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#5EEAD4',
                    fontSize: 11.5,
                    fontWeight: 500,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  {authProfile.classCode
                    ? isEn
                      ? 'Change Class'
                      : 'Ganti Kelas'
                    : isEn
                      ? '+ Class Code'
                      : '+ Kode Kelas'}
                </button>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <input
                    type="text"
                    value={classEditValue}
                    onChange={(e) => setClassEditValue(e.target.value.toUpperCase())}
                    placeholder="ITE-2026"
                    style={{
                      width: 82,
                      padding: '3px 6px',
                      borderRadius: 2,
                      border: '1px solid rgba(255,255,255,0.2)',
                      background: '#0A1210',
                      color: '#FFF',
                      fontSize: 11,
                    }}
                  />
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleSaveClassCode()}
                    style={{
                      padding: '3px 7px',
                      borderRadius: 2,
                      border: 'none',
                      background: '#0F766E',
                      color: '#FFF',
                      fontSize: 11,
                      cursor: 'pointer',
                    }}
                  >
                    OK
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Active Saved Session Lock Banner (Anti-New-Game until finished!) */}
          {hasLockedActiveRun && savedActiveSession ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 3,
                  border: '1px solid rgba(94, 234, 212, 0.35)',
                  background: 'rgba(10, 18, 16, 0.82)',
                  color: '#D4D4D8',
                  fontSize: 12,
                  lineHeight: 1.45,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#5EEAD4', fontWeight: 600, marginBottom: 3 }}>
                  <Lock size={12} />
                  {isEn ? 'Simulation In Progress (Auto-Saved)' : 'Simulasi Sedang Berjalan (Tersimpan)'}
                </div>
                {isEn
                  ? `Run #${savedActiveSession.attemptNumber} · Month ${savedActiveSession.month}, Day ${savedActiveSession.day}. Finish your current run before starting a new one.`
                  : `Run #${savedActiveSession.attemptNumber} · Bulan ${savedActiveSession.month}, Tanggal ${savedActiveSession.day}. Selesaikan sesi ini terlebih dahulu sebelum memulai simulasi baru.`}
              </div>

              <button
                type="button"
                onClick={resumeSavedSession}
                className="m-btn"
                style={{
                  width: '100%',
                  padding: '11px 16px',
                  background: '#0F766E',
                  borderColor: '#14B8A6',
                  color: '#FFFFFF',
                  fontSize: 14,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <Play size={14} />
                {isEn ? 'Resume Simulation' : 'Lanjutkan Simulasi'}
              </button>
            </div>
          ) : (
            <>
              <input
                type="text"
                value={game.playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder={t.namePlaceholder}
                aria-label={t.namePlaceholder}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  background: 'rgba(10, 18, 16, 0.65)',
                  fontSize: 13.5,
                  fontWeight: 500,
                  color: '#FFFFFF',
                  outline: 'none',
                }}
              />

              <button
                type="button"
                onClick={goToPersona}
                className="m-btn"
                style={{
                  width: '100%',
                  padding: '11px 16px',
                  background: '#0F766E',
                  borderColor: '#14B8A6',
                  color: '#FFFFFF',
                  fontSize: 14,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                {t.startBtn}
                <ArrowRight size={15} />
              </button>
            </>
          )}

          {runs.length > 0 && (
            <div style={{ textAlign: 'center', fontSize: 11.5, color: '#94A3B8' }}>
              {t.savedRuns(runs.length)}
            </div>
          )}
        </div>
      </div>

      {/* Student Auth Modal */}
      {authModalOpen && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 20,
            background: 'rgba(6, 10, 10, 0.86)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
          }}
        >
          <div
            style={{
              width: '100%',
              background: '#111615',
              border: '1px solid #27272A',
              borderRadius: 3,
              padding: 16,
              color: '#F4F4F5',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>
                {authTab === 'login'
                  ? isEn
                    ? 'Student Sign In'
                    : 'Masuk Akun Mahasiswa'
                  : isEn
                    ? 'Create Student Account'
                    : 'Daftar Akun Mahasiswa'}
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#A1A1AA', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
              {(['login', 'register'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setAuthTab(tab)
                    setAuthError(null)
                    setAuthNotice(null)
                  }}
                  style={{
                    padding: '7px 8px',
                    borderRadius: 2,
                    border: `1px solid ${authTab === tab ? '#14B8A6' : '#27272A'}`,
                    background: authTab === tab ? 'rgba(15,118,110,0.35)' : '#18181B',
                    color: '#FFF',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {tab === 'login' ? (isEn ? 'Sign In' : 'Masuk') : isEn ? 'Register' : 'Daftar'}
                </button>
              ))}
            </div>

            <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {authTab === 'register' && (
                <>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={isEn ? 'Full Name' : 'Nama Lengkap'}
                    style={{
                      padding: '9px 10px',
                      borderRadius: 2,
                      border: '1px solid #27272A',
                      background: '#090D0C',
                      color: '#FFF',
                      fontSize: 13,
                    }}
                  />
                  <input
                    type="text"
                    value={classCodeInput}
                    onChange={(e) => setClassCodeInput(e.target.value.toUpperCase())}
                    placeholder={isEn ? 'Class Code (optional, e.g. ITE-2026)' : 'Kode Kelas dari Dosen (opsional)'}
                    style={{
                      padding: '9px 10px',
                      borderRadius: 2,
                      border: '1px solid #27272A',
                      background: '#090D0C',
                      color: '#FFF',
                      fontSize: 13,
                    }}
                  />
                </>
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                style={{
                  padding: '9px 10px',
                  borderRadius: 2,
                  border: '1px solid #27272A',
                  background: '#090D0C',
                  color: '#FFF',
                  fontSize: 13,
                }}
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isEn ? 'Password (min 6 chars)' : 'Kata sandi (min. 6 karakter)'}
                style={{
                  padding: '9px 10px',
                  borderRadius: 2,
                  border: '1px solid #27272A',
                  background: '#090D0C',
                  color: '#FFF',
                  fontSize: 13,
                }}
              />

              {authTab === 'register' && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    padding: '9px 10px',
                    borderRadius: 2,
                    border: '1px solid #242A29',
                    background: '#0C1211',
                    fontSize: 11,
                    lineHeight: 1.5,
                    color: '#A1A1AA',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={pdpConsent}
                    onChange={(e) => setPdpConsent(e.target.checked)}
                    style={{ marginTop: 2, flexShrink: 0 }}
                  />
                  <span>
                    {isEn ? (
                      <>
                        <strong style={{ color: '#E4E4E7', fontWeight: 600 }}>UU PDP No. 27/2022 Consent:</strong>{' '}
                        I agree that ITE stores only my simulation choices, scores, and class code (never real bank, KTP, or financial data) for learning analytics. Educators only view linked class data, with anonymization & deletion rights available.
                      </>
                    ) : (
                      <>
                        <strong style={{ color: '#E4E4E7', fontWeight: 600 }}>Persetujuan UU PDP No. 27/2022:</strong>{' '}
                        Saya setuju ITE hanya menyimpan pilihan simulasi, skor, dan kode kelas (tidak pernah data bank/KTP asli) untuk analitik belajar. Pengajar hanya melihat kelas terkait, dengan opsi anonimisasi & hak hapus data.
                      </>
                    )}
                  </span>
                </label>
              )}

              {authError && (
                <div style={{ fontSize: 11.5, color: '#FCA5A5', lineHeight: 1.4 }}>{authError}</div>
              )}
              {authNotice && (
                <div style={{ fontSize: 11.5, color: '#5EEAD4', lineHeight: 1.4 }}>{authNotice}</div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="m-btn"
                style={{
                  marginTop: 4,
                  padding: '10px 12px',
                  background: '#0F766E',
                  borderColor: '#14B8A6',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {authBusy
                  ? '...'
                  : authTab === 'login'
                    ? isEn
                      ? 'Sign In & Sync Progress'
                      : 'Masuk & Sinkronkan Progres'
                    : isEn
                      ? 'Create Account'
                      : 'Buat Akun'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
