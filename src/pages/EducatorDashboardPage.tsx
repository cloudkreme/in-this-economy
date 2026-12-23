import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  Filter,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react'
import { formatIDR } from '../engine/gameEngine'
import { UI_COPY, VULNERABILITY_LABELS } from '../engine/i18n'
import { getMajorOption, MAJOR_OPTIONS } from '../engine/majorScenarios'
import { DEMO_COHORT_RUNS } from '../engine/storage'
import type { CompletedRunRecord, EndingType, FinancialArchetypeId, VulnerabilityKey } from '../engine/types'
import {
  createEducatorClass,
  loadEducatorDashboardData,
  type ActiveSessionSummary,
  type EducatorClassRow,
} from '../lib/cloudSync'
import { isSupabaseConfigured } from '../lib/supabase'
import { useGameStore } from '../store/useGameStore'

const ENDING_LABEL: Record<EndingType, { id: string; en: string; bg: string; color: string }> = {
  thriving: { id: 'Finansial Tangguh', en: 'Financially Resilient', bg: '#ECFDF5', color: '#047857' },
  survived: { id: 'Bertahan', en: 'Survived', bg: '#EFF6FF', color: '#1D4ED8' },
  burnout: { id: 'Aman tapi Burnout', en: 'Safe but Burned Out', bg: '#FEF3C7', color: '#B45309' },
  debt_spiral: { id: 'Spiral Pinjol', en: 'Debt Spiral', bg: '#FEF2F2', color: '#B91C1C' },
  gambling_spiral: { id: 'Spiral Judol', en: 'Gambling Spiral', bg: '#F5F3FF', color: '#6D28D9' },
  bankrupt: { id: 'Krisis Berat', en: 'Severe Crisis', bg: '#FEE2E2', color: '#991B1B' },
}

const ARCHETYPE_LABEL: Record<FinancialArchetypeId, { id: string; en: string; color: string }> = {
  balanced_strategist: { id: 'Balanced Strategist', en: 'Balanced Strategist', color: '#0F766E' },
  people_pleaser: { id: 'People-Pleaser', en: 'People-Pleaser', color: '#0284C7' },
  silent_micro_leaker: { id: 'Silent Micro-Leaker', en: 'Silent Micro-Leaker', color: '#D97706' },
  spartan_burnout: { id: 'Spartan Burnout', en: 'Spartan Burnout', color: '#B45309' },
  paylater_gambler: { id: 'PayLater / Judol Chaser', en: 'PayLater / Judol Chaser', color: '#DC2626' },
  calculated_risk_taker: { id: 'Calculated Risk-Taker', en: 'Calculated Risk-Taker', color: '#4F46E5' },
}

const TIER_LABEL: Record<string, { id: string; en: string }> = {
  beasiswa: { id: 'Ketat (Beasiswa)', en: 'Tight (Scholarship)' },
  'anak-kost': { id: 'Standar (Anak Kost)', en: 'Standard (Dorm)' },
  'part-timer': { id: 'Mapan (Nyaman)', en: 'Comfortable' },
}

const VULN_KEYS: VulnerabilityKey[] = [
  'impulse_micro',
  'gacha_chase',
  'social_fomo',
  'comfort_coping',
  'credit_normalization',
]

