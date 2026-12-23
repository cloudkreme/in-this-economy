import { useMemo, useState } from 'react'
import { reflection } from '../../engine/adaptive'
import {
  AlertTriangle,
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
  thriving: { titleId: 'Finansial Tangguh', titleEn: 'Financially Resilient', accent: '#6EE7B7', sceneKey: 'victory' },
  survived: { titleId: 'Berhasil Bertahan', titleEn: 'Survived the Run', accent: '#7DD3FC', sceneKey: 'victory' },
  burnout: { titleId: 'Dompet Aman, Tapi Burnout', titleEn: 'Safe Wallet, Burned Out', accent: '#FCD34D', sceneKey: 'lifestyle-drain' },
  debt_spiral: { titleId: 'Terjebak Spiral Pinjol', titleEn: 'Online Debt Spiral', accent: '#FCA5A5', sceneKey: 'pinjol' },
  gambling_spiral: { titleId: 'Terkuras Jebakan Judol', titleEn: 'Gambling / Gacha Spiral', accent: '#D8B4FE', sceneKey: 'judol' },
  bankrupt: { titleId: 'Krisis Finansial', titleEn: 'Financial Crisis', accent: '#FCA5A5', sceneKey: 'shock-laptop' },
}

const TONE_COLOR = {
  good: '#6EE7B7',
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

  const [selectedPointIdx, setSelectedPointIdx] = useState<number | null>(null)
  const [selectedWhatIf, setSelectedWhatIf] = useState<string | null>(null)
  const [showAllDecisions, setShowAllDecisions] = useState(false)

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

  // Solid lower background seamlessly matched to the ending illustration's floor palette
  const tintRgb = getSceneTintRgb(meta.sceneKey)
  const solidBg = `rgb(${tintRgb})`

  // 100%-Reconciled Ledger Breakdown: initialBalanceTotal + sum(in) - sum(out) === balance + savings!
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

  // Top 3–5 Most Impactful Decisions (Turning Points)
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

    return opts.slice(0, 3)
  }, [game.balance, game.savings, game.debt, ledgerSummary])

  // Separate Track-3 Equity Metrics: External Hardship & Recovery Ability
  const externalHardshipLabel =
    game.externalHardship >= 2 || game.persona.tierId === 'ketat'
      ? { id: 'Tinggi', en: 'High', tone: 'warn' as const }
      : game.externalHardship >= 1
        ? { id: 'Sedang', en: 'Moderate', tone: 'warn' as const }
        : { id: 'Normal', en: 'Standard', tone: 'good' as const }

  const recoveryLabel =
    game.debt === 0 && (game.balance + game.savings) >= 250000
      ? { id: 'Kuat', en: 'Strong', tone: 'good' as const }
      : game.debt === 0
        ? { id: 'Stabil', en: 'Steady', tone: 'warn' as const }
        : { id: 'Tertekan', en: 'Strained', tone: 'bad' as const }

  // Multi-Dimensional Behavioral Profile (meaningful even for disciplined players!)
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
              : 'Sering tergoda promo & transaksi kecil'
            : isEn
              ? 'Controlled on small daily offers'
              : 'Terkendali menghadapi tawaran impulsif',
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
                ? `Selective & intentional (${hobbyPct}% of funds)`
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
              ? `Allocated ${formatIDR(socialOut)} for friends/family`
              : `Mengalokasikan ${formatIDR(socialOut)} untuk teman/keluarga`
            : isEn
              ? 'Mostly kept social costs at Rp0'
              : 'Mayoritas pengeluaran relasi di Rp0',
      },
      {
        label: isEn ? 'Risk & Credit Response' : 'Respons Risiko & Kredit',
        value: game.judolExposure.usedOwnMoney
          ? isEn
            ? 'Tried online gambling with own cash'
            : 'Sempat mencoba judi online pakai dana sendiri'
          : game.judolExposure.triedOtherPhone
            ? isEn
              ? 'Tried via a friend’s phone, stayed off own cash'
              : 'Sempat coba di HP teman, tidak lanjut uang sendiri'
            : game.hadCreditFacility
              ? isEn
                ? 'Used credit/PayLater during the run'
                : 'Menggunakan fasilitas kredit/PayLater'
              : isEn
                ? 'Stayed completely off credit & gambling'
                : 'Sepenuhnya menjauhi kredit & judi online',
      },
    ]
  }, [game, ledgerSummary, isEn])

  // Minimalist Financial Trajectory SVG Geometry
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

    const W = 326
    const H = 108
    const padX = 10
    const padY = 12
    const maxVal = Math.max(
      500000,
      ...pts.map((p) => Math.max(p.balance + p.savings, p.debt))
    )
    const xAt = (i: number) =>
      pts.length === 1 ? padX : padX + (i / (pts.length - 1)) * (W - padX * 2)
    const yAt = (v: number) => H - padY - (Math.max(0, v) / maxVal) * (H - padY * 2)

    const totalPath = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p.balance + p.savings).toFixed(1)}`)
      .join(' ')
    const debtPath = pts.some((p) => p.debt > 0)
      ? pts
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p.debt).toFixed(1)}`)
          .join(' ')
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
    selectedPointIdx !== null
      ? chartData.pts[selectedPointIdx]
      : chartData.pts[chartData.lowestIdx]

  const renderDecisionCard = (item: FeedEntry, showOutcome = false) => {
    const isFatal = item.impactLevel === 'fatal'
    const isWarn = item.impactLevel === 'warning'
    const balD = (item.choiceBalanceDelta ?? 0) + (item.funding ? Math.min(0, item.choiceSavingsDelta ?? 0) : 0)
    const debtD = item.choiceDebtDelta ?? 0
    return (
      <div
        key={item.id}
        style={{
          padding: '8px 10px',
          borderRadius: 2,
          background: isFatal
            ? 'rgba(239, 68, 68, 0.14)'
            : isWarn
              ? 'rgba(245, 158, 11, 0.09)'
              : 'rgba(255, 255, 255, 0.035)',
          border: isFatal
            ? '1px solid rgba(248, 113, 113, 0.5)'
            : isWarn
              ? '1px solid rgba(251, 191, 36, 0.28)'
              : '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <span style={{ fontSize: 10, fontWeight: 500, color: '#A1A1AA' }}>
            {formatSimDate(item.month, item.day, lang, true)}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {(balD !== 0 || debtD !== 0) && (
              <span
                className="tabular-nums"
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  color: debtD > 0 || balD < 0 ? '#FCA5A5' : '#6EE7B7',
                }}
              >
                {debtD > 0 ? `${t.debt} +${formatIDR(debtD)}` : `${balD > 0 ? '+' : ''}${formatIDR(balD)}`}
              </span>
            )}
            {isFatal && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  fontSize: 9.5,
                  fontWeight: 600,
                  color: '#FCA5A5',
                }}
              >
                <AlertTriangle size={9.5} />
                {isEn ? 'High Impact' : 'Dampak Besar'}
              </span>
            )}
          </span>
        </div>
        <div style={{ fontSize: 11.5, fontWeight: 600, color: isFatal ? '#FEE2E2' : '#F4F4F5', lineHeight: 1.38 }}>
          {item.choiceLabel}
        </div>
        {showOutcome && item.outcomeText && (
          <div style={{ fontSize: 11, lineHeight: 1.45, color: '#A1A1AA' }}>{item.outcomeText}</div>
        )}
      </div>
    )
  }

  return (
    <div
      className="phone-scroll animate-in"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: solidBg,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Clean 3D Ending Illustration — ONLY Run # & Score at top; character is 100% unobstructed */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 255,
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
            padding: '14px 18px 22px',
            background: `linear-gradient(180deg, rgba(${tintRgb},0.85) 0%, rgba(${tintRgb},0.35) 65%, rgba(${tintRgb},0) 100%)`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 500, color: '#E4E4E7' }}>
            Run #{game.attemptNumber} · {isEn ? game.persona.badgeEn : game.persona.badge}
          </span>
          <span className="tabular-nums" style={{ fontSize: 13, fontWeight: 600, color: meta.accent }}>
            {t.score} {game.resilienceScore}/100
          </span>
        </div>

        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 36,
            zIndex: 2,
            pointerEvents: 'none',
            background: `linear-gradient(180deg, rgba(${tintRgb},0) 0%, ${solidBg} 100%)`,
          }}
        />
      </div>

      {/* Solid Matched Lower Surface — All Debrief Content Below Illustration */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          background: solidBg,
          padding: '8px 18px 28px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          flex: 1,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: meta.accent, letterSpacing: '-0.02em' }}>
          {isEn ? meta.titleEn : meta.titleId}
        </h2>

        {/* Honest Non-Preachy Financial Archetype */}
        <div
          style={{
            padding: '10px 11px',
            borderRadius: 2,
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: archetype.accent }}>
            <UserCheck size={13} />
            {isEn ? archetype.titleEn : archetype.titleId}
          </div>
          <div style={{ fontSize: 12, lineHeight: 1.5, color: '#D4D4D8' }}>
            {isEn ? archetype.descEn : archetype.descId}
          </div>
        </div>

        {/* Track-3 Equity Split: Outcome vs Decision Quality vs External Circumstances vs Recovery */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
          <div style={{ padding: '8px 10px', borderRadius: 2, background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.09)' }}>
            <div style={{ fontSize: 10, color: '#A1A1AA' }}>{isEn ? 'Financial Outcome' : 'Hasil Finansial'}</div>
            <div className="tabular-nums" style={{ fontSize: 13, fontWeight: 600, color: '#FFFFFF', marginTop: 2 }}>
              {formatIDR(ledgerSummary.finalTotal)}
            </div>
            <div className="tabular-nums" style={{ fontSize: 10.5, color: game.debt > 0 ? '#FCA5A5' : '#A1A1AA', marginTop: 1 }}>
              {game.debt > 0 ? `${t.debt} ${formatIDR(game.debt)}` : isEn ? 'Debt-free' : 'Tanpa utang'}
            </div>
          </div>

          <div style={{ padding: '8px 10px', borderRadius: 2, background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.09)' }}>
            <div style={{ fontSize: 10, color: '#A1A1AA' }}>{isEn ? 'Decision Quality' : 'Kualitas Keputusan'}</div>
            <div className="tabular-nums" style={{ fontSize: 13, fontWeight: 600, color: game.decisionQualityScore >= 70 ? '#6EE7B7' : '#FCD34D', marginTop: 2 }}>
              {game.decisionQualityScore}/100
            </div>
            <div style={{ fontSize: 10.5, color: '#A1A1AA', marginTop: 1 }}>
              {isEn ? 'Independent of luck/tier' : 'Terpisah dari faktor nasib'}
            </div>
          </div>

          <div style={{ padding: '8px 10px', borderRadius: 2, background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.09)' }}>
            <div style={{ fontSize: 10, color: '#A1A1AA' }}>{isEn ? 'External Circumstances' : 'Tekanan Eksternal'}</div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: TONE_COLOR[externalHardshipLabel.tone], marginTop: 2 }}>
              {isEn ? externalHardshipLabel.en : externalHardshipLabel.id}
            </div>
            <div style={{ fontSize: 10.5, color: '#A1A1AA', marginTop: 1 }}>
              {isEn ? game.persona.badgeEn : game.persona.badge}
              {game.externalHardship > 0 ? ` · ${game.externalHardship} ${isEn ? 'incident' : 'insiden'}` : ''}
            </div>
          </div>

          <div style={{ padding: '8px 10px', borderRadius: 2, background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.09)' }}>
            <div style={{ fontSize: 10, color: '#A1A1AA' }}>{isEn ? 'Recovery Ability' : 'Daya Pulih'}</div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: TONE_COLOR[recoveryLabel.tone], marginTop: 2 }}>
              {isEn ? recoveryLabel.en : recoveryLabel.id}
            </div>
            <div style={{ fontSize: 10.5, color: '#A1A1AA', marginTop: 1 }}>
              {t.stress} {game.stress}%
            </div>
          </div>
        </div>

        {/* 3 Pilar Kehidupan (SLIK OJK · Akademik · Relasi) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 7 }}>
          <div style={{ padding: '8px 9px', borderRadius: 2, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ fontSize: 10, color: '#A1A1AA', display: 'flex', alignItems: 'center', gap: 4 }}>
              <ShieldCheck size={10} color={TONE_COLOR[pillars.slik.tone]} />
              SLIK OJK
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: TONE_COLOR[pillars.slik.tone], marginTop: 3 }}>
              {pillars.slik.code}
            </div>
            <div style={{ fontSize: 10.5, color: '#D4D4D8', marginTop: 1 }}>
              {isEn ? pillars.slik.statusEn : pillars.slik.statusId}
            </div>
          </div>

          <div style={{ padding: '8px 9px', borderRadius: 2, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ fontSize: 10, color: '#A1A1AA', display: 'flex', alignItems: 'center', gap: 4 }}>
              <GraduationCap size={10} color={TONE_COLOR[pillars.academic.tone]} />
              {isEn ? 'Academic' : 'Akademik'}
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: TONE_COLOR[pillars.academic.tone], marginTop: 3 }}>
              {pillars.academic.grade}
            </div>
            <div style={{ fontSize: 10.5, color: '#D4D4D8', marginTop: 1 }}>
              {isEn ? pillars.academic.statusEn : pillars.academic.statusId}
            </div>
          </div>

          <div style={{ padding: '8px 9px', borderRadius: 2, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ fontSize: 10, color: '#A1A1AA', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Heart size={10} color={TONE_COLOR[pillars.social.tone]} />
              {isEn ? 'Social' : 'Relasi'}
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: TONE_COLOR[pillars.social.tone], marginTop: 3 }}>
              {isEn ? pillars.social.statusEn : pillars.social.statusId}
            </div>
            <div style={{ fontSize: 10.5, color: '#D4D4D8', marginTop: 1 }}>
              {t.stress} {game.stress}%
            </div>
          </div>
        </div>

        {/* Accurate Simulated Credit Record Note */}
        <div
          style={{
            padding: '8px 10px',
            borderRadius: 2,
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
            fontSize: 11.5,
            lineHeight: 1.48,
            color: '#D4D4D8',
          }}
        >
          {isEn ? pillars.slik.impactEn : pillars.slik.impactId}
        </div>

        {/* 1 Clean Minimalist Financial Trajectory Line Chart */}
        <div style={{ paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: '#FFFFFF' }}>
              <TrendingUp size={12} color="#5EEAD4" />
              {isEn ? 'Financial Journey (2 Months)' : 'Perjalanan Finansial (2 Bulan)'}
            </div>
            <span style={{ fontSize: 10, color: '#A1A1AA' }}>
              {isEn ? 'Tap dots to inspect' : 'Klik titik untuk detail'}
            </span>
          </div>

          <div
            style={{
              padding: '8px 8px 6px',
              borderRadius: 2,
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <svg viewBox={`0 0 ${chartData.W} ${chartData.H}`} width="100%" height={108} style={{ display: 'block' }}>
              <line x1={10} y1={chartData.H - 12} x2={chartData.W - 10} y2={chartData.H - 12} stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, color: '#D4D4D8', marginTop: 4, paddingTop: 4, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span style={{ color: '#A1A1AA' }}>
                  {formatSimDate(activeChartPoint.month, activeChartPoint.day, lang, true)}
                  {selectedPointIdx === null ? (isEn ? ' · Lowest point' : ' · Titik terendah') : ''}
                </span>
                <span className="tabular-nums" style={{ fontWeight: 600, color: '#5EEAD4' }}>
                  {formatIDR(activeChartPoint.balance + activeChartPoint.savings)}
                  {activeChartPoint.debt > 0 ? ` · ${t.debt} ${formatIDR(activeChartPoint.debt)}` : ''}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Fair Categorized Financial Breakdown (100% Accounting Reconciled!) */}
        <div style={{ paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: '#FFFFFF' }}>
              <Receipt size={12} color="#5EEAD4" />
              {isEn ? 'Reconciled 2-Month Breakdown' : 'Rincian Arus Kas 2 Bulan'}
            </div>
            <span className="tabular-nums" style={{ fontSize: 10.5, color: '#A1A1AA' }}>
              {isEn ? 'Total funds: ' : 'Total dana: '}
              {formatIDR(ledgerSummary.totalAvailable)}
            </span>
          </div>

          <div style={{ height: 6, borderRadius: 2, overflow: 'hidden', display: 'flex', background: 'rgba(255,255,255,0.1)' }}>
            {ledgerSummary.rows.map((r) => (
              <div key={r.key} style={{ width: `${Math.max(1, r.pct)}%`, background: r.color }} />
            ))}
            <div
              style={{
                width: `${Math.max(0, Math.round((ledgerSummary.finalTotal / ledgerSummary.totalAvailable) * 100))}%`,
                background: '#10B981',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 11.5 }}>
            {ledgerSummary.rows.map((r) => (
              <div key={r.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ color: '#A1A1AA' }}>
                  <span style={{ color: r.color }}>■</span> {isEn ? r.en : r.id}
                </span>
                <span className="tabular-nums" style={{ fontWeight: 600, color: '#E4E4E7' }}>
                  {formatIDR(r.amount)} ({r.pct}%)
                </span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, paddingTop: 4, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <span style={{ color: '#A1A1AA' }}>
                <span style={{ color: '#10B981' }}>■</span>{' '}
                {game.unbudgetedMode
                  ? isEn
                    ? 'Remaining Balance'
                    : 'Saldo Tersisa'
                  : isEn
                    ? 'Remaining (Cash + Emergency)'
                    : 'Tersisa (Saldo + Darurat)'}
              </span>
              <span className="tabular-nums" style={{ fontWeight: 600, color: '#6EE7B7' }}>
                {formatIDR(ledgerSummary.finalTotal)} ({Math.round((ledgerSummary.finalTotal / ledgerSummary.totalAvailable) * 100)}%)
              </span>
            </div>
            <div className="tabular-nums" style={{ fontSize: 10.5, color: '#71717A', paddingTop: 2 }}>
              {isEn ? 'Check: ' : 'Rekonsiliasi: '}
              {formatIDR(game.initialBalanceTotal)} + {formatIDR(ledgerSummary.totalIn)} − {formatIDR(ledgerSummary.totalOut)} ={' '}
              {formatIDR(ledgerSummary.finalTotal)}
            </div>
          </div>
        </div>

        {/* Top 3–4 Most Impactful Turning Points + Expandable Full Log */}
        {topTurningPoints.length > 0 && (
          <div style={{ paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#FFFFFF' }}>
                {isEn ? 'Key Turning Points' : 'Keputusan Paling Berdampak'}
              </div>
              <button
                type="button"
                onClick={() => setShowAllDecisions((v) => !v)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  color: '#5EEAD4',
                  fontSize: 11,
                  fontWeight: 500,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  cursor: 'pointer',
                }}
              >
                {showAllDecisions
                  ? isEn
                    ? 'Hide full log'
                    : 'Ringkas'
                  : isEn
                    ? `All (${chronologicalFeed.length})`
                    : `Semua (${chronologicalFeed.length})`}
                {showAllDecisions ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {(showAllDecisions ? chronologicalFeed : topTurningPoints).map((item) =>
                renderDecisionCard(item, !showAllDecisions)
              )}
            </div>
          </div>
        )}

        {/* Interactive Counterfactual ("Bagaimana Jika...?" Arithmetic Explorer) */}
        <div style={{ paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: '#FFFFFF' }}>
            <SlidersHorizontal size={12} color="#5EEAD4" />
            {isEn ? 'What If? (Arithmetic Estimate)' : 'Bagaimana Jika? (Estimasi Aritmetika)'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {whatIfOptions.map((opt) => {
              const active = selectedWhatIf === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedWhatIf(active ? null : opt.id)}
                  style={{
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 2,
                    border: `1px solid ${active ? 'rgba(94,234,212,0.5)' : 'rgba(255,255,255,0.09)'}`,
                    background: active ? 'rgba(15,118,110,0.22)' : 'rgba(255,255,255,0.03)',
                    color: '#E4E4E7',
                    fontSize: 11.5,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ fontWeight: 500, color: active ? '#FFFFFF' : '#D4D4D8' }}>
                    {isEn ? opt.labelEn : opt.labelId}
                  </div>
                  {active && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, paddingTop: 3, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                      <div className="tabular-nums" style={{ fontSize: 12, fontWeight: 600, color: opt.newCash >= 0 ? '#6EE7B7' : '#FCA5A5' }}>
                        {isEn ? 'Est. Final Cash: ' : 'Est. Sisa Dana: '}
                        {formatIDR(opt.newCash)}
                        {opt.newDebt > 0 ? ` · ${t.debt} ${formatIDR(opt.newDebt)}` : ''}
                      </div>
                      <div style={{ fontSize: 11, color: '#CBD5E1', lineHeight: 1.45 }}>
                        {isEn ? opt.noteEn : opt.noteId}
                      </div>
                    </div>
                  )}
                </button>
              )
            })}
          </div>
          <div style={{ fontSize: 10.5, color: '#71717A' }}>
            {isEn
              ? 'Direct arithmetic estimate only—not a full re-simulation of alternate story branches.'
              : 'Estimasi aritmetika langsung — bukan simulasi ulang seluruh percabangan cerita.'}
          </div>
        </div>

        {/* Rich Multi-Dimensional Behavioral Profile + Early vs Late Comparison */}
        <div style={{ paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: '#FFFFFF' }}>
            <Compass size={12} color="#5EEAD4" />
            {isEn ? 'Behavioral Profile' : 'Profil Perilaku'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {behavioralDimensions.map((dim) => (
              <div
                key={dim.label}
                style={{
                  padding: '7px 9px',
                  borderRadius: 2,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.07)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 10,
                  fontSize: 11.5,
                }}
              >
                <span style={{ color: '#A1A1AA', flexShrink: 0 }}>{dim.label}</span>
                <span style={{ color: '#E4E4E7', fontWeight: 500, textAlign: 'right' }}>{dim.value}</span>
              </div>
            ))}
          </div>

          <div style={{ fontSize: 11, color: '#A1A1AA', paddingTop: 2 }}>
            {t.detectedPattern}:{' '}
            <strong style={{ color: dominant === 'none' ? '#6EE7B7' : '#FCD34D', fontWeight: 600 }}>
              {dominant === 'none'
                ? t.noPattern
                : isEn
                  ? VULNERABILITY_LABELS[dominant].en
                  : VULNERABILITY_LABELS[dominant].id}
            </strong>
          </div>
        </div>

        {/* Early vs Late Comparison (shows honest insufficient-evidence note when data is sparse) */}
        <section style={{ paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: 11.5, lineHeight: 1.5, color: '#D4D4D8' }}>
          <strong style={{ fontWeight: 600, color: '#FFFFFF', fontSize: 12 }}>
            {isEn ? 'Early (Sep 2–3) vs Later Decisions' : 'Perbandingan Awal (2–3 Sep) vs Setelahnya'}
          </strong>
          {comparison ? (
            <>
              <p style={{ margin: '4px 0' }}>{comparison}</p>
              <div style={{ fontSize: 10.5, color: '#71717A' }}>
                {isEn
                  ? 'Counts only decisions where both free and paid options were affordable.'
                  : 'Hanya menghitung keputusan saat opsi gratis dan berbayar sama-sama terjangkau.'}
              </div>
            </>
          ) : (
            <p style={{ margin: '4px 0', color: '#A1A1AA' }}>
              {isEn
                ? 'Insufficient matched early-vs-late evidence in this run to claim a behavioral shift.'
                : 'Bukti perbandingan keputusan awal dan akhir belum mencukupi di run ini untuk menyimpulkan perubahan pola.'}
            </p>
          )}
        </section>

        {!game.unbudgetedMode && (crossBudget.count > 0 || crossBudget.fromFun > 0) && (
          <section style={{ paddingTop: 10, borderTop: '1px solid rgba(255,255,255,.1)', fontSize: 12, lineHeight: 1.55 }}>
            <strong style={{ fontWeight: 600 }}>{isEn ? 'Spending across budgets' : 'Pemakaian lintas pos'}</strong>
            {crossBudget.count > 0 && (
              <p style={{ margin: '4px 0' }}>
                {isEn
                  ? 'You covered a Fun shortfall on ' + crossBudget.count + ' occasions using '
                  : 'Kamu menutup kekurangan Jajan sebanyak ' + crossBudget.count + ' kali dengan '}
                {[
                  crossBudget.fromMeals && formatIDR(crossBudget.fromMeals) + (isEn ? ' from Essentials' : ' dari Makan & Kuliah'),
                  crossBudget.fromReserve && formatIDR(crossBudget.fromReserve) + (isEn ? ' from the Emergency fund' : ' dari Dana Darurat'),
                ]
                  .filter(Boolean)
                  .join(isEn ? ' and ' : ' dan ')}
                .
              </p>
            )}
            {crossBudget.fromFun > 0 && (
              <p style={{ margin: '4px 0' }}>
                {isEn
                  ? 'You also used ' + formatIDR(crossBudget.fromFun) + ' from Fun for essentials.'
                  : 'Untuk Makan & Kuliah, kamu memakai ' + formatIDR(crossBudget.fromFun) + ' dari Jajan.'}
              </p>
            )}
          </section>
        )}

        {/* Insider X-Ray Breakdown — revealed ONLY at Debrief IF the player fell into Judol or Pinjol! */}
        {(game.tookJudol || game.tookPinjol) && (
          <div
            style={{
              padding: '10px 11px',
              borderRadius: 2,
              background: 'rgba(127, 29, 29, 0.25)',
              border: '1px solid rgba(248, 113, 113, 0.42)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              fontSize: 11.5,
              lineHeight: 1.5,
              color: '#E4E4E7',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: '#FCA5A5' }}>
              <AlertTriangle size={12} />
              {isEn ? 'Behind the Trap You Experienced' : 'Di Balik Layar Sistem yang Menjeratmu'}
            </div>
            {game.tookJudol && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div style={{ fontWeight: 600, color: '#FCD34D' }}>
                  {isEn ? 'How Online Gambling Algorithms Rig Outcomes:' : 'Cara Kerja Server Judol (Kenapa Selalu Kalah):'}
                </div>
                <div>
                  • <strong>Honeymoon RTP (~95%):</strong>{' '}
                  {isEn
                    ? 'Early spins are tuned to win so dopamine convinces you it is easy.'
                    : 'Putaran awal sengaja dibuat menang biar kamu yakin ini gampang.'}
                </div>
                <div>
                  • <strong>Withdraw Lock (Turnover 5×):</strong>{' '}
                  {isEn
                    ? 'Blocks early cash-outs until your wins cycle back into the house.'
                    : 'Mengunci penarikan dana agar kemenangan awal terus diputar lagi.'}
                </div>
                <div>
                  • <strong>Near-Miss & Drain Phase (~8% RTP):</strong>{' '}
                  {isEn
                    ? 'Displays "7 · 7 · ✕" near-misses while silently draining your entire deposit.'
                    : 'Menampilkan "7 · 7 · ✕" untuk memicu rasa tanggung sambil menguras seluruh modal.'}
                </div>
              </div>
            )}
            {game.tookPinjol && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div style={{ fontWeight: 600, color: '#FCA5A5' }}>
                  {isEn ? 'How Predatory Loans & PayLater Escalate:' : 'Cara Kerja Pinjol & PayLater Berbunga Tinggi:'}
                </div>
                <div>
                  • <strong>{isEn ? 'Upfront Fee Cut & High APR:' : 'Potongan Admin di Awal & Bunga Efektif:'}</strong>{' '}
                  {isEn
                    ? 'Upfront 18–24% admin cuts + monthly fees translate to 136%–570% annualized APR.'
                    : 'Potongan admin 18–24% + bunga/biaya layanan setara 136%–570% bunga efektif per tahun.'}
                </div>
                <div>
                  • <strong>{isEn ? 'Contacts & SLIK OJK Impact:' : 'Akses Kontak & Catatan SLIK OJK:'}</strong>{' '}
                  {isEn
                    ? 'Illegal apps scrape phonebooks for harassment, while licensed defaults lock SLIK OJK for 24+ months.'
                    : 'Aplikasi ilegal menyedot kontak untuk teror DC, sedangkan galbay legal mengunci skor SLIK OJK minimal 24 bulan.'}
                </div>
              </div>
            )}
          </div>
        )}

        {/* AI Behavioral Review */}
        <div style={{ paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: '#5EEAD4', marginBottom: 4 }}>
            <Sparkles size={12} />
            {t.aiReview}
          </div>
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.55, color: '#E4E4E7' }}>
            {game.aiDebrief}
          </p>
        </div>

        {previousRun && (
          <div style={{ paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: 11.5 }}>
            <div style={{ fontWeight: 600, color: '#A1A1AA', marginBottom: 5 }}>
              {previousRun.attemptNumber === game.attemptNumber
                ? isEn
                  ? 'Previous Run vs This Run'
                  : 'Run Sebelumnya vs Run Ini'
                : `Run #${previousRun.attemptNumber} vs Run #${game.attemptNumber}`}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
              <span style={{ color: '#A1A1AA' }}>{t.score}</span>
              <span className="tabular-nums" style={{ textAlign: 'right', color: '#D4D4D8' }}>{previousRun.resilienceScore}</span>
              <span className="tabular-nums" style={{ textAlign: 'right', fontWeight: 600, color: '#FFFFFF' }}>{game.resilienceScore}</span>
              <span style={{ color: '#A1A1AA' }}>{t.debt}</span>
              <span className="tabular-nums" style={{ textAlign: 'right', color: '#D4D4D8' }}>{formatIDR(previousRun.finalDebt)}</span>
              <span className="tabular-nums" style={{ textAlign: 'right', fontWeight: 600, color: '#FFFFFF' }}>{formatIDR(game.debt)}</span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={replayNewAttempt}
          className="m-btn"
          style={{
            width: '100%',
            padding: '12px 16px',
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
