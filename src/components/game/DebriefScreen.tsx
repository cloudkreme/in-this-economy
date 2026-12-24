import { useMemo, useState } from 'react'
import { reflection } from '../../engine/adaptive'
import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Compass,
  GraduationCap,
  Heart,
  Receipt,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  UserCheck,
} from 'lucide-react'
import { computeLifePillars, formatIDR, getDominantVulnerability, getFinancialArchetype } from '../../engine/gameEngine'
import { UI_COPY, VULNERABILITY_LABELS, formatSimDate } from '../../engine/i18n'
import type { EndingType, FeedEntry, LedgerCategory, SceneKey } from '../../engine/types'
import { useGameStore } from '../../store/useGameStore'
import RobloxDiorama from '../RobloxDiorama'
import { getSceneTintRgb } from '../sceneGradient'

const ENDING_META: Record<
  EndingType,
  { titleId: string; titleEn: string; accent: string; sceneKey: SceneKey }
> = {
  thriving: { titleId: 'Finansial Tangguh', titleEn: 'Financially Resilient', accent: '#5EEAD4', sceneKey: 'victory' },
  survived: { titleId: 'Berhasil Bertahan', titleEn: 'Survived the Run', accent: '#7DD3FC', sceneKey: 'victory' },
  burnout: { titleId: 'Dompet Aman, Tapi Burnout', titleEn: 'Safe Wallet, Burned Out', accent: '#FCD34D', sceneKey: 'lifestyle-drain' },
  debt_spiral: { titleId: 'Terjebak Spiral Pinjol', titleEn: 'Online Debt Spiral', accent: '#FCA5A5', sceneKey: 'pinjol' },
  gambling_spiral: { titleId: 'Terkuras Jebakan Judol', titleEn: 'Gambling / Gacha Spiral', accent: '#D8B4FE', sceneKey: 'judol' },
  bankrupt: { titleId: 'Krisis Finansial', titleEn: 'Financial Crisis', accent: '#FCA5A5', sceneKey: 'shock-laptop' },
}

const TONE_COLOR = {
  good: '#5EEAD4',
  warn: '#FCD34D',
  bad: '#FCA5A5',
} as const

const LEDGER_CATEGORY_META: Record<
  Exclude<LedgerCategory, 'income' | 'transfer'>,
  { id: string; en: string; color: string }
> = {
  housing_academic: { id: 'Tempat tinggal & akademik', en: 'Housing & academics', color: '#38BDF8' },
  daily_food: { id: 'Makan & kebutuhan harian', en: 'Meals & daily essentials', color: '#60A5FA' },
  transport: { id: 'Transportasi', en: 'Transport & commute', color: '#818CF8' },
  hobby_fun: { id: 'Hiburan & hobi', en: 'Hobbies & leisure', color: '#FB923C' },
  social_family: { id: 'Pertemanan & keluarga', en: 'Friends & family', color: '#F472B6' },
  emergency: { id: 'Pengeluaran darurat', en: 'Emergency expenses', color: '#FBBF24' },
  debt_fees: { id: 'Cicilan & utang', en: 'Debt & installments', color: '#F87171' },
  loss_scam: { id: 'Kerugian & insiden', en: 'Losses & incidents', color: '#EF4444' },
}

type AccordionKey = 'cashflow' | 'turningPoints' | 'profile' | 'compare' | 'whatIf' | 'xray'

const calmCardStyle: React.CSSProperties = {
  background: '#131519',
  border: '1px solid #24272F',
  borderRadius: 3,
}