export default function EducatorDashboardPage() {
  const { game, runs, authProfile, clearHistory, setLanguage, signIn, signUp, signOut } = useGameStore()
  const isEn = game.language === 'en'
  const t = UI_COPY[game.language]

  const [includeDemo, setIncludeDemo] = useState(true)
  const [anonymize, setAnonymize] = useState(false)
  const [filterClass, setFilterClass] = useState<string>('all')
  const [filterTier, setFilterTier] = useState<string>('all')
  const [filterMajor, setFilterMajor] = useState<string>('all')
  const [filterLiving, setFilterLiving] = useState<string>('all')
  const [filterRun, setFilterRun] = useState<'all' | '1' | '2+'>('all')

  // Cloud Educator State
  const [cloudClasses, setCloudClasses] = useState<EducatorClassRow[]>([])
  const [cloudRuns, setCloudRuns] = useState<CompletedRunRecord[]>([])
  const [activeSessions, setActiveSessions] = useState<ActiveSessionSummary[]>([])
  const [syncing, setSyncing] = useState(false)
  const [cloudError, setCloudError] = useState<string | null>(null)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  // New class form
  const [newClassCode, setNewClassCode] = useState('')
  const [newClassName, setNewClassName] = useState('')
  const [classMsg, setClassMsg] = useState<string | null>(null)

  // Educator auth panel
  const [showAuth, setShowAuth] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [eduName, setEduName] = useState('')
  const [authMsg, setAuthMsg] = useState<string | null>(null)

  // Drill-down modal
  const [selectedRun, setSelectedRun] = useState<CompletedRunRecord | null>(null)

  const refreshCloud = async () => {
    if (!isSupabaseConfigured || authProfile?.role !== 'educator') return
    setSyncing(true)
    const res = await loadEducatorDashboardData()
    setCloudClasses(res.classes)
    setCloudRuns(res.runs)
    setActiveSessions(res.activeSessions)
    setCloudError(res.error)
    setSyncing(false)
  }

  useEffect(() => {
    if (authProfile?.role === 'educator') {
      void refreshCloud()
    }
  }, [authProfile?.id, authProfile?.role])

  const allDataset: CompletedRunRecord[] = useMemo(() => {
    const map = new Map<string, CompletedRunRecord>()
    for (const r of cloudRuns) map.set(r.id, r)
    for (const r of runs) if (!map.has(r.id)) map.set(r.id, r)
    if (includeDemo) {
      for (const r of DEMO_COHORT_RUNS) if (!map.has(r.id)) map.set(r.id, r)
    }
    return [...map.values()].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
  }, [cloudRuns, runs, includeDemo])

  const availableClasses = useMemo(() => {
    const set = new Set<string>()
    for (const c of cloudClasses) set.add(c.code)
    for (const r of allDataset) if (r.classCode) set.add(r.classCode)
    return [...set]
  }, [cloudClasses, allDataset])

  const dataset = useMemo(() => {
    return allDataset.filter((r) => {
      if (filterClass !== 'all' && (r.classCode ?? 'UNASSIGNED') !== filterClass) return false
      if (filterTier !== 'all' && r.personaId !== filterTier) return false
      if (filterMajor !== 'all' && (r.major ?? 'teknik') !== filterMajor) return false
      if (filterLiving !== 'all' && (r.living ?? 'kost') !== filterLiving) return false
      if (filterRun === '1' && r.attemptNumber !== 1) return false
      if (filterRun === '2+' && r.attemptNumber < 2) return false
      return true
    })
  }, [allDataset, filterClass, filterTier, filterMajor, filterLiving, filterRun])

  const displayStudentName = (row: CompletedRunRecord, idx: number) =>
    anonymize ? (isEn ? `Student #${String(idx + 1).padStart(2, '0')}` : `Mhs #${String(idx + 1).padStart(2, '0')}`) : row.playerName

  const metrics = useMemo(() => {
    const total = dataset.length
    const vulnCounts: Record<VulnerabilityKey, number> = {
      impulse_micro: 0,
      gacha_chase: 0,
      social_fomo: 0,
      comfort_coping: 0,
      credit_normalization: 0,
    }
    const endingCounts: Record<EndingType, number> = {
      thriving: 0,
      survived: 0,
      burnout: 0,
      debt_spiral: 0,
      gambling_spiral: 0,
      bankrupt: 0,
    }
    const archetypeCounts: Partial<Record<FinancialArchetypeId, number>> = {}
    const slikCounts = { kol1: 0, kol2: 0, kol35: 0 }
    const judolFunnel = { none: 0, witnessed: 0, other_phone: 0, own_money: 0, stopped: 0 }
    const cashTotals = { emergency: 0, daily_food: 0, transport: 0, hobby_fun: 0, social_family: 0, housing_academic: 0, debt_fees: 0 }
    const blindSpotMap = new Map<string, { title: string; count: number; category: string }>()

    const byTier: Record<string, { n: number; dq: number; score: number; cash: number; debtRuns: number }> = {
      beasiswa: { n: 0, dq: 0, score: 0, cash: 0, debtRuns: 0 },
      'anak-kost': { n: 0, dq: 0, score: 0, cash: 0, debtRuns: 0 },
      'part-timer': { n: 0, dq: 0, score: 0, cash: 0, debtRuns: 0 },
    }

    if (total === 0) {
      return {
        total: 0,
        safeRate: 0,
        pinjolRate: 0,
        judolRate: 0,
        scamRate: 0,
        avgScore: 0,
        avgDecisionQuality: 0,
        hardshipRate: 0,
        avgDecisionSec: 0,
        attempt1Avg: 0,
        attempt2PlusAvg: 0,
        attempt1DQ: 0,
        attempt2PlusDQ: 0,
        vulnCounts,
        endingCounts,
        archetypeCounts,
        slikCounts,
        judolFunnel,
        cashTotals,
        blindSpots: [] as { title: string; count: number; pct: number; category: string }[],
        byTier,
        atRiskRuns: [] as CompletedRunRecord[],
      }
    }

    let safeRuns = 0
    let pinjolRuns = 0
    let judolRuns = 0
    let scamRuns = 0
    let hardshipRuns = 0

    for (const r of dataset) {
      if (!r.tookPinjol && !r.tookJudol) safeRuns++
      if (r.tookPinjol) pinjolRuns++
      if (r.tookJudol) judolRuns++
      if (r.scamFell) scamRuns++
      if ((r.externalHardship ?? 0) > 0) hardshipRuns++
      if (r.dominantVulnerability && r.dominantVulnerability !== 'none') {
        vulnCounts[r.dominantVulnerability] += 1
      }
      endingCounts[r.ending] = (endingCounts[r.ending] ?? 0) + 1
      if (r.archetype) archetypeCounts[r.archetype] = (archetypeCounts[r.archetype] ?? 0) + 1

      const slik = r.slikCode ?? (r.finalDebt >= 500000 ? 'Kol 3–5' : r.tookPinjol && r.finalDebt > 0 ? 'Kol 2' : 'Kol 1')
      if (slik.includes('3')) slikCounts.kol35++
      else if (slik.includes('2')) slikCounts.kol2++
      else slikCounts.kol1++

      const js = r.judolStage ?? (r.tookJudol ? 'own_money' : 'none')
      judolFunnel[js] = (judolFunnel[js] ?? 0) + 1

      if (r.spendingBreakdown) {
        cashTotals.emergency += r.spendingBreakdown.emergency
        cashTotals.daily_food += r.spendingBreakdown.daily_food
        cashTotals.transport += r.spendingBreakdown.transport
        cashTotals.hobby_fun += r.spendingBreakdown.hobby_fun
        cashTotals.social_family += r.spendingBreakdown.social_family
        cashTotals.housing_academic += r.spendingBreakdown.housing_academic
        cashTotals.debt_fees += r.spendingBreakdown.debt_fees
      }

      for (const hit of r.riskyEventsHit ?? []) {
        const cur = blindSpotMap.get(hit.title) ?? { title: hit.title, count: 0, category: hit.category }
        cur.count += 1
        blindSpotMap.set(hit.title, cur)
      }

      const bucket = byTier[r.personaId]
      if (bucket) {
        bucket.n += 1
        bucket.dq += r.decisionQualityScore ?? r.resilienceScore
        bucket.score += r.resilienceScore
        bucket.cash += r.finalBalance + r.finalSavings
        if (r.finalDebt > 0 || r.tookPinjol) bucket.debtRuns += 1
      }
    }

    const avgScore = Math.round(dataset.reduce((s, r) => s + r.resilienceScore, 0) / total)
    const avgDecisionQuality = Math.round(
      dataset.reduce((s, r) => s + (r.decisionQualityScore ?? r.resilienceScore), 0) / total
    )
    const avgDecisionSec =
      Math.round((dataset.reduce((s, r) => s + r.avgDecisionTimeMs, 0) / total / 1000) * 10) / 10

    const a1 = dataset.filter((r) => r.attemptNumber === 1)
    const a2 = dataset.filter((r) => r.attemptNumber >= 2)
    const avgOf = (arr: CompletedRunRecord[], fn: (r: CompletedRunRecord) => number) =>
      arr.length ? Math.round(arr.reduce((s, r) => s + fn(r), 0) / arr.length) : 0

    const blindSpots = [...blindSpotMap.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map((b) => ({ ...b, pct: Math.round((b.count / total) * 100) }))

    const atRiskRuns = dataset.filter(
      (r) => r.tookPinjol || r.tookJudol || r.finalStress >= 75 || r.ending === 'burnout' || r.ending === 'bankrupt'
    )

    return {
      total,
      safeRate: Math.round((safeRuns / total) * 100),
      pinjolRate: Math.round((pinjolRuns / total) * 100),
      judolRate: Math.round((judolRuns / total) * 100),
      scamRate: Math.round((scamRuns / total) * 100),
      avgScore,
      avgDecisionQuality,
      hardshipRate: Math.round((hardshipRuns / total) * 100),
      avgDecisionSec,
      attempt1Avg: avgOf(a1, (r) => r.resilienceScore),
      attempt2PlusAvg: avgOf(a2, (r) => r.resilienceScore),
      attempt1DQ: avgOf(a1, (r) => r.decisionQualityScore ?? r.resilienceScore),
      attempt2PlusDQ: avgOf(a2, (r) => r.decisionQualityScore ?? r.resilienceScore),
      vulnCounts,
      endingCounts,
      archetypeCounts,
      slikCounts,
      judolFunnel,
      cashTotals,
      blindSpots,
      byTier,
      atRiskRuns,
    }
  }, [dataset])

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!authProfile) return
    setClassMsg(null)
    const res = await createEducatorClass(newClassCode, newClassName, authProfile.id)
    if (res.error) setClassMsg(res.error)
    else {
      setNewClassCode('')
      setNewClassName('')
      setClassMsg(isEn ? 'Class created!' : 'Kode kelas berhasil dibuat!')
      await refreshCloud()
    }
  }

  const handleEducatorAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthMsg(null)
    if (authMode === 'login') {
      const res = await signIn(email, password)
      if (res.error) setAuthMsg(res.error)
      else setShowAuth(false)
    } else {
      const res = await signUp({
        email,
        password,
        displayName: eduName.trim() || 'Dosen',
        role: 'educator',
      })
      if (res.error) setAuthMsg(res.error)
      else if (res.needsEmailConfirm) {
        setAuthMsg(isEn ? 'Check email to confirm your educator account.' : 'Cek email untuk konfirmasi akun pengajar.')
      } else {
        setShowAuth(false)
      }
    }
  }

  const exportCsv = () => {
    const headers = [
      'id',
      'classCode',
      'playerName',
      'personaId',
      'living',
      'major',
      'attemptNumber',
      'unbudgetedMode',
      'ending',
      'archetype',
      'dominantVulnerability',
      'slikCode',
      'academicGrade',
      'socialStatus',
      'judolStage',
      'scamFell',
      'finalBalance',
      'finalSavings',
      'finalDebt',
      'finalStress',
      'resilienceScore',
      'decisionQualityScore',
      'externalHardship',
      'tookPinjol',
      'tookJudol',
      'avgDecisionTimeMs',
    ]
    const rows = dataset.map((r, i) =>
      [
        r.id,
        r.classCode ?? '',
        `"${displayStudentName(r, i).replace(/"/g, '""')}"`,
        r.personaId,
        r.living ?? 'kost',
        r.major ?? 'teknik',
        r.attemptNumber,
        Boolean(r.unbudgetedMode),
        r.ending,
        r.archetype ?? '',
        r.dominantVulnerability ?? 'none',
        r.slikCode ?? 'Kol 1',
        r.academicGrade ?? 'A-',
        r.socialStatus ?? 'Hangat',
        r.judolStage ?? 'none',
        Boolean(r.scamFell),
        r.finalBalance,
        r.finalSavings,
        r.finalDebt,
        r.finalStress,
        r.resilienceScore,
        r.decisionQualityScore ?? r.resilienceScore,
        r.externalHardship ?? 0,
        r.tookPinjol,
        r.tookJudol,
        r.avgDecisionTimeMs,
      ].join(',')
    )
    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ite-educator-analytics.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const totalCashTracked = Object.values(metrics.cashTotals).reduce((a, b) => a + b, 0)

  return (
    <div style={{ minHeight: '100vh', background: '#FAFAFA', color: '#18181B' }}>
      {/* Top Navbar */}
      <header style={{ background: '#18181B', color: '#FFFFFF', borderBottom: '1px solid #27272A' }}>
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            padding: '14px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 3,
                background: '#0F766E',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              ITE
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.015em' }}>
                {t.educatorTitle}
              </div>
              <div style={{ fontSize: 12, color: '#A1A1AA' }}>{t.educatorSub}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div
              style={{
                display: 'inline-flex',
                border: '1px solid #3F3F46',
                borderRadius: 3,
                overflow: 'hidden',
              }}
            >
              {(['id', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  style={{
                    padding: '6px 9px',
                    border: 'none',
                    background: game.language === code ? '#0F766E' : '#27272A',
                    color: '#FFFFFF',
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>

            {isSupabaseConfigured && (
              authProfile?.role === 'educator' ? (
                <>
                  <button
                    type="button"
                    onClick={() => void refreshCloud()}
                    className="m-btn"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '7px 10px',
                      borderColor: '#3F3F46',
                      background: '#27272A',
                      color: '#5EEAD4',
                      fontSize: 12,
                    }}
                  >
                    <RefreshCw size={12} />
                    {syncing ? '...' : isEn ? 'Sync Cloud' : 'Sinkron'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="m-btn"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '7px 10px',
                      borderColor: '#3F3F46',
                      background: '#27272A',
                      color: '#E4E4E7',
                      fontSize: 12,
                    }}
                  >
                    <LogOut size={12} />
                    {authProfile.displayName}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAuth((v) => !v)}
                  className="m-btn"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '7px 11px',
                    borderColor: '#14B8A6',
                    background: 'rgba(15,118,110,0.3)',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 500,
                  }}
                >
                  <LogIn size={12} />
                  {isEn ? 'Educator Sign In' : 'Masuk Pengajar'}
                </button>
              )
            )}

            <button
              type="button"
              onClick={exportCsv}
              disabled={dataset.length === 0}
              className="m-btn"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                borderColor: '#3F3F46',
                background: '#27272A',
                color: '#FFFFFF',
                fontSize: 12.5,
                fontWeight: 500,
              }}
            >
              <Download size={13} />
              Export CSV
            </button>

            <Link
              to="/"
              className="m-btn"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                borderColor: '#0F766E',
                background: '#0F766E',
                color: '#FFFFFF',
                fontSize: 12.5,
                fontWeight: 500,
                textDecoration: 'none',
              }}
            >
              <ArrowLeft size={13} />
              {t.backGame}
            </Link>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1200, margin: '0 auto', padding: '22px 24px 56px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Educator Auth Panel */}
        {showAuth && authProfile?.role !== 'educator' && (
          <div className="m-card" style={{ padding: 16, borderColor: '#0F766E' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>
                {authMode === 'login'
                  ? isEn ? 'Educator Cloud Sign In' : 'Masuk Akun Pengajar (Cloud Supabase)'
                  : isEn ? 'Register Educator Account' : 'Daftar Akun Pengajar Baru'}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['login', 'register'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setAuthMode(m)}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 2,
                      border: `1px solid ${authMode === m ? '#0F766E' : '#E4E4E7'}`,
                      background: authMode === m ? '#0F766E' : '#FFF',
                      color: authMode === m ? '#FFF' : '#52525B',
                      fontSize: 11.5,
                      cursor: 'pointer',
                    }}
                  >
                    {m === 'login' ? (isEn ? 'Sign In' : 'Masuk') : isEn ? 'Register' : 'Daftar'}
                  </button>
                ))}
              </div>
            </div>
            <form onSubmit={handleEducatorAuth} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              {authMode === 'register' && (
                <input
                  type="text"
                  required
                  value={eduName}
                  onChange={(e) => setEduName(e.target.value)}
                  placeholder={isEn ? 'Lecturer / Educator Name' : 'Nama Dosen / Pengajar'}
                  style={{ padding: '7px 10px', borderRadius: 2, border: '1px solid #D4D4D8', fontSize: 12.5, minWidth: 180 }}
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                style={{ padding: '7px 10px', borderRadius: 2, border: '1px solid #D4D4D8', fontSize: 12.5, minWidth: 200 }}
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isEn ? 'Password' : 'Kata sandi'}
                style={{ padding: '7px 10px', borderRadius: 2, border: '1px solid #D4D4D8', fontSize: 12.5, minWidth: 160 }}
              />
              <button
                type="submit"
                className="m-btn"
                style={{ padding: '7px 14px', background: '#0F766E', borderColor: '#0F766E', color: '#FFF', fontSize: 12.5, fontWeight: 500 }}
              >
                {authMode === 'login' ? (isEn ? 'Sign In' : 'Masuk') : isEn ? 'Create Educator Account' : 'Daftar Pengajar'}
              </button>
              {authMsg && <span style={{ fontSize: 12, color: '#DC2626' }}>{authMsg}</span>}
            </form>
          </div>
        )}

        {/* Module 1: Class Code Management (when logged in as Educator) */}
        {authProfile?.role === 'educator' && (
          <div className="m-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>
                {isEn ? 'Classroom Codes (Supabase Cloud)' : 'Manajemen Kode Kelas (Cloud Supabase)'}
              </div>
              <form onSubmit={handleCreateClass} style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={newClassCode}
                  onChange={(e) => setNewClassCode(e.target.value.toUpperCase())}
                  placeholder="ITE-2026-A"
                  style={{ padding: '5px 8px', borderRadius: 2, border: '1px solid #D4D4D8', fontSize: 12, width: 115 }}
                />
                <input
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder={isEn ? 'Class Name (e.g. FinLit 101)' : 'Nama Kelas (mis. Literasi Keuangan A)'}
                  style={{ padding: '5px 8px', borderRadius: 2, border: '1px solid #D4D4D8', fontSize: 12, width: 200 }}
                />
                <button
                  type="submit"
                  className="m-btn"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', background: '#0F766E', borderColor: '#0F766E', color: '#FFF', fontSize: 12 }}
                >
                  <Plus size={12} />
                  {isEn ? 'Create Class' : 'Buat Kelas'}
                </button>
              </form>
            </div>
            {classMsg && <div style={{ fontSize: 12, color: '#0F766E' }}>{classMsg}</div>}
            {cloudError && <div style={{ fontSize: 12, color: '#B45309' }}>Cloud notice: {cloudError}</div>}
            {cloudClasses.length > 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {cloudClasses.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(c.code)
                      setCopiedCode(c.code)
                      setTimeout(() => setCopiedCode(null), 1600)
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '5px 9px',
                      borderRadius: 2,
                      border: '1px solid #D4D4D8',
                      background: '#F4F4F5',
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <strong>{c.code}</strong>
                    <span style={{ color: '#71717A' }}>{c.name}</span>
                    <Copy size={11} color="#0F766E" />
                    {copiedCode === c.code && <span style={{ color: '#0F766E', fontSize: 11 }}>Copied!</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Header + Controls + Cohort Filters + UU PDP Anonymization */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em' }}>
            {isEn ? 'Cohort Overview & Behavioral Analytics' : 'Ringkasan Kelas & Analitik Perilaku'}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setAnonymize((v) => !v)}
              className="m-card"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                fontWeight: 500,
                padding: '7px 10px',
                cursor: 'pointer',
                borderColor: anonymize ? '#0F766E' : undefined,
                color: anonymize ? '#0F766E' : '#18181B',
              }}
            >
              {anonymize ? <EyeOff size={13} /> : <Eye size={13} />}
              {isEn ? 'Anonymize (UU PDP)' : 'Mode Anonim (UU PDP)'}
            </button>

            <label
              className="m-card"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                fontSize: 12,
                fontWeight: 500,
                padding: '7px 10px',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={includeDemo}
                onChange={(e) => setIncludeDemo(e.target.checked)}
              />
              {isEn ? `Demo Cohort (${DEMO_COHORT_RUNS.length})` : `Sampel Demo (${DEMO_COHORT_RUNS.length})`}
            </label>

            {runs.length > 0 && (
              <button
                type="button"
                onClick={clearHistory}
                className="m-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '7px 10px',
                  borderColor: 'var(--red-border)',
                  background: 'var(--red-soft)',
                  color: 'var(--red)',
                  fontSize: 12,
                  fontWeight: 500,
                }}
              >
                <Trash2 size={12} />
                {isEn ? `Clear Local (${runs.length})` : `Hapus Lokal (${runs.length})`}
              </button>
            )}
          </div>
        </div>

        {/* Multi-Filter Strip */}
        <div className="m-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 12 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--ink-muted)', fontWeight: 600 }}>
            <Filter size={13} />
            {isEn ? 'Filters:' : 'Filter:'}
          </span>

          <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} style={{ padding: '5px 8px', borderRadius: 2, border: '1px solid #D4D4D8', fontSize: 12 }}>
            <option value="all">{isEn ? 'All Classes' : 'Semua Kelas'}</option>
            {availableClasses.map((code) => (
              <option key={code} value={code}>{code}</option>
            ))}
          </select>

          <select value={filterTier} onChange={(e) => setFilterTier(e.target.value)} style={{ padding: '5px 8px', borderRadius: 2, border: '1px solid #D4D4D8', fontSize: 12 }}>
            <option value="all">{isEn ? 'All Economic Tiers' : 'Semua Tier Ekonomi'}</option>
            <option value="beasiswa">{isEn ? 'Tight (Scholarship)' : 'Ketat (Beasiswa)'}</option>
            <option value="anak-kost">{isEn ? 'Standard (Dorm)' : 'Standar (Anak Kost)'}</option>
            <option value="part-timer">{isEn ? 'Comfortable' : 'Mapan'}</option>
          </select>

          <select value={filterMajor} onChange={(e) => setFilterMajor(e.target.value)} style={{ padding: '5px 8px', borderRadius: 2, border: '1px solid #D4D4D8', fontSize: 12 }}>
            <option value="all">{isEn ? 'All Majors' : 'Semua Jurusan'}</option>
            {MAJOR_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>
                {(isEn ? m.labelEn : m.label).split(' / ')[0]}
              </option>
            ))}
          </select>

          <select value={filterLiving} onChange={(e) => setFilterLiving(e.target.value)} style={{ padding: '5px 8px', borderRadius: 2, border: '1px solid #D4D4D8', fontSize: 12 }}>
            <option value="all">{isEn ? 'Kos & Parents' : 'Kos & Rumah Ortu'}</option>
            <option value="kost">Kos</option>
            <option value="ortu">{isEn ? 'With Parents' : 'Rumah Ortu'}</option>
          </select>

          <select value={filterRun} onChange={(e) => setFilterRun(e.target.value as 'all' | '1' | '2+')} style={{ padding: '5px 8px', borderRadius: 2, border: '1px solid #D4D4D8', fontSize: 12 }}>
            <option value="all">{isEn ? 'All Runs' : 'Semua Run'}</option>
            <option value="1">Run #1 (Pre-Test)</option>
            <option value="2+">Run #2+ (Post-Test)</option>
          </select>
        </div>

        {/* 5 KPI Cards (Track 3 Social Equity Split) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <div className="m-card" style={{ padding: 15 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)', fontSize: 12, fontWeight: 500 }}>
              {isEn ? 'Total Sessions' : 'Total Sesi'}
              <Users size={15} color="#0F766E" />
            </div>
            <div className="tabular-nums" style={{ fontSize: 25, fontWeight: 700, marginTop: 6 }}>
              {metrics.total}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 4 }}>
              {cloudRuns.length} cloud · {runs.length} local · {activeSessions.length} {isEn ? 'live' : 'berjalan'}
            </div>
          </div>

          <div className="m-card" style={{ padding: 15 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)', fontSize: 12, fontWeight: 500 }}>
              Safe-Choice Rate
              <ShieldCheck size={15} color="#0F766E" />
            </div>
            <div className="tabular-nums" style={{ fontSize: 25, fontWeight: 700, marginTop: 6, color: '#0F766E' }}>
              {metrics.safeRate}%
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 4 }}>
              {isEn ? `External Incidents: ${metrics.hardshipRate}%` : `Insiden Eksternal: ${metrics.hardshipRate}%`}
            </div>
          </div>

          <div className="m-card" style={{ padding: 15 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)', fontSize: 12, fontWeight: 500 }}>
              {isEn ? 'Decision Quality' : 'Kualitas Keputusan'}
              <Sparkles size={15} color="#0284C7" />
            </div>
            <div className="tabular-nums" style={{ fontSize: 25, fontWeight: 700, marginTop: 6, color: '#0284C7' }}>
              {metrics.avgDecisionQuality}
              <span style={{ fontSize: 13, color: 'var(--ink-muted)', fontWeight: 500 }}>/100</span>
            </div>
            <div style={{ fontSize: 11.5, color: '#0284C7', fontWeight: 500, marginTop: 4 }}>
              Run #1: {metrics.attempt1DQ} → Run #2+: {metrics.attempt2PlusDQ}
            </div>
          </div>

          <div className="m-card" style={{ padding: 15 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)', fontSize: 12, fontWeight: 500 }}>
              {isEn ? 'Resilience Score' : 'Skor Ketahanan'}
              <TrendingUp size={15} color="#4F46E5" />
            </div>
            <div className="tabular-nums" style={{ fontSize: 25, fontWeight: 700, marginTop: 6 }}>
              {metrics.avgScore}
              <span style={{ fontSize: 13, color: 'var(--ink-muted)', fontWeight: 500 }}>/100</span>
            </div>
            <div style={{ fontSize: 11.5, color: '#4F46E5', fontWeight: 500, marginTop: 4 }}>
              Run #1: {metrics.attempt1Avg} → Run #2+: {metrics.attempt2PlusAvg}
            </div>
          </div>

          <div className="m-card" style={{ padding: 15 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)', fontSize: 12, fontWeight: 500 }}>
              {isEn ? 'Decision Time' : 'Waktu Keputusan'}
              <Clock size={15} color="#B45309" />
            </div>
            <div className="tabular-nums" style={{ fontSize: 25, fontWeight: 700, marginTop: 6 }}>
              {metrics.avgDecisionSec}s
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 4 }}>
              {isEn ? 'Avg deliberation / turn' : 'Rata-rata berpikir / giliran'}
            </div>
          </div>
        </div>

        {/* Module 2: Track 3 Social Equity Matrix (Tier Comparison) + Ending Distribution */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 12 }}>
          <div className="m-card" style={{ padding: 16 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 600 }}>
              {isEn ? 'Track 3 Social Equity: Economic Tier Matrix' : 'Track 3 Social Equity: Perbandingan Tier Ekonomi'}
            </h2>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ color: 'var(--ink-muted)', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '6px 4px', fontWeight: 500 }}>Tier</th>
                  <th style={{ padding: '6px 4px', fontWeight: 500 }}>N</th>
                  <th style={{ padding: '6px 4px', fontWeight: 500 }}>{isEn ? 'Dec. Quality' : 'Kualitas Kep.'}</th>
                  <th style={{ padding: '6px 4px', fontWeight: 500 }}>{isEn ? 'Avg Cash' : 'Rata² Saldo'}</th>
                  <th style={{ padding: '6px 4px', fontWeight: 500, textAlign: 'right' }}>{isEn ? 'Debt %' : 'Utang %'}</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(metrics.byTier).map(([key, row]) => {
                  const lbl = TIER_LABEL[key]
                  const avgDQ = row.n ? Math.round(row.dq / row.n) : 0
                  const avgCash = row.n ? Math.round(row.cash / row.n) : 0
                  const debtPct = row.n ? Math.round((row.debtRuns / row.n) * 100) : 0
                  return (
                    <tr key={key} style={{ borderBottom: '1px solid #F4F4F5' }}>
                      <td style={{ padding: '8px 4px', fontWeight: 500 }}>{isEn ? lbl.en : lbl.id}</td>
                      <td className="tabular-nums" style={{ padding: '8px 4px' }}>{row.n}</td>
                      <td className="tabular-nums" style={{ padding: '8px 4px', color: '#0284C7', fontWeight: 600 }}>{row.n ? `${avgDQ}/100` : '—'}</td>
                      <td className="tabular-nums" style={{ padding: '8px 4px' }}>{row.n ? formatIDR(avgCash) : '—'}</td>
                      <td className="tabular-nums" style={{ padding: '8px 4px', textAlign: 'right', color: debtPct > 40 ? '#DC2626' : '#0F766E', fontWeight: 600 }}>
                        {row.n ? `${debtPct}%` : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="m-card" style={{ padding: 16 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 600 }}>
              {isEn ? 'Ending & SLIK OJK Distribution' : 'Distribusi Ending & SLIK OJK Kelas'}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(Object.keys(ENDING_LABEL) as EndingType[]).map((k) => {
                const count = metrics.endingCounts[k]
                const pct = metrics.total ? Math.round((count / metrics.total) * 100) : 0
                return (
                  <div key={k}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                      <span>{isEn ? ENDING_LABEL[k].en : ENDING_LABEL[k].id}</span>
                      <span className="tabular-nums" style={{ fontWeight: 600 }}>{count} ({pct}%)</span>
                    </div>
                    <div style={{ height: 5, borderRadius: 2, background: '#F4F4F5', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: ENDING_LABEL[k].color }} />
                    </div>
                  </div>
                )
              })}
            </div>
            <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span>SLIK OJK: <strong style={{ color: '#047857' }}>Kol 1 ({metrics.slikCounts.kol1})</strong></span>
              <span><strong style={{ color: '#B45309' }}>Kol 2 ({metrics.slikCounts.kol2})</strong></span>
              <span><strong style={{ color: '#DC2626' }}>Kol 3–5 ({metrics.slikCounts.kol35})</strong></span>
            </div>
          </div>
        </div>

        {/* Module 3: Behavioral Triggers + Archetypes + Judol/Scam Funnel */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
          <div className="m-card" style={{ padding: 16 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 600 }}>
              {isEn ? 'Detected Behavioral Triggers' : 'Pola Kerentanan Dominan Kelas'}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {VULN_KEYS.map((key) => {
                const count = metrics.vulnCounts[key]
                const pct = metrics.total > 0 ? Math.round((count / metrics.total) * 100) : 0
                return (
                  <div key={key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                      <span>{isEn ? VULNERABILITY_LABELS[key].en : VULNERABILITY_LABELS[key].id}</span>
                      <span className="tabular-nums" style={{ fontWeight: 600 }}>{count} ({pct}%)</span>
                    </div>
                    <div style={{ height: 5, borderRadius: 2, background: '#F4F4F5', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: '#4F46E5' }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="m-card" style={{ padding: 16 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 600 }}>
              {isEn ? 'Financial Archetypes & Cashflow Split' : 'Arketipe Finansial & Struktur Arus Kas'}
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {(Object.keys(ARCHETYPE_LABEL) as FinancialArchetypeId[]).map((id) => {
                const n = metrics.archetypeCounts[id] ?? 0
                if (n === 0) return null
                return (
                  <span
                    key={id}
                    style={{
                      fontSize: 11.5,
                      padding: '3px 7px',
                      borderRadius: 2,
                      border: '1px solid #E4E4E7',
                      background: '#FAFAFA',
                      color: ARCHETYPE_LABEL[id].color,
                      fontWeight: 500,
                    }}
                  >
                    {isEn ? ARCHETYPE_LABEL[id].en : ARCHETYPE_LABEL[id].id}: <strong>{n}</strong>
                  </span>
                )
              })}
            </div>
            {totalCashTracked > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 12 }}>
                {[
                  { label: isEn ? 'Emergencies' : 'Darurat', val: metrics.cashTotals.emergency, color: '#DC2626' },
                  { label: isEn ? 'Daily Food' : 'Makan & Harian', val: metrics.cashTotals.daily_food, color: '#0284C7' },
                  { label: isEn ? 'Hobby & Fun' : 'Hiburan & Hobi', val: metrics.cashTotals.hobby_fun, color: '#D97706' },
                  { label: isEn ? 'Social & Family' : 'Relasi & Keluarga', val: metrics.cashTotals.social_family, color: '#0F766E' },
                  { label: isEn ? 'Debt & Scam Loss' : 'Utang & Scam', val: metrics.cashTotals.debt_fees, color: '#7C3AED' },
                ].map((c) => {
                  const pct = Math.round((c.val / totalCashTracked) * 100)
                  return (
                    <div key={c.label}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                        <span>{c.label}</span>
                        <span className="tabular-nums" style={{ fontWeight: 600 }}>{pct}%</span>
                      </div>
                      <div style={{ height: 5, borderRadius: 2, background: '#F4F4F5', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: c.color }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                {isEn ? 'Complete runs to aggregate class cashflow.' : 'Selesaikan run untuk melihat agregat arus kas.'}
              </div>
            )}
          </div>

          <div className="m-card" style={{ padding: 16 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 600 }}>
              {isEn ? 'Gambling & Scam Exposure Funnel' : 'Corong Paparan Judol & Scam'}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
              {[
                { label: isEn ? 'Zero Gambling Exposure' : 'Bebas Paparan Judol', val: metrics.judolFunnel.none, color: '#0F766E' },
                { label: isEn ? 'Witnessed Only (Peer Group)' : 'Hanya Menyaksikan (Tongkrongan)', val: metrics.judolFunnel.witnessed, color: '#0284C7' },
                { label: isEn ? 'Tried on Friend’s Phone (Rp0)' : 'Coba di HP Kating (Rp0)', val: metrics.judolFunnel.other_phone, color: '#D97706' },
                { label: isEn ? 'Bet Own Money' : 'Deposit Uang Sendiri', val: metrics.judolFunnel.own_money, color: '#DC2626' },
                { label: isEn ? 'Stopped After Involvement' : 'Berhasil Berhenti Setelah Coba', val: metrics.judolFunnel.stopped, color: '#4F46E5' },
              ].map((step) => {
                const pct = metrics.total ? Math.round((step.val / metrics.total) * 100) : 0
                return (
                  <div key={step.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                      <span>{step.label}</span>
                      <span className="tabular-nums" style={{ fontWeight: 600 }}>{step.val} ({pct}%)</span>
                    </div>
                    <div style={{ height: 5, borderRadius: 2, background: '#F4F4F5', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: step.color }} />
                    </div>
                  </div>
                )
              })}
            </div>
            <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--border)', fontSize: 12, color: '#B45309' }}>
              {isEn ? `Fell for Scam / Money Mule: ${metrics.scamRate}%` : `Terjebak Scam / Rekening Transit: ${metrics.scamRate}%`}
            </div>
          </div>
        </div>

        {/* Module 4 & 5: Most-Failed Scenarios (Class Blind Spots) + In-Progress / At-Risk Watchlist */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 12 }}>
          <div className="m-card" style={{ padding: 16 }}>
            <h2 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={14} color="#B45309" />
              {isEn ? 'Top Class Blind Spots (Most-Failed Scenarios)' : 'Skenario Paling Sering Menjebak di Kelas'}
            </h2>
            {metrics.blindSpots.length === 0 ? (
              <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                {isEn ? 'No high-risk scenario slips recorded in this filtered cohort.' : 'Belum ada skenario berisiko tinggi yang terpeleset pada filter ini.'}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {metrics.blindSpots.map((b, idx) => (
                  <div
                    key={b.title}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 10px',
                      borderRadius: 2,
                      background: '#FAFAFA',
                      border: '1px solid #E4E4E7',
                      fontSize: 12.5,
                    }}
                  >
                    <span>
                      <strong>#{idx + 1}</strong> {b.title}
                    </span>
                    <span className="tabular-nums" style={{ fontWeight: 600, color: '#DC2626', flexShrink: 0 }}>
                      {b.count}× ({b.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="m-card" style={{ padding: 16 }}>
            <h2 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Activity size={14} color="#0F766E" />
              {isEn ? 'In-Progress Sessions & At-Risk Watchlist' : 'Sesi Sedang Berjalan & Pantauan Risiko Tinggi'}
            </h2>
            {activeSessions.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: '#0F766E', marginBottom: 5 }}>
                  {isEn ? `Currently Playing (${activeSessions.length})` : `Sedang Bermain (${activeSessions.length})`}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {activeSessions.slice(0, 4).map((s, idx) => (
                    <div key={s.userId} style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: '#F0FDFA', borderRadius: 2 }}>
                      <span>{anonymize ? `Mhs Aktif #${idx + 1}` : s.playerName} {s.classCode ? `(${s.classCode})` : ''}</span>
                      <span className="tabular-nums" style={{ color: '#0F766E', fontWeight: 500 }}>
                        Bln {s.month} · Tgl {s.day} · Stres {s.stress}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div style={{ fontSize: 11.5, fontWeight: 600, color: '#B91C1C', marginBottom: 5 }}>
              {isEn ? `At-Risk Completed Runs (${metrics.atRiskRuns.length})` : `Perlu Diskusi Reflektif (${metrics.atRiskRuns.length})`}
            </div>
            {metrics.atRiskRuns.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                {isEn ? 'No high-risk runs detected in this view.' : 'Tidak ada run berisiko tinggi pada filter ini.'}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {metrics.atRiskRuns.slice(0, 4).map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRun(r)}
                    style={{
                      textAlign: 'left',
                      fontSize: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '6px 8px',
                      background: '#FEF2F2',
                      border: '1px solid #FECACA',
                      borderRadius: 2,
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ fontWeight: 500 }}>{displayStudentName(r, i)}</span>
                    <span style={{ color: '#B91C1C' }}>
                      {isEn ? ENDING_LABEL[r.ending].en : ENDING_LABEL[r.ending].id} · Stres {r.finalStress}%
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Module 6: Interactive Student Session Log (Click any row for Drill-Down Modal!) */}
        <div className="m-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '13px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 600 }}>
              {isEn ? 'Student Session Log (Click row for details)' : 'Log Sesi Mahasiswa (Klik baris untuk detail)'}
            </h2>
            <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              {dataset.length} {isEn ? 'sessions' : 'sesi'}
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: '#FAFAFA', textAlign: 'left', color: 'var(--ink-muted)' }}>
                  <th style={{ padding: '10px 16px', fontWeight: 500 }}>{isEn ? 'Student' : 'Mahasiswa'}</th>
                  <th style={{ padding: '10px 10px', fontWeight: 500 }}>{isEn ? 'Major · Living' : 'Jurusan · Tinggal'}</th>
                  <th style={{ padding: '10px 10px', fontWeight: 500 }}>Run</th>
                  <th style={{ padding: '10px 10px', fontWeight: 500 }}>{isEn ? 'Trigger Pattern' : 'Kerentanan'}</th>
                  <th style={{ padding: '10px 10px', fontWeight: 500 }}>{isEn ? 'Outcome' : 'Hasil'}</th>
                  <th style={{ padding: '10px 10px', fontWeight: 500 }}>SLIK</th>
                  <th style={{ padding: '10px 10px', fontWeight: 500 }}>{isEn ? 'Final Debt' : 'Utang Akhir'}</th>
                  <th style={{ padding: '10px 10px', fontWeight: 500 }}>{isEn ? 'Dec. Quality' : 'Kualitas Kep.'}</th>
                  <th style={{ padding: '10px 16px', fontWeight: 500, textAlign: 'right' }}>{t.score}</th>
                </tr>
              </thead>
              <tbody>
                {dataset.map((row, idx) => {
                  const badge = ENDING_LABEL[row.ending]
                  const majorLabel = row.major
                    ? (isEn ? getMajorOption(row.major).labelEn : getMajorOption(row.major).label).split(' / ')[0]
                    : '—'
                  const livingLabel = row.living === 'ortu' ? (isEn ? 'Parents' : 'Ortu') : 'Kos'
                  const vulnText =
                    row.dominantVulnerability && row.dominantVulnerability !== 'none'
                      ? isEn
                        ? VULNERABILITY_LABELS[row.dominantVulnerability].en
                        : VULNERABILITY_LABELS[row.dominantVulnerability].id
                      : isEn
                        ? 'Disciplined'
                        : 'Terkendali'

                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedRun(row)}
                      style={{ borderTop: '1px solid var(--border)', cursor: 'pointer' }}
                    >
                      <td style={{ padding: '10px 16px', fontWeight: 500 }}>
                        {displayStudentName(row, idx)}
                        {row.classCode && (
                          <span style={{ fontSize: 10, padding: '1px 5px', borderRadius: 2, background: '#ECFDF5', color: '#047857', marginLeft: 5 }}>
                            {row.classCode}
                          </span>
                        )}
                        {row.isDemoSeed && (
                          <span style={{ fontSize: 10, padding: '1px 5px', borderRadius: 2, background: '#F4F4F5', color: '#71717A', marginLeft: 4 }}>
                            Demo
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '10px 10px', color: 'var(--ink-secondary)' }}>
                        {majorLabel} · {livingLabel}
                      </td>
                      <td className="tabular-nums" style={{ padding: '10px 10px' }}>#{row.attemptNumber}</td>
                      <td style={{ padding: '10px 10px', color: row.dominantVulnerability && row.dominantVulnerability !== 'none' ? '#4F46E5' : 'var(--ink-muted)', fontWeight: 500 }}>
                        {vulnText}
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <span style={{ fontSize: 11, fontWeight: 500, padding: '2px 7px', borderRadius: 2, background: badge.bg, color: badge.color }}>
                          {isEn ? badge.en : badge.id}
                        </span>
                      </td>
                      <td style={{ padding: '10px 10px', fontSize: 12, fontWeight: 500 }}>
                        {row.slikCode ?? 'Kol 1'}
                      </td>
                      <td className="tabular-nums" style={{ padding: '10px 10px', fontWeight: 500, color: row.finalDebt > 0 ? '#DC2626' : '#0F766E' }}>
                        {formatIDR(row.finalDebt)}
                      </td>
                      <td className="tabular-nums" style={{ padding: '10px 10px', fontWeight: 500, color: '#0284C7' }}>
                        {row.decisionQualityScore ?? row.resilienceScore}/100
                      </td>
                      <td className="tabular-nums" style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 600 }}>
                        {row.resilienceScore}/100
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Drill-Down Modal */}
      {selectedRun && (
        <div
          onClick={() => setSelectedRun(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            background: 'rgba(9, 9, 11, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="m-card"
            style={{
              width: '100%',
              maxWidth: 540,
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: 20,
              background: '#FFFFFF',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 600 }}>
                  {anonymize ? (isEn ? 'Student Run Detail' : 'Detail Sesi Mahasiswa') : selectedRun.playerName} · Run #{selectedRun.attemptNumber}
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  {TIER_LABEL[selectedRun.personaId]?.[isEn ? 'en' : 'id'] ?? selectedRun.personaId}
                  {selectedRun.classCode ? ` · ${selectedRun.classCode}` : ''}
                </div>
              </div>
              <button type="button" onClick={() => setSelectedRun(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 14 }}>
              <div style={{ padding: 10, background: '#FAFAFA', border: '1px solid #E4E4E7', borderRadius: 2 }}>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{isEn ? 'Final Cash' : 'Saldo Akhir'}</div>
                <div className="tabular-nums" style={{ fontSize: 14, fontWeight: 700 }}>{formatIDR(selectedRun.finalBalance + selectedRun.finalSavings)}</div>
              </div>
              <div style={{ padding: 10, background: '#FAFAFA', border: '1px solid #E4E4E7', borderRadius: 2 }}>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{isEn ? 'Final Debt' : 'Utang Akhir'}</div>
                <div className="tabular-nums" style={{ fontSize: 14, fontWeight: 700, color: selectedRun.finalDebt > 0 ? '#DC2626' : '#0F766E' }}>{formatIDR(selectedRun.finalDebt)}</div>
              </div>
              <div style={{ padding: 10, background: '#FAFAFA', border: '1px solid #E4E4E7', borderRadius: 2 }}>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{isEn ? 'Decision Quality' : 'Kualitas Kep.'}</div>
                <div className="tabular-nums" style={{ fontSize: 14, fontWeight: 700, color: '#0284C7' }}>{selectedRun.decisionQualityScore ?? selectedRun.resilienceScore}/100</div>
              </div>
            </div>

            <div style={{ fontSize: 12.5, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
              <div>SLIK OJK: <strong>{selectedRun.slikCode ?? 'Kol 1'}</strong></div>
              <div>{isEn ? 'Academic' : 'Akademik'}: <strong>{selectedRun.academicGrade ?? 'A-'}</strong></div>
              <div>{isEn ? 'Social' : 'Relasi'}: <strong>{selectedRun.socialStatus ?? 'Hangat'}</strong></div>
              <div>{isEn ? 'Final Stress' : 'Stres Akhir'}: <strong>{selectedRun.finalStress}%</strong></div>
            </div>

            {selectedRun.keyDecisions && selectedRun.keyDecisions.length > 0 && (
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                  {isEn ? 'Highest-Impact Decisions' : 'Keputusan Paling Berdampak'}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {selectedRun.keyDecisions.map((d, i) => (
                    <div key={i} style={{ padding: '7px 9px', borderRadius: 2, background: '#FAFAFA', border: '1px solid #E4E4E7', fontSize: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 500 }}>
                        <span>Bln {d.month} Tgl {d.day} · {d.title}</span>
                        <span className="tabular-nums" style={{ color: d.balanceDelta < 0 ? '#DC2626' : '#0F766E' }}>
                          {d.balanceDelta !== 0 ? `${d.balanceDelta > 0 ? '+' : ''}${formatIDR(d.balanceDelta)}` : d.debtDelta > 0 ? `Utang +${formatIDR(d.debtDelta)}` : 'Rp0'}
                        </span>
                      </div>
                      <div style={{ color: 'var(--ink-muted)', marginTop: 2 }}>{d.choiceLabel}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
