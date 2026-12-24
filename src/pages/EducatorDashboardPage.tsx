import { Fragment, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  Filter,
  LogIn,
  LogOut,
  PieChart,
  Plus,
  Printer,
  RefreshCw,
  Search,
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

const ENDING_LABEL: Record<EndingType, { id: string; en: string; bg: string; border: string; color: string }> = {
  thriving: { id: 'Finansial Tangguh', en: 'Financially Resilient', bg: 'rgba(16, 185, 129, 0.14)', border: 'rgba(16, 185, 129, 0.3)', color: '#34D399' },
  survived: { id: 'Bertahan', en: 'Survived', bg: 'rgba(59, 130, 246, 0.14)', border: 'rgba(59, 130, 246, 0.3)', color: '#60A5FA' },
  burnout: { id: 'Aman tapi Burnout', en: 'Safe but Burned Out', bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(245, 158, 11, 0.3)', color: '#FBBF24' },
  debt_spiral: { id: 'Spiral Pinjol', en: 'Debt Spiral', bg: 'rgba(239, 68, 68, 0.14)', border: 'rgba(239, 68, 68, 0.3)', color: '#F87171' },
  gambling_spiral: { id: 'Spiral Judol', en: 'Gambling Spiral', bg: 'rgba(139, 92, 246, 0.16)', border: 'rgba(139, 92, 246, 0.32)', color: '#C084FC' },
  bankrupt: { id: 'Krisis Berat', en: 'Severe Crisis', bg: 'rgba(220, 38, 38, 0.18)', border: 'rgba(220, 38, 38, 0.36)', color: '#FCA5A5' },
}

const ARCHETYPE_LABEL: Record<FinancialArchetypeId, { id: string; en: string; color: string }> = {
  balanced_strategist: { id: 'Balanced Strategist', en: 'Balanced Strategist', color: '#2DD4BF' },
  people_pleaser: { id: 'People-Pleaser', en: 'People-Pleaser', color: '#38BDF8' },
  silent_micro_leaker: { id: 'Silent Micro-Leaker', en: 'Silent Micro-Leaker', color: '#FBBF24' },
  spartan_burnout: { id: 'Spartan Burnout', en: 'Spartan Burnout', color: '#FB923C' },
  paylater_gambler: { id: 'PayLater / Judol Chaser', en: 'PayLater / Judol Chaser', color: '#F87171' },
  calculated_risk_taker: { id: 'Calculated Risk-Taker', en: 'Calculated Risk-Taker', color: '#A78BFA' },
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

const darkCardStyle: React.CSSProperties = {
  background: '#141417',
  border: '1px solid #27272A',
  borderRadius: 3,
}

const darkInputStyle: React.CSSProperties = {
  padding: '7px 10px',
  borderRadius: 2,
  border: '1px solid #2E2E33',
  background: '#0C0C0E',
  color: '#F4F4F5',
  fontSize: 12.5,
  outline: 'none',
}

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
  const [eduPdpConsent, setEduPdpConsent] = useState(false)
  const [authMsg, setAuthMsg] = useState<string | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const [copiedGuide, setCopiedGuide] = useState(false)

  // Inline Accordion Row state
  const [expandedRunId, setExpandedRunId] = useState<string | null>(null)

  // Session Log Search & Sorting
  type SortKey = 'date' | 'student' | 'run' | 'debt' | 'stress' | 'dq' | 'score'
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortKey>('date')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(key)
      setSortDir(key === 'student' ? 'asc' : 'desc')
    }
  }

  const refreshCloud = async () => {
    if (!isSupabaseConfigured) return
    setSyncing(true)
    const isEdu = authProfile?.role === 'educator'
    const res = await loadEducatorDashboardData(isEdu)
    setCloudClasses(res.classes)
    setCloudRuns(res.runs)
    setActiveSessions(res.activeSessions)
    setCloudError(res.error)
    setSyncing(false)
  }

  useEffect(() => {
    if (isSupabaseConfigured) {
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

    const byBudgetMode = {
      budgeted: { n: 0, dq: 0, score: 0, cash: 0, stress: 0, debtRuns: 0, safeRuns: 0 },
      unbudgeted: { n: 0, dq: 0, score: 0, cash: 0, stress: 0, debtRuns: 0, safeRuns: 0 },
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
        byBudgetMode,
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

      const bMode = r.unbudgetedMode ? byBudgetMode.unbudgeted : byBudgetMode.budgeted
      bMode.n += 1
      bMode.dq += r.decisionQualityScore ?? r.resilienceScore
      bMode.score += r.resilienceScore
      bMode.cash += r.finalBalance + r.finalSavings
      bMode.stress += r.finalStress
      if (r.finalDebt > 0 || r.tookPinjol) bMode.debtRuns += 1
      if (!r.tookPinjol && !r.tookJudol) bMode.safeRuns += 1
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
      byBudgetMode,
      atRiskRuns,
    }
  }, [dataset])

  const tableRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const indexed = dataset.map((row, idx) => ({ row, idx, name: displayStudentName(row, idx) }))
    const filtered = q
      ? indexed.filter(({ row, name }) => {
          const majorText = row.major
            ? (isEn ? getMajorOption(row.major).labelEn : getMajorOption(row.major).label)
            : ''
          const endingText = isEn ? ENDING_LABEL[row.ending].en : ENDING_LABEL[row.ending].id
          const vulnText =
            row.dominantVulnerability && row.dominantVulnerability !== 'none'
              ? isEn
                ? VULNERABILITY_LABELS[row.dominantVulnerability].en
                : VULNERABILITY_LABELS[row.dominantVulnerability].id
              : isEn
                ? 'Disciplined'
                : 'Terkendali'
          const haystack = [name, row.classCode ?? '', majorText, row.living ?? 'kost', endingText, vulnText, row.slikCode ?? 'Kol 1']
            .join(' ')
            .toLowerCase()
          return haystack.includes(q)
        })
      : indexed

    const dir = sortDir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'student':
          return a.name.localeCompare(b.name) * dir
        case 'run':
          return (a.row.attemptNumber - b.row.attemptNumber) * dir
        case 'debt':
          return (a.row.finalDebt - b.row.finalDebt) * dir
        case 'stress':
          return (a.row.finalStress - b.row.finalStress) * dir
        case 'dq':
          return ((a.row.decisionQualityScore ?? a.row.resilienceScore) - (b.row.decisionQualityScore ?? b.row.resilienceScore)) * dir
        case 'score':
          return (a.row.resilienceScore - b.row.resilienceScore) * dir
        case 'date':
        default:
          return (new Date(a.row.timestamp).getTime() - new Date(b.row.timestamp).getTime()) * dir
      }
    })
  }, [dataset, searchQuery, sortBy, sortDir, anonymize, isEn])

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
      if (!eduPdpConsent) {
        setAuthMsg(
          isEn
            ? 'Please confirm the UU PDP No. 27/2022 educator data stewardship notice.'
            : 'Mohon centang komitmen privasi data mahasiswa UU PDP No. 27/2022.'
        )
        return
      }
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

  const jumpToRunRow = (runId: string) => {
    setExpandedRunId(runId)
    const el = document.getElementById(`edu-row-${runId}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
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

  const renderSortIcon = (key: 'student' | 'run' | 'debt' | 'stress' | 'dq' | 'score') => {
    if (sortBy !== key) return <ArrowUpDown size={11} color="#52525B" />
    return sortDir === 'asc' ? <ArrowUp size={11} color="#2DD4BF" /> : <ArrowDown size={11} color="#2DD4BF" />
  }

  return (
    <div className="edu-print-root" style={{ minHeight: '100vh', background: '#0B0B0D', color: '#F4F4F5' }}>
      {/* Print-Only Cohort Report Header */}
      <div
        className="edu-print-only"
        style={{
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '2px solid #0F766E',
          paddingBottom: 10,
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src="/ite-logo.jpg" alt="ITE" style={{ width: 32, height: 32, borderRadius: 4, objectFit: 'cover' }} />
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>
              In This Economy (ITE) — {isEn ? 'Educator Cohort Summary Report' : 'Laporan Ringkasan Kelas Pengajar'}
            </div>
            <div style={{ fontSize: 11, color: '#52525B' }}>
              {isEn ? 'Generated' : 'Dicetak'}: {new Date().toLocaleString(isEn ? 'en-US' : 'id-ID')} · {metrics.total} {isEn ? 'sessions' : 'sesi'}
              {filterClass !== 'all' ? ` · Class ${filterClass}` : ''}
              {anonymize ? ' · UU PDP Anonymized' : ''}
            </div>
          </div>
        </div>
        <div style={{ fontSize: 11, color: '#0F766E', fontWeight: 600 }}>ite-giva.vercel.app/educator</div>
      </div>

      {/* Top Navbar */}
      <header className="edu-no-print" style={{ background: '#111114', color: '#FFFFFF', borderBottom: '1px solid #27272A' }}>
        <div
          style={{
            maxWidth: 1240,
            margin: '0 auto',
            padding: '16px 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <img
              src="/ite-logo.jpg"
              alt="In This Economy"
              style={{
                width: 38,
                height: 38,
                borderRadius: 6,
                objectFit: 'cover',
                display: 'block',
              }}
            />
            <div>
              <div style={{ fontSize: 15.5, fontWeight: 600, letterSpacing: '-0.015em', color: '#FAFAFA' }}>
                {t.educatorTitle}
              </div>
              <div style={{ fontSize: 12, color: '#A1A1AA', marginTop: 1 }}>{t.educatorSub}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div
              style={{
                display: 'inline-flex',
                border: '1px solid #2E2E33',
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
                    padding: '7px 10px',
                    border: 'none',
                    background: game.language === code ? '#0F766E' : '#18181B',
                    color: game.language === code ? '#FFFFFF' : '#A1A1AA',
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
                      gap: 6,
                      padding: '8px 12px',
                      borderColor: '#2E2E33',
                      background: '#18181B',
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
                      gap: 6,
                      padding: '8px 12px',
                      borderColor: '#2E2E33',
                      background: '#18181B',
                      color: '#E4E4E7',
                      fontSize: 12,
                    }}
                  >
                    <LogOut size={12} />
                    {authProfile.displayName}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void refreshCloud()}
                    className="m-btn"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 12px',
                      borderColor: '#2E2E33',
                      background: '#18181B',
                      color: '#5EEAD4',
                      fontSize: 12,
                    }}
                  >
                    <RefreshCw size={12} />
                    {syncing ? '...' : isEn ? 'Sync Cloud' : 'Sinkron'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAuth((v) => !v)}
                    className="m-btn"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 13px',
                      borderColor: '#14B8A6',
                      background: 'rgba(15,118,110,0.28)',
                      color: '#FFFFFF',
                      fontSize: 12,
                      fontWeight: 500,
                    }}
                  >
                    <LogIn size={12} />
                    {isEn ? 'Educator Sign In' : 'Masuk Pengajar'}
                  </button>
                </>
              )
            )}

            <button
              type="button"
              onClick={() => window.print()}
              disabled={dataset.length === 0}
              className="m-btn"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 13px',
                borderColor: '#2E2E33',
                background: '#18181B',
                color: '#E4E4E7',
                fontSize: 12.5,
                fontWeight: 500,
              }}
            >
              <Printer size={13} />
              {isEn ? 'Print / PDF' : 'Cetak / PDF'}
            </button>

            <button
              type="button"
              onClick={exportCsv}
              disabled={dataset.length === 0}
              className="m-btn"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 13px',
                borderColor: '#2E2E33',
                background: '#18181B',
                color: '#E4E4E7',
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
                padding: '8px 13px',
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

      <main style={{ maxWidth: 1240, margin: '0 auto', padding: '26px 28px 64px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Educator Auth Panel */}
        {showAuth && authProfile?.role !== 'educator' && (
          <div className="edu-no-print" style={{ ...darkCardStyle, padding: 20, borderColor: '#0F766E' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>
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
                      padding: '5px 11px',
                      borderRadius: 2,
                      border: `1px solid ${authMode === m ? '#14B8A6' : '#2E2E33'}`,
                      background: authMode === m ? '#0F766E' : '#18181B',
                      color: authMode === m ? '#FFF' : '#A1A1AA',
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    {m === 'login' ? (isEn ? 'Sign In' : 'Masuk') : isEn ? 'Register' : 'Daftar'}
                  </button>
                ))}
              </div>
            </div>
            <form onSubmit={handleEducatorAuth} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              {authMode === 'register' && (
                <input
                  type="text"
                  required
                  value={eduName}
                  onChange={(e) => setEduName(e.target.value)}
                  placeholder={isEn ? 'Lecturer / Educator Name' : 'Nama Dosen / Pengajar'}
                  style={{ ...darkInputStyle, minWidth: 190 }}
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                style={{ ...darkInputStyle, minWidth: 210 }}
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isEn ? 'Password' : 'Kata sandi'}
                style={{ ...darkInputStyle, minWidth: 170 }}
              />
              <button
                type="submit"
                className="m-btn"
                style={{ padding: '8px 16px', background: '#0F766E', borderColor: '#14B8A6', color: '#FFF', fontSize: 12.5, fontWeight: 500 }}
              >
                {authMode === 'login' ? (isEn ? 'Sign In' : 'Masuk') : isEn ? 'Create Educator Account' : 'Daftar Pengajar'}
              </button>
              {authMsg && <span style={{ fontSize: 12, color: '#F87171' }}>{authMsg}</span>}
              {authMode === 'register' && (
                <label
                  style={{
                    flexBasis: '100%',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    padding: '9px 11px',
                    borderRadius: 2,
                    border: '1px solid #27272A',
                    background: '#0E0E11',
                    fontSize: 11.5,
                    lineHeight: 1.5,
                    color: '#A1A1AA',
                    cursor: 'pointer',
                    marginTop: 2,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={eduPdpConsent}
                    onChange={(e) => setEduPdpConsent(e.target.checked)}
                    style={{ marginTop: 2, flexShrink: 0 }}
                  />
                  <span>
                    {isEn ? (
                      <>
                        <strong style={{ color: '#E4E4E7' }}>UU PDP No. 27/2022 Stewardship:</strong> I will use student simulation telemetry strictly for educational debriefing and keep Anonymize (UU PDP) enabled when presenting class data publicly.
                      </>
                    ) : (
                      <>
                        <strong style={{ color: '#E4E4E7' }}>Komitmen UU PDP No. 27/2022:</strong> Saya akan menggunakan data simulasi mahasiswa semata untuk evaluasi pembelajaran dan mengaktifkan Mode Anonim saat menampilkan data di kelas.
                      </>
                    )}
                  </span>
                </label>
              )}
            </form>
          </div>
        )}

        {/* Module 1: Class Code Management */}
        {authProfile?.role === 'educator' && (
          <div className="edu-no-print" style={{ ...darkCardStyle, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>
                {isEn ? 'Classroom Codes (Supabase Cloud)' : 'Manajemen Kode Kelas (Cloud Supabase)'}
              </div>
              <form onSubmit={handleCreateClass} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={newClassCode}
                  onChange={(e) => setNewClassCode(e.target.value.toUpperCase())}
                  placeholder="ITE-2026-A"
                  style={{ ...darkInputStyle, width: 120 }}
                />
                <input
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder={isEn ? 'Class Name (e.g. FinLit 101)' : 'Nama Kelas (mis. Literasi Keuangan A)'}
                  style={{ ...darkInputStyle, width: 220 }}
                />
                <button
                  type="submit"
                  className="m-btn"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 12px', background: '#0F766E', borderColor: '#14B8A6', color: '#FFF', fontSize: 12 }}
                >
                  <Plus size={12} />
                  {isEn ? 'Create Class' : 'Buat Kelas'}
                </button>
              </form>
            </div>
            {classMsg && <div style={{ fontSize: 12, color: '#2DD4BF' }}>{classMsg}</div>}
            {cloudError && <div style={{ fontSize: 12, color: '#FBBF24' }}>Cloud notice: {cloudError}</div>}
            {cloudClasses.length > 0 && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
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
                      gap: 7,
                      padding: '7px 11px',
                      borderRadius: 2,
                      border: '1px solid #2E2E33',
                      background: '#1C1C21',
                      color: '#F4F4F5',
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <strong>{c.code}</strong>
                    <span style={{ color: '#A1A1AA' }}>{c.name}</span>
                    <Copy size={11} color="#2DD4BF" />
                    {copiedCode === c.code && <span style={{ color: '#2DD4BF', fontSize: 11 }}>Copied!</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Header + Controls */}
        <div className="edu-no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontSize: 21, fontWeight: 600, letterSpacing: '-0.02em', color: '#FAFAFA' }}>
            {isEn ? 'Cohort Overview & Behavioral Analytics' : 'Ringkasan Kelas & Analitik Perilaku'}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setAnonymize((v) => !v)}
              style={{
                ...darkCardStyle,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                fontSize: 12,
                fontWeight: 500,
                padding: '8px 12px',
                cursor: 'pointer',
                borderColor: anonymize ? '#14B8A6' : '#27272A',
                color: anonymize ? '#5EEAD4' : '#E4E4E7',
              }}
            >
              {anonymize ? <EyeOff size={13} /> : <Eye size={13} />}
              {isEn ? 'Anonymize (UU PDP)' : 'Mode Anonim (UU PDP)'}
            </button>

            <label
              style={{
                ...darkCardStyle,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12,
                fontWeight: 500,
                padding: '8px 12px',
                cursor: 'pointer',
                color: '#E4E4E7',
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
                  gap: 6,
                  padding: '8px 12px',
                  borderColor: 'rgba(239, 68, 68, 0.35)',
                  background: 'rgba(239, 68, 68, 0.12)',
                  color: '#FCA5A5',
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
        <div className="edu-no-print" style={{ ...darkCardStyle, padding: '13px 18px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', fontSize: 12.5 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#A1A1AA', fontWeight: 600 }}>
            <Filter size={13} />
            {isEn ? 'Filters:' : 'Filter:'}
          </span>

          <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} style={darkInputStyle}>
            <option value="all">{isEn ? 'All Classes' : 'Semua Kelas'}</option>
            {availableClasses.map((code) => (
              <option key={code} value={code}>{code}</option>
            ))}
          </select>

          <select value={filterTier} onChange={(e) => setFilterTier(e.target.value)} style={darkInputStyle}>
            <option value="all">{isEn ? 'All Economic Tiers' : 'Semua Tier Ekonomi'}</option>
            <option value="beasiswa">{isEn ? 'Tight (Scholarship)' : 'Ketat (Beasiswa)'}</option>
            <option value="anak-kost">{isEn ? 'Standard (Dorm)' : 'Standar (Anak Kost)'}</option>
            <option value="part-timer">{isEn ? 'Comfortable' : 'Mapan'}</option>
          </select>

          <select value={filterMajor} onChange={(e) => setFilterMajor(e.target.value)} style={darkInputStyle}>
            <option value="all">{isEn ? 'All Majors' : 'Semua Jurusan'}</option>
            {MAJOR_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>
                {(isEn ? m.labelEn : m.label).split(' / ')[0]}
              </option>
            ))}
          </select>

          <select value={filterLiving} onChange={(e) => setFilterLiving(e.target.value)} style={darkInputStyle}>
            <option value="all">{isEn ? 'Kos & Parents' : 'Kos & Rumah Ortu'}</option>
            <option value="kost">Kos</option>
            <option value="ortu">{isEn ? 'With Parents' : 'Rumah Ortu'}</option>
          </select>

          <select value={filterRun} onChange={(e) => setFilterRun(e.target.value as 'all' | '1' | '2+')} style={darkInputStyle}>
            <option value="all">{isEn ? 'All Runs' : 'Semua Run'}</option>
            <option value="1">Run #1 (Pre-Test)</option>
            <option value="2+">Run #2+ (Post-Test)</option>
          </select>
        </div>

        {/* 5 KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
          <div className="edu-print-card" style={{ ...darkCardStyle, padding: 19 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#A1A1AA', fontSize: 12.5, fontWeight: 500 }}>
              {isEn ? 'Total Sessions' : 'Total Sesi'}
              <Users size={15} color="#2DD4BF" />
            </div>
            <div className="tabular-nums" style={{ fontSize: 27, fontWeight: 700, marginTop: 8, color: '#FAFAFA' }}>
              {metrics.total}
            </div>
            <div style={{ fontSize: 12, color: '#71717A', marginTop: 6 }}>
              {cloudRuns.length} cloud · {runs.length} local · {activeSessions.length} {isEn ? 'live' : 'berjalan'}
            </div>
          </div>

          <div className="edu-print-card" style={{ ...darkCardStyle, padding: 19 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#A1A1AA', fontSize: 12.5, fontWeight: 500 }}>
              Safe-Choice Rate
              <ShieldCheck size={15} color="#2DD4BF" />
            </div>
            <div className="tabular-nums" style={{ fontSize: 27, fontWeight: 700, marginTop: 8, color: '#2DD4BF' }}>
              {metrics.safeRate}%
            </div>
            <div style={{ fontSize: 12, color: '#71717A', marginTop: 6 }}>
              {isEn ? `External Incidents: ${metrics.hardshipRate}%` : `Insiden Eksternal: ${metrics.hardshipRate}%`}
            </div>
          </div>

          <div className="edu-print-card" style={{ ...darkCardStyle, padding: 19 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#A1A1AA', fontSize: 12.5, fontWeight: 500 }}>
              {isEn ? 'Decision Quality' : 'Kualitas Keputusan'}
              <Sparkles size={15} color="#38BDF8" />
            </div>
            <div className="tabular-nums" style={{ fontSize: 27, fontWeight: 700, marginTop: 8, color: '#38BDF8' }}>
              {metrics.avgDecisionQuality}
              <span style={{ fontSize: 13.5, color: '#71717A', fontWeight: 500 }}>/100</span>
            </div>
            <div style={{ fontSize: 12, color: '#7DD3FC', fontWeight: 500, marginTop: 6 }}>
              Run #1: {metrics.attempt1DQ} → Run #2+: {metrics.attempt2PlusDQ}
            </div>
          </div>

          <div className="edu-print-card" style={{ ...darkCardStyle, padding: 19 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#A1A1AA', fontSize: 12.5, fontWeight: 500 }}>
              {isEn ? 'Resilience Score' : 'Skor Ketahanan'}
              <TrendingUp size={15} color="#818CF8" />
            </div>
            <div className="tabular-nums" style={{ fontSize: 27, fontWeight: 700, marginTop: 8, color: '#FAFAFA' }}>
              {metrics.avgScore}
              <span style={{ fontSize: 13.5, color: '#71717A', fontWeight: 500 }}>/100</span>
            </div>
            <div style={{ fontSize: 12, color: '#A5B4FC', fontWeight: 500, marginTop: 6 }}>
              Run #1: {metrics.attempt1Avg} → Run #2+: {metrics.attempt2PlusAvg}
            </div>
          </div>

          <div className="edu-print-card" style={{ ...darkCardStyle, padding: 19 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#A1A1AA', fontSize: 12.5, fontWeight: 500 }}>
              {isEn ? 'Decision Time' : 'Waktu Keputusan'}
              <Clock size={15} color="#FBBF24" />
            </div>
            <div className="tabular-nums" style={{ fontSize: 27, fontWeight: 700, marginTop: 8, color: '#FAFAFA' }}>
              {metrics.avgDecisionSec}s
            </div>
            <div style={{ fontSize: 12, color: '#71717A', marginTop: 6 }}>
              {isEn ? 'Avg deliberation / turn' : 'Rata-rata berpikir / giliran'}
            </div>
          </div>
        </div>

        {/* Module 2: Track 3 Social Equity Matrix + Budgeted vs Unbudgeted Comparison + Ending Distribution */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 16 }}>
          <div className="edu-print-card" style={{ ...darkCardStyle, padding: 20 }}>
            <h2 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 600, color: '#FAFAFA' }}>
              {isEn ? 'Track 3 Social Equity: Economic Tier Matrix' : 'Track 3 Social Equity: Perbandingan Tier Ekonomi'}
            </h2>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ color: '#A1A1AA', textAlign: 'left', borderBottom: '1px solid #27272A' }}>
                  <th style={{ padding: '8px 6px', fontWeight: 500 }}>Tier</th>
                  <th style={{ padding: '8px 6px', fontWeight: 500 }}>N</th>
                  <th style={{ padding: '8px 6px', fontWeight: 500 }}>{isEn ? 'Dec. Quality' : 'Kualitas Kep.'}</th>
                  <th style={{ padding: '8px 6px', fontWeight: 500 }}>{isEn ? 'Avg Cash' : 'Rata² Saldo'}</th>
                  <th style={{ padding: '8px 6px', fontWeight: 500, textAlign: 'right' }}>{isEn ? 'Debt %' : 'Utang %'}</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(metrics.byTier).map(([key, row]) => {
                  const lbl = TIER_LABEL[key]
                  const avgDQ = row.n ? Math.round(row.dq / row.n) : 0
                  const avgCash = row.n ? Math.round(row.cash / row.n) : 0
                  const debtPct = row.n ? Math.round((row.debtRuns / row.n) * 100) : 0
                  return (
                    <tr key={key} style={{ borderBottom: '1px solid #1F1F24' }}>
                      <td style={{ padding: '11px 6px', fontWeight: 500, color: '#E4E4E7' }}>{isEn ? lbl.en : lbl.id}</td>
                      <td className="tabular-nums" style={{ padding: '11px 6px', color: '#D4D4D8' }}>{row.n}</td>
                      <td className="tabular-nums" style={{ padding: '11px 6px', color: '#38BDF8', fontWeight: 600 }}>{row.n ? `${avgDQ}/100` : '—'}</td>
                      <td className="tabular-nums" style={{ padding: '11px 6px', color: '#E4E4E7' }}>{row.n ? formatIDR(avgCash) : '—'}</td>
                      <td className="tabular-nums" style={{ padding: '11px 6px', textAlign: 'right', color: debtPct > 40 ? '#F87171' : '#34D399', fontWeight: 600 }}>
                        {row.n ? `${debtPct}%` : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="edu-print-card" style={{ ...darkCardStyle, padding: 20 }}>
            <h2 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 600, color: '#FAFAFA' }}>
              {isEn ? 'Ending & SLIK OJK Distribution' : 'Distribusi Ending & SLIK OJK Kelas'}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(Object.keys(ENDING_LABEL) as EndingType[]).map((k) => {
                const count = metrics.endingCounts[k]
                const pct = metrics.total ? Math.round((count / metrics.total) * 100) : 0
                return (
                  <div key={k}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4, color: '#D4D4D8' }}>
                      <span>{isEn ? ENDING_LABEL[k].en : ENDING_LABEL[k].id}</span>
                      <span className="tabular-nums" style={{ fontWeight: 600, color: '#FAFAFA' }}>{count} ({pct}%)</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 2, background: '#232329', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: ENDING_LABEL[k].color }} />
                    </div>
                  </div>
                )
              })}
            </div>
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #27272A', display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#A1A1AA' }}>
              <span>SLIK OJK: <strong style={{ color: '#34D399' }}>Kol 1 ({metrics.slikCounts.kol1})</strong></span>
              <span><strong style={{ color: '#FBBF24' }}>Kol 2 ({metrics.slikCounts.kol2})</strong></span>
              <span><strong style={{ color: '#F87171' }}>Kol 3–5 ({metrics.slikCounts.kol35})</strong></span>
            </div>
          </div>
        </div>

        {/* Budgeted (3-Bucket) vs Unbudgeted (Single Balance) Comparison */}
        {(() => {
          const b = metrics.byBudgetMode.budgeted
          const u = metrics.byBudgetMode.unbudgeted
          const calc = (g: typeof b) => ({
            n: g.n,
            avgDQ: g.n ? Math.round(g.dq / g.n) : 0,
            avgScore: g.n ? Math.round(g.score / g.n) : 0,
            avgCash: g.n ? Math.round(g.cash / g.n) : 0,
            avgStress: g.n ? Math.round(g.stress / g.n) : 0,
            debtPct: g.n ? Math.round((g.debtRuns / g.n) * 100) : 0,
            safePct: g.n ? Math.round((g.safeRuns / g.n) * 100) : 0,
          })
          const bStat = calc(b)
          const uStat = calc(u)
          const dqDiff = bStat.n > 0 && uStat.n > 0 ? bStat.avgDQ - uStat.avgDQ : null
          const debtDiff = bStat.n > 0 && uStat.n > 0 ? uStat.debtPct - bStat.debtPct : null

          return (
            <div className="edu-print-card" style={{ ...darkCardStyle, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 7, color: '#FAFAFA' }}>
                  <PieChart size={15} color="#2DD4BF" />
                  {isEn ? 'Budgeted (3-Bucket) vs. Unbudgeted (Single Balance)' : 'Perbandingan Mode Pos Anggaran vs. Saldo Gabungan'}
                </h2>
                {dqDiff !== null && debtDiff !== null && (
                  <span style={{ fontSize: 12, color: '#5EEAD4', fontWeight: 500 }}>
                    {isEn
                      ? `3-Bucket advantage: ${dqDiff >= 0 ? '+' : ''}${dqDiff} pts Decision Quality · ${debtDiff >= 0 ? `-${debtDiff}%` : `+${Math.abs(debtDiff)}%`} debt rate`
                      : `Selisih Pos Anggaran: ${dqDiff >= 0 ? '+' : ''}${dqDiff} poin Kualitas Kep. · ${debtDiff >= 0 ? `-${debtDiff}%` : `+${Math.abs(debtDiff)}%`} tingkat utang`}
                  </span>
                )}
              </div>

              <div className="edu-print-table-wrap" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ color: '#A1A1AA', textAlign: 'left', borderBottom: '1px solid #27272A' }}>
                      <th style={{ padding: '8px 8px', fontWeight: 500 }}>{isEn ? 'Budgeting Strategy' : 'Strategi Anggaran'}</th>
                      <th style={{ padding: '8px 8px', fontWeight: 500 }}>N</th>
                      <th style={{ padding: '8px 8px', fontWeight: 500 }}>{isEn ? 'Safe-Choice %' : 'Bebas Pinjol/Judol'}</th>
                      <th style={{ padding: '8px 8px', fontWeight: 500 }}>{isEn ? 'Dec. Quality' : 'Kualitas Kep.'}</th>
                      <th style={{ padding: '8px 8px', fontWeight: 500 }}>{isEn ? 'Avg Score' : 'Rata² Skor'}</th>
                      <th style={{ padding: '8px 8px', fontWeight: 500 }}>{isEn ? 'Avg Stress' : 'Rata² Stres'}</th>
                      <th style={{ padding: '8px 8px', fontWeight: 500 }}>{isEn ? 'Avg Final Cash' : 'Rata² Saldo Akhir'}</th>
                      <th style={{ padding: '8px 8px', fontWeight: 500, textAlign: 'right' }}>{isEn ? 'Debt Rate %' : 'Tingkat Utang'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      {
                        key: 'budgeted',
                        label: isEn ? '3-Bucket Budgeted (Needs / Wants / Emergency)' : 'Pakai 3 Pos Anggaran (Wajib / Gaya Hidup / Darurat)',
                        accent: '#2DD4BF',
                        stat: bStat,
                      },
                      {
                        key: 'unbudgeted',
                        label: isEn ? 'Unbudgeted (Skipped into Single Balance)' : 'Tanpa Pos (Digabung Satu Saldo)',
                        accent: '#FBBF24',
                        stat: uStat,
                      },
                    ].map((row) => (
                      <tr key={row.key} style={{ borderBottom: '1px solid #1F1F24' }}>
                        <td style={{ padding: '11px 8px', fontWeight: 500, color: '#E4E4E7' }}>
                          <span style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 2, background: row.accent, marginRight: 8 }} />
                          {row.label}
                        </td>
                        <td className="tabular-nums" style={{ padding: '11px 8px', color: '#D4D4D8' }}>{row.stat.n}</td>
                        <td className="tabular-nums" style={{ padding: '11px 8px', color: '#2DD4BF', fontWeight: 600 }}>{row.stat.n ? `${row.stat.safePct}%` : '—'}</td>
                        <td className="tabular-nums" style={{ padding: '11px 8px', color: '#38BDF8', fontWeight: 600 }}>{row.stat.n ? `${row.stat.avgDQ}/100` : '—'}</td>
                        <td className="tabular-nums" style={{ padding: '11px 8px', color: '#FAFAFA', fontWeight: 600 }}>{row.stat.n ? `${row.stat.avgScore}/100` : '—'}</td>
                        <td className="tabular-nums" style={{ padding: '11px 8px', color: row.stat.avgStress >= 65 ? '#FBBF24' : '#D4D4D8' }}>{row.stat.n ? `${row.stat.avgStress}%` : '—'}</td>
                        <td className="tabular-nums" style={{ padding: '11px 8px', color: '#E4E4E7' }}>{row.stat.n ? formatIDR(row.stat.avgCash) : '—'}</td>
                        <td className="tabular-nums" style={{ padding: '11px 8px', textAlign: 'right', color: row.stat.debtPct > 40 ? '#F87171' : '#34D399', fontWeight: 600 }}>
                          {row.stat.n ? `${row.stat.debtPct}%` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        })()}

        {/* Module 3: Behavioral Triggers + Archetypes + Judol/Scam Funnel */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          <div className="edu-print-card" style={{ ...darkCardStyle, padding: 20 }}>
            <h2 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 600, color: '#FAFAFA' }}>
              {isEn ? 'Detected Behavioral Triggers' : 'Pola Kerentanan Dominan Kelas'}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              {VULN_KEYS.map((key) => {
                const count = metrics.vulnCounts[key]
                const pct = metrics.total > 0 ? Math.round((count / metrics.total) * 100) : 0
                return (
                  <div key={key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4, color: '#D4D4D8' }}>
                      <span>{isEn ? VULNERABILITY_LABELS[key].en : VULNERABILITY_LABELS[key].id}</span>
                      <span className="tabular-nums" style={{ fontWeight: 600, color: '#FAFAFA' }}>{count} ({pct}%)</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 2, background: '#232329', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: '#818CF8' }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="edu-print-card" style={{ ...darkCardStyle, padding: 20 }}>
            <h2 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 600, color: '#FAFAFA' }}>
              {isEn ? 'Financial Archetypes & Cashflow Split' : 'Arketipe Finansial & Struktur Arus Kas'}
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 14 }}>
              {(Object.keys(ARCHETYPE_LABEL) as FinancialArchetypeId[]).map((id) => {
                const n = metrics.archetypeCounts[id] ?? 0
                if (n === 0) return null
                return (
                  <span
                    key={id}
                    style={{
                      display: 'inline-block',
                      whiteSpace: 'nowrap',
                      fontSize: 11.5,
                      padding: '4px 8px',
                      borderRadius: 2,
                      border: '1px solid #2E2E33',
                      background: '#1C1C21',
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 12.5 }}>
                {[
                  { label: isEn ? 'Emergencies' : 'Darurat', val: metrics.cashTotals.emergency, color: '#F87171' },
                  { label: isEn ? 'Daily Food' : 'Makan & Harian', val: metrics.cashTotals.daily_food, color: '#38BDF8' },
                  { label: isEn ? 'Hobby & Fun' : 'Hiburan & Hobi', val: metrics.cashTotals.hobby_fun, color: '#FBBF24' },
                  { label: isEn ? 'Social & Family' : 'Relasi & Keluarga', val: metrics.cashTotals.social_family, color: '#2DD4BF' },
                  { label: isEn ? 'Debt & Scam Loss' : 'Utang & Scam', val: metrics.cashTotals.debt_fees, color: '#C084FC' },
                ].map((c) => {
                  const pct = Math.round((c.val / totalCashTracked) * 100)
                  return (
                    <div key={c.label}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3, color: '#D4D4D8' }}>
                        <span>{c.label}</span>
                        <span className="tabular-nums" style={{ fontWeight: 600, color: '#FAFAFA' }}>{pct}%</span>
                      </div>
                      <div style={{ height: 6, borderRadius: 2, background: '#232329', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: c.color }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div style={{ fontSize: 12.5, color: '#71717A' }}>
                {isEn ? 'Complete runs to aggregate class cashflow.' : 'Selesaikan run untuk melihat agregat arus kas.'}
              </div>
            )}
          </div>

          <div className="edu-print-card" style={{ ...darkCardStyle, padding: 20 }}>
            <h2 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 600, color: '#FAFAFA' }}>
              {isEn ? 'Gambling & Scam Exposure Funnel' : 'Corong Paparan Judol & Scam'}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
              {[
                { label: isEn ? 'Zero Gambling Exposure' : 'Bebas Paparan Judol', val: metrics.judolFunnel.none, color: '#2DD4BF' },
                { label: isEn ? 'Witnessed Only (Peer Group)' : 'Hanya Menyaksikan (Tongkrongan)', val: metrics.judolFunnel.witnessed, color: '#38BDF8' },
                { label: isEn ? 'Tried on Friend’s Phone (Rp0)' : 'Coba di HP Kating (Rp0)', val: metrics.judolFunnel.other_phone, color: '#FBBF24' },
                { label: isEn ? 'Bet Own Money' : 'Deposit Uang Sendiri', val: metrics.judolFunnel.own_money, color: '#F87171' },
                { label: isEn ? 'Stopped After Involvement' : 'Berhasil Berhenti Setelah Coba', val: metrics.judolFunnel.stopped, color: '#A78BFA' },
              ].map((step) => {
                const pct = metrics.total ? Math.round((step.val / metrics.total) * 100) : 0
                return (
                  <div key={step.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3, color: '#D4D4D8' }}>
                      <span>{step.label}</span>
                      <span className="tabular-nums" style={{ fontWeight: 600, color: '#FAFAFA' }}>{step.val} ({pct}%)</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 2, background: '#232329', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: step.color }} />
                    </div>
                  </div>
                )
              })}
            </div>
            <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #27272A', fontSize: 12.5, color: '#FBBF24' }}>
              {isEn ? `Fell for Scam / Money Mule: ${metrics.scamRate}%` : `Terjebak Scam / Rekening Transit: ${metrics.scamRate}%`}
            </div>
          </div>
        </div>

        {/* Module 4 & 5: Most-Failed Scenarios + In-Progress / At-Risk Watchlist */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 16 }}>
          <div className="edu-print-card" style={{ ...darkCardStyle, padding: 20 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 14.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 7, color: '#FAFAFA' }}>
              <AlertTriangle size={15} color="#FBBF24" />
              {isEn ? 'Top Class Blind Spots (Most-Failed Scenarios)' : 'Skenario Paling Sering Menjebak di Kelas'}
            </h2>
            {metrics.blindSpots.length === 0 ? (
              <div style={{ fontSize: 12.5, color: '#71717A' }}>
                {isEn ? 'No high-risk scenario slips recorded in this filtered cohort.' : 'Belum ada skenario berisiko tinggi yang terpeleset pada filter ini.'}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {metrics.blindSpots.map((b, idx) => (
                  <div
                    key={b.title}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      padding: '10px 12px',
                      borderRadius: 2,
                      background: '#1C1C21',
                      border: '1px solid #2A2A30',
                      fontSize: 12.5,
                      color: '#E4E4E7',
                    }}
                  >
                    <span>
                      <strong style={{ color: '#A1A1AA', marginRight: 6 }}>#{idx + 1}</strong>
                      {b.title}
                    </span>
                    <span className="tabular-nums" style={{ fontWeight: 600, color: '#F87171', flexShrink: 0, whiteSpace: 'nowrap' }}>
                      {b.count}× ({b.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="edu-print-card" style={{ ...darkCardStyle, padding: 20 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 14.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 7, color: '#FAFAFA' }}>
              <Activity size={15} color="#2DD4BF" />
              {isEn ? 'In-Progress Sessions & At-Risk Watchlist' : 'Sesi Sedang Berjalan & Pantauan Risiko Tinggi'}
            </h2>
            {activeSessions.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#2DD4BF', marginBottom: 7 }}>
                  {isEn ? `Currently Playing (${activeSessions.length})` : `Sedang Bermain (${activeSessions.length})`}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {activeSessions.slice(0, 4).map((s, idx) => (
                    <div key={s.userId} style={{ fontSize: 12.5, display: 'flex', justifyContent: 'space-between', padding: '8px 11px', background: 'rgba(20, 184, 166, 0.1)', border: '1px solid rgba(20, 184, 166, 0.25)', borderRadius: 2, color: '#E4E4E7' }}>
                      <span>{anonymize ? (isEn ? `Active Student #${idx + 1}` : `Mhs Aktif #${idx + 1}`) : s.playerName} {s.classCode ? `(${s.classCode})` : ''}</span>
                      <span className="tabular-nums" style={{ color: '#5EEAD4', fontWeight: 500, whiteSpace: 'nowrap' }}>
                        {isEn ? `Mo ${s.month} · Day ${s.day} · Stress ${s.stress}%` : `Bln ${s.month} · Tgl ${s.day} · Stres ${s.stress}%`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div style={{ fontSize: 12, fontWeight: 600, color: '#F87171', marginBottom: 7 }}>
              {isEn ? `At-Risk Completed Runs (${metrics.atRiskRuns.length})` : `Perlu Diskusi Reflektif (${metrics.atRiskRuns.length})`}
            </div>
            {metrics.atRiskRuns.length === 0 ? (
              <div style={{ fontSize: 12.5, color: '#71717A' }}>
                {isEn ? 'No high-risk runs detected in this view.' : 'Tidak ada run berisiko tinggi pada filter ini.'}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {metrics.atRiskRuns.slice(0, 4).map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => jumpToRunRow(r.id)}
                    style={{
                      textAlign: 'left',
                      fontSize: 12.5,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      padding: '9px 11px',
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '1px solid rgba(239, 68, 68, 0.28)',
                      borderRadius: 2,
                      color: '#F4F4F5',
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ fontWeight: 500 }}>{displayStudentName(r, i)}</span>
                    <span style={{ color: '#FCA5A5', whiteSpace: 'nowrap' }}>
                      {isEn ? ENDING_LABEL[r.ending].en : ENDING_LABEL[r.ending].id} · Stres {r.finalStress}%
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Module 6: Student Session Log with Separate Major & Living + Search & Sort + Inline Accordion */}
        <div className="edu-print-card" style={{ ...darkCardStyle, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #27272A', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#FAFAFA' }}>
                {isEn ? 'Student Session Log' : 'Log Sesi Mahasiswa'}
              </h2>
              <span style={{ fontSize: 12.5, color: '#A1A1AA' }}>
                {tableRows.length}{searchQuery.trim() ? ` / ${dataset.length}` : ''} {isEn ? 'sessions' : 'sesi'}
              </span>
            </div>

            <div className="edu-no-print" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Search size={13} color="#71717A" style={{ position: 'absolute', left: 10, pointerEvents: 'none' }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isEn ? 'Search student, major, class, outcome...' : 'Cari nama, jurusan, kelas, hasil...'}
                  style={{ ...darkInputStyle, paddingLeft: 30, paddingRight: searchQuery ? 28 : 10, width: 250 }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    style={{
                      position: 'absolute',
                      right: 6,
                      background: 'transparent',
                      border: 'none',
                      color: '#A1A1AA',
                      cursor: 'pointer',
                      padding: 2,
                      display: 'inline-flex',
                    }}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
              {sortBy !== 'date' && (
                <button
                  type="button"
                  onClick={() => {
                    setSortBy('date')
                    setSortDir('desc')
                  }}
                  style={{
                    padding: '7px 10px',
                    borderRadius: 2,
                    border: '1px solid #2E2E33',
                    background: '#18181B',
                    color: '#A1A1AA',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  {isEn ? 'Reset Sort' : 'Urut Terbaru'}
                </button>
              )}
            </div>
          </div>

          <div className="edu-print-table-wrap" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#111114', textAlign: 'left', color: '#A1A1AA', borderBottom: '1px solid #27272A' }}>
                  <th onClick={() => toggleSort('student')} style={{ padding: '13px 16px 13px 20px', fontWeight: 500, cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      {isEn ? 'Student' : 'Mahasiswa'}
                      {renderSortIcon('student')}
                    </span>
                  </th>
                  <th style={{ padding: '13px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>{isEn ? 'Major' : 'Jurusan'}</th>
                  <th style={{ padding: '13px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>{isEn ? 'Living' : 'Tinggal'}</th>
                  <th onClick={() => toggleSort('run')} style={{ padding: '13px 12px', fontWeight: 500, cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      Run
                      {renderSortIcon('run')}
                    </span>
                  </th>
                  <th style={{ padding: '13px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>{isEn ? 'Trigger Pattern' : 'Kerentanan'}</th>
                  <th style={{ padding: '13px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>{isEn ? 'Outcome' : 'Hasil'}</th>
                  <th style={{ padding: '13px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>SLIK</th>
                  <th onClick={() => toggleSort('debt')} style={{ padding: '13px 12px', fontWeight: 500, cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      {isEn ? 'Final Debt' : 'Utang Akhir'}
                      {renderSortIcon('debt')}
                    </span>
                  </th>
                  <th onClick={() => toggleSort('stress')} style={{ padding: '13px 12px', fontWeight: 500, cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      {isEn ? 'Stress' : 'Stres'}
                      {renderSortIcon('stress')}
                    </span>
                  </th>
                  <th onClick={() => toggleSort('dq')} style={{ padding: '13px 12px', fontWeight: 500, cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      {isEn ? 'Dec. Quality' : 'Kualitas Kep.'}
                      {renderSortIcon('dq')}
                    </span>
                  </th>
                  <th onClick={() => toggleSort('score')} style={{ padding: '13px 20px 13px 12px', fontWeight: 500, textAlign: 'right', cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: 5 }}>
                      {t.score}
                      {renderSortIcon('score')}
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {tableRows.length === 0 ? (
                  <tr>
                    <td colSpan={11} style={{ padding: '24px 20px', textAlign: 'center', color: '#71717A', fontSize: 13 }}>
                      {isEn ? 'No student sessions match your search or filter.' : 'Tidak ada sesi mahasiswa yang cocok dengan pencarian atau filter ini.'}
                    </td>
                  </tr>
                ) : tableRows.map(({ row, name }) => {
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
                  const isExpanded = expandedRunId === row.id

                  return (
                    <Fragment key={row.id}>
                      <tr
                        id={`edu-row-${row.id}`}
                        onClick={() => setExpandedRunId(isExpanded ? null : row.id)}
                        style={{
                          borderTop: '1px solid #222227',
                          background: isExpanded ? '#1A1A20' : 'transparent',
                          cursor: 'pointer',
                          transition: 'background 0.12s ease',
                        }}
                      >
                        <td style={{ padding: '13px 16px 13px 20px', fontWeight: 500, color: '#FAFAFA', whiteSpace: 'nowrap' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                            <span className="edu-no-print" style={{ display: 'inline-flex' }}>
                              {isExpanded ? <ChevronDown size={14} color="#2DD4BF" /> : <ChevronRight size={14} color="#71717A" />}
                            </span>
                            <span>{name}</span>
                            {row.classCode && (
                              <span style={{ display: 'inline-block', whiteSpace: 'nowrap', fontSize: 10.5, padding: '2px 6px', borderRadius: 2, background: 'rgba(16,185,129,0.14)', color: '#34D399' }}>
                                {row.classCode}
                              </span>
                            )}
                            {row.isDemoSeed && (
                              <span style={{ display: 'inline-block', whiteSpace: 'nowrap', fontSize: 10.5, padding: '2px 6px', borderRadius: 2, background: '#232329', color: '#A1A1AA' }}>
                                Demo
                              </span>
                            )}
                          </span>
                        </td>
                        <td style={{ padding: '13px 12px', color: '#D4D4D8', whiteSpace: 'nowrap' }}>{majorLabel}</td>
                        <td style={{ padding: '13px 12px', color: '#A1A1AA', whiteSpace: 'nowrap' }}>{livingLabel}</td>
                        <td className="tabular-nums" style={{ padding: '13px 12px', color: '#D4D4D8', whiteSpace: 'nowrap' }}>#{row.attemptNumber}</td>
                        <td style={{ padding: '13px 12px', color: row.dominantVulnerability && row.dominantVulnerability !== 'none' ? '#A5B4FC' : '#71717A', fontWeight: 500, whiteSpace: 'nowrap' }}>
                          {vulnText}
                        </td>
                        <td style={{ padding: '13px 12px', whiteSpace: 'nowrap' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              whiteSpace: 'nowrap',
                              fontSize: 11.5,
                              fontWeight: 500,
                              padding: '4px 9px',
                              borderRadius: 3,
                              background: badge.bg,
                              border: `1px solid ${badge.border}`,
                              color: badge.color,
                              lineHeight: 1.25,
                            }}
                          >
                            {isEn ? badge.en : badge.id}
                          </span>
                        </td>
                        <td style={{ padding: '13px 12px', fontSize: 12.5, fontWeight: 500, color: '#E4E4E7', whiteSpace: 'nowrap' }}>
                          {row.slikCode ?? 'Kol 1'}
                        </td>
                        <td className="tabular-nums" style={{ padding: '13px 12px', fontWeight: 500, color: row.finalDebt > 0 ? '#F87171' : '#34D399', whiteSpace: 'nowrap' }}>
                          {formatIDR(row.finalDebt)}
                        </td>
                        <td className="tabular-nums" style={{ padding: '13px 12px', fontWeight: 500, color: row.finalStress >= 75 ? '#F87171' : row.finalStress >= 50 ? '#FBBF24' : '#D4D4D8', whiteSpace: 'nowrap' }}>
                          {row.finalStress}%
                        </td>
                        <td className="tabular-nums" style={{ padding: '13px 12px', fontWeight: 600, color: '#38BDF8', whiteSpace: 'nowrap' }}>
                          {row.decisionQualityScore ?? row.resilienceScore}/100
                        </td>
                        <td className="tabular-nums" style={{ padding: '13px 20px 13px 12px', textAlign: 'right', fontWeight: 600, color: '#FAFAFA', whiteSpace: 'nowrap' }}>
                          {row.resilienceScore}/100
                        </td>
                      </tr>

                      {/* Inline Accordion Details Row */}
                      {isExpanded && (
                        <tr style={{ background: '#101014', borderTop: '1px solid #23232A' }}>
                          <td colSpan={11} style={{ padding: '18px 24px 20px 42px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 14 }}>
                              <div style={{ padding: 14, background: '#16161B', border: '1px solid #27272A', borderRadius: 2 }}>
                                <div style={{ fontSize: 11.5, color: '#A1A1AA', marginBottom: 4 }}>{isEn ? 'Profile & Tier' : 'Profil & Tier'}</div>
                                <div style={{ fontSize: 13.5, fontWeight: 600, color: '#FAFAFA' }}>
                                  {TIER_LABEL[row.personaId]?.[isEn ? 'en' : 'id'] ?? row.personaId}
                                </div>
                                <div style={{ fontSize: 12, color: '#A1A1AA', marginTop: 4 }}>
                                  {row.archetype ? (isEn ? ARCHETYPE_LABEL[row.archetype].en : ARCHETYPE_LABEL[row.archetype].id) : '—'} · {row.unbudgetedMode ? (isEn ? 'Single Balance' : 'Tanpa Pos') : (isEn ? 'Budgeted' : 'Pakai Pos')}
                                </div>
                              </div>

                              <div style={{ padding: 14, background: '#16161B', border: '1px solid #27272A', borderRadius: 2 }}>
                                <div style={{ fontSize: 11.5, color: '#A1A1AA', marginBottom: 4 }}>{isEn ? 'Final Financial Position' : 'Posisi Keuangan Akhir'}</div>
                                <div className="tabular-nums" style={{ fontSize: 14, fontWeight: 700, color: '#2DD4BF' }}>
                                  {formatIDR(row.finalBalance + row.finalSavings)}
                                </div>
                                <div style={{ fontSize: 12, color: row.finalDebt > 0 ? '#F87171' : '#A1A1AA', marginTop: 4 }}>
                                  {isEn ? 'Debt:' : 'Utang:'} {formatIDR(row.finalDebt)} · {isEn ? 'External Incidents:' : 'Insiden Eksternal:'} {row.externalHardship ?? 0}
                                </div>
                              </div>

                              <div style={{ padding: 14, background: '#16161B', border: '1px solid #27272A', borderRadius: 2 }}>
                                <div style={{ fontSize: 11.5, color: '#A1A1AA', marginBottom: 4 }}>{isEn ? 'Life Pillars' : '3 Pilar Kehidupan'}</div>
                                <div style={{ fontSize: 12.5, color: '#E4E4E7', display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                                  <span>SLIK: <strong>{row.slikCode ?? 'Kol 1'}</strong></span>
                                  <span>{isEn ? 'Academic' : 'Akademik'}: <strong>{row.academicGrade ?? 'A-'}</strong></span>
                                  <span>{isEn ? 'Social' : 'Relasi'}: <strong>{row.socialStatus ?? 'Hangat'}</strong></span>
                                  <span>{isEn ? 'Stress' : 'Stres'}: <strong>{row.finalStress}%</strong></span>
                                </div>
                              </div>
                            </div>

                            {row.keyDecisions && row.keyDecisions.length > 0 ? (
                              <div>
                                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#D4D4D8', marginBottom: 8 }}>
                                  {isEn ? 'Highest-Impact Decisions' : 'Keputusan Paling Berdampak'}
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
                                  {row.keyDecisions.map((d, i) => (
                                    <div key={i} style={{ padding: '10px 12px', borderRadius: 2, background: '#16161B', border: '1px solid #27272A', fontSize: 12 }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontWeight: 500, color: '#FAFAFA' }}>
                                        <span>{isEn ? `Mo ${d.month} Day ${d.day}` : `Bln ${d.month} Tgl ${d.day}`} · {d.title}</span>
                                        <span className="tabular-nums" style={{ color: d.balanceDelta < 0 ? '#F87171' : '#34D399', whiteSpace: 'nowrap' }}>
                                          {d.balanceDelta !== 0 ? `${d.balanceDelta > 0 ? '+' : ''}${formatIDR(d.balanceDelta)}` : d.debtDelta > 0 ? `${isEn ? 'Debt' : 'Utang'} +${formatIDR(d.debtDelta)}` : 'Rp0'}
                                        </span>
                                      </div>
                                      <div style={{ color: '#A1A1AA', marginTop: 4 }}>{d.choiceLabel}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <div style={{ fontSize: 12, color: '#71717A' }}>
                                {isEn
                                  ? 'Detailed per-turn decision highlights appear automatically for newly completed live runs.'
                                  : 'Rincian keputusan paling berdampak muncul otomatis untuk sesi live yang baru diselesaikan.'}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Plug-and-Play Teacher Guide & Auto-Tailored Classroom Discussion Kit */}
        {(() => {
          const topVulnEntry = [...VULN_KEYS]
            .map((k) => ({ key: k, count: metrics.vulnCounts[k] }))
            .sort((a, b) => b.count - a.count)[0]
          const topVulnKey = topVulnEntry && topVulnEntry.count > 0 ? topVulnEntry.key : null
          const topVulnName = topVulnKey
            ? isEn
              ? VULNERABILITY_LABELS[topVulnKey].en
              : VULNERABILITY_LABELS[topVulnKey].id
            : isEn
              ? 'Balanced / No single dominant trigger'
              : 'Seimbang / Belum ada pola dominan'

          const discussionPrompts: string[] = isEn
            ? [
                metrics.pinjolRate > 0
                  ? `${metrics.pinjolRate}% of sessions turned to PayLater / online loans during a shock. Ask students: "At the exact moment you clicked Borrow, what made the 0% or instant-cash pitch feel safer than asking family or delaying a purchase?"`
                  : `0% of sessions took online loans in this cohort — ask students which shock came closest to pushing them toward PayLater, and what prevented them from clicking it.`,
                metrics.judolRate > 0
                  ? `${metrics.judolRate}% of sessions entered online gambling / parlay traps. Walk through how early "honeymoon wins" and 5× turnover locks manufacture the illusion of control.`
                  : `Even though 0% fell into gambling spirals here, ask students why "sports parlay analysis" or "friend-phone trials" feel different from classic slot apps.`,
                metrics.byBudgetMode.unbudgeted.n > 0 && metrics.byBudgetMode.budgeted.n > 0
                  ? `Compare the class gap: 3-Bucket students averaged ${Math.round(metrics.byBudgetMode.budgeted.score / metrics.byBudgetMode.budgeted.n)}/100 vs Unbudgeted ${Math.round(metrics.byBudgetMode.unbudgeted.score / metrics.byBudgetMode.unbudgeted.n)}/100. Ask: "Why does separating an Emergency bucket change behavior under stress?"`
                  : `Ask students who skipped 3-bucket budgeting how their M-Banking ledger felt by Week 6 compared to classmates who locked an emergency reserve on Day 1.`,
                topVulnKey
                  ? `Top behavioral vulnerability in this view is "${topVulnName}". Have students share one real-life campus habit where this trigger quietly drains Rp20k–Rp50k per week.`
                  : `Ask students to open their Debrief "What If? & 3-Way Paths" tab and identify the single turning point they would play differently on Run #2.`,
              ]
            : [
                metrics.pinjolRate > 0
                  ? `${metrics.pinjolRate}% sesi memakai PayLater / pinjol saat krisis. Tanyakan ke kelas: "Tepat sebelum klik Pinjam, hal apa yang bikin tawaran cair cepat terasa lebih aman dibanding minta bantuan keluarga atau menunda?"`
                  : `0% sesi mengambil pinjol pada kohort ini — tanyakan momen krisis mana yang paling mendekati batas aman mereka dan apa yang menahan mereka untuk tidak klik PayLater.`,
                metrics.judolRate > 0
                  ? `${metrics.judolRate}% sesi masuk jebakan judol / parlay. Bedah bersama kelas bagaimana fase "menang awal" (honeymoon RTP) dan kunci WD 5× menciptakan ilusi kendali.`
                  : `Meski 0% terjebak spiral judol di filter ini, diskusikan mengapa "analisa parlay bola" atau "coba di HP teman" sering terasa tidak seperti judi bagi mahasiswa.`,
                metrics.byBudgetMode.unbudgeted.n > 0 && metrics.byBudgetMode.budgeted.n > 0
                  ? `Bandingkan data kelas: mahasiswa 3 Pos rata-rata skor ${Math.round(metrics.byBudgetMode.budgeted.score / metrics.byBudgetMode.budgeted.n)}/100 vs Tanpa Pos ${Math.round(metrics.byBudgetMode.unbudgeted.score / metrics.byBudgetMode.unbudgeted.n)}/100. Diskusikan: "Mengapa memisah pos Dana Darurat mengubah keputusan saat panik?"`
                  : `Minta mahasiswa membandingkan pengalaman mutasi M-Banking antara yang memisah pos Dana Darurat sejak Hari 1 dan yang menggabung semua saldo di satu rekening.`,
                topVulnKey
                  ? `Kerentanan perilaku tertinggi di kelas ini adalah "${topVulnName}". Minta mahasiswa menyebut 1 kebiasaan nyata di kampus yang diam-diam menguras Rp20rb–Rp50rb per minggu.`
                  : `Minta mahasiswa membuka bagian "Bagaimana Jika? & 3 Jalur" di layar Debrief dan menyebut 1 titik balik yang akan mereka ubah di percobaan Run #2.`,
              ]

          const copyGuideText = () => {
            const header = isEn
              ? `ITE Classroom Discussion Guide (${metrics.total} sessions · Safe-Choice ${metrics.safeRate}% · Top Trigger: ${topVulnName})`
              : `Panduan Diskusi Kelas ITE (${metrics.total} sesi · Safe-Choice ${metrics.safeRate}% · Pola Dominan: ${topVulnName})`
            const body = discussionPrompts.map((q, idx) => `${idx + 1}. ${q}`).join('\n')
            navigator.clipboard?.writeText(`${header}\n\n${body}`)
            setCopiedGuide(true)
            setTimeout(() => setCopiedGuide(false), 1800)
          }

          return (
            <div className="edu-print-card" style={{ ...darkCardStyle, overflow: 'hidden' }}>
              <button
                type="button"
                onClick={() => setGuideOpen((v) => !v)}
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  padding: '17px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  cursor: 'pointer',
                  textAlign: 'left',
                  color: '#FAFAFA',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <BookOpen size={16} color="#2DD4BF" />
                  <div>
                    <div style={{ fontSize: 14.5, fontWeight: 600 }}>
                      {isEn
                        ? 'Plug-and-Play Teacher Guide & Classroom Discussion Kit'
                        : 'Panduan Mengajar Siap Pakai & Bahan Diskusi Kelas'}
                    </div>
                    <div style={{ fontSize: 12, color: '#A1A1AA', marginTop: 2 }}>
                      {isEn
                        ? `45-min facilitation flow + auto-tailored prompts for this cohort (Top trigger: ${topVulnName})`
                        : `Alur kelas 45 menit + pertanyaan diskusi otomatis sesuai data kohort ini (Pola dominan: ${topVulnName})`}
                    </div>
                  </div>
                </div>
                <span className="edu-no-print" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#2DD4BF', fontWeight: 500 }}>
                  {guideOpen ? (isEn ? 'Hide Guide' : 'Tutup Panduan') : isEn ? 'Open Guide' : 'Buka Panduan'}
                  {guideOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                </span>
              </button>

              {guideOpen && (
                <div style={{ padding: '0 20px 22px', borderTop: '1px solid #27272A', display: 'flex', flexDirection: 'column', gap: 18 }}>
                  {/* 45-Minute Ready-to-Run Classroom Structure */}
                  <div style={{ paddingTop: 16 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: '#E4E4E7', marginBottom: 10 }}>
                      {isEn ? '1. Ready-to-Run 45-Minute Session Plan' : '1. Alur Sesi Kelas 45 Menit (Siap Pakai)'}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                      {[
                        {
                          step: isEn ? '0–5 min · Setup' : '0–5 mnt · Pembukaan',
                          detail: isEn
                            ? 'Share your Class Code. Instruct students to play honestly (no "perfect textbook" answers) so real habits surface.'
                            : 'Bagikan Kode Kelas. Arahkan mahasiswa bermain jujur sesuai kebiasaan asli agar pola keputusan nyata terlihat.',
                        },
                        {
                          step: isEn ? '5–25 min · Live Run #1' : '5–25 mnt · Simulasi Run #1',
                          detail: isEn
                            ? 'Students complete 2 simulated months on mobile/laptop, tracking M-Banking and facing shocks without spoilers.'
                            : 'Mahasiswa menyelesaikan simulasi 2 bulan di HP/laptop sambil memantau M-Banking dan menghadapi krisis tanpa spoiler.',
                        },
                        {
                          step: isEn ? '25–35 min · Debrief & Run #2' : '25–35 mnt · Refleksi & Run #2',
                          detail: isEn
                            ? 'Students inspect "What If? & 3-Way Paths" and retry Run #2 with a revised budget/emergency buffer to compare outcomes.'
                            : 'Mahasiswa membuka "Bagaimana Jika? & 3 Jalur" lalu mencoba Run #2 dengan strategi anggaran baru untuk melihat bedanya.',
                        },
                        {
                          step: isEn ? '35–45 min · Guided Discussion' : '35–45 mnt · Diskusi Terarah',
                          detail: isEn
                            ? 'Turn on Anonymize (UU PDP), project cohort trends, and use the tailored prompts below to debrief traps.'
                            : 'Aktifkan Mode Anonim (UU PDP), tampilkan tren kelas di proyektor, dan gunakan pertanyaan terarah di bawah.',
                        },
                      ].map((block) => (
                        <div
                          key={block.step}
                          style={{
                            padding: '12px 14px',
                            borderRadius: 2,
                            background: '#111114',
                            border: '1px solid #27272A',
                          }}
                        >
                          <div style={{ fontSize: 12, fontWeight: 600, color: '#2DD4BF', marginBottom: 5 }}>{block.step}</div>
                          <div style={{ fontSize: 12, lineHeight: 1.55, color: '#D4D4D8' }}>{block.detail}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Auto-Tailored Cohort Discussion Prompts */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
                      <div style={{ fontSize: 12.5, fontWeight: 600, color: '#E4E4E7' }}>
                        {isEn ? '2. Auto-Tailored Discussion Prompts (Based on Current Filter)' : '2. Pertanyaan Diskusi Otomatis (Sesuai Filter Kelas Saat Ini)'}
                      </div>
                      <button
                        type="button"
                        onClick={copyGuideText}
                        className="edu-no-print"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '6px 10px',
                          borderRadius: 2,
                          border: '1px solid #2E2E33',
                          background: '#18181B',
                          color: copiedGuide ? '#34D399' : '#E4E4E7',
                          fontSize: 11.5,
                          fontWeight: 500,
                          cursor: 'pointer',
                        }}
                      >
                        {copiedGuide ? <Check size={12} /> : <Copy size={12} />}
                        {copiedGuide
                          ? isEn ? 'Copied Prompts' : 'Tersalin'
                          : isEn ? 'Copy Prompts' : 'Salin Pertanyaan'}
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {discussionPrompts.map((promptText, idx) => (
                        <div
                          key={idx}
                          style={{
                            padding: '11px 14px',
                            borderRadius: 2,
                            background: '#111114',
                            border: '1px solid #27272A',
                            fontSize: 12.5,
                            lineHeight: 1.6,
                            color: '#E4E4E7',
                            display: 'flex',
                            gap: 10,
                          }}
                        >
                          <span className="tabular-nums" style={{ color: '#2DD4BF', fontWeight: 600, flexShrink: 0 }}>
                            0{idx + 1}.
                          </span>
                          <span>{promptText}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Indonesian Regulatory Quick Reference for Lecturers */}
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: 2,
                      background: '#0F1314',
                      border: '1px solid #1E2E2C',
                      fontSize: 12,
                      lineHeight: 1.6,
                      color: '#CBD5E1',
                    }}
                  >
                    <strong style={{ color: '#5EEAD4' }}>
                      {isEn ? 'Regulatory & Curriculum Anchors: ' : 'Rujukan Regulasi & Kurikulum: '}
                    </strong>
                    {isEn
                      ? 'SLIK OJK Collectibility 1–5 (defaults can block future mortgages & banking jobs), SEOJK Emergency Contact rules (emergency contacts are NOT debt guarantors), PPATK online gambling deposit warnings (ages 17–25), and Law No. 27/2022 (UU PDP) student privacy protection.'
                      : 'Kolektibilitas SLIK OJK Kol 1–5 (galbay legal dapat menghambat KPR & rekrutmen perbankan), aturan kontak darurat SEOJK (kontak darurat BUKAN penanggung utang), peringatan PPATK soal deposit judol usia 17–25, dan perlindungan data pribadi mahasiswa sesuai UU PDP No. 27/2022.'}
                  </div>
                </div>
              )}
            </div>
          )
        })()}
      </main>
    </div>
  )
}