export default function DebriefScreen() {
  const { game, runs, replayNewAttempt } = useGameStore()
  const lang = game.language
  const isEn = lang === 'en'
  const t = UI_COPY[lang]
  const ending = game.ending ?? 'survived'
  const meta = ENDING_META[ending]
  const previousRun = runs.length >= 2 ? runs[1] : null
  const dominant = getDominantVulnerability(game.vulnerabilities)
  const pillars = computeLifePillars(game)
  const archetype = getFinancialArchetype(game)
  const comparison = reflection(game)

  const [openSection, setOpenSection] = useState<AccordionKey | null>(null)
  const [selectedPointIdx, setSelectedPointIdx] = useState<number | null>(null)
  const [selectedWhatIf, setSelectedWhatIf] = useState<string | null>(null)
  const [showAllDecisions, setShowAllDecisions] = useState(false)
  const [compareRunId, setCompareRunId] = useState<string | null>(previousRun?.id ?? null)

  const comparablePastRuns = useMemo(() => runs.slice(1, 6), [runs])
  const comparedRun = useMemo(
    () => comparablePastRuns.find((r) => r.id === compareRunId) ?? previousRun,
    [comparablePastRuns, compareRunId, previousRun]
  )

  const toggleSection = (key: AccordionKey) => {
    setOpenSection((prev) => (prev === key ? null : key))
  }

  const crossBudget = game.feed.reduce(
    (total, item) => {
      const paid = item.funding
      if (paid && item.fundingPurpose === 'wants') {
        total.fromMeals += paid.needs
        total.fromReserve += paid.emergency
        if (paid.needs || paid.emergency) total.count++
      }
      if (paid && item.fundingPurpose === 'needs') total.fromFun += paid.wants
      return total
    },
    { fromMeals: 0, fromReserve: 0, fromFun: 0, count: 0 }
  )

  const chronologicalFeed = useMemo(() => [...game.feed].reverse(), [game.feed])

  // Calm deep slate-charcoal surface matching the Educator Dashboard aesthetic
  const tintRgb = getSceneTintRgb(meta.sceneKey)
  const canvasBg = '#0C0D10'

  // 100%-Reconciled Ledger Breakdown
  const ledgerSummary = useMemo(() => {
    const byCat: Record<Exclude<LedgerCategory, 'income' | 'transfer'>, number> = {
      housing_academic: 0,
      daily_food: 0,
      transport: 0,
      hobby_fun: 0,
      social_family: 0,
      emergency: 0,
      debt_fees: 0,
      loss_scam: 0,
    }
    let totalIn = 0
    let totalOut = 0
    let extraIncome = 0
    for (const e of game.ledger) {
      if (e.direction === 'in') {
        totalIn += e.amount
        if (!e.id.startsWith('lg-m2-inflow')) extraIncome += e.amount
      } else if (e.direction === 'out') {
        totalOut += e.amount
        if (e.category !== 'income' && e.category !== 'transfer') {
          byCat[e.category] += e.amount
        }
      }
    }
    const finalTotal = Math.max(0, game.balance) + Math.max(0, game.savings)
    const totalAvailable = Math.max(1, game.initialBalanceTotal + totalIn)
    const rows = (Object.keys(byCat) as Exclude<LedgerCategory, 'income' | 'transfer'>[])
      .filter((k) => byCat[k] > 0)
      .map((k) => ({
        key: k,
        amount: byCat[k],
        pct: Math.round((byCat[k] / totalAvailable) * 100),
        ...LEDGER_CATEGORY_META[k],
      }))
      .sort((a, b) => b.amount - a.amount)

    return { byCat, totalIn, totalOut, extraIncome, finalTotal, totalAvailable, rows }
  }, [game.ledger, game.initialBalanceTotal, game.balance, game.savings])

  // Top 4 Most Impactful Decisions
  const topTurningPoints = useMemo(() => {
    const scored = chronologicalFeed.map((entry) => {
      let score = 0
      if (entry.impactLevel === 'fatal') score += 50
      if (entry.category === 'shock') score += 35
      if (entry.choiceCategory === 'pinjol' || entry.choiceCategory === 'judol') score += 45
      if (entry.impactLevel === 'warning') score += 18
      const swing = Math.abs(entry.choiceBalanceDelta ?? 0) + Math.abs(entry.choiceDebtDelta ?? 0)
      score += Math.min(30, Math.round(swing / 40000))
      return { entry, score }
    })
    scored.sort((a, b) => b.score - a.score)
    const pickedIds = new Set(scored.slice(0, 4).map((s) => s.entry.id))
    return chronologicalFeed.filter((e) => pickedIds.has(e.id))
  }, [chronologicalFeed])

  const boughtBigConcert = useMemo(
    () =>
      game.ledger.some(
        (e) => e.eventId === 'ev-concert-ticket' && e.direction === 'out' && e.amount >= 1000000
      ),
    [game.ledger]
  )

  // Interactive Counterfactual ("What If?") Arithmetic Scenarios
  const whatIfOptions = useMemo(() => {
    const opts: {
      id: string
      labelId: string
      labelEn: string
      newCash: number
      newDebt: number
      noteId: string
      noteEn: string
    }[] = []
    const baseCash = game.balance + game.savings
    const baseDebt = game.debt

    if (ledgerSummary.byCat.hobby_fun >= 100000) {
      const savedHalf = Math.round((ledgerSummary.byCat.hobby_fun * 0.5) / 5000) * 5000
      opts.push({
        id: 'trim-hobby',
        labelId: 'Jika belanja hobi & hiburan dipangkas 50%',
        labelEn: 'If hobby & leisure spend were cut 50%',
        newCash: baseCash + savedHalf,
        newDebt: baseDebt,
        noteId: `Sisa dana diperkirakan bertambah +${formatIDR(savedHalf)}, walau kepuasan & pelepasan stres bisa lebih rendah.`,
        noteEn: `Estimated funds rise by +${formatIDR(savedHalf)}, though stress relief and enjoyment could drop.`,
      })
    }
    if (ledgerSummary.extraIncome >= 100000) {
      opts.push({
        id: 'no-extra',
        labelId: 'Jika pemasukan tambahan / honor tidak sempat cair',
        labelEn: 'If extra side income / windfalls had not arrived',
        newCash: baseCash - ledgerSummary.extraIncome,
        newDebt: baseDebt,
        noteId: `Tanpa tambahan ${formatIDR(ledgerSummary.extraIncome)}, saldo akhirmu langsung jauh lebih tipis.`,
        noteEn: `Without ${formatIDR(ledgerSummary.extraIncome)} in extra inflows, your ending buffer narrows sharply.`,
      })
    }
    if (game.debt > 0) {
      opts.push({
        id: 'no-debt',
        labelId: 'Jika tidak mengambil pinjaman/cicilan baru',
        labelEn: 'If no new credit/installment had been taken',
        newCash: baseCash,
        newDebt: 0,
        noteId: `Tanpa utang ${formatIDR(game.debt)}, bulan ketiga dimulai lebih ringan — tapi saat krisis tetap butuh cadangan tunai atau pengorbanan aset.`,
        noteEn: `Without ${formatIDR(game.debt)} in debt, Month 3 starts cleaner—yet crises still require cash reserves or tough trade-offs.`,
      })
    }
    if (boughtBigConcert) {
      opts.push({
        id: 'skip-concert',
        labelId: 'Jika melewati tiket konser besar (Rp1.450.000)',
        labelEn: 'If you had skipped the Rp1,450,000 concert ticket',
        newCash: baseCash + 1450000,
        newDebt: baseDebt,
        noteId: 'Sisa danamu akan jauh lebih tebal (+Rp1.450.000), meski kamu kehilangan momen konser bersama teman.',
        noteEn: 'Your buffer would be +Rp1,450,000 thicker, though you would miss out on the shared concert night.',
      })
    } else {
      opts.push({
        id: 'big-concert',
        labelId: 'Jika membeli tiket konser besar (Rp1.450.000)',
        labelEn: 'If you bought a Rp1,450,000 concert ticket',
        newCash: baseCash - 1450000,
        newDebt: baseDebt,
        noteId:
          baseCash - 1450000 >= 0
            ? 'Secara hitungan kasar saldo akhir masih positif, meski bantalan untuk bulan depan menipis drastis.'
            : 'Secara hitungan kasar saldo akhir menjadi minus — butuh tabungan khusus jauh hari sebelumnya.',
        noteEn:
          baseCash - 1450000 >= 0
            ? 'Roughly still positive at run-end, though next month’s cushion thins heavily.'
            : 'Roughly drops below zero—showing why big dream purchases need planned saving ahead of time.',
      })
    }

    return opts.slice(0, 3)
  }, [game.balance, game.savings, game.debt, ledgerSummary, boughtBigConcert])

  const externalHardshipLabel =
    game.externalHardship >= 2 || game.persona.tierId === 'ketat'
      ? { id: 'Tinggi', en: 'High', tone: 'warn' as const }
      : game.externalHardship >= 1
        ? { id: 'Sedang', en: 'Moderate', tone: 'warn' as const }
        : { id: 'Normal', en: 'Standard', tone: 'good' as const }

  const recoveryLabel =
    game.debt === 0 && game.balance + game.savings >= 250000
      ? { id: 'Kuat', en: 'Strong', tone: 'good' as const }
      : game.debt === 0
        ? { id: 'Stabil', en: 'Steady', tone: 'warn' as const }
        : { id: 'Tertekan', en: 'Strained', tone: 'bad' as const }

  const behavioralDimensions = useMemo(() => {
    const hobbyPct = Math.round((ledgerSummary.byCat.hobby_fun / ledgerSummary.totalAvailable) * 100)
    const socialOut = ledgerSummary.byCat.social_family
    return [
      {
        label: isEn ? 'Spontaneous Spend' : 'Pengeluaran Spontan',
        value:
          game.vulnerabilities.impulse_micro >= 20
            ? isEn
              ? 'Often tempted by small promos'
              : 'Sering tergoda promo kecil'
            : isEn
              ? 'Controlled on daily offers'
              : 'Terkendali pada tawaran impulsif',
      },
      {
        label: isEn ? 'Hobby Selectivity' : 'Selektivitas Hobi',
        value:
          hobbyPct >= 25
            ? isEn
              ? `High priority (${hobbyPct}% of funds)`
              : `Prioritas tinggi (${hobbyPct}% dana)`
            : hobbyPct >= 8
              ? isEn
                ? `Selective & measured (${hobbyPct}% of funds)`
                : `Selektif & terukur (${hobbyPct}% dana)`
              : isEn
                ? `Very restrained (${hobbyPct}% of funds)`
                : `Sangat ditahan (${hobbyPct}% dana)`,
      },
      {
        label: isEn ? 'Social Care' : 'Kepedulian Sosial',
        value:
          socialOut > 0
            ? isEn
              ? `${formatIDR(socialOut)} for friends/family`
              : `${formatIDR(socialOut)} untuk teman/keluarga`
            : isEn
              ? 'Kept social spend mostly Rp0'
              : 'Pengeluaran relasi mayoritas Rp0',
      },
      {
        label: isEn ? 'Risk & Credit' : 'Risiko & Kredit',
        value: game.judolExposure.usedOwnMoney
          ? isEn
            ? 'Tried online gambling with own cash'
            : 'Sempat coba judol pakai uang sendiri'
          : game.judolExposure.triedOtherPhone
            ? isEn
              ? 'Tried on a friend’s phone only'
              : 'Sempat coba di HP teman saja'
            : game.hadCreditFacility
              ? isEn
                ? 'Used credit/PayLater during run'
                : 'Menggunakan kredit / PayLater'
              : isEn
                ? 'Stayed clear of credit & gambling'
                : 'Sepenuhnya menjauhi kredit & judol',
      },
    ]
  }, [game, ledgerSummary, isEn])

  // Financial Trajectory SVG Geometry
  const chartData = useMemo(() => {
    const pts =
      game.trajectory.length >= 2
        ? game.trajectory
        : [
            {
              month: 1,
              day: 1,
              turnIndex: 0,
              balance: game.initialBalanceTotal,
              savings: 0,
              debt: 0,
              label: isEn ? 'Start' : 'Awal',
            },
            {
              month: game.month,
              day: game.day,
              turnIndex: game.turnIndex,
              balance: game.balance,
              savings: game.savings,
              debt: game.debt,
              label: isEn ? 'End' : 'Akhir',
            },
          ]

    const W = 310
    const H = 104
    const padX = 10
    const padY = 12
    const maxVal = Math.max(500000, ...pts.map((p) => Math.max(p.balance + p.savings, p.debt)))
    const xAt = (i: number) => (pts.length === 1 ? padX : padX + (i / (pts.length - 1)) * (W - padX * 2))
    const yAt = (v: number) => H - padY - (Math.max(0, v) / maxVal) * (H - padY * 2)

    const totalPath = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p.balance + p.savings).toFixed(1)}`)
      .join(' ')
    const debtPath = pts.some((p) => p.debt > 0)
      ? pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p.debt).toFixed(1)}`).join(' ')
      : null

    let lowestIdx = 0
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].balance + pts[i].savings < pts[lowestIdx].balance + pts[lowestIdx].savings) {
        lowestIdx = i
      }
    }

    return { pts, W, H, xAt, yAt, totalPath, debtPath, lowestIdx }
  }, [game.trajectory, game.initialBalanceTotal, game.balance, game.savings, game.debt, game.month, game.day, game.turnIndex, isEn])

  const activeChartPoint =
    selectedPointIdx !== null ? chartData.pts[selectedPointIdx] : chartData.pts[chartData.lowestIdx]

  const renderDecisionCard = (item: FeedEntry, showOutcome = false) => {
    const isFatal = item.impactLevel === 'fatal'
    const isWarn = item.impactLevel === 'warning'
    const balD = (item.choiceBalanceDelta ?? 0) + (item.funding ? Math.min(0, item.choiceSavingsDelta ?? 0) : 0)
    const debtD = item.choiceDebtDelta ?? 0
    return (
      <div
        key={item.id}
        style={{
          padding: '11px 12px',
          borderRadius: 2,
          background: isFatal
            ? 'rgba(239, 68, 68, 0.1)'
            : isWarn
              ? 'rgba(245, 158, 11, 0.07)'
              : '#181B21',
          border: isFatal
            ? '1px solid rgba(248, 113, 113, 0.35)'
            : isWarn
              ? '1px solid rgba(251, 191, 36, 0.22)'
              : '1px solid #262A33',
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <span style={{ fontSize: 10.5, fontWeight: 500, color: '#9CA3AF' }}>
            {formatSimDate(item.month, item.day, lang, true)}
          </span>
          {(balD !== 0 || debtD !== 0) && (
            <span
              className="tabular-nums"
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: debtD > 0 || balD < 0 ? '#FCA5A5' : '#5EEAD4',
              }}
            >
              {debtD > 0 ? `${t.debt} +${formatIDR(debtD)}` : `${balD > 0 ? '+' : ''}${formatIDR(balD)}`}
            </span>
          )}
        </div>
        <div style={{ fontSize: 12, fontWeight: 600, color: isFatal ? '#FEE2E2' : '#F4F4F5', lineHeight: 1.45 }}>
          {item.choiceLabel}
        </div>
        {showOutcome && item.outcomeText && (
          <div style={{ fontSize: 11.5, lineHeight: 1.55, color: '#9CA3AF' }}>{item.outcomeText}</div>
        )}
      </div>
    )
  }

  const remainingPct = Math.round((ledgerSummary.finalTotal / ledgerSummary.totalAvailable) * 100)

  const renderAccordionHeader = (
    key: AccordionKey,
    icon: React.ReactNode,
    title: string,
    preview: string
  ) => {
    const isOpen = openSection === key
    return (
      <button
        type="button"
        onClick={() => toggleSection(key)}
        style={{
          width: '100%',
          background: 'transparent',
          border: 'none',
          padding: '15px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          cursor: 'pointer',
          textAlign: 'left',
          color: '#F4F4F5',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
          {icon}
          <span style={{ fontSize: 13, fontWeight: 600, color: '#F4F4F5' }}>{title}</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <span className="tabular-nums" style={{ fontSize: 11.5, color: '#8B92A0' }}>
            {preview}
          </span>
          {isOpen ? <ChevronUp size={15} color="#5EEAD4" /> : <ChevronDown size={15} color="#71717A" />}
        </span>
      </button>
    )
  }

  return (
    <div
      className="phone-scroll animate-in"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: canvasBg,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top 3D Ending Illustration — Gently fades into calm deep slate canvas */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 232,
          flexShrink: 0,
          overflow: 'hidden',
        }}
      >
        <RobloxDiorama sceneKey={meta.sceneKey} gender={game.profile.gender} fullBleed />

        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 2,
            padding: '14px 18px 24px',
            background: `linear-gradient(180deg, rgba(${tintRgb},0.82) 0%, rgba(${tintRgb},0.25) 65%, rgba(${tintRgb},0) 100%)`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 500, color: '#E4E4E7' }}>
            Run #{game.attemptNumber} · {isEn ? game.persona.badgeEn : game.persona.badge}
          </span>
          <span className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 600, color: meta.accent }}>
            {t.score} {game.resilienceScore}/100
          </span>
        </div>

        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 68,
            zIndex: 2,
            pointerEvents: 'none',
            background: `linear-gradient(180deg, rgba(12,13,16,0) 0%, ${canvasBg} 100%)`,
          }}
        />
      </div>

      {/* Spacious, Soothing Debrief Surface */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          background: canvasBg,
          padding: '6px 20px 36px',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          flex: 1,
        }}
      >
        {/* 1. Calm Hero Title + Archetype + Personal Reflection */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <h2
              style={{
                margin: 0,
                fontSize: 22,
                fontWeight: 700,
                color: meta.accent,
                letterSpacing: '-0.02em',
                lineHeight: 1.2,
              }}
            >
              {isEn ? meta.titleEn : meta.titleId}
            </h2>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 500, color: archetype.accent }}>
              <UserCheck size={13.5} />
              <span>{isEn ? archetype.titleEn : archetype.titleId}</span>
            </div>
          </div>

          <p
            style={{
              margin: 0,
              fontSize: 13,
              lineHeight: 1.65,
              color: '#D4D4D8',
            }}
          >
            {game.aiDebrief}
          </p>
          <div style={{ fontSize: 10.5, color: '#71717A', lineHeight: 1.45 }}>
            {game.aiDebriefMode === 'gemini_guarded'
              ? isEn
                ? 'Adaptive reflection via Gemini 3.5 Flash-Lite · light AI usage capped for free-plan portfolio quota.'
                : 'Refleksi adaptif oleh Gemini 3.5 Flash-Lite · pemakaian AI dibatasi ringan (free plan portofolio).'
              : isEn
                ? 'Deterministic reflection active · AI calls are intentionally capped for free-plan portfolio quota.'
                : 'Refleksi deterministik aktif · pemakaian AI sengaja dibatasi ringan (free plan portofolio).'}
          </div>
        </div>

        {/* 2. One Calm, Unified Snapshot Card (Replaces 8 crowded micro-cards!) */}
        <div style={{ ...calmCardStyle, padding: '16px 16px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Primary Financial & Decision Quality Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <div style={{ fontSize: 11, color: '#8B92A0', marginBottom: 4 }}>
                {isEn ? 'Ending Funds' : 'Sisa Dana Akhir'}
              </div>
              <div className="tabular-nums" style={{ fontSize: 17, fontWeight: 700, color: '#FAFAFA' }}>
                {formatIDR(ledgerSummary.finalTotal)}
              </div>
              <div className="tabular-nums" style={{ fontSize: 11.5, color: game.debt > 0 ? '#FCA5A5' : '#5EEAD4', marginTop: 3 }}>
                {game.debt > 0 ? `${t.debt} ${formatIDR(game.debt)}` : isEn ? 'Debt-free' : 'Bebas utang'}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, color: '#8B92A0', marginBottom: 4 }}>
                {isEn ? 'Decision Quality' : 'Kualitas Keputusan'}
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: 17,
                  fontWeight: 700,
                  color: game.decisionQualityScore >= 70 ? '#5EEAD4' : '#FCD34D',
                }}
              >
                {game.decisionQualityScore}
                <span style={{ fontSize: 12, fontWeight: 500, color: '#71717A' }}>/100</span>
              </div>
              <div style={{ fontSize: 11.5, color: '#8B92A0', marginTop: 3 }}>
                {isEn ? 'Separate from luck/tier' : 'Terpisah dari nasib'}
              </div>
            </div>
          </div>

          {/* 3 Calm Life Pillars */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: 10,
              paddingTop: 14,
              borderTop: '1px solid #22252D',
            }}
          >
            <div>
              <div style={{ fontSize: 10.5, color: '#8B92A0', display: 'flex', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={11} color={TONE_COLOR[pillars.slik.tone]} />
                SLIK OJK
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: TONE_COLOR[pillars.slik.tone], marginTop: 4 }}>
                {pillars.slik.code}
              </div>
              <div style={{ fontSize: 11, color: '#A1A1AA', marginTop: 2 }}>
                {isEn ? pillars.slik.statusEn : pillars.slik.statusId}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 10.5, color: '#8B92A0', display: 'flex', alignItems: 'center', gap: 4 }}>
                <GraduationCap size={11} color={TONE_COLOR[pillars.academic.tone]} />
                {isEn ? 'Academic' : 'Akademik'}
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: TONE_COLOR[pillars.academic.tone], marginTop: 4 }}>
                {pillars.academic.grade}
              </div>
              <div style={{ fontSize: 11, color: '#A1A1AA', marginTop: 2 }}>
                {isEn ? pillars.academic.statusEn : pillars.academic.statusId}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 10.5, color: '#8B92A0', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Heart size={11} color={TONE_COLOR[pillars.social.tone]} />
                {isEn ? 'Social' : 'Relasi'}
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: TONE_COLOR[pillars.social.tone], marginTop: 4 }}>
                {isEn ? pillars.social.statusEn : pillars.social.statusId}
              </div>
              <div className="tabular-nums" style={{ fontSize: 11, color: '#A1A1AA', marginTop: 2 }}>
                {t.stress} {game.stress}%
              </div>
            </div>
          </div>

          {/* Gentle Context Footnote */}
          <div
            style={{
              paddingTop: 12,
              borderTop: '1px solid #22252D',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              fontSize: 11.5,
              lineHeight: 1.55,
              color: '#9CA3AF',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>
                {isEn ? 'External Pressure' : 'Tekanan Eksternal'}:{' '}
                <strong style={{ color: TONE_COLOR[externalHardshipLabel.tone], fontWeight: 600 }}>
                  {isEn ? externalHardshipLabel.en : externalHardshipLabel.id}
                </strong>
              </span>
              <span>
                {isEn ? 'Recovery' : 'Daya Pulih'}:{' '}
                <strong style={{ color: TONE_COLOR[recoveryLabel.tone], fontWeight: 600 }}>
                  {isEn ? recoveryLabel.en : recoveryLabel.id}
                </strong>
              </span>
            </div>
            <div>{isEn ? pillars.slik.impactEn : pillars.slik.impactId}</div>
          </div>
        </div>

        {/* 3. Optional Calm "Behind the System" X-Ray (ONLY if player fell into Pinjol/Judol) */}
        {(game.tookJudol || game.tookPinjol) && (
          <div style={{ ...calmCardStyle, borderColor: 'rgba(248, 113, 113, 0.3)', overflow: 'hidden' }}>
            {renderAccordionHeader(
              'xray',
              <AlertTriangle size={14} color="#FCA5A5" />,
              isEn ? 'Behind the System You Faced' : 'Di Balik Sistem yang Menjeratmu',
              isEn ? 'Read breakdown' : 'Lihat mekanisme'
            )}
            {openSection === 'xray' && (
              <div
                style={{
                  padding: '0 16px 16px',
                  borderTop: '1px solid #22252D',
                  paddingTop: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  fontSize: 12,
                  lineHeight: 1.6,
                  color: '#D4D4D8',
                }}
              >
                {game.tookJudol && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ fontWeight: 600, color: '#FCD34D' }}>
                      {isEn ? 'How Online Gambling Algorithms Rig Outcomes:' : 'Cara Kerja Server Judol:'}
                    </div>
                    <div>• <strong>Honeymoon RTP (~95%):</strong> {isEn ? 'Early spins are tuned to win so dopamine convinces you it is easy.' : 'Putaran awal sengaja dibuat menang biar terasa gampang.'}</div>
                    <div>• <strong>Withdraw Lock (Turnover 5×):</strong> {isEn ? 'Blocks early cash-outs until wins cycle back into the house.' : 'Mengunci penarikan dana agar kemenangan awal terus diputar lagi.'}</div>
                    <div>• <strong>Near-Miss & Drain (~8% RTP):</strong> {isEn ? 'Displays "7 · 7 · ✕" near-misses while silently draining your balance.' : 'Menampilkan "7 · 7 · ✕" untuk memicu rasa tanggung sambil menguras modal.'}</div>
                  </div>
                )}
                {game.tookPinjol && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ fontWeight: 600, color: '#FCA5A5' }}>
                      {isEn ? 'How Predatory Loans & PayLater Escalate:' : 'Cara Kerja Pinjol & PayLater Berbunga Tinggi:'}
                    </div>
                    <div>• <strong>{isEn ? 'Upfront Fee Cut & APR:' : 'Potongan Admin & Bunga Efektif:'}</strong> {isEn ? '18–24% upfront cuts + monthly fees equal 136%–570% annualized APR.' : 'Potongan admin 18–24% + biaya layanan setara 136%–570% per tahun.'}</div>
                    <div>• <strong>{isEn ? 'Contacts & SLIK OJK:' : 'Akses Kontak & SLIK OJK:'}</strong> {isEn ? 'Illegal apps scrape contacts for harassment; licensed defaults lock SLIK OJK for 24+ months.' : 'Aplikasi ilegal menyedot kontak untuk teror DC, sedangkan galbay legal mengunci SLIK OJK minimal 24 bulan.'}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4. Explore Deeper — Whisper-Quiet Progressive Accordions (Zero Bombardment!) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 11.5, fontWeight: 600, color: '#71717A', letterSpacing: '0.02em', paddingLeft: 2 }}>
            {isEn ? 'EXPLORE DETAILS' : 'LIHAT RINCIAN'}
          </div>

          {/* Accordion A: Financial Journey & Reconciled Cashflow */}
          <div style={{ ...calmCardStyle, overflow: 'hidden' }}>
            {renderAccordionHeader(
              'cashflow',
              <TrendingUp size={14} color="#5EEAD4" />,
              isEn ? 'Journey & Cashflow' : 'Perjalanan & Arus Kas',
              `${remainingPct}% ${isEn ? 'left' : 'tersisa'}`
            )}
            {openSection === 'cashflow' && (
              <div style={{ padding: '4px 16px 18px', borderTop: '1px solid #22252D', display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Minimalist SVG Trajectory */}
                <div style={{ paddingTop: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 600, color: '#E4E4E7' }}>
                      {isEn ? '2-Month Balance Trajectory' : 'Grafik Saldo 2 Bulan'}
                    </span>
                    <span style={{ fontSize: 10.5, color: '#71717A' }}>
                      {isEn ? 'Tap dots to inspect' : 'Klik titik untuk detail'}
                    </span>
                  </div>
                  <div style={{ padding: '10px 10px 8px', borderRadius: 2, background: '#0E1014', border: '1px solid #22252D' }}>
                    <svg viewBox={`0 0 ${chartData.W} ${chartData.H}`} width="100%" height={104} style={{ display: 'block' }}>
                      <line x1={10} y1={chartData.H - 12} x2={chartData.W - 10} y2={chartData.H - 12} stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                      <path d={chartData.totalPath} fill="none" stroke="#5EEAD4" strokeWidth="2" />
                      {chartData.debtPath && (
                        <path d={chartData.debtPath} fill="none" stroke="#FCA5A5" strokeWidth="1.5" strokeDasharray="3 3" />
                      )}
                      {chartData.pts.map((p, i) => {
                        const cx = chartData.xAt(i)
                        const cy = chartData.yAt(p.balance + p.savings)
                        const isSelected = (selectedPointIdx ?? chartData.lowestIdx) === i
                        const isLow = i === chartData.lowestIdx
                        return (
                          <g key={`${p.turnIndex}-${i}`} onClick={() => setSelectedPointIdx(i)} style={{ cursor: 'pointer' }}>
                            <circle cx={cx} cy={cy} r={isSelected ? 5 : p.isCrisis || isLow ? 3.5 : 2.2} fill={p.isCrisis ? '#F87171' : isLow ? '#FCD34D' : '#5EEAD4'} />
                            <circle cx={cx} cy={cy} r={10} fill="transparent" />
                          </g>
                        )
                      })}
                    </svg>
                    {activeChartPoint && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: '#D4D4D8', marginTop: 6, paddingTop: 6, borderTop: '1px solid #1E2028' }}>
                        <span style={{ color: '#9CA3AF' }}>
                          {formatSimDate(activeChartPoint.month, activeChartPoint.day, lang, true)}
                          {selectedPointIdx === null ? (isEn ? ' · Lowest' : ' · Terendah') : ''}
                        </span>
                        <span className="tabular-nums" style={{ fontWeight: 600, color: '#5EEAD4' }}>
                          {formatIDR(activeChartPoint.balance + activeChartPoint.savings)}
                          {activeChartPoint.debt > 0 ? ` · ${t.debt} ${formatIDR(activeChartPoint.debt)}` : ''}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Reconciled Cashflow Breakdown */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 600, color: '#E4E4E7' }}>
                      <Receipt size={12} color="#5EEAD4" />
                      {isEn ? 'Cashflow Breakdown' : 'Rincian Arus Kas'}
                    </span>
                    <span className="tabular-nums" style={{ fontSize: 11, color: '#8B92A0' }}>
                      {formatIDR(ledgerSummary.totalAvailable)}
                    </span>
                  </div>

                  <div style={{ height: 6, borderRadius: 2, overflow: 'hidden', display: 'flex', background: '#1E2128' }}>
                    {ledgerSummary.rows.map((r) => (
                      <div key={r.key} style={{ width: `${Math.max(1, r.pct)}%`, background: r.color }} />
                    ))}
                    <div style={{ width: `${Math.max(0, remainingPct)}%`, background: '#10B981' }} />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 12 }}>
                    {ledgerSummary.rows.map((r) => (
                      <div key={r.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span style={{ color: '#9CA3AF' }}>
                          <span style={{ color: r.color }}>■</span> {isEn ? r.en : r.id}
                        </span>
                        <span className="tabular-nums" style={{ fontWeight: 600, color: '#E4E4E7' }}>
                          {formatIDR(r.amount)} ({r.pct}%)
                        </span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, paddingTop: 7, borderTop: '1px solid #22252D' }}>
                      <span style={{ color: '#9CA3AF' }}>
                        <span style={{ color: '#10B981' }}>■</span>{' '}
                        {game.unbudgetedMode
                          ? isEn ? 'Remaining Balance' : 'Saldo Tersisa'
                          : isEn ? 'Remaining (Cash + Reserve)' : 'Tersisa (Saldo + Darurat)'}
                      </span>
                      <span className="tabular-nums" style={{ fontWeight: 600, color: '#5EEAD4' }}>
                        {formatIDR(ledgerSummary.finalTotal)} ({remainingPct}%)
                      </span>
                    </div>
                    <div className="tabular-nums" style={{ fontSize: 10.5, color: '#71717A', paddingTop: 2 }}>
                      {isEn ? 'Reconciliation: ' : 'Rekonsiliasi: '}
                      {formatIDR(game.initialBalanceTotal)} + {formatIDR(ledgerSummary.totalIn)} − {formatIDR(ledgerSummary.totalOut)} = {formatIDR(ledgerSummary.finalTotal)}
                    </div>
                  </div>
                </div>

                {!game.unbudgetedMode && (crossBudget.count > 0 || crossBudget.fromFun > 0) && (
                  <div style={{ paddingTop: 12, borderTop: '1px solid #22252D', fontSize: 12, lineHeight: 1.55, color: '#9CA3AF' }}>
                    <div style={{ fontWeight: 600, color: '#E4E4E7', marginBottom: 4 }}>
                      {isEn ? 'Cross-Budget Transfers' : 'Pemakaian Lintas Pos'}
                    </div>
                    {crossBudget.count > 0 && (
                      <p style={{ margin: '0 0 4px' }}>
                        {isEn
                          ? `You covered a Fun shortfall ${crossBudget.count}× using `
                          : `Kamu menutup kekurangan Jajan ${crossBudget.count}× dengan `}
                        {[
                          crossBudget.fromMeals && formatIDR(crossBudget.fromMeals) + (isEn ? ' from Essentials' : ' dari Makan & Kuliah'),
                          crossBudget.fromReserve && formatIDR(crossBudget.fromReserve) + (isEn ? ' from Emergency' : ' dari Dana Darurat'),
                        ]
                          .filter(Boolean)
                          .join(isEn ? ' and ' : ' dan ')}
                        .
                      </p>
                    )}
                    {crossBudget.fromFun > 0 && (
                      <p style={{ margin: 0 }}>
                        {isEn
                          ? `You also moved ${formatIDR(crossBudget.fromFun)} from Fun into Essentials.`
                          : `Kamu juga memakai ${formatIDR(crossBudget.fromFun)} dari Jajan untuk Makan & Kuliah.`}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Accordion B: Key Turning Points */}
          {topTurningPoints.length > 0 && (
            <div style={{ ...calmCardStyle, overflow: 'hidden' }}>
              {renderAccordionHeader(
                'turningPoints',
                <Sparkles size={14} color="#7DD3FC" />,
                isEn ? 'Key Turning Points' : 'Keputusan Paling Berdampak',
                `${chronologicalFeed.length} ${isEn ? 'decisions' : 'pilihan'}`
              )}
              {openSection === 'turningPoints' && (
                <div style={{ padding: '12px 16px 16px', borderTop: '1px solid #22252D', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11.5, color: '#8B92A0' }}>
                      {showAllDecisions
                        ? isEn ? 'Showing all decisions' : 'Menampilkan semua keputusan'
                        : isEn ? 'Top 4 moments from your run' : '4 momen paling menentukan'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAllDecisions((v) => !v)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        padding: 0,
                        color: '#5EEAD4',
                        fontSize: 11.5,
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      {showAllDecisions
                        ? isEn ? 'Show highlights' : 'Tampilkan ringkas'
                        : isEn ? `View all (${chronologicalFeed.length})` : `Lihat semua (${chronologicalFeed.length})`}
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(showAllDecisions ? chronologicalFeed : topTurningPoints).map((item) =>
                      renderDecisionCard(item, !showAllDecisions)
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Accordion C: Behavioral Profile & Run Comparison */}
          <div style={{ ...calmCardStyle, overflow: 'hidden' }}>
            {renderAccordionHeader(
              'profile',
              <Compass size={14} color="#A5B4FC" />,
              isEn ? 'Behavioral Profile' : 'Profil Perilaku',
              dominant === 'none'
                ? isEn ? 'Balanced' : 'Terkendali'
                : isEn ? VULNERABILITY_LABELS[dominant].en : VULNERABILITY_LABELS[dominant].id
            )}
            {openSection === 'profile' && (
              <div style={{ padding: '14px 16px 18px', borderTop: '1px solid #22252D', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <p style={{ margin: 0, fontSize: 12, lineHeight: 1.6, color: '#9CA3AF' }}>
                  {isEn ? archetype.descEn : archetype.descId}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {behavioralDimensions.map((dim) => (
                    <div
                      key={dim.label}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 2,
                        background: '#181B21',
                        border: '1px solid #262A33',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 10,
                        fontSize: 12,
                      }}
                    >
                      <span style={{ color: '#8B92A0', flexShrink: 0 }}>{dim.label}</span>
                      <span style={{ color: '#E4E4E7', fontWeight: 500, textAlign: 'right' }}>{dim.value}</span>
                    </div>
                  ))}
                </div>

                <div style={{ fontSize: 12, color: '#9CA3AF' }}>
                  {t.detectedPattern}:{' '}
                  <strong style={{ color: dominant === 'none' ? '#5EEAD4' : '#FCD34D', fontWeight: 600 }}>
                    {dominant === 'none'
                      ? t.noPattern
                      : isEn
                        ? VULNERABILITY_LABELS[dominant].en
                        : VULNERABILITY_LABELS[dominant].id}
                  </strong>
                </div>

                <div style={{ paddingTop: 12, borderTop: '1px solid #22252D', fontSize: 12, lineHeight: 1.6, color: '#D4D4D8' }}>
                  <div style={{ fontWeight: 600, color: '#F4F4F5', marginBottom: 4 }}>
                    {isEn ? 'Early (Sep 2–3) vs Later Decisions' : 'Perbandingan Awal (2–3 Sep) vs Setelahnya'}
                  </div>
                  {comparison ? (
                    <>
                      <p style={{ margin: '0 0 4px' }}>{comparison}</p>
                      <div style={{ fontSize: 11, color: '#71717A' }}>
                        {isEn
                          ? 'Counts only decisions where both free and paid options were affordable.'
                          : 'Hanya menghitung keputusan saat opsi gratis dan berbayar sama-sama terjangkau.'}
                      </div>
                    </>
                  ) : (
                    <p style={{ margin: 0, color: '#8B92A0' }}>
                      {isEn
                        ? 'Insufficient matched early-vs-late evidence in this run to claim a behavioral shift.'
                        : 'Bukti perbandingan keputusan awal dan akhir belum mencukupi di run ini untuk menyimpulkan perubahan pola.'}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Accordion C2: Side-by-Side Attempt Comparison (shown when 2+ runs exist) */}
          {comparedRun && (
            <div style={{ ...calmCardStyle, overflow: 'hidden' }}>
              {renderAccordionHeader(
                'compare',
                <ArrowLeftRight size={14} color="#5EEAD4" />,
                isEn ? 'Compare Attempts' : 'Bandingkan Percobaan',
                `#${comparedRun.attemptNumber} vs #${game.attemptNumber}`
              )}
              {openSection === 'compare' && (
                <div style={{ padding: '14px 16px 18px', borderTop: '1px solid #22252D', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {comparablePastRuns.length > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 11, color: '#8B92A0' }}>
                        {isEn ? 'Compare against:' : 'Bandingkan dengan:'}
                      </span>
                      {comparablePastRuns.map((r) => {
                        const active = comparedRun.id === r.id
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setCompareRunId(r.id)}
                            style={{
                              padding: '3px 8px',
                              borderRadius: 2,
                              border: `1px solid ${active ? 'rgba(94,234,212,0.5)' : '#2A2D36'}`,
                              background: active ? 'rgba(15,118,110,0.28)' : '#181B21',
                              color: active ? '#FFFFFF' : '#9CA3AF',
                              fontSize: 11,
                              fontWeight: 500,
                              cursor: 'pointer',
                            }}
                          >
                            Run #{r.attemptNumber}
                          </button>
                        )
                      })}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr 1fr', gap: 8, fontSize: 11.5, paddingBottom: 8, borderBottom: '1px solid #22252D' }}>
                    <span style={{ color: '#71717A', fontWeight: 600 }}>{isEn ? 'Metric' : 'Metrik'}</span>
                    <span style={{ textAlign: 'right', color: '#9CA3AF', fontWeight: 600 }}>
                      Run #{comparedRun.attemptNumber}
                    </span>
                    <span style={{ textAlign: 'right', color: '#5EEAD4', fontWeight: 600 }}>
                      {isEn ? `Run #${game.attemptNumber} (Now)` : `Run #${game.attemptNumber} (Ini)`}
                    </span>
                  </div>

                  {[
                    {
                      label: isEn ? 'Strategy' : 'Strategi',
                      prev: comparedRun.unbudgetedMode
                        ? isEn ? 'Unbudgeted' : 'Tanpa Pos'
                        : isEn ? '3-Bucket' : '3 Pos',
                      curr: game.unbudgetedMode
                        ? isEn ? 'Unbudgeted' : 'Tanpa Pos'
                        : isEn ? '3-Bucket' : '3 Pos',
                    },
                    {
                      label: isEn ? 'Emergency Plan' : 'Alokasi Darurat',
                      prev: comparedRun.unbudgetedMode ? 'Rp0' : formatIDR(comparedRun.allocation.emergency),
                      curr: game.unbudgetedMode ? 'Rp0' : formatIDR(game.allocation.emergency),
                    },
                    {
                      label: isEn ? 'Outcome' : 'Hasil',
                      prev: isEn ? ENDING_META[comparedRun.ending].titleEn : ENDING_META[comparedRun.ending].titleId,
                      curr: isEn ? meta.titleEn : meta.titleId,
                    },
                    {
                      label: isEn ? 'Ending Cash' : 'Sisa Dana',
                      prev: formatIDR(Math.max(0, comparedRun.finalBalance) + Math.max(0, comparedRun.finalSavings)),
                      curr: formatIDR(ledgerSummary.finalTotal),
                    },
                    {
                      label: t.debt,
                      prev: formatIDR(comparedRun.finalDebt),
                      curr: formatIDR(game.debt),
                    },
                    {
                      label: 'SLIK OJK',
                      prev: comparedRun.slikCode ?? 'Kol 1',
                      curr: pillars.slik.code,
                    },
                    {
                      label: t.stress,
                      prev: `${comparedRun.finalStress}%`,
                      curr: `${game.stress}%`,
                    },
                    {
                      label: isEn ? 'Decision Quality' : 'Kualitas Keputusan',
                      prev: `${comparedRun.decisionQualityScore ?? comparedRun.resilienceScore}/100`,
                      curr: `${game.decisionQualityScore}/100`,
                    },
                    {
                      label: t.score,
                      prev: `${comparedRun.resilienceScore}/100`,
                      curr: `${game.resilienceScore}/100`,
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1.1fr 1fr 1fr',
                        gap: 8,
                        fontSize: 11.5,
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ color: '#8B92A0' }}>{row.label}</span>
                      <span className="tabular-nums" style={{ textAlign: 'right', color: '#9CA3AF' }}>
                        {row.prev}
                      </span>
                      <span className="tabular-nums" style={{ textAlign: 'right', fontWeight: 600, color: '#FAFAFA' }}>
                        {row.curr}
                      </span>
                    </div>
                  ))}

                  {(() => {
                    const scoreDiff = game.resilienceScore - comparedRun.resilienceScore
                    const debtDiff = game.debt - comparedRun.finalDebt
                    return (
                      <div
                        style={{
                          marginTop: 4,
                          padding: '9px 11px',
                          borderRadius: 2,
                          background: '#181B21',
                          border: '1px solid #262A33',
                          fontSize: 11.5,
                          lineHeight: 1.5,
                          color: '#CBD5E1',
                        }}
                      >
                        {scoreDiff > 0
                          ? isEn
                            ? `Resilience improved by +${scoreDiff} pts${debtDiff < 0 ? ` and debt dropped by ${formatIDR(Math.abs(debtDiff))}` : ''} compared to Run #${comparedRun.attemptNumber}.`
                            : `Skor ketahanan naik +${scoreDiff} poin${debtDiff < 0 ? ` dan utang turun ${formatIDR(Math.abs(debtDiff))}` : ''} dibanding Run #${comparedRun.attemptNumber}.`
                          : scoreDiff < 0
                            ? isEn
                              ? `Resilience was ${Math.abs(scoreDiff)} pts lower than Run #${comparedRun.attemptNumber} — compare your strategy and shock choices above.`
                              : `Skor ketahanan turun ${Math.abs(scoreDiff)} poin dari Run #${comparedRun.attemptNumber} — lihat perbedaan strategi dan respons krisis di atas.`
                            : isEn
                              ? `Same overall resilience score as Run #${comparedRun.attemptNumber} — check stress and cash buffer differences above.`
                              : `Skor ketahanan sama dengan Run #${comparedRun.attemptNumber} — bandingkan sisa kas dan stres di atas.`}
                      </div>
                    )
                  })()}
                </div>
              )}
            </div>
          )}

          {/* Accordion D: What If? & 3-Way Shock Consequence Timeline */}
          <div style={{ ...calmCardStyle, overflow: 'hidden' }}>
            {renderAccordionHeader(
              'whatIf',
              <SlidersHorizontal size={14} color="#FCD34D" />,
              isEn ? 'What If? & 3-Way Paths' : 'Bagaimana Jika? & 3 Jalur',
              isEn ? 'Compare paths' : 'Bandingkan jalur'
            )}
            {openSection === 'whatIf' && (
              <div style={{ padding: '14px 16px 18px', borderTop: '1px solid #22252D', display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Fast-Forward 3-Way Consequence Comparison (Same Shock: Budget-First vs Loan App vs Gambling) */}
                {(() => {
                  const shockRef = ledgerSummary.byCat.emergency >= 300000 ? ledgerSummary.byCat.emergency : 1250000
                  const loanRepay = Math.round((shockRef * 1.38) / 10000) * 10000
                  const gambleLoss = Math.round((shockRef * 0.45) / 10000) * 10000
                  const actualPath: 'budget' | 'loan' | 'gamble' = game.tookJudol
                    ? 'gamble'
                    : game.tookPinjol
                      ? 'loan'
                      : 'budget'

                  const threePaths = [
                    {
                      id: 'budget' as const,
                      title: isEn ? 'Path 1 · Budget-First & Reserve' : 'Jalur 1 · Budget & Dana Darurat',
                      accent: '#5EEAD4',
                      border: 'rgba(94, 234, 212, 0.3)',
                      timeline: isEn
                        ? `Day 1: Absorb ${formatIDR(shockRef)} from reserve / cuts → Month 2: Rp0 debt, SLIK OJK Kol 1, full recovery room.`
                        : `Hari 1: Tutup ${formatIDR(shockRef)} dari dana darurat / kompromi → Bulan 2: Utang Rp0, SLIK OJK Kol 1, ruang pulih aman.`,
                    },
                    {
                      id: 'loan' as const,
                      title: isEn ? 'Path 2 · Online Loan / PayLater' : 'Jalur 2 · Pinjol / PayLater',
                      accent: '#FCA5A5',
                      border: 'rgba(248, 113, 113, 0.3)',
                      timeline: isEn
                        ? `Day 1: Instant cash minus ~20% admin fee → Month 2: Total obligation balloons to ~${formatIDR(loanRepay)}, risk of Kol 2–5 & DC stress.`
                        : `Hari 1: Cair cepat tapi terpotong admin ~20% → Bulan 2: Total tagihan membengkak jadi ~${formatIDR(loanRepay)}, risiko Kol 2–5 & tekanan DC.`,
                    },
                    {
                      id: 'gamble' as const,
                      title: isEn ? 'Path 3 · Online Gambling ("Quick Fix")' : 'Jalur 3 · Judi Online ("Jalan Pintas")',
                      accent: '#D8B4FE',
                      border: 'rgba(192, 132, 252, 0.3)',
                      timeline: isEn
                        ? `Day 1: Small early win hooks dopamine → Week 2: Turnover lock & drain erase ~${formatIDR(gambleLoss)} while the ${formatIDR(shockRef)} bill stays unpaid.`
                        : `Hari 1: Menang kecil awal memicu dopamin → Minggu 2: Kunci WD & RTP rendah menguras ~${formatIDR(gambleLoss)}, sementara tagihan ${formatIDR(shockRef)} tetap belum lunas.`,
                    },
                  ]

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 600, color: '#F4F4F5' }}>
                        {isEn
                          ? `Same Shock (${formatIDR(shockRef)}), Three Outcomes`
                          : `Krisis yang Sama (${formatIDR(shockRef)}), Tiga Arah Konsekuensi`}
                      </div>
                      {threePaths.map((p) => {
                        const isMine = actualPath === p.id
                        return (
                          <div
                            key={p.id}
                            style={{
                              padding: '10px 12px',
                              borderRadius: 2,
                              background: isMine ? '#181C22' : '#14161B',
                              border: `1px solid ${isMine ? p.border : '#24272F'}`,
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 4,
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                              <span style={{ fontSize: 11.5, fontWeight: 600, color: p.accent }}>{p.title}</span>
                              {isMine && (
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 600,
                                    color: p.accent,
                                    padding: '1px 6px',
                                    borderRadius: 2,
                                    border: `1px solid ${p.border}`,
                                  }}
                                >
                                  {isEn ? 'Your Path' : 'Jalurmu'}
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 11.5, lineHeight: 1.5, color: '#CBD5E1' }}>{p.timeline}</div>
                          </div>
                        )
                      })}
                    </div>
                  )
                })()}

                <div style={{ height: 1, background: '#22252D' }} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 600, color: '#E4E4E7' }}>
                    {isEn ? 'Quick Arithmetic Counterfactuals' : 'Simulasi Aritmetika Cepat'}
                  </div>
                  {whatIfOptions.map((opt) => {
                    const active = selectedWhatIf === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedWhatIf(active ? null : opt.id)}
                        style={{
                          textAlign: 'left',
                          padding: '11px 12px',
                          borderRadius: 2,
                          border: `1px solid ${active ? 'rgba(94,234,212,0.45)' : '#262A33'}`,
                          background: active ? 'rgba(15,118,110,0.2)' : '#181B21',
                          color: '#E4E4E7',
                          fontSize: 12,
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <div style={{ fontWeight: 500, color: active ? '#FFFFFF' : '#D4D4D8', lineHeight: 1.4 }}>
                          {isEn ? opt.labelEn : opt.labelId}
                        </div>
                        {active && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                            <div className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 600, color: opt.newCash >= 0 ? '#5EEAD4' : '#FCA5A5' }}>
                              {isEn ? 'Est. Final Cash: ' : 'Est. Sisa Dana: '}
                              {formatIDR(opt.newCash)}
                              {opt.newDebt > 0 ? ` · ${t.debt} ${formatIDR(opt.newDebt)}` : ''}
                            </div>
                            <div style={{ fontSize: 11.5, color: '#CBD5E1', lineHeight: 1.5 }}>
                              {isEn ? opt.noteEn : opt.noteId}
                            </div>
                          </div>
                        )}
                      </button>
                    )
                  })}
                  <div style={{ fontSize: 11, color: '#71717A', paddingTop: 2 }}>
                    {isEn
                      ? 'Direct arithmetic estimate only—not a full re-simulation of alternate branches.'
                      : 'Estimasi aritmetika langsung — bukan simulasi ulang seluruh percabangan cerita.'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 5. Calm Primary CTA */}
        <button
          type="button"
          onClick={replayNewAttempt}
          className="m-btn"
          style={{
            width: '100%',
            padding: '13px 16px',
            marginTop: 4,
            background: '#0F766E',
            borderColor: '#14B8A6',
            color: '#FFFFFF',
            fontSize: 13.5,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            flexShrink: 0,
            cursor: 'pointer',
          }}
        >
          <RotateCcw size={15} />
          {t.replayBtn}
        </button>
      </div>
    </div>
  )
}
