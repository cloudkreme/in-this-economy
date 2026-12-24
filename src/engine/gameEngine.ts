import { paymentOptions, resolvePayment, type PaymentRoute } from './payment'
import { chooseMoment, continueMoment, momentReaction, observe, opening, shortfallChoice } from './adaptive'
import { FOLLOWUP_EVENTS, HEALTH_SHOCK_EVENT, PAYLATER_LIMIT_UP_EVENT, SNOWBALL_EVENTS } from './consequenceScenarios'
import { ESCALATION_EVENTS } from './escalationScenarios'
import { HOBBY_EVENTS } from './hobbyScenarios'
import { VULNERABILITY_LABELS, adaptGenderAddress } from './i18n'
import { EXTRA_MAJOR_EVENTS, GENDER_EVENTS, LIVING_EVENTS, MAJOR_EVENTS, getMajorOption } from './majorScenarios'
import {
  EXTERNAL_VICTIMIZATION_POOL,
  EXTRA_REALISM_EVENTS,
  PHASE2_FOLLOWUPS,
  RAKA_LEGIT_HANGOUT_EVENT,
  buildLowCashSurvivalEvent,
} from './phase2Scenarios'
import {
  EVERYDAY_POOL,
  FINAL_CHECK_EVENT,
  FOOD_DRINK_POOL,
  JUDOL_TEMPTATION_POOL,
  MAPAN_LIFESTYLE_POOL,
  PERSONAS,
  PERSONA_SIGNATURE_EVENTS,
  RECOVERY_POOL,
  SCAM_POOL,
  SHOCK_TEMPLATES,
  WINDFALL_POOL,
  buildFriendDebtFollowUpEvent,
  buildInstallmentDueEvent,
  buildJudolConsequenceEvent,
  buildLifestyleDrainEvent,
  buildPinjolConsequenceEvent,
  buildShockEventFromTemplate,
  buildUnfairSecondShockEvent,
} from './scenarios'
import type {
  ActiveHabit,
  BudgetAllocation,
  ChoiceEffect,
  CompletedRunRecord,
  EmotionalMemory,
  EndingType,
  FeedEntry,
  FinancialArchetypeId,
  FinancialTrajectoryPoint,
  FreelanceStatus,
  GameState,
  HabitKey,
  JudolExposure,
  Language,
  LedgerCategory,
  LedgerEntry,
  Persona,
  PlayerProfile,
  ProbabilisticOutcome,
  ScenarioChoice,
  ScenarioEvent,
  VulnerabilityKey,
  VulnerabilityProfile,
} from './types'

const BLOCKED_ENDORSEMENT_PATTERNS = [
  /cara daftar (pinjol|judol|slot)/i,
  /link (slot|gacor|pinjol)/i,
  /pasti menang/i,
  /rekomendasi aplikasi pinjol/i,
]

export function sanitizeEducationalText(text: string): string {
  for (const pattern of BLOCKED_ENDORSEMENT_PATTERNS) {
    if (pattern.test(text)) {
      return 'Keputusan finansialmu tercatat. Ingat: pinjaman online ilegal dan judi online selalu merancang sistem yang menguntungkan penyedia, bukan pemain.'
    }
  }
  return text
}

export function formatIDR(amount: number): string {
  const abs = Math.abs(Math.round(amount))
  const formatted = abs.toLocaleString('id-ID')
  return amount < 0 ? `-Rp${formatted}` : `Rp${formatted}`
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function emptyVulnerabilities(): VulnerabilityProfile {
  return {
    impulse_micro: 0,
    gacha_chase: 0,
    social_fomo: 0,
    comfort_coping: 0,
    credit_normalization: 0,
  }
}

export function emptyEmotionalMemory(): EmotionalMemory {
  return {
    socialConnection: 50,
    academicStrain: 20,
    emotionalFatigue: 15,
    unmetDesires: 10,
    familyPressure: 15,
    recentSetbacks: 0,
  }
}

export function emptyJudolExposure(): JudolExposure {
  return {
    witnessed: false,
    triedOtherPhone: false,
    usedOwnMoney: false,
    experiencedWin: false,
    experiencedLoss: false,
    chasedLoss: false,
    stoppedAfterInvolvement: false,
    rakaWonLastSeen: false,
  }
}

export function classifyLedgerCategory(
  ev: ScenarioEvent,
  choice: ScenarioChoice,
  ef: ChoiceEffect
): LedgerCategory {
  if (ef.ledgerCategory) return ef.ledgerCategory
  if (ev.id.startsWith('scam-') || ev.id.startsWith('followup-scam') || ev.id.startsWith('vic-')) {
    return 'loss_scam'
  }
  if (ef.repayDebt || ef.debtDelta || ef.pinjolPrincipal || choice.category === 'pinjol') {
    return 'debt_fees'
  }
  if (ef.judolBet || choice.category === 'judol') {
    return 'loss_scam'
  }
  if (ev.category === 'shock') {
    return 'emergency'
  }
  const id = ev.id.toLowerCase()
  const lbl = `${choice.label} ${choice.labelEn ?? ''}`.toLowerCase()
  if (
    id.includes('social-care') ||
    id.includes('errand') ||
    id.includes('family') ||
    id.includes('ortu') ||
    id.includes('pulang') ||
    id.includes('birthday') ||
    id.includes('rendy') ||
    id.includes('fajar') ||
    id.includes('mom') ||
    lbl.includes('ibu') ||
    lbl.includes('orang tua') ||
    lbl.includes('bunga') ||
    lbl.includes('sidang') ||
    lbl.includes('traktir') ||
    lbl.includes('kado')
  ) {
    return 'social_family'
  }
  if (ev.majorOnly || id.includes('major-') || id.includes('study-') || id.includes('kost') || id.includes('wifi') || id.includes('print') || id.includes('turnitin') || id.includes('ai-subs')) {
    return 'housing_academic'
  }
  if (id.includes('ride-') || id.includes('ojol') || id.includes('motor') || id.includes('commute') || id.includes('transport')) {
    return 'transport'
  }
  if (id.includes('food-') || id.includes('drink-') || id.includes('snack-') || id.includes('dinner') || id.includes('morning') || id.includes('midnight') || id.includes('groceries') || id.includes('warmindo') || id.includes('indomaret') || id.includes('masak') || id.includes('kopi')) {
    return choice.category === 'lifestyle' && (id.includes('kopi') || id.includes('boba') || id.includes('cafe') || id.includes('comfort'))
      ? 'hobby_fun'
      : 'daily_food'
  }
  if (choice.category === 'lifestyle' || id.startsWith('hob-') || id.includes('concert') || id.includes('kpop') || id.includes('gaming') || id.includes('anime') || id.includes('blindbox') || id.includes('film') || id.includes('fashion') || id.includes('travel') || id.includes('buku') || id.includes('fotografi') || id.includes('flashsale')) {
    return 'hobby_fun'
  }
  return 'daily_food'
}

export function getDominantVulnerability(v: VulnerabilityProfile): VulnerabilityKey | 'none' {
  const entries = Object.entries(v) as [VulnerabilityKey, number][]
  entries.sort((a, b) => b[1] - a[1])
  return entries[0] && entries[0][1] >= 18 ? entries[0][0] : 'none'
}

function pickRandomUnused<T extends { id: string }>(pool: T[], usedIds: string[]): T {
  const available = pool.filter((item) => !usedIds.includes(item.id))
  const source = available.length > 0 ? available : pool
  return source[Math.floor(Math.random() * source.length)]
}

/** Formats scaled Rupiah tokens inside narrative strings so text ALWAYS matches scaled chip amounts */
function scaleRupiahInText(text: string | undefined, scale: number): string | undefined {
  if (!text || scale <= 1.05) return text
  return text
    .replace(/Rp(\d+(?:\.\d{3})+)/g, (_m, numStr: string) => {
      const val = parseInt(numStr.replace(/\./g, ''), 10)
      if (!val || val < 25000) return _m
      const scaled = Math.round((val * scale) / 25000) * 25000
      return `Rp${scaled.toLocaleString('id-ID')}`
    })
    .replace(/Rp(\d+)(rb|k)\b/gi, (_m, numStr: string, suffix: string) => {
      const val = parseInt(numStr, 10) * 1000
      if (!val || val < 25000) return _m
      const scaled = Math.round((val * scale) / 25000) * 25000
      if (scaled >= 1000000 && scaled % 100000 === 0) {
        return `Rp${(scaled / 1000000).toFixed(1).replace('.', ',')}jt`
      }
      return `Rp${Math.round(scaled / 1000)}${suffix}`
    })
}

/**
 * Real-World Pricing Guard:
 * Everyday campus/food/minimarket/commute/print items NEVER inflate 2.2x just because a student is wealthy!
 * Only big-ticket shocks & major/hobby assets scale realistically (capped at 1.45x max).
 */
const KEEP_REAL_PRICE_PREFIXES = [
  'life-',
  'windfall-',
  'ev-windfall-',
  'paylater-due-',
  'friend-debt-followup-',
  'pinjol-dc-',
  'ev-food-',
  'ev-drink-',
  'ev-midnight-',
  'ev-morning-',
  'ev-comfort-',
  'ev-mundane-',
  'ev-dinner-',
  'ev-indomaret-',
  'ev-groceries-',
  'ev-macro-',
  'ev-motor-tire',
  'living-kost-listrik-wifi',
  'shock-health-maag',
  'major-soshum-riset',
  'branch-warmindo-',
  'branch-dinner-',
  'ev-judol-',
  'ev-mapan-',
  'sig-nyaman',
  'scam-',
  'followup-nyaman-audit',
  'followup-wifi-',
  'followup-foreshadowed-',
  'followup-mom-',
  'followup-warmindo-',
  'followup-fajar-',
  'followup-scam-',
  'followup-acquaintance',
  'followup-raka',
  'followup-foreshadowed-tour',
  'branch-raka',
  'branch-scam',
  'branch-sewa-rek',
  'branch-wave2-scam',
  'branch-task-',
  'branch-parlay-',
  'branch-afterparty-',
  'branch-crisis2-',
  'branch-fajar-',
  'branch-lunara',
  'followup-qris-',
  'followup-kw-',
  'followup-motor-',
  'followup-parlay-',
  'followup-parents-',
  'ev-raka-',
  'ev-breaking-point',
  'vic-',
  'unc-',
  'soc-',
  'own-',
  'surv-',
  'legit-',
  'shock-unfair-second',
  'm2-final-check',
]

function scaleEventForTier(ev: ScenarioEvent, scale: number): ScenarioEvent {
  if (scale <= 1.05 || KEEP_REAL_PRICE_PREFIXES.some((p) => ev.id.startsWith(p))) return ev
  const realisticScale = Math.min(1.45, scale)
  const r = (n?: number) => (n && Math.abs(n) >= 25000 ? Math.sign(n) * Math.round((Math.abs(n) * realisticScale) / 25000) * 25000 : n)
  return {
    ...ev,
    body: scaleRupiahInText(ev.body, realisticScale) ?? ev.body,
    bodyEn: scaleRupiahInText(ev.bodyEn, realisticScale),
    promptSummary: scaleRupiahInText(ev.promptSummary, realisticScale) ?? ev.promptSummary,
    promptSummaryEn: scaleRupiahInText(ev.promptSummaryEn, realisticScale),
    storyBeats: ev.storyBeats.map((b) => ({
      ...b,
      text: scaleRupiahInText(b.text, realisticScale) ?? b.text,
      textEn: scaleRupiahInText(b.textEn, realisticScale),
    })),
    shockAmount: r(ev.shockAmount),
    choices: ev.choices.map((c) => ({
      ...c,
      label: scaleRupiahInText(c.label, realisticScale) ?? c.label,
      labelEn: scaleRupiahInText(c.labelEn, realisticScale),
      sublabel: scaleRupiahInText(c.sublabel, realisticScale) ?? c.sublabel,
      sublabelEn: scaleRupiahInText(c.sublabelEn, realisticScale),
      outcomeText: scaleRupiahInText(c.outcomeText, realisticScale) ?? c.outcomeText,
      outcomeTextEn: scaleRupiahInText(c.outcomeTextEn, realisticScale),
      requiresBalance: r(c.requiresBalance),
      requiresSavings: r(c.requiresSavings),
      effect: {
        ...c.effect,
        balanceDelta: r(c.effect.balanceDelta),
        savingsDelta: r(c.effect.savingsDelta),
        debtDelta: r(c.effect.debtDelta),
        pinjolPrincipal: r(c.effect.pinjolPrincipal),
        judolBet: r(c.effect.judolBet),
        repayDebt: r(c.effect.repayDebt),
        installmentDelta: r(c.effect.installmentDelta),
        subscriptionDelta: r(c.effect.subscriptionDelta),
        lendFriendDelta: r(c.effect.lendFriendDelta),
      },
    })),
  }
}

/**
 * Single source of truth for effective monthly finances based on:
 * - Economic tier (persona)
 * - Living situation (kost pays rent; ortu pays Rp0 rent with realistic commuter allowance)
 * - University major (academic/lab/studio cost per month)
 */
export function computeEffectiveFinances(persona: Persona, profile: PlayerProfile) {
  const majorOpt = getMajorOption(profile.major)
  const academicCost = Math.round((majorOpt.monthlyAcademicCost * (persona.costScale > 1.5 ? 1.25 : 1)) / 25000) * 25000

  if (profile.living === 'ortu') {
    const monthlyIncome =
      persona.tierId === 'ketat' ? 1250000 : persona.tierId === 'nyaman' ? 3600000 : 1700000
    const fixedRent = 0
    const disposable = Math.max(500000, monthlyIncome - academicCost)
    return { monthlyIncome, fixedRent, academicCost, fixedTotal: academicCost, disposable }
  }

  const monthlyIncome = persona.monthlyIncome
  const fixedRent = persona.fixedRent
  const fixedTotal = fixedRent + academicCost
  const disposable = Math.max(500000, monthlyIncome - fixedTotal)
  return { monthlyIncome, fixedRent, academicCost, fixedTotal, disposable }
}

export function createInitialGameState(
  attemptNumber = 1,
  playerName = 'Mahasiswa',
  profile: PlayerProfile = {
    gender: 'cowok',
    living: 'kost',
    major: 'teknik',
    economicTier: 'menengah',
    hobbies: ['gaming', 'kopi'],
  },
  language: Language = 'id'
): GameState {
  const defaultPersona = PERSONAS.find((p) => p.tierId === profile.economicTier) ?? PERSONAS[1]
  const { disposable } = computeEffectiveFinances(defaultPersona, profile)
  return {
    language,
    phase: 'landing',
    playerName,
    profile,
    attemptNumber,
    persona: defaultPersona,
    unbudgetedMode: false,
    allocation: {
      needs: Math.round((disposable * 0.55) / 50000) * 50000,
      wants: Math.round((disposable * 0.25) / 50000) * 50000,
      emergency:
        disposable -
        Math.round((disposable * 0.55) / 50000) * 50000 -
        Math.round((disposable * 0.25) / 50000) * 50000,
    },
    month: 1,
    day: 1,
    turnIndex: 0,
    balance: 0,
    needsBalance: 0,
    wantsBalance: 0,
    savings: 0,
    debt: 0,
    stress: 15,
    resilienceScore: 50,
    observations: [],
    vulnerabilities: emptyVulnerabilities(),
    triggeredEscalations: [],
    tookPinjol: false,
    tookJudol: false,
    judolCount: 0,
    lifestyleCount: 0,
    funCount: 0,
    socialDeclineCount: 0,
    storyFlags: {},
    habits: {},
    healthRisk: 0,
    paylaterCount: 0,
    relationships: { rendy: 50, fajar: 50, naila: 50, dimas: 50, raka: 50, parents: 65 },
    parentsHelpUsed: 0,
    allowanceCutRatio: 0,
    spending: { essentials: 0, microLeaks: 0, debtAndScam: 0 },
    ledger: [],
    initialBalanceTotal: disposable,
    trajectory: [],
    emotionalMemory: emptyEmotionalMemory(),
    judolExposure: emptyJudolExposure(),
    freelanceStatus: 'none' as FreelanceStatus,
    hadCreditFacility: false,
    externalHardship: 0,
    decisionQualityScore: 62,
    monthlyInstallment: 0,
    monthlySubscriptions: 0,
    lentToFriend: 0,
    installmentEventFired: false,
    friendFollowUpFired: false,
    usedEventIds: [],
    usedEmergencyFund: false,
    dcHarassmentCount: 0,
    currentEvent: null,
    eventShownAt: Date.now(),
    feed: [],
    ending: null,
    aiDebrief: null,
  }
}

/**
 * Adaptive Behavioral Profiling Engine:
 * Finds the highest vulnerability that crossed the "first-hurdle" threshold (>= 18)
 * and hasn't triggered its Stage-2 escalation yet.
 */
function pickAdaptiveEscalation(
  state: GameState,
  month: number,
  day: number
): ScenarioEvent | null {
  if (state.observations.some(o => state.turnIndex - o.turn <= 2 &&
    (o.tailored || ['shock','temptation','escalation','consequence_judol','consequence_pinjol'].includes(o.topic)))) return null
  const entries = (Object.entries(state.vulnerabilities) as [VulnerabilityKey, number][])
    .filter(([key, score]) => score >= 18 && !state.triggeredEscalations.includes(key))
    .sort((a, b) => b[1] - a[1])

  // Also trigger comfort_coping if stress is high (>= 50%) even if not triggered explicitly
  if (entries.length === 0 && state.stress >= 50 && !state.triggeredEscalations.includes('comfort_coping')) {
    return { ...ESCALATION_EVENTS.comfort_coping, month, day }
  }

  if (entries.length === 0) return null
  const topKey = entries[0][0]
  return { ...ESCALATION_EVENTS[topKey], month, day }
}

function pickUnusedHobbyEvent(state: GameState, month: number, day: number): ScenarioEvent | null {
  const candidates = state.profile.hobbies
    .map((h) => HOBBY_EVENTS[h])
    .filter((ev): ev is Omit<ScenarioEvent, 'month' | 'day'> => Boolean(ev) && !state.usedEventIds.includes(ev.id))
  if (candidates.length === 0) return null
  const picked = candidates[Math.floor(Math.random() * candidates.length)]
  return { ...picked, month, day }
}

function pickUnusedMajorEvent(state: GameState, month: number, day: number): ScenarioEvent | null {
  const allMajor = [MAJOR_EVENTS[state.profile.major], ...(EXTRA_MAJOR_EVENTS[state.profile.major] ?? [])].filter(
    Boolean
  )
  const candidates = allMajor.filter((ev) => !state.usedEventIds.includes(ev.id))
  if (candidates.length === 0) return null
  const picked = candidates[Math.floor(Math.random() * candidates.length)]
  return { ...picked, month, day }
}

function pickUnusedLivingEvent(state: GameState, month: number, day: number): ScenarioEvent | null {
  const pool = LIVING_EVENTS[state.profile.living] ?? []
  const available = pool.filter((ev) => !state.usedEventIds.includes(ev.id))
  if (available.length === 0) return null
  const picked = available[Math.floor(Math.random() * available.length)]
  return { ...picked, month, day }
}

/** Dynamically builds the Parent Audit follow-up so Dad NEVER accuses a frugal student of partying or quotes the wrong allowance! */
function buildDynamicParentAuditEvent(state: GameState, month: number, day: number): ScenarioEvent {
  const base = FOLLOWUP_EVENTS.nyaman_parent_audit
  const { monthlyIncome, fixedRent, academicCost, fixedTotal, disposable } = computeEffectiveFinances(
    state.persona,
    state.profile
  )
  const incomeLabel = formatIDR(monthlyIncome)
  const fixedLabel = formatIDR(fixedTotal)
  const disposableLabel = formatIDR(disposable)
  const fixedDescId =
    fixedRent > 0
      ? `sewa kos (${formatIDR(fixedRent)}) + biaya rutin kuliah (${formatIDR(academicCost)})`
      : `biaya rutin & perlengkapan kuliah (${formatIDR(academicCost)})`
  const fixedDescEn =
    fixedRent > 0
      ? `rent (${formatIDR(fixedRent)}) + routine major costs (${formatIDR(academicCost)})`
      : `routine major & campus costs (${formatIDR(academicCost)})`

  const breakdownReplyBeat = {
    speaker: state.playerName.trim() || 'Aku',
    speakerEn: state.playerName.trim() || 'Me',
    text: `"Iya Yah, dari ${incomeLabel} itu kan ${fixedLabel} langsung kepotong buat ${fixedDescId} — jadi uang pegangan operasionalku bulan ini sebenarnya ${disposableLabel}..."`,
    textEn: `"Yeah Dad, out of ${incomeLabel}, ${fixedLabel} already goes straight to ${fixedDescEn}—so my actual usable cash this month is ${disposableLabel}..."`,
  }

  // Fair, proportional Parent Evaluation based on actual ledger spending!
  // Separates discretionary hobbies/impulse from social care (e.g. graduation flowers for a friend), daily meals, and academics.
  const discretionarySpent = state.ledger
    .filter((e) => e.direction === 'out' && (e.category === 'hobby_fun' || e.category === 'loss_scam'))
    .reduce((sum, e) => sum + e.amount, 0)
  const discretionaryRatio = discretionarySpent / Math.max(1, disposable)
  const actuallyOverspentLifestyle =
    discretionaryRatio >= 0.25 && discretionarySpent >= 350000

  if (actuallyOverspentLifestyle) {
    const discLabel = formatIDR(discretionarySpent)
    return {
      ...base,
      month,
      day,
      storyBeats: [
        {
          speaker: 'Telepon · Ayah',
          speakerEn: 'Phone Call · Dad',
          text: `"Kemarin kamu minta tambahan dana darurat, padahal jatah bulananmu ${incomeLabel}. Ayah sama Ibu lihat catatan pengeluaranmu — sekitar ${discLabel} keluar buat hiburan, belanja, dan nongkrong."`,
          textEn: `"You asked for an emergency bailout even on a ${incomeLabel} allowance. Your Mom and I reviewed your spending—around ${discLabel} went into fun, shopping, and hangouts."`,
        },
        breakdownReplyBeat,
        base.storyBeats[1],
      ],
    }
  }

  // Fair response for careful/moderate players who hit a sudden shock!
  return {
    ...base,
    month,
    day,
    storyBeats: [
      {
        speaker: 'Telepon · Ayah',
        speakerEn: 'Phone Call · Dad',
        text: state.unbudgetedMode
          ? `"Kemarin kamu minta talangan darurat padahal jatah bulananmu ${incomeLabel}. Ayah lihat pengeluaran harianmu sebenarnya terjaga dan nggak boros — cuma karena semua uangmu masih gabung di satu rekening tanpa cadangan khusus, pas kejadian mendadak langsung kelabakan."`
          : `"Kemarin kamu minta talangan darurat padahal jatah bulananmu ${incomeLabel}. Ayah lihat pengeluaran harianmu sebenarnya terjaga dan nggak boros — cuma bantalan Dana Daruratmu kemarin memang belum cukup buat nutup kejadian mendadak sebesar itu."`,
        textEn: state.unbudgetedMode
          ? `"You needed an emergency bailout on a ${incomeLabel} allowance. Looking at your spending, you were actually reasonable—yet keeping all your cash in one pool without a dedicated buffer meant a sudden shock caught you off guard."`
          : `"You needed an emergency bailout on a ${incomeLabel} allowance. Looking at your spending, you were actually reasonable—yet your emergency reserve was not deep enough for a shock that size."`,
      },
      breakdownReplyBeat,
      {
        speaker: 'Telepon · Ayah',
        speakerEn: 'Phone Call · Dad',
        text: '"Ayah ngerti ada biaya tetap buat kuliah dan kejadian kemarin juga mendadak. Tapi biar kamu terbiasa punya bantalan sendiri, mulai bulan depan nggak ada talangan tambahan di luar bulanan, dan sebagian jatah bulan ini Ayah potong buat nutup talangan kemarin."',
        textEn: '"I get that fixed college costs take a chunk and yesterday caught you by surprise. Still, to help you build your own buffer, there will be no more extra bailouts, and we are deducting part of this month’s transfer to cover yesterday’s help."',
      },
    ],
    promptSummary: 'Ayah mengakui pengeluaranmu wajar, tapi tetap memotong sebagian jatah untuk menutup talangan kemarin. Sikapmu?',
    promptSummaryEn: 'Dad acknowledges your spending was reasonable, yet still deducts part of your allowance to cover the bailout. Your call?',
    choices: [
      {
        ...base.choices[0],
        label: 'Terima potongan & mulai sisihkan cadangan dari saldo',
        labelEn: 'Accept the deduction and start building a personal buffer',
        sublabel: '"Wajar sih, kemarin memang belum punya cadangan cukup buat musibah mendadak."',
        sublabelEn: '"Fair enough—I did not have enough buffer ready for a sudden shock."',
      },
      {
        ...base.choices[1],
        label: 'Aktifkan limit PayLater sebagai cadangan dadakan',
        labelEn: 'Activate a PayLater limit as a quick backup buffer',
        sublabel: '"Biar nggak perlu minta ke rumah lagi kalau ada kejadian mendadak."',
        sublabelEn: '"So I do not have to ask home again if another surprise hits."',
      },
    ],
  }
}

/** Adapts Wave 2 of the deceptive freelance offer (upfront-DP hook, zero KTP/OTP in Stage 1!) to Wave 1 history */
function buildDynamicFreelanceWave2Event(state: GameState, month: number, day: number): ScenarioEvent {
  const base = FOLLOWUP_EVENTS.rejected_freelance_scam
  const status = state.freelanceStatus

  if (status === 'ignored') {
    return {
      ...base,
      month,
      day,
      storyBeats: [
        base.storyBeats[0],
        base.storyBeats[1],
        {
          speaker: 'Aku (dalam hati)',
          speakerEn: 'Me (internally)',
          text: 'Kemarin aku sempat lewatin info freelance di grup karena masih longgar. Sekarang mereka bahkan mau transfer DP Rp150rb duluan sebelum aku mulai kerja — lumayan banget buat nambah napas bulan ini.',
          textEn: 'I skipped the campus job post earlier when cash felt fine. Now a new studio wants to transfer a Rp150k deposit FIRST before I even start—tempting breathing room.',
        },
      ],
    }
  }

  if (status === 'declined_busy') {
    return {
      ...base,
      month,
      day,
      storyBeats: [
        base.storyBeats[0],
        base.storyBeats[1],
        {
          speaker: 'Aku (dalam hati)',
          speakerEn: 'Me (internally)',
          text: 'Kemarin aku terpaksa mundur dari tawaran kerja sampingan karena sibuk kuliah. Sekarang ada proyek kilat 1 jam aja yang berani bayar DP Rp150rb di muka — apa ini kesempatan yang pas?',
          textEn: 'I had to turn down that earlier side gig because classes were packed. Now a 1-hour urgent job offers Rp150k upfront—maybe this one actually fits?',
        },
      ],
    }
  }

  if (status === 'declined_suspicious') {
    return {
      ...base,
      month,
      day,
      storyBeats: [
        base.storyBeats[0],
        base.storyBeats[1],
        {
          speaker: 'Aku (dalam hati)',
          speakerEn: 'Me (internally)',
          text: 'Bulan lalu aku baru aja memblokir agensi yang mencurigakan... tapi kali ini nama studionya beda, nggak minta KTP sama sekali, dan malah mereka yang transfer Rp150rb duluan ke rekeningku. Beneran beda nggak ya?',
          textEn: 'Last month I blocked a shady agency... yet this is a different studio, zero ID requests, and THEY send Rp150k to my account first. Could this one actually be legit?',
        },
      ],
    }
  }

  return { ...base, month, day }
}

function pickFollowUpEvent(state: GameState, month: number, day: number): ScenarioEvent | null {
  const orderedFlags = [
    'nyaman_parent_audit',
    'raka_kondar_persists',
    'parents_strained_crisis2',
    'scanned_alt_qris',
    'dito_reunion_met',
    'kw_charger_fragile',
    'motor_brake_worn',
    'won_parlay_once',
    'teknik_laptop_delayed',
    'mom_cart_reimburse',
    'ardi_crypto_delayed',
    'skipped_kos_wifi',
    'declined_raka_warkop',
    'raka_helped_me',
    'rejected_freelance_scam',
    'owe_fajar_game',
    'warmindo_friend_owes',
    'declined_rendy_kos',
    'gaming_skipped',
    'skipped_pulang_kampung',
    'ukm_declined',
    'seen_tour_rumor',
    'seen_cafe_opening',
    'seen_parttime_board',
    'seen_flashsale_ad',
  ]
  for (const flag of orderedFlags) {
    if (state.storyFlags[flag]) {
      // Predatory freelance scam ONLY circles back when the student is financially cornered (low cash, in debt, or late-month crunch)!
      if (flag === 'rejected_freelance_scam') {
        const isCornered =
          state.balance < Math.round(750000 * state.persona.costScale) ||
          state.debt > 0 ||
          state.turnIndex >= 14
        if (!isCornered) continue
      }
      // Bang Raka's social friction lands a few turns after declining warkop
      if (flag === 'declined_raka_warkop' && state.turnIndex < 8) {
        continue
      }
      // Bang Raka's loan request only lands in Month 2 after you have real history with him
      if (flag === 'raka_helped_me' && state.turnIndex < 12) {
        continue
      }
      // Foreshadowed callbacks fire after at least a couple turns so the planted seed feels genuinely delayed!
      if (
        (flag === 'seen_parttime_board' ||
          flag === 'seen_flashsale_ad' ||
          flag === 'seen_tour_rumor' ||
          flag === 'seen_cafe_opening') &&
        state.turnIndex < 7
      ) {
        continue
      }
      const ev = FOLLOWUP_EVENTS[flag] ?? PHASE2_FOLLOWUPS[flag]
      if (ev && !state.usedEventIds.includes(ev.id)) {
        if (flag === 'nyaman_parent_audit') {
          return buildDynamicParentAuditEvent(state, month, day)
        }
        if (flag === 'rejected_freelance_scam') {
          return buildDynamicFreelanceWave2Event(state, month, day)
        }
        return { ...ev, month, day }
      }
    }
  }
  return null
}

function pickSnowballEvent(state: GameState, month: number, day: number): ScenarioEvent | null {
  const priorityOrder: HabitKey[] = ['nicotine', 'alcohol_party', 'ai_subs', 'caffeine', 'major_resupply']
  for (const key of priorityOrder) {
    const habit = state.habits[key]
    if (habit && !habit.escalated) {
      const ev = SNOWBALL_EVENTS[key]
      if (ev && !state.usedEventIds.includes(ev.id)) {
        if (key === 'caffeine') {
          // Ground caffeine/drink snowball strictly in ACTUAL player transactions (never fabricate "8 kali / Rp240rb"!)
          const treatLogs = state.ledger.filter(
            (e) =>
              e.direction === 'out' &&
              e.eventId &&
              /(coffee|kopi|boba|drink|midnight|comfort|cafe|snack|delivery)/i.test(e.eventId)
          )
          if (treatLogs.length < 2) continue
          const totalTreat = treatLogs.reduce((s, e) => s + e.amount, 0)
          const count = treatLogs.length
          return {
            ...ev,
            month,
            day,
            storyBeats: [
              {
                speaker: 'Layar M-Banking · Pagi',
                speakerEn: 'Mobile Banking Log · Morning',
                text: `Pas lagi cek mutasi rekening pagi ini, kamu baru ngeh kalau jajan minuman, kopi, dan camilan kecil sudah tercatat ${count} kali sejak awal bulan.`,
                textEn: `Checking your mobile banking log this morning, you realize those small coffee, drink, and snack orders already showed up ${count} times since the start of the month.`,
              },
              {
                speaker: 'Aku (dalam hati)',
                speakerEn: 'Me (internally)',
                text: `Kalau ditotal ternyata sudah keluar ${formatIDR(totalTreat)} cuma dari transaksi kecil yang rasanya nggak berasa pas dibayar. Pagi ini pun kepala otomatis kepikiran pesan es kopi lagi sebelum kelas...`,
                textEn: `Added together that is already ${formatIDR(totalTreat)} from small purchases that felt tiny in the moment—and even this morning my brain automatically craves ordering iced coffee before class...`,
              },
            ],
          }
        }
        return { ...ev, month, day }
      }
    }
  }
  return null
}

function pickRandomFromDeck(candidates: (ScenarioEvent | null)[]): ScenarioEvent | null {
  const valid = candidates.filter((c): c is ScenarioEvent => Boolean(c))
  if (valid.length === 0) return null
  return valid[Math.floor(Math.random() * valid.length)]
}

/** Realistic tier filtering: Ketat STILL occasionally gets upper-tier social invites (~20% chance) for authentic class-gap dilemmas, just rarely! */
const HIGH_TIER_SOCIAL_IDS = new Set([
  'ev-ukm-afterparty',
  'ev-concert-ticket',
  'ev-mundane-totebag-tumbler',
  'hob-olahraga',
])

function pickEverydayForTier(state: GameState, used: string[], month: number, day: number): ScenarioEvent {
  if (state.persona.tierId === 'nyaman' && Math.random() < 0.32) {
    const unusedMapan = MAPAN_LIFESTYLE_POOL.filter((e) => !used.includes(e.id))
    if (unusedMapan.length > 0) {
      return { ...unusedMapan[Math.floor(Math.random() * unusedMapan.length)], month, day }
    }
  }
  let pool = EVERYDAY_POOL.filter((e) => !used.includes(e.id))
  if (state.persona.tierId === 'ketat' && Math.random() > 0.2) {
    const grounded = pool.filter((e) => !HIGH_TIER_SOCIAL_IDS.has(e.id))
    if (grounded.length > 0) pool = grounded
  }
  if (pool.length === 0) pool = EVERYDAY_POOL
  return { ...pool[Math.floor(Math.random() * pool.length)], month, day }
}

/**
 * Universal Unbudgeted Adapter + Zero-Soft-Lock Safety Net!
 * Guarantees:
 * 1. Unbudgeted mode NEVER leaks "Dana Darurat" / "Emergency Fund" labels on ANY event (including PayLater bills & shocks).
 * 2. EVERY event ALWAYS has at least 1 unlocked choice even at Rp0 balance & Rp0 savings — zero soft-locks ever!
 */
export function finalizeEventForState(ev: ScenarioEvent, state: GameState, applyTierScale = true): ScenarioEvent {
  const scaled = applyTierScale ? scaleEventForTier(ev, state.persona.costScale) : ev
  let adapted = scaled.moment && scaled.sceneKey === 'kost' && state.profile.living === 'ortu'
    ? { ...scaled, sceneKey: 'protagonist-think' as const }
    : scaled

  if (state.unbudgetedMode && !scaled.moment) {
    if (scaled.id === 'm2-final-check') {
      adapted = {
        ...scaled,
        choices: scaled.choices.map((c) => {
          if (c.id !== 'final-save') return c
          if (state.debt > 0) {
            return {
              ...c,
              label: 'Cicil utang sekarang',
              labelEn: 'Pay down debt now',
              requiresBalance: Math.min(state.debt, 200000),
              sublabel: '"Kurangi beban utang secepat mungkin sebelum bulan ketiga."',
              sublabelEn: '"Shrink my debt load before Month 3 begins."',
              effect: { ...c.effect, balanceDelta: -Math.min(state.debt, 200000), repayDebt: Math.min(state.debt, 200000), savingsDelta: 0 },
            }
          }
          return {
            ...c,
            label: 'Pindahkan Rp200rb ke rekening tabungan terpisah / reksadana',
            labelEn: 'Move Rp200k to a separate savings / money-market account',
            sublabel: '"Biar mulai punya tabungan terpisah yang nggak ikut kepakai jajan."',
            sublabelEn: '"Start separating real savings away from daily spending cash."',
            effect: { ...c.effect, savingsDelta: 0 },
            outcomeSpeaker: 'M-Banking · Tabungan Terpisah',
            outcomeSpeakerEn: 'Mobile Banking · Separate Savings',
            outcomeText: 'Rp200rb resmi dipisahkan ke rekening tabungan tersendiri — langkah kecil pertama biar uang cadangan nggak ikut tercampur lagi.',
            outcomeTextEn: 'Rp200k moved into a separate savings vault—a clean first step to keep backup cash ring-fenced.',
          }
        }),
      }
    } else {
      const replaceDarurat = (s?: string) =>
        s
          ? s
              .replace(/Dana Darurat/gi, 'Saldo')
              .replace(/Tabungan Darurat/gi, 'Saldo')
              .replace(/\bDarurat\b/g, 'Saldo')
              .replace(/Emergency Fund/gi, 'Balance')
              .replace(/Emergency Savings/gi, 'Balance')
              .replace(/\bEmergency\b/g, 'Balance')
          : s
      adapted = {
        ...scaled,
        choices: scaled.choices.map((c) => {
          if (c.id === 'windfam-meals') {
            const total = (c.effect.balanceDelta ?? 150000) + (c.effect.savingsDelta ?? 100000)
            const groceries = Math.min(90000, Math.round((total * 0.36) / 5000) * 5000)
            const keep = total - groceries
            return {
              ...c,
              label: `Belanja stok buah & lauk bergizi (${formatIDR(groceries)}), simpan sisanya`,
              labelEn: `Buy nutritious groceries (${formatIDR(groceries)}), keep the rest`,
              sublabel: '“Sesuai pesan Tante: makan bener biar nggak tumbang, sisanya buat pegangan.”',
              sublabelEn: '“Just like Aunt said—eat properly first and save the rest.”',
              category: 'safe',
              effect: { ...c.effect, balanceDelta: keep, savingsDelta: 0, stressDelta: -8, resilienceDelta: 10, healthRiskDelta: -10, ledgerCategory: 'income' },
              outcomeSpeaker: 'Dapur / Pasar · Sore',
              outcomeSpeakerEn: 'Market / Kitchen · Afternoon',
              outcomeText: `Langsung belanja buah, sayur, dan protein untuk minggu ini, plus saldo tetap bertambah +${formatIDR(keep)}.`,
              outcomeTextEn: `Stocked up on fresh fruit and protein for the week while your balance still rose by +${formatIDR(keep)}.`,
            }
          }
          if (c.id === 'concert-save') return {
            ...c, label:'Lewatkan pensi', labelEn:'Skip the festival',
            sublabel:'Aku masih perlu uangnya untuk minggu depan.', sublabelEn:'I still need the money next week.',
            outcomeText:'Teman-teman kirim cuplikan konser di grup. Uangnya masih ada di saldo.',
            outcomeTextEn:'My friends send concert clips to the group chat. The money is still in my balance.',
            effect:{...c.effect,balanceDelta:0,savingsDelta:0},
          }
          if ((c.requiresSavings && c.requiresSavings > 0) || (c.effect.savingsDelta && c.effect.savingsDelta < 0)) {
            const amt = Math.max(c.requiresSavings ?? 0, Math.abs(c.effect.savingsDelta ?? 0)) + Math.max(0, -(c.effect.balanceDelta ?? 0))
            return {
              ...c,
              label: 'Bayar lunas langsung dari Saldo',
              labelEn: 'Pay in full directly from Balance',
              sublabel: '"Untung saldoku masih cukup, meski sisa uang bulan ini langsung anjlok."',
              sublabelEn: '"Good thing my balance covers it, even if the rest of the month gets tight."',
              outcomeSpeaker: 'M-Banking', outcomeSpeakerEn: 'Mobile banking',
              outcomeText: 'Pembayaran berhasil. Aku cek lagi sisa saldo buat minggu ini.',
              outcomeTextEn: 'Payment cleared. I check what I have left for this week.',
              category: 'safe',
              requiresSavings: undefined,
              requiresBalance: amt,
              effect: {
                ...c.effect,
                savingsDelta: 0,
                balanceDelta: -amt,
              },
            }
          }
          if (c.effect.savingsDelta && c.effect.savingsDelta > 0) {
            return {
              ...c,
              label: replaceDarurat(c.label) ?? c.label,
              labelEn: replaceDarurat(c.labelEn),
              sublabel: replaceDarurat(c.sublabel) ?? c.sublabel,
              sublabelEn: replaceDarurat(c.sublabelEn),
              outcomeSpeaker: replaceDarurat(c.outcomeSpeaker),
              outcomeSpeakerEn: replaceDarurat(c.outcomeSpeakerEn),
              outcomeText: replaceDarurat(c.outcomeText) ?? c.outcomeText,
              outcomeTextEn: replaceDarurat(c.outcomeTextEn),
            }
          }
          return c
        }),
      }
    }
  }

  if (state.unbudgetedMode) {
    // Some bills already have a cash option. Never present two copies of that payment.
    adapted = {...adapted, choices: adapted.choices.filter(c =>
      c.label !== 'Bayar lunas langsung dari Saldo' ||
      !adapted.choices.some(d => d !== c && !d.disabledReason && d.label !== c.label &&
        d.effect.balanceDelta === c.effect.balanceDelta && !d.effect.pinjolPrincipal &&
        !d.effect.judolBet && d.effect.debtDelta === c.effect.debtDelta)
    )}
  }

  // One decision per bill. Funding is chosen when the bill is opened, using live amounts.
  if (!state.unbudgetedMode) {
    const bills = ['health-pay-cash','inst-pay-cash','mipa-coop']
    if (adapted.choices.some(c=>bills.includes(c.id))) {
      adapted = {...adapted, choices:adapted.choices
        .filter(c=>!['health-pay-emergency','inst-pay-emergency','mipa-emergency'].includes(c.id))
        .map(c=>bills.includes(c.id)?{...c,chooseFunding:true}:c)}
    }
    if (adapted.id.startsWith('lifestyle-drain-') && state.savings > 0) {
      const amount = Math.min(250000, state.savings)
      const transfer: ScenarioChoice = {
        id:'drain-transfer', category:'emergency_fund',
        label:'Pindahkan '+formatIDR(amount)+' dari Darurat ke Makan',
        labelEn:'Move '+formatIDR(amount)+' from Emergency to Essentials',
        sublabel:'Aku mau pakai cadangan buat kebutuhan sampai kiriman berikutnya.',
        sublabelEn:'I’ll use my reserve for essentials until my next allowance.',
        effect:{savingsDelta:-amount,balanceDelta:amount},
        outcomeSpeaker:'M-Banking', outcomeSpeakerEn:'Mobile banking',
        outcomeText:'Uangnya sudah pindah pos. Aku hitung ulang jatah makan per hari.',
        outcomeTextEn:'The transfer cleared. I recalculate my daily meal budget.',
      }
      adapted = {...adapted,choices:[...adapted.choices.filter(c=>c.id!==transfer.id),transfer]}
    }
  }
  if (adapted.choices.some(c=>c.id==='shock-family')) {
    adapted = {...adapted,choices:adapted.choices.map(c=>c.id==='shock-family'?
      {...c,effect:{...c.effect,balanceDelta:-Math.min(state.balance,Math.abs(c.effect.balanceDelta??0))}}:c)}
  }

  // Never show "/ bayar utang" on windfall save choice when the player has Rp0 debt!
  if (state.debt === 0 && adapted.id === 'ev-windfall-honor') {
    adapted = {
      ...adapted,
      choices: adapted.choices.map((c) =>
        c.id === 'windfall-save-all'
          ? {
              ...c,
              label: state.unbudgetedMode ? 'Simpan utuh Rp320rb di saldo' : 'Masukkan seluruhnya ke Dana Darurat',
              labelEn: state.unbudgetedMode ? 'Keep the full Rp320k in balance' : 'Move the full Rp320k to Emergency Fund',
            }
          : c
      ),
    }
  }

  // Reciprocity lock: if player refused to help Fajar earlier, asking him to swap cash during QRIS hold feels too awkward!
  if (state.storyFlags.declined_fajar_loan && adapted.id === 'followup-qris-hold') {
    adapted = {
      ...adapted,
      choices: adapted.choices.map((c) =>
        c.id === 'vic-qris-cash-friend'
          ? {
              ...c,
              disabledReason: 'Agak sungkan minta tukar tunai ke Fajar setelah kemarin kamu menolak pinjamannya',
              disabledReasonEn: 'Too awkward asking Fajar to swap cash right after turning down his loan earlier',
            }
          : c
      ),
    }
  }

  // Enforce real temporary QRIS/bank transfer access restriction (from followup-qris-hold) on large digital payments!
  const isBankRestricted =
    state.bankRestrictedUntilTurn !== undefined && state.turnIndex < state.bankRestrictedUntilTurn
  if (isBankRestricted && adapted.category === 'everyday' && !adapted.id.startsWith('vic-') && !adapted.id.startsWith('followup-qris')) {
    const hasSmallFallback = adapted.choices.some((c) => {
      const cost = Math.max(c.requiresBalance ?? 0, Math.max(0, -(c.effect.balanceDelta ?? 0)))
      return !c.disabledReason && cost <= 75000 && paymentOptions(state, c).plans.length > 0
    })
    if (hasSmallFallback) {
      adapted = {
        ...adapted,
        choices: adapted.choices.map((c) => {
          const cost = Math.max(c.requiresBalance ?? 0, Math.max(0, -(c.effect.balanceDelta ?? 0)))
          if (cost >= 120000 && !c.disabledReason) {
            return {
              ...c,
              disabledReason: 'Transfer & QRIS sedang dibatasi sementara oleh bank',
              disabledReasonEn: 'Transfers & QRIS are temporarily paused during bank review',
            }
          }
          return c
        }),
      }
    }
  }

  // Break middle-option muscle memory: deterministically rotate 3+ choice everyday dilemmas
  // (excluding moments and test-indexed scenes like boba/windfall/shock/final-check).
  if (
    adapted.category === 'everyday' &&
    !adapted.moment &&
    adapted.choices.length >= 3 &&
    !adapted.id.startsWith('ev-drink-boba') &&
    !adapted.id.startsWith('ev-windfall') &&
    !adapted.id.startsWith('shock') &&
    adapted.id !== 'm2-final-check'
  ) {
    const offset = (state.attemptNumber + adapted.id.length + state.turnIndex) % adapted.choices.length
    if (offset > 0) {
      adapted = {
        ...adapted,
        choices: [...adapted.choices.slice(offset), ...adapted.choices.slice(0, offset)],
      }
    }
  }

  // A no-cash arrangement stays available if the only alternative is breaking into savings.
  const priced = adapted.choices.map(c => ({c, plans:paymentOptions(state,c).plans}))
  const arrangement = shortfallChoice(adapted)
  if (arrangement && !priced.some(x => x.plans.some(p => !p.emergency))) {
    const visible = [...adapted.choices]
    if (visible.length >= 4) {
      // Never displace the cheapest purchase just because the buttons were shuffled.
      const highest = Math.min(...visible.map(c => c.effect.balanceDelta ?? 0))
      visible.splice(visible.findIndex(c => c.effect.balanceDelta === highest), 1)
    }
    return {...adapted, choices:[...visible, arrangement]}
  }
  if (priced.some(x => x.plans.length)) return adapted

  // Last resort for future content. Never invent a debit or a loan for a locked action.
  const fallback: ScenarioChoice = {
      id: `${adapted.id}-fallback-broke-skip`,
      label: 'Tahan diri & lewati dulu — saldo sudah di batas',
      labelEn: 'Hold back & pass for now—balance is completely tapped out',
      sublabel: '"Dompet udah beneran tipis, nggak bisa keluar uang hari ini."',
      sublabelEn: '"Wallet is empty—simply cannot spend anything today."',
      category: 'safe',
      effect: { balanceDelta: 0, stressDelta: 1 },
      outcomeSpeaker: 'Kamar · Hari Ini',
      outcomeSpeakerEn: 'Room · Today',
      outcomeText: 'Karena sisa saldo sudah mepet banget, kamu terpaksa menahan diri dan mencari cara paling darurat tanpa keluar uang hari ini.',
      outcomeTextEn: 'With cash nearly empty, you had to hold back and scrape by without spending a rupiah today.',
  }
  return {...adapted,choices:[...adapted.choices.slice(0,3),fallback]}
}

export function getNextEvent(state: GameState): ScenarioEvent | null {
  const turn = state.turnIndex
  const used = state.usedEventIds
  const scale = state.persona.costScale

  /**
   * Subtle Integrated Foreshadowing (max 1–2 casual lines embedded into normal unrelated scenes!):
   * NEVER explains or spoils the hint in the same beat — players sit with natural everyday ambiguity,
   * and any harmless resolution (e.g. Mom just asking shoe size) only surfaces casually turns later!
   */
  const attachSubtleForeshadowing = (ev: ScenarioEvent | null): ScenarioEvent | null => {
    if (!ev || ev.category !== 'everyday' || ev.moment || ev.isSameDayBranch) return ev
    if (turn === 8 && !state.storyFlags.had_admin_portal_hint && Math.random() < 0.7) {
      return {
        ...ev,
        storyBeats: [
          {
            speaker: 'Portal Kampus · Sekilas',
            speakerEn: 'Campus Portal · Passing Glance',
            text: 'Sebelum berangkat tadi, sempat kelihatan satu titik merah kecil di menu administrasi portal kampus — tapi laptop keburu ditutup karena buru-buru.',
            textEn: 'Before heading out, I noticed a tiny red dot next to the admin menu on the campus portal—closed my laptop before checking since I was rushing.',
          },
          ...ev.storyBeats,
        ],
        choices: ev.choices.map((c) => ({
          ...c,
          effect: { ...c.effect, setFlags: { ...c.effect.setFlags, had_admin_portal_hint: true } },
        })),
      }
    }
    if (turn === 4 && !state.storyFlags.had_harmless_hint && Math.random() < 0.5) {
      return {
        ...ev,
        storyBeats: [
          {
            speaker: 'WhatsApp · Ibu',
            speakerEn: 'WhatsApp · Mom',
            text: '"Nak, kalau udah senggang nanti telepon Ibu sebentar, ya." — Belum sempat kubalas karena urusan hari ini keburu jalan duluan.',
            textEn: '"Hey dear, call Mom for a minute when you are free, okay?" — Didn’t get to reply yet as today’s plans took over.',
          },
          ...ev.storyBeats,
        ],
        choices: ev.choices.map((c) => ({
          ...c,
          effect: { ...c.effect, setFlags: { ...c.effect.setFlags, had_harmless_hint: true } },
        })),
      }
    }
    if (turn === 7 && state.storyFlags.had_harmless_hint && !state.storyFlags.resolved_harmless_hint) {
      return {
        ...ev,
        storyBeats: [
          {
            speaker: 'Catatan Pagi · Sekilas',
            speakerEn: 'Morning Note · In Passing',
            text: 'Oh ya, soal pesan Ibu kemarin yang nyuruh telepon — ternyata pas ditelepon semalam Ibu cuma mau nanya ukuran sepatuku karena lagi lihat diskon. Kirain ada apa.',
            textEn: 'Oh right, that text from Mom asking me to call—turns out she just wanted my shoe size because she spotted a sale. Thought something was wrong for a second.',
          },
          ...ev.storyBeats,
        ],
        choices: ev.choices.map((c) => ({
          ...c,
          effect: { ...c.effect, setFlags: { ...c.effect.setFlags, resolved_harmless_hint: true } },
        })),
      }
    }
    return ev
  }

  const wrap = (ev: ScenarioEvent | null, applyScale = true) =>
    ev ? finalizeEventForState(attachSubtleForeshadowing(ev)!, state, applyScale) : null

  // ============================================================================
  const flexible = (month: number, day: number, fallback: () => ScenarioEvent | null) =>
    wrap(chooseMoment(state, month, day, fallback))
  if (turn < 2) return wrap(opening(state))

  // MONTH 1 · 11 FULL TURNS (Turns 0–10 · Sep 2, 3, 8, 11, 14, 17, 20, 22, 24, 27, 29)
  // ============================================================================

  // Turns 0–4 -> Rich Randomized Daily Life (Food/Drink, Mundane, Hobbies, Major, Living, Gender, Mapan lifestyle)
  if (turn >= 0 && turn <= 4) {
    const dayMap = [2, 3, 8, 11, 14]
    const day = dayMap[turn]

    if (turn === 4) {
      const earlyFollowUp = pickFollowUpEvent(state, 1, day)
      if (earlyFollowUp) return wrap(earlyFollowUp)
      const esc = pickAdaptiveEscalation(state, 1, day)
      if (esc && Math.random() < 0.5) return wrap(esc)
    }

    const everydayCand = pickEverydayForTier(state, used, 1, day)
    const foodCand: ScenarioEvent = { ...pickRandomUnused(FOOD_DRINK_POOL, used), month: 1, day }
    const hobbyCand = pickUnusedHobbyEvent(state, 1, day)
    const majorCand = pickUnusedMajorEvent(state, 1, day)
    const livingCand = pickUnusedLivingEvent(state, 1, day)
    const genderRaw = GENDER_EVENTS[state.profile.gender]
    const genderCand = genderRaw && !used.includes(genderRaw.id) ? { ...genderRaw, month: 1, day } : null
    const sigRaw = PERSONA_SIGNATURE_EVENTS[state.persona.id]
    const sigAllowed = sigRaw && !(state.profile.living === 'ortu' && sigRaw.id === 'sig-anak-kost-family')
    const sigCand = turn >= 2 && sigAllowed && !used.includes(sigRaw.id) ? { ...sigRaw, month: 1, day } : null

    const deck: (ScenarioEvent | null)[] = [everydayCand, foodCand, hobbyCand, majorCand, livingCand, sigCand]
    if (turn >= 2 && genderCand) deck.push(genderCand)
    if (turn >= 2 && !used.includes(RAKA_LEGIT_HANGOUT_EVENT.id)) {
      deck.push({ ...RAKA_LEGIT_HANGOUT_EVENT, month: 1, day })
    }
    return flexible(1, day, () => pickRandomFromDeck(deck) ?? everydayCand)
  }

  // Turn 5 (Sep 17) -> CRISIS #1: Major Financial Shock #1 (remembers seen_danakilat_ad!)
  if (turn === 5) {
    const eligibleShocks =
      state.profile.living === 'ortu'
        ? SHOCK_TEMPLATES.filter((s) => s.id !== 'shock-late-allowance')
        : SHOCK_TEMPLATES
    const shockTpl = pickRandomUnused(eligibleShocks, used)
    let parentBlockReason: { id: string; en: string } | undefined
    if (state.parentsHelpUsed >= 1) {
      parentBlockReason = {
        id: 'Sudah minta bantuan ortu sebelumnya — tidak bisa minta lagi',
        en: 'Already asked parents for a bailout — unavailable again',
      }
    } else if (state.storyFlags.skipped_pulang_kampung && !state.storyFlags.parents_mended) {
      parentBlockReason = {
        id: 'Ortu masih agak kecewa karena kemarin batal pulang',
        en: 'Parents are still hurt you skipped coming home',
      }
    }
    const shockEv = buildShockEventFromTemplate(
      shockTpl,
      state.savings,
      state.balance,
      1,
      17,
      parentBlockReason,
      state.persona.tierId === 'nyaman'
    )
    if (state.storyFlags.seen_danakilat_ad) {
      shockEv.storyBeats = [
        ...shockEv.storyBeats,
        {
          speaker: 'Aku (dalam hati)',
          speakerEn: 'Me (internally)',
          text: 'Tunggu... mendadak iklan "DanaKilat Mahasiswa · Bunga 0% Minggu Pertama" yang kemarin lewat di HP langsung kebayang di kepalaku. Waktu itu aku bilang nggak bakal pakai — tapi pas kepepet begini, kok rasanya menggoda banget ya?',
          textEn: 'Wait... that "DanaKilat Student · 0% First Week" ad from my feed earlier just flashed straight into my head. Back then I swore I would never touch it—why does it suddenly sound so tempting right now?',
        },
      ]
    }
    return wrap(shockEv)
  }

  // Turn 6 (Sep 20) -> Consequence OR Organic Standalone JUDOL Temptation (so Judol organically enters student life!)
  if (turn === 6) {
    if (state.debt > 350000 && state.tookPinjol) {
      return wrap(buildPinjolConsequenceEvent(state.debt, 1, 20, 0), false)
    }
    if (state.tookJudol) {
      return wrap(buildJudolConsequenceEvent(1, 20, 0))
    }
    if (state.paylaterCount >= 1 && !used.includes(PAYLATER_LIMIT_UP_EVENT.id)) {
      return wrap({ ...PAYLATER_LIMIT_UP_EVENT, month: 1, day: 20 })
    }
    // Organic standalone Judol temptation (Warkop Rp2.4jt live win or Parlay Bola!)
    const unusedJudol = JUDOL_TEMPTATION_POOL.filter((j) => !used.includes(j.id))
    if (unusedJudol.length > 0) {
      return wrap({ ...unusedJudol[Math.floor(Math.random() * unusedJudol.length)], month: 1, day: 20 })
    }
    return flexible(1, 20, () => pickEverydayForTier(state, used, 1, 20))
  }

  // Turn 7 (Sep 22) -> Stateful Follow-Up (Parent Audit, Wi-Fi Kuota Jebol, Mom Cart, Ardi) OR Snowball OR Adaptive Escalation
  if (turn === 7) {
    const snowball = pickSnowballEvent(state, 1, 22)
    if (snowball) return wrap(snowball)
    const followUp = pickFollowUpEvent(state, 1, 22)
    if (followUp) return wrap(followUp)
    const esc = pickAdaptiveEscalation(state, 1, 22)
    if (esc) return wrap(esc)
    const majorEv = pickUnusedMajorEvent(state, 1, 22)
    const hobbyEv = pickUnusedHobbyEvent(state, 1, 22)
    return flexible(1, 22, () => pickRandomFromDeck([majorEv, hobbyEv, pickEverydayForTier(state, used, 1, 22)]))
  }

  // Turn 8 (Sep 24) -> Everyday Mundane / Food-Drink / Living / Scam / External Realism
  if (turn === 8) {
    if (Math.random() < 0.35 && !used.some((id) => id.startsWith('scam-'))) {
      return wrap({ ...pickRandomUnused(SCAM_POOL, used), month: 1, day: 24 }, false)
    }
    const unusedVic = EXTERNAL_VICTIMIZATION_POOL.filter((v) => !used.includes(v.id))
    if (unusedVic.length > 0 && Math.random() < 0.32) {
      return wrap({ ...unusedVic[Math.floor(Math.random() * unusedVic.length)], month: 1, day: 24 }, false)
    }
    const livingEv = pickUnusedLivingEvent(state, 1, 24)
    const everydayEv = pickEverydayForTier(state, used, 1, 24)
    const foodEv: ScenarioEvent = { ...pickRandomUnused(FOOD_DRINK_POOL, used), month: 1, day: 24 }
    const realismUnused = EXTRA_REALISM_EVENTS.filter((e) => !used.includes(e.id))
    const realismEv = realismUnused.length > 0 ? { ...realismUnused[Math.floor(Math.random() * realismUnused.length)], month: 1, day: 24 } : null
    return flexible(1, 24, () => pickRandomFromDeck([livingEv, everydayEv, foodEv, realismEv]))
  }

  // Turn 9 (Sep 27) -> CRISIS #3 CHECK (Frugality Trap: Maag/Tipes if healthRisk >= 18 or extreme deprivation!) OR Follow-Up / Windfall
  if (turn === 9) {
    if ((state.healthRisk >= 18 || (state.socialDeclineCount >= 3 && state.healthRisk >= 10)) && !used.includes(HEALTH_SHOCK_EVENT.id)) {
      return wrap({ ...HEALTH_SHOCK_EVENT, month: 1, day: 27 })
    }
    const followUp = pickFollowUpEvent(state, 1, 27)
    if (followUp) return wrap(followUp)
    if (Math.random() < 0.15) {
      return wrap({ ...pickRandomUnused(WINDFALL_POOL, used), month: 1, day: 27 })
    }
    return flexible(1, 27, () => pickEverydayForTier(state, used, 1, 27))
  }

  // Turn 10 (Sep 29) -> End-of-Month 1 Tanggal Tua Crunch
  if (turn === 10) {
    if (state.balance < Math.round(250000 * Math.min(1.4, scale))) {
      return wrap(buildLifestyleDrainEvent(state.balance, 1, 29))
    }
    const esc = pickAdaptiveEscalation(state, 1, 29)
    if (esc) return wrap(esc)
    const scamUnused = SCAM_POOL.filter((s) => !used.includes(s.id))
    if (scamUnused.length > 0 && Math.random() < 0.45) {
      return wrap({ ...scamUnused[Math.floor(Math.random() * scamUnused.length)], month: 1, day: 29 }, false)
    }
    return flexible(1, 29, () => pickEverydayForTier(state, used, 1, 29))
  }

  // ============================================================================
  // MONTH 2 · 11 FULL TURNS (Turns 11–21 · Oct 2, 5, 8, 11, 14, 17, 20, 22, 24, 27, 29)
  // ============================================================================

  // Turn 11 (Oct 2) -> Month 2 Opener (PayLater Bill, Stateful Follow-Up, Friend Debt, or Fresh Deck)
  if (turn === 11) {
    if (state.monthlyInstallment > 0 && !state.installmentEventFired) {
      return wrap(buildInstallmentDueEvent(state.monthlyInstallment, 2, 2), false)
    }
    const followUp = pickFollowUpEvent(state, 2, 2)
    if (followUp) return wrap(followUp)
    const snowball = pickSnowballEvent(state, 2, 2)
    if (snowball) return wrap(snowball)
    if (state.lentToFriend > 0 && !state.friendFollowUpFired) {
      return wrap(buildFriendDebtFollowUpEvent(state.lentToFriend, 2, 2), false)
    }
    const majorEv = pickUnusedMajorEvent(state, 2, 2)
    const hobbyEv = pickUnusedHobbyEvent(state, 2, 2)
    return flexible(2, 2, () => pickRandomFromDeck([majorEv, hobbyEv, pickEverydayForTier(state, used, 2, 2)]))
  }

  // Turn 12 (Oct 5) -> Bill Collision Week: Delayed/Partial Support + Social Obligations / Ownership / Earned Breaking Point!
  if (turn === 12) {
    if ((state.stress >= 50 || state.emotionalMemory.emotionalFatigue >= 40) && !used.includes('ev-breaking-point')) {
      const bp = EXTRA_REALISM_EVENTS.find((e) => e.id === 'ev-breaking-point')
      if (bp) return wrap({ ...bp, month: 2, day: 5 }, false)
    }
    const unusedRealism = EXTRA_REALISM_EVENTS.filter((e) => !used.includes(e.id) && e.id !== 'ev-breaking-point')
    if (unusedRealism.length > 0 && Math.random() < 0.65) {
      return wrap({ ...unusedRealism[Math.floor(Math.random() * unusedRealism.length)], month: 2, day: 5 }, false)
    }
    const everydayEv = pickEverydayForTier(state, used, 2, 5)
    const foodEv: ScenarioEvent = { ...pickRandomUnused(FOOD_DRINK_POOL, used), month: 2, day: 5 }
    const genderRaw = GENDER_EVENTS[state.profile.gender]
    const genderEv = genderRaw && !used.includes(genderRaw.id) ? { ...genderRaw, month: 2, day: 5 } : null
    const livingEv = pickUnusedLivingEvent(state, 2, 5)
    return flexible(2, 5, () => pickRandomFromDeck([everydayEv, foodEv, genderEv, livingEv]))
  }

  // Turn 13 (Oct 8) -> Foreshadowing Callbacks / Second Organic Judol Temptation / Major / Hobby
  if (turn === 13) {
    const followUp = pickFollowUpEvent(state, 2, 8)
    if (followUp) return wrap(followUp)
    const unusedJudol = JUDOL_TEMPTATION_POOL.filter((j) => !used.includes(j.id))
    if (unusedJudol.length > 0 && Math.random() < 0.65) {
      return wrap({ ...unusedJudol[Math.floor(Math.random() * unusedJudol.length)], month: 2, day: 8 })
    }
    const majorEv = pickUnusedMajorEvent(state, 2, 8)
    const hobbyEv = pickUnusedHobbyEvent(state, 2, 8)
    return flexible(2, 8, () => pickRandomFromDeck([majorEv, hobbyEv, pickEverydayForTier(state, used, 2, 8)]))
  }

  // Turn 14 (Oct 11) -> CRISIS #2: Combination of Foreseeable Campus Admin + Unforeseeable Sudden Breakdown!
  if (turn === 14) {
    const rakaWon = Boolean(state.judolExposure.rakaWonLastSeen || state.storyFlags.raka_warkop_won)
    return wrap(
      buildUnfairSecondShockEvent(
        state.savings,
        state.balance,
        2,
        11,
        scale,
        Boolean(state.unbudgetedMode),
        state.persona.tierId,
        rakaWon,
        Boolean(state.storyFlags.had_admin_portal_hint),
        state.parentsHelpUsed,
        !state.storyFlags.parents_refused_help && !rakaWon
      ),
      false
    )
  }

  // Turn 15 (Oct 14) -> Immediate Spiral Fight! (If cornered into Pinjol/Judol on Crisis #2, fight your way out here!)
  if (turn === 15) {
    if (state.debt > 450000 && state.tookPinjol) {
      return wrap(buildPinjolConsequenceEvent(state.debt, 2, 14, 1), false)
    }
    if (state.tookJudol) {
      return wrap(buildJudolConsequenceEvent(2, 14, 1))
    }
    if (state.paylaterCount >= 1 && !used.includes(PAYLATER_LIMIT_UP_EVENT.id)) {
      return wrap({ ...PAYLATER_LIMIT_UP_EVENT, month: 2, day: 14 })
    }
    const followUp = pickFollowUpEvent(state, 2, 14)
    if (followUp) return wrap(followUp)
    const snowball = pickSnowballEvent(state, 2, 14)
    if (snowball) return wrap(snowball)
    return flexible(2, 14, () => pickEverydayForTier(state, used, 2, 14))
  }

  // Turn 16 (Oct 17) -> Everyday / Major / Hobby / External Victimization / Scam Return
  if (turn === 16) {
    const followUp = pickFollowUpEvent(state, 2, 17)
    if (followUp) return wrap(followUp)
    const unusedVic = EXTERNAL_VICTIMIZATION_POOL.filter((v) => !used.includes(v.id))
    if (unusedVic.length > 0 && Math.random() < 0.32) {
      return wrap({ ...unusedVic[Math.floor(Math.random() * unusedVic.length)], month: 2, day: 17 }, false)
    }
    const majorEv = pickUnusedMajorEvent(state, 2, 17)
    const hobbyEv = pickUnusedHobbyEvent(state, 2, 17)
    const everydayEv = pickEverydayForTier(state, used, 2, 17)
    return flexible(2, 17, () => pickRandomFromDeck([majorEv, hobbyEv, everydayEv]))
  }

  // Turn 17 (Oct 20) -> CRISIS #3 CHECK #2 (Frugality Trap: Maag/Tipes catches ultra-frugal players who survived Crisis #2 by starving!)
  if (turn === 17) {
    if ((state.healthRisk >= 16 || (state.funCount <= 1 && state.healthRisk >= 10)) && !used.includes(HEALTH_SHOCK_EVENT.id)) {
      return wrap({ ...HEALTH_SHOCK_EVENT, month: 2, day: 20 })
    }
    const esc = pickAdaptiveEscalation(state, 2, 20)
    if (esc) return wrap(esc)
    const scamUnused = SCAM_POOL.filter((s) => !used.includes(s.id))
    if (scamUnused.length > 0) {
      return wrap({ ...scamUnused[Math.floor(Math.random() * scamUnused.length)], month: 2, day: 20 }, false)
    }
    return flexible(2, 20, () => pickEverydayForTier(state, used, 2, 20))
  }

  // Turn 18 (Oct 22) -> Recovery & Fight-Back Arc (Legit Alumni Freelance / Asprak / Preloved — critical lifeline!)
  if (turn === 18) {
    const recoveryDeck = [...RECOVERY_POOL, ...EXTRA_REALISM_EVENTS.filter((e) => e.category === 'recovery')]
    const recEv: ScenarioEvent = { ...pickRandomUnused(recoveryDeck, used), month: 2, day: 22 }
    return wrap(recEv, !recEv.id.startsWith('legit-'))
  }

  // Turn 19 (Oct 25) -> Late-October Pressure / Second Recovery or Follow-Up
  if (turn === 19) {
    if (state.balance < Math.round(220000 * Math.min(1.4, scale))) {
      return wrap(buildLifestyleDrainEvent(state.balance, 2, 25))
    }
    const followUp = pickFollowUpEvent(state, 2, 25)
    if (followUp) return wrap(followUp)
    const snowball = pickSnowballEvent(state, 2, 25)
    if (snowball) return wrap(snowball)
    return flexible(2, 25, () => pickEverydayForTier(state, used, 2, 25))
  }

  // Turn 20 (Oct 27) -> Pre-Closing Campus Life (Windfall rarer 15% / Recovery / Everyday)
  if (turn === 20) {
    const windUnused = WINDFALL_POOL.filter((w) => !used.includes(w.id))
    if (windUnused.length > 0 && Math.random() < 0.15) {
      return wrap({ ...windUnused[Math.floor(Math.random() * windUnused.length)], month: 2, day: 27 })
    }
    const recUnused = RECOVERY_POOL.filter((r) => !used.includes(r.id))
    if (recUnused.length > 0 && (state.debt > 0 || state.balance < 300000)) {
      return wrap({ ...recUnused[Math.floor(Math.random() * recUnused.length)], month: 2, day: 27 })
    }
    return flexible(2, 27, () => pickEverydayForTier(state, used, 2, 27))
  }

  // Turn 21 (Oct 29) -> Final Evaluation before closing Month 2
  if (turn === 21) {
    return wrap({ ...FINAL_CHECK_EVENT, month: 2, day: 29 })
  }

  return null
}

/**
 * AI Guardrail #1: Deterministic Financial Rules Engine
 */
export function startSimulationWithBudget(
  state: GameState,
  persona: Persona,
  allocation: BudgetAllocation,
  unbudgetedMode = false
): GameState {
  const initialStress = persona.tierId === 'ketat' ? 20 : 15
  const { disposable, fixedTotal } = computeEffectiveFinances(persona, state.profile)
  const emergencyRatio = allocation.emergency / Math.max(1, disposable)
  const initialResilience = unbudgetedMode ? 42 : emergencyRatio >= 0.25 ? 54 : emergencyRatio >= 0.15 ? 49 : 44

  const nextState: GameState = {
    ...state,
    phase: 'playing',
    persona,
    allocation,
    unbudgetedMode,
    month: 1,
    day: 1,
    turnIndex: 0,
    balance: allocation.needs + allocation.wants,
    needsBalance: allocation.needs,
    wantsBalance: allocation.wants,
    savings: allocation.emergency,
    debt: 0,
    stress: initialStress,
    resilienceScore: initialResilience,
    observations: [],
    vulnerabilities: emptyVulnerabilities(),
    triggeredEscalations: [],
    tookPinjol: false,
    tookJudol: false,
    judolCount: 0,
    lifestyleCount: 0,
    funCount: 0,
    socialDeclineCount: 0,
    storyFlags: {},
    habits: {},
    healthRisk: 0,
    paylaterCount: 0,
    relationships: { rendy: 50, fajar: 50, naila: 50, dimas: 50, raka: 50, parents: 65 },
    parentsHelpUsed: 0,
    allowanceCutRatio: 0,
    spending: { essentials: fixedTotal, microLeaks: 0, debtAndScam: 0 },
    ledger: [],
    initialBalanceTotal: allocation.needs + allocation.wants + allocation.emergency,
    trajectory: [
      {
        month: 1,
        day: 1,
        turnIndex: 0,
        balance: allocation.needs + allocation.wants,
        savings: allocation.emergency,
        debt: 0,
        label: state.language === 'en' ? 'Start' : 'Awal',
      },
    ],
    emotionalMemory: emptyEmotionalMemory(),
    judolExposure: emptyJudolExposure(),
    freelanceStatus: 'none' as FreelanceStatus,
    bankRestrictedUntilTurn: undefined,
    hadCreditFacility: false,
    externalHardship: 0,
    decisionQualityScore: 62,
    monthlyInstallment: 0,
    monthlySubscriptions: 0,
    lentToFriend: 0,
    installmentEventFired: false,
    friendFollowUpFired: false,
    usedEventIds: [],
    usedEmergencyFund: false,
    dcHarassmentCount: 0,
    feed: [],
    ending: null,
    aiDebrief: null,
    eventShownAt: Date.now(),
  }

  const firstEvent = getNextEvent(nextState)
  return {
    ...nextState,
    day: firstEvent?.day ?? 2,
    currentEvent: firstEvent,
    usedEventIds: firstEvent ? [firstEvent.id] : [],
  }
}

export interface LifePillarResult {
  slik: {
    code: string
    statusId: string
    statusEn: string
    impactId: string
    impactEn: string
    tone: 'good' | 'warn' | 'bad'
  }
  academic: {
    grade: string
    statusId: string
    statusEn: string
    tone: 'good' | 'warn' | 'bad'
  }
  social: {
    statusId: string
    statusEn: string
    tone: 'good' | 'warn' | 'bad'
  }
}

export function computeLifePillars(state: GameState): LifePillarResult {
  let slik: LifePillarResult['slik']
  // SLIK OJK ONLY tracks formal licensed credit facilities (PayLater/Pinjol/installments) — NEVER informal friend IOUs (e.g. Fajar)!
  const hasFormalCredit =
    state.hadCreditFacility || state.tookPinjol || state.monthlyInstallment > 0 || state.dcHarassmentCount > 0

  if ((hasFormalCredit && state.debt >= 500000) || state.dcHarassmentCount > 0) {
    slik = {
      code: 'Kol 3–5',
      statusId: 'Menunggak / Berisiko',
      statusEn: 'Overdue / Flagged',
      impactId: 'Riwayat kredit simulasi: terdapat tunggakan kredit berisiko tinggi selama periode permainan — pada layanan legal, keterlambatan dapat menurunkan kolektibilitas SLIK OJK.',
      impactEn: 'Simulated credit record: high-risk arrears occurred during the simulation—on licensed lenders, missed payments downgrade SLIK OJK standing.',
      tone: 'bad',
    }
  } else if (hasFormalCredit && (state.debt > 0 || state.monthlyInstallment > 0)) {
    slik = {
      code: 'Kol 2',
      statusId: 'Cicilan Aktif',
      statusEn: 'Active Credit',
      impactId: 'Riwayat kredit simulasi: terdapat cicilan/PayLater aktif yang masih berjalan — keterlambatan pembayaran berpotensi memengaruhi catatan kredit.',
      impactEn: 'Simulated credit record: active PayLater/loan installments are ongoing—missing a due date can affect credit standing.',
      tone: 'warn',
    }
  } else if (hasFormalCredit) {
    slik = {
      code: 'Kol 1',
      statusId: 'Lancar (Lunas)',
      statusEn: 'Paid On Time',
      impactId: 'Riwayat kredit simulasi: pernah menggunakan fasilitas kredit/cicilan dan melunasinya tanpa tunggakan selama periode permainan.',
      impactEn: 'Simulated credit record: used a credit/installment facility and cleared all obligations with zero arrears during the simulation.',
      tone: 'good',
    }
  } else if (state.debt > 0) {
    slik = {
      code: 'Kol 1',
      statusId: 'Tanpa Catatan Kredit',
      statusEn: 'No Credit Record',
      impactId: `Riwayat kredit simulasi: tidak ada catatan kredit resmi di SLIK OJK — namun kamu masih memiliki utang pribadi/informal sebesar ${formatIDR(state.debt)} yang tetap perlu dilunasi agar relasi terjaga.`,
      impactEn: `Simulated credit record: no formal SLIK OJK credit marks—though you still carry ${formatIDR(state.debt)} in informal personal debt to repay to keep relationships intact.`,
      tone: 'good',
    }
  } else {
    slik = {
      code: 'Kol 1',
      statusId: 'Tanpa Tunggakan',
      statusEn: 'No Arrears',
      impactId: 'Riwayat kredit simulasi: tidak menggunakan fasilitas kredit dan tidak terdapat tunggakan selama periode permainan.',
      impactEn: 'Simulated credit record: no credit facilities used and zero arrears during the simulation period.',
      tone: 'good',
    }
  }

  const hadMajorA = state.feed.some(
    (f) => f.outcomeText.includes('nilai: A') || f.outcomeText.includes('Nilai keluar: A') || f.outcomeText.includes('OSCE keluar: A') || f.outcomeText.includes('grade: A') || f.outcomeText.includes('grade posted: A')
  )
  const hadMajorB = state.feed.some(
    (f) => f.outcomeText.includes('Nilai keluar: B') || f.outcomeText.includes('OSCE keluar: B') || f.outcomeText.includes('grade posted: B') || f.outcomeText.includes('grade: B')
  )
  let academic: LifePillarResult['academic']
  if (state.dcHarassmentCount > 0 || state.stress >= 75) {
    academic = {
      grade: 'C+',
      statusId: 'Terganggu',
      statusEn: 'Disrupted',
      tone: 'bad',
    }
  } else if (hadMajorA && state.stress < 55) {
    academic = {
      grade: 'A',
      statusId: 'Unggul',
      statusEn: 'Honors',
      tone: 'good',
    }
  } else if (hadMajorB || state.stress >= 52) {
    academic = {
      grade: 'B',
      statusId: 'Cukup Stabil',
      statusEn: 'Steady',
      tone: 'warn',
    }
  } else {
    academic = {
      grade: 'A-',
      statusId: 'Terjaga',
      statusEn: 'Strong',
      tone: 'good',
    }
  }

  const socialSpent = state.ledger
    .filter((e) => e.direction === 'out' && e.category === 'social_family')
    .reduce((s, e) => s + e.amount, 0)
  const hobbySpent = state.ledger
    .filter((e) => e.direction === 'out' && e.category === 'hobby_fun')
    .reduce((s, e) => s + e.amount, 0)

  const relValues = Object.values(state.relationships)
  const avgRel = relValues.length > 0 ? relValues.reduce((a, b) => a + b, 0) / relValues.length : 50

  const socialPenalties =
    (state.storyFlags.gaming_skipped ? 1 : 0) +
    (state.storyFlags.skipped_pulang_kampung && !state.storyFlags.parents_mended ? 1 : 0) +
    (state.storyFlags.ukm_declined ? 1 : 0) +
    (state.storyFlags.declined_fajar_loan ? 1 : 0) +
    (state.storyFlags.declined_raka_warkop ? 1 : 0) +
    (state.storyFlags.pinjol_contacts_exposed ? 2 : 0) +
    (state.socialDeclineCount >= 3 ? 2 : 0) +
    (avgRel < 49 ? 1 : 0) +
    (state.emotionalMemory.socialConnection <= 42 ? 1 : 0) +
    (socialSpent === 0 && hobbySpent < 150000 && state.turnIndex >= 15 ? 1 : 0)

  let social: LifePillarResult['social']
  if (socialPenalties >= 2 || (state.funCount === 0 && state.stress >= 52)) {
    social = {
      statusId: state.storyFlags.pinjol_contacts_exposed ? 'Tercoreng' : 'Terisolasi',
      statusEn: state.storyFlags.pinjol_contacts_exposed ? 'Damaged' : 'Isolated',
      tone: 'bad',
    }
  } else if (socialPenalties === 1 || state.funCount <= 1 || (socialSpent === 0 && state.turnIndex >= 15)) {
    social = {
      statusId: 'Agak Jauh',
      statusEn: 'Distant',
      tone: 'warn',
    }
  } else {
    social = {
      statusId: 'Hangat',
      statusEn: 'Healthy',
      tone: 'good',
    }
  }

  return { slik, academic, social }
}

export function determineEnding(state: GameState): EndingType {
  if (state.balance < -250000 || (state.stress >= 95 && state.debt > 900000)) {
    return 'bankrupt'
  }
  if (state.debt >= 550000) {
    return 'debt_spiral'
  }
  if (state.tookJudol && state.judolCount >= 2) {
    return 'gambling_spiral'
  }
  // Subjective life trade-off: debt-free & cash-safe, YET severely burned out or zero enjoyment/social connection
  if (!state.tookPinjol && !state.tookJudol && (state.stress >= 58 || (state.funCount === 0 && state.socialDeclineCount >= 3))) {
    return 'burnout'
  }
  const effectiveReserve = state.unbudgetedMode ? state.balance : state.savings
  if (!state.tookPinjol && !state.tookJudol && effectiveReserve >= 250000 && state.debt === 0 && state.stress < 52) {
    return 'thriving'
  }
  return 'survived'
}

export function generateDeterministicDebrief(state: GameState, ending: EndingType): string {
  const isEn = state.language === 'en'
  const dominant = getDominantVulnerability(state.vulnerabilities)
  const parts: string[] = []

  const reserveLabelEn = state.unbudgetedMode
    ? `${formatIDR(state.balance)} remaining in balance`
    : `${formatIDR(state.savings)} in emergency savings`
  const reserveLabelId = state.unbudgetedMode
    ? `sisa saldo ${formatIDR(state.balance)}`
    : `Dana Darurat ${formatIDR(state.savings)}`

  if (isEn) {
    if (ending === 'thriving') {
      parts.push(
        `Well balanced! You navigated 2 simulated months debt-free with ${reserveLabelEn} while still keeping stress manageable (${state.stress}%).`
      )
    } else if (ending === 'burnout') {
      if (state.debt > 0) {
        parts.push(
          `Your run ended in heavy burnout (${state.stress}% stress) with ${reserveLabelEn} and ${formatIDR(state.debt)} still owed. Financial strain combined with relentless self-denial left very little room to breathe.`
        )
      } else if (state.balance <= 50000 && state.savings === 0) {
        parts.push(
          `You finished debt-free, yet cash ran almost dry (${reserveLabelEn}) with high stress (${state.stress}%). Pushing yourself to the limit without a healthy buffer drains both mind and body.`
        )
      } else {
        parts.push(
          `Your cash stayed intact (${reserveLabelEn}, Rp0 debt), yet your stress ended high (${state.stress}%) because you repeatedly sacrificed rest, hobbies, and social life just to protect cash. Sustainable budgeting means finding a rhythm you can actually live with.`
        )
      }
    } else if (ending === 'debt_spiral' || ending === 'bankrupt') {
      if (state.debt === 0) {
        parts.push(
          `Your simulation ended in a severe cash crunch because your balance and reserves were completely exhausted before the end of Month 2.`
        )
      } else if (!state.tookPinjol) {
        parts.push(
          `Your simulation ended under heavy informal debt pressure (${formatIDR(state.debt)}). Relying on personal borrowing without a cash buffer quickly strains both finances and trust.`
        )
      } else {
        parts.push(
          `Your simulation ended under heavy debt pressure (${formatIDR(state.debt)}). "Zero upfront" installments and fast loans feel effortless at first, but fees and compounding interest rapidly narrow your options.`
        )
      }
    } else if (ending === 'gambling_spiral') {
      parts.push(
        `Variable-reward traps and online gambling exploit sunk-cost thinking so losses escalate faster than expected.`
      )
    } else {
      parts.push(`You survived the 2-month simulation through several tough financial and social trade-offs.`)
    }

    if (dominant !== 'none') {
      parts.push(`Primary behavioral trigger detected: ${VULNERABILITY_LABELS[dominant].en} — ${VULNERABILITY_LABELS[dominant].descEn}`)
    }
    return sanitizeEducationalText(parts.join(' '))
  }

  if (ending === 'thriving') {
    parts.push(
      `Seimbang banget! Kamu berhasil melewati 2 bulan simulasi bebas utang dengan ${reserveLabelId}, sambil tetap menjaga stres terkendali (${state.stress}%) tanpa kehilangan sisi manusiawi sebagai mahasiswa.`
    )
  } else if (ending === 'burnout') {
    if (state.debt > 0) {
      parts.push(
        `Simulasi berakhir dalam kondisi kelelahan berat (stres ${state.stress}%) dengan ${reserveLabelId} serta masih menyisakan tanggungan utang ${formatIDR(state.debt)}. Tekanan kas sekaligus terus-terusan menahan diri membuat ruang gerakmu makin sempit.`
      )
    } else if (state.balance <= 50000 && state.savings === 0) {
      parts.push(
        `Kamu berhasil menyelesaikan simulasi tanpa utang, tetapi saldo hampir habis (${reserveLabelId}) dengan stres tinggi (${state.stress}%). Menahan diri ekstrem tanpa cadangan yang sehat tetap menguras fisik dan pikiran.`
      )
    } else {
      parts.push(
        `Saldomu memang terjaga (${reserveLabelId}, utang Rp0), tapi stresmu berakhir tinggi (${state.stress}%) karena terlalu sering mengorbankan istirahat, hobi, dan kehidupan sosial demi menimbun saldo. Mengatur uang itu subjektif — bukan soal jadi robot paling irit, tapi mencari keseimbangan yang beneran sanggup kamu jalani.`
      )
    }
  } else if (ending === 'debt_spiral' || ending === 'bankrupt') {
    if (state.debt === 0) {
      parts.push(
        `Simulasi berakhir dalam krisis kas karena saldo dan dana cadangan terkuras habis sebelum akhir bulan kedua.`
      )
    } else if (!state.tookPinjol) {
      parts.push(
        `Simulasi berakhir dengan tanggungan utang pribadi (${formatIDR(state.debt)}). Mengandalkan pinjaman teman/keluarga tanpa cadangan kas cepat mempersempit ruang gerak dan membebani relasi.`
      )
    } else {
      parts.push(
        `Simulasi berakhir dalam tekanan utang (${formatIDR(state.debt)}). Cicilan "Rp0 hari ini" dan pinjol sering terasa ringan di awal, tetapi potongan admin dan bunga mempersempit ruang gerakmu di bulan berikutnya.`
      )
    }
  } else if (ending === 'gambling_spiral') {
    parts.push(
      `Jebakan gacha berlebih dan judi online memanfaatkan rasa "tanggung" agar kerugian terus membesar.`
    )
  } else {
    parts.push(`Kamu berhasil bertahan melewati 2 bulan simulasi melalui berbagai kompromi antara uang, kuliah, dan kehidupan sosial.`)
  }

  if (dominant !== 'none') {
    parts.push(
      `Pola kerentanan utamamu yang terdeteksi algoritma: ${VULNERABILITY_LABELS[dominant].id} — ${VULNERABILITY_LABELS[dominant].descId}`
    )
  } else if (state.feed.some(f=>f.category==='shock' && (f.funding?.emergency??0)>0) && ending !== 'burnout') {
    parts.push('Keputusanmu menyiapkan Dana Darurat terbukti menjadi pelindung terkuat saat krisis mendadak terjadi.')
  }

  return sanitizeEducationalText(parts.join(' '))
}

export function applyDecision(state: GameState, choice: ScenarioChoice, route?: PaymentRoute): GameState {
  if (!state.currentEvent) return state
  const plan = resolvePayment(state, choice, route)
  if (!plan) return state
  const funding = state.unbudgetedMode || !(plan.needs + plan.wants + plan.emergency)
    ? undefined : {needs:plan.needs,wants:plan.wants,emergency:plan.emergency}
  const fundingPurpose: FeedEntry['fundingPurpose'] = choice.chooseFunding || (choice.effect.savingsDelta ?? 0) < 0 ? 'crisis'
    : choice.category === 'lifestyle' || choice.effect.judolBet ? 'wants' : 'needs'

  const decisionTimeMs = Math.max(500, Date.now() - state.eventShownAt)
  let balance = state.balance
  let needsBalance = state.needsBalance
  let wantsBalance = state.wantsBalance
  let savings = state.savings
  let debt = state.debt
  let stress = state.stress
  let resilienceScore = state.resilienceScore
  let tookPinjol = state.tookPinjol
  let tookJudol = state.tookJudol
  let judolCount = state.judolCount
  let lifestyleCount = state.lifestyleCount
  let funCount = state.funCount
  let socialDeclineCount = state.socialDeclineCount
  const storyFlags: Record<string, boolean> = { ...state.storyFlags }
  const habits: Partial<Record<HabitKey, ActiveHabit>> = {}
  for (const [hk, hv] of Object.entries(state.habits) as [HabitKey, ActiveHabit][]) {
    if (hv) habits[hk] = { ...hv }
  }
  let healthRisk = state.healthRisk ?? 0
  let paylaterCount = state.paylaterCount ?? 0
  const relationships: Record<string, number> = { ...(state.relationships ?? {}) }
  let parentsHelpUsed = state.parentsHelpUsed
  let allowanceCutRatio = state.allowanceCutRatio
  const spending = { ...state.spending }
  const ledger: LedgerEntry[] = [...state.ledger]
  const trajectory: FinancialTrajectoryPoint[] = [...state.trajectory]
  const emotionalMemory: EmotionalMemory = { ...state.emotionalMemory }
  const judolExposure: JudolExposure = { ...state.judolExposure }
  let freelanceStatus: FreelanceStatus = state.freelanceStatus
  let bankRestrictedUntilTurn = state.bankRestrictedUntilTurn
  let hadCreditFacility = state.hadCreditFacility
  let externalHardship = state.externalHardship
  let decisionQualityScore = state.decisionQualityScore
  let monthlyInstallment = state.monthlyInstallment
  let monthlySubscriptions = state.monthlySubscriptions
  let lentToFriend = state.lentToFriend
  let usedEmergencyFund = state.usedEmergencyFund
  let dcHarassmentCount = state.dcHarassmentCount
  let installmentEventFired = state.installmentEventFired
  let friendFollowUpFired = state.friendFollowUpFired

  const vulnerabilities: VulnerabilityProfile = { ...state.vulnerabilities }
  const triggeredEscalations = [...state.triggeredEscalations]
  if (
    state.currentEvent.vulnerabilityTarget &&
    !triggeredEscalations.includes(state.currentEvent.vulnerabilityTarget)
  ) {
    triggeredEscalations.push(state.currentEvent.vulnerabilityTarget)
  }

  // Roll BitLife-style Probabilistic Outcome if defined on this choice!
  let rolled: ProbabilisticOutcome | null = null
  if (choice.probabilisticOutcomes && choice.probabilisticOutcomes.length > 0) {
    const totalWeight = choice.probabilisticOutcomes.reduce((s, o) => s + o.weight, 0)
    let r = Math.random() * totalWeight
    for (const opt of choice.probabilisticOutcomes) {
      r -= opt.weight
      if (r <= 0) {
        rolled = opt
        break
      }
    }
    if (!rolled) rolled = choice.probabilisticOutcomes[choice.probabilisticOutcomes.length - 1]
  }

  const tierScale = KEEP_REAL_PRICE_PREFIXES.some(p => state.currentEvent!.id.startsWith(p)) ? 1 : Math.min(1.45,state.persona.costScale)
  const scaleDelta = (n?: number) =>
    n && Math.abs(n) >= 25000 && tierScale > 1.05 ? Math.sign(n) * Math.round((Math.abs(n) * tierScale) / 25000) * 25000 : n ?? 0

  const ef: ChoiceEffect = rolled?.effect
    ? {
        ...choice.effect,
        ...rolled.effect,
        balanceDelta: (choice.effect.balanceDelta ?? 0) + scaleDelta(rolled.effect.balanceDelta),
        savingsDelta: (choice.effect.savingsDelta ?? 0) + scaleDelta(rolled.effect.savingsDelta),
        debtDelta: (choice.effect.debtDelta ?? 0) + scaleDelta(rolled.effect.debtDelta),
        stressDelta: (choice.effect.stressDelta ?? 0) + (rolled.effect.stressDelta ?? 0),
        resilienceDelta: (choice.effect.resilienceDelta ?? 0) + (rolled.effect.resilienceDelta ?? 0),
        healthRiskDelta: (choice.effect.healthRiskDelta ?? 0) + (rolled.effect.healthRiskDelta ?? 0),
        relationshipDelta: {
          ...choice.effect.relationshipDelta,
          ...rolled.effect.relationshipDelta,
        },
        setFlags: {
          ...choice.effect.setFlags,
          ...rolled.effect.setFlags,
        },
      }
    : choice.effect

  const observation = observe(state, choice)
  const observations = [...state.observations, observation]
  let resolvedNextEvent = rolled?.nextEvent ?? choice.nextEvent ?? continueMoment(state, observations, choice)

  // Busy 2-Event Days (Turns 3, 4, 7, 8, 12, 13, 16, 17, 19) -> richer 20-30 min pacing (~45-55 decisions per run!)
  const BUSY_DAY_TURNS = [3, 4, 7, 8, 12, 13, 16, 17, 19]
  if (
    !resolvedNextEvent &&
    !state.currentEvent.isSameDayBranch &&
    !state.currentEvent.moment &&
    BUSY_DAY_TURNS.includes(state.turnIndex) &&
    state.feed.length < 52
  ) {
    const usedSet = new Set([...state.usedEventIds, state.currentEvent.id])
    const secondaryPool = [
      ...EXTRA_REALISM_EVENTS.filter((e) => e.id !== 'ev-breaking-point' && e.category !== 'recovery'),
      ...EXTERNAL_VICTIMIZATION_POOL,
      ...FOOD_DRINK_POOL,
    ].filter((e) => !usedSet.has(e.id))
    if (secondaryPool.length > 0) {
      resolvedNextEvent = secondaryPool[Math.floor(Math.random() * secondaryPool.length)]
    }
  }
  const reaction = momentReaction(observation, choice, resolvedNextEvent, state.language)
  const resolvedOutcomeTextRaw = rolled
    ? state.language === 'en' && rolled.outcomeTextEn
      ? rolled.outcomeTextEn
      : rolled.outcomeText
    : reaction ?? (state.language === 'en' && choice.outcomeTextEn
      ? choice.outcomeTextEn
      : choice.outcomeText)
  // IMPORTANT: choice.outcomeText was ALREADY scaled once by scaleEventForTier()!
  // Only scale rolled.outcomeText (which comes from unscaled probabilisticOutcomes) so we NEVER double-scale Rp amounts!
  const resolvedOutcomeText = adaptGenderAddress(
    rolled
      ? scaleRupiahInText(resolvedOutcomeTextRaw, tierScale) ?? resolvedOutcomeTextRaw
      : resolvedOutcomeTextRaw,
    state.profile.gender,
    state.language
  )
  const resolvedOutcomeSpeaker = rolled
    ? state.language === 'en' && rolled.outcomeSpeakerEn
      ? rolled.outcomeSpeakerEn
      : rolled.outcomeSpeaker ?? choice.outcomeSpeaker
    : state.language === 'en' && choice.outcomeSpeakerEn
      ? choice.outcomeSpeakerEn
      : choice.outcomeSpeaker

  // Debit the confirmed purchase (including any stake) exactly once. A subsequent
  // random outcome may credit cash or cost more, but never silently uses savings.
  needsBalance -= plan.needs
  wantsBalance -= plan.wants
  savings -= plan.emergency
  const adjustment = (ef.balanceDelta ?? 0) + Math.max(0, -(choice.effect.balanceDelta ?? 0))
  if (adjustment >= 0) {
    needsBalance += adjustment
  } else {
    const extra = -adjustment
    const wants = choice.category === 'lifestyle' ? Math.min(extra,wantsBalance) : Math.max(0,extra-needsBalance)
    wantsBalance = Math.max(0,wantsBalance-wants)
    needsBalance = Math.max(0,needsBalance-(extra-wants))
  }
  balance = needsBalance + wantsBalance
  if (ef.savingsDelta && ef.savingsDelta > 0) {
    if (state.unbudgetedMode) {
      needsBalance += ef.savingsDelta
      balance = needsBalance + wantsBalance
    } else savings += ef.savingsDelta
  }
  if (ef.debtDelta) debt = Math.max(0, debt + ef.debtDelta)
  if (ef.stressDelta) stress = clamp(stress + ef.stressDelta, 0, 100)
  // Preventive ownership payoff: reliable original charger reduces academic/tech crunch stress
  if (storyFlags.owned_orig_charger && state.currentEvent.id.startsWith('major-')) {
    stress = clamp(stress - 2, 0, 100)
  }
  if (ef.resilienceDelta) {
    // Realistic diminishing returns so 95–100/100 is genuinely earned (and capped at 94 if player ever hit Rp0 or took emergency debt)
    const adjusted =
      ef.resilienceDelta > 0 && resilienceScore >= 75
        ? Math.max(1, Math.round(ef.resilienceDelta * 0.35))
        : ef.resilienceDelta > 0 && resilienceScore >= 62
          ? Math.max(1, Math.round(ef.resilienceDelta * 0.55))
          : ef.resilienceDelta > 0
            ? Math.max(1, Math.round(ef.resilienceDelta * 0.7))
            : ef.resilienceDelta
    const hadZeroFloor = state.trajectory.some((pt) => pt.balance === 0 && pt.turnIndex > 0) || debt > 0 || hadCreditFacility
    const maxCap = hadZeroFloor ? 94 : 100
    resilienceScore = clamp(resilienceScore + adjusted, 0, maxCap)
  }

  if (ef.pinjolPrincipal) {
    debt += ef.pinjolPrincipal
    tookPinjol = true
    hadCreditFacility = true
  }
  if (ef.installmentDelta) {
    monthlyInstallment += ef.installmentDelta
    if (ef.installmentDelta > 0) {
      paylaterCount += 1
      hadCreditFacility = true
    }
  }
  if (ef.judolExposureDelta) {
    Object.assign(judolExposure, ef.judolExposureDelta)
  }
  if (ef.freelanceStatusSet) {
    freelanceStatus = ef.freelanceStatusSet
  }
  if (ef.emotionalDelta) {
    for (const [ek, evDelta] of Object.entries(ef.emotionalDelta) as [keyof EmotionalMemory, number][]) {
      emotionalMemory[ek] = clamp((emotionalMemory[ek] ?? 0) + evDelta, 0, 100)
    }
  }
  if (ef.bankRestrictTurns && ef.bankRestrictTurns > 0) {
    bankRestrictedUntilTurn = Math.max(bankRestrictedUntilTurn ?? 0, state.turnIndex + ef.bankRestrictTurns)
  }
  if (ef.isExternalHardship) {
    externalHardship += 1
    emotionalMemory.recentSetbacks = clamp(emotionalMemory.recentSetbacks + 18, 0, 100)
  }
  if (ef.healthRiskDelta) {
    healthRisk = clamp(healthRisk + ef.healthRiskDelta, 0, 100)
  }
  if (ef.relationshipDelta) {
    for (const [person, delta] of Object.entries(ef.relationshipDelta)) {
      relationships[person] = clamp((relationships[person] ?? 50) + delta, 0, 100)
    }
  }
  if (ef.subscriptionDelta) monthlySubscriptions = Math.max(0, monthlySubscriptions + ef.subscriptionDelta)
  if (ef.lendFriendDelta) lentToFriend += ef.lendFriendDelta
  if (ef.usesParentBailout) parentsHelpUsed += 1
  if (ef.allowanceCutRatio) allowanceCutRatio = Math.min(0.35, allowanceCutRatio + ef.allowanceCutRatio)
  if (ef.setFlags) {
    for (const [k, v] of Object.entries(ef.setFlags)) {
      storyFlags[k] = v
    }
  }
  if (ef.habitDelta) {
    const { key, action, cycleCost } = ef.habitDelta
    if (action === 'stop') {
      delete habits[key]
    } else if (action === 'start') {
      if (!habits[key]) {
        habits[key] = { stage: 1, cycleCost: cycleCost ?? 55000, escalated: false }
      }
    } else if (action === 'keep') {
      const cur = habits[key]
      habits[key] = {
        stage: cur?.stage ?? 1,
        cycleCost: cycleCost ?? cur?.cycleCost ?? 55000,
        escalated: true,
      }
    } else if (action === 'escalate') {
      const cur = habits[key]
      const nextStage: 1 | 2 | 3 = cur ? (Math.min(3, cur.stage + 1) as 1 | 2 | 3) : 2
      habits[key] = {
        stage: nextStage,
        cycleCost: cycleCost ?? Math.round((cur?.cycleCost ?? 60000) * 1.8),
        escalated: true,
      }
    }
  }
  // Automatically register major_resupply snowball for supply-heavy majors after Turn 1 major event!
  if (
    state.currentEvent.majorOnly &&
    ['dkv', 'arsitektur', 'kedokteran', 'mipa', 'teknik'].includes(state.currentEvent.majorOnly) &&
    !habits.major_resupply &&
    !state.usedEventIds.includes('snowball-major-resupply')
  ) {
    habits.major_resupply = { stage: 1, cycleCost: 45000, escalated: false }
  }

  if (ef.judolBet) {
    tookJudol = true
    judolCount += 1
    judolExposure.witnessed = true
    judolExposure.usedOwnMoney = true
    judolExposure.experiencedLoss = true
    if (judolCount >= 2) judolExposure.chasedLoss = true
  }

  if (ef.repayDebt && debt > 0) {
    const paid = Math.min(debt, ef.repayDebt)
    debt -= paid
    if (ef.savingsDelta && ef.savingsDelta > 0) {
      if (state.unbudgetedMode) {
        const fromNeeds = Math.min(paid, needsBalance)
        needsBalance -= fromNeeds
        wantsBalance = Math.max(0, wantsBalance - (paid - fromNeeds))
        balance = needsBalance + wantsBalance
      } else savings = Math.max(0, savings - paid)
    }
  }

  // Receipt measures money actually spent. Transfers between envelopes and
  // unpaid principal are not cash expenses. A windfall may pay a creditor directly.
  const directPayment = ef.repayDebt && ef.savingsDelta && ef.savingsDelta > 0
    ? Math.min(state.debt, ef.repayDebt) : 0
  const outflow = Math.max(0, state.balance + state.savings - balance - savings,
    directPayment + (ef.judolBet ?? 0))
  if (ef.repayDebt || ef.debtDelta || ef.pinjolPrincipal || ef.judolBet || state.currentEvent.id.startsWith('scam-')) {
    spending.debtAndScam += outflow
  } else if (choice.category === 'lifestyle') {
    spending.microLeaks += outflow
  } else {
    spending.essentials += outflow
  }

  // Exact double-entry ledger reconciliation: initialBalanceTotal + sum(in) - sum(out) === balance + savings!
  const prevTotalCash = state.balance + state.savings
  const nextTotalCash = balance + savings
  const netTotalChange = nextTotalCash - prevTotalCash
  const entryTitleId = choice.label.replace(/\s*\([^)]*Rp[^)]*\)/gi, '').trim() || state.currentEvent.title
  const entryTitleEn = (choice.labelEn ?? choice.label).replace(/\s*\([^)]*Rp[^)]*\)/gi, '').trim() || (state.currentEvent.titleEn ?? state.currentEvent.title)
  const baseLedgerId = `lg-${state.turnIndex}-${state.currentEvent.id}-${ledger.length}`

  if (directPayment > 0 && netTotalChange >= 0) {
    // Windfall arrived AND automatically paid down debt directly: log gross inflow + debt repayment outflow!
    const grossWindfall = netTotalChange + directPayment
    ledger.push({
      id: `${baseLedgerId}-in`,
      month: state.currentEvent.month,
      day: state.currentEvent.day,
      turnIndex: state.turnIndex,
      title: state.currentEvent.title,
      titleEn: state.currentEvent.titleEn ?? state.currentEvent.title,
      category: 'income',
      amount: grossWindfall,
      direction: 'in',
      balanceAfter: balance,
      savingsAfter: savings,
      debtAfter: state.debt,
      eventId: state.currentEvent.id,
    })
    ledger.push({
      id: `${baseLedgerId}-debt`,
      month: state.currentEvent.month,
      day: state.currentEvent.day,
      turnIndex: state.turnIndex,
      title: 'Pelunasan utang langsung',
      titleEn: 'Direct debt repayment',
      category: 'debt_fees',
      amount: directPayment,
      direction: 'out',
      balanceAfter: balance,
      savingsAfter: savings,
      debtAfter: debt,
      eventId: state.currentEvent.id,
    })
  } else if (netTotalChange > 0) {
    ledger.push({
      id: baseLedgerId,
      month: state.currentEvent.month,
      day: state.currentEvent.day,
      turnIndex: state.turnIndex,
      title: entryTitleId,
      titleEn: entryTitleEn,
      category: 'income',
      amount: netTotalChange,
      direction: 'in',
      balanceAfter: balance,
      savingsAfter: savings,
      debtAfter: debt,
      eventId: state.currentEvent.id,
    })
  } else if (netTotalChange < 0) {
    ledger.push({
      id: baseLedgerId,
      month: state.currentEvent.month,
      day: state.currentEvent.day,
      turnIndex: state.turnIndex,
      title: entryTitleId,
      titleEn: entryTitleEn,
      category: classifyLedgerCategory(state.currentEvent, choice, ef),
      amount: -netTotalChange,
      direction: 'out',
      balanceAfter: balance,
      savingsAfter: savings,
      debtAfter: debt,
      eventId: state.currentEvent.id,
    })
  } else if (savings !== state.savings) {
    ledger.push({
      id: baseLedgerId,
      month: state.currentEvent.month,
      day: state.currentEvent.day,
      turnIndex: state.turnIndex,
      title: entryTitleId,
      titleEn: entryTitleEn,
      category: 'transfer',
      amount: Math.abs(savings - state.savings),
      direction: 'transfer',
      balanceAfter: balance,
      savingsAfter: savings,
      debtAfter: debt,
      eventId: state.currentEvent.id,
    })
  }

  // Update hidden emotional memory organically from player's actual actions
  if (choice.category === 'safe' && (ef.stressDelta ?? 0) >= 4) {
    emotionalMemory.unmetDesires = clamp(emotionalMemory.unmetDesires + 5, 0, 100)
    emotionalMemory.emotionalFatigue = clamp(emotionalMemory.emotionalFatigue + 4, 0, 100)
  } else if ((ef.stressDelta ?? 0) <= -5 && choice.category !== 'pinjol' && choice.category !== 'judol') {
    emotionalMemory.emotionalFatigue = clamp(emotionalMemory.emotionalFatigue - 6, 0, 100)
    emotionalMemory.unmetDesires = clamp(emotionalMemory.unmetDesires - 5, 0, 100)
    if (state.currentEvent.theme === 'hangout') {
      emotionalMemory.socialConnection = clamp(emotionalMemory.socialConnection + 6, 0, 100)
    }
  }
  if (state.currentEvent.category === 'shock') {
    emotionalMemory.recentSetbacks = clamp(emotionalMemory.recentSetbacks + 20, 0, 100)
  }
  if (choice.category === 'family') {
    emotionalMemory.familyPressure = clamp(emotionalMemory.familyPressure + 14, 0, 100)
  }

  // Fair Decision Quality Score (evaluates decision soundness independent of starting tier or bad luck!)
  if (choice.category === 'pinjol' || choice.category === 'judol') {
    decisionQualityScore = clamp(decisionQualityScore - 10, 0, 100)
  } else if (state.currentEvent.id.startsWith('surv-low-cash')) {
    decisionQualityScore = clamp(decisionQualityScore - 4, 0, 100)
  } else if (ef.isExternalHardship) {
    // Never penalize Decision Quality for unforeseeable external victimization
    decisionQualityScore = clamp(decisionQualityScore + 2, 0, 100)
  } else if (choice.category === 'emergency_fund' || (choice.category === 'safe' && (ef.resilienceDelta ?? 0) >= 6)) {
    const gain = decisionQualityScore >= 82 ? 1 : 2
    decisionQualityScore = clamp(decisionQualityScore + gain, 0, 100)
  } else if (choice.category === 'lifestyle' && Math.abs(netTotalChange) > Math.max(150000, state.balance * 0.4)) {
    decisionQualityScore = clamp(decisionQualityScore - 4, 0, 100)
  }

  // Adaptive Behavioral Profiling: update vulnerability vector from explicit deltas + inferred patterns
  if (ef.vulnerabilityDelta) {
    for (const [k, delta] of Object.entries(ef.vulnerabilityDelta) as [VulnerabilityKey, number][]) {
      vulnerabilities[k] = clamp(vulnerabilities[k] + delta, 0, 100)
    }
  } else {
    if (choice.category === 'pinjol' || ef.installmentDelta) {
      vulnerabilities.credit_normalization = clamp(vulnerabilities.credit_normalization + 24, 0, 100)
    }
    if (choice.category === 'judol' || state.currentEvent.id.includes('blindbox') || state.currentEvent.id.includes('gaming')) {
      if (choice.category !== 'safe') {
        vulnerabilities.gacha_chase = clamp(vulnerabilities.gacha_chase + 22, 0, 100)
      }
    }
    if (choice.category === 'lifestyle') {
      if (state.stress >= 45) {
        vulnerabilities.comfort_coping = clamp(vulnerabilities.comfort_coping + 18, 0, 100)
      }
      if (
        state.currentEvent.theme === 'hangout' ||
        state.currentEvent.id.includes('afterparty') ||
        state.currentEvent.id.includes('dating') ||
        state.currentEvent.id.includes('nyaman')
      ) {
        vulnerabilities.social_fomo = clamp(vulnerabilities.social_fomo + 20, 0, 100)
      } else {
        vulnerabilities.impulse_micro = clamp(vulnerabilities.impulse_micro + 18, 0, 100)
      }
    }
  }

  if (choice.category === 'lifestyle') lifestyleCount += 1
  if (plan.emergency > 0) usedEmergencyFund = true
  if (state.currentEvent.category === 'consequence_pinjol') dcHarassmentCount += 1
  if (state.currentEvent.id.startsWith('paylater-due')) installmentEventFired = true
  if (state.currentEvent.id.startsWith('friend-debt-followup')) friendFollowUpFired = true

  const computeImpactLevel = (): 'fatal' | 'warning' | 'positive' | 'neutral' => {
    if (
      choice.category === 'pinjol' ||
      choice.category === 'judol' ||
      (state.currentEvent?.id.startsWith('scam-') && (ef.balanceDelta ?? 0) < 0) ||
      ef.habitDelta?.action === 'escalate' ||
      (ef.resilienceDelta ?? 0) <= -12
    ) {
      return 'fatal'
    }
    if (
      ef.habitDelta?.action === 'start' ||
      (ef.healthRiskDelta ?? 0) >= 12 ||
      (ef.balanceDelta && ef.balanceDelta <= -220000 && choice.category === 'lifestyle')
    ) {
      return 'warning'
    }
    if (
      choice.category === 'emergency_fund' ||
      ef.habitDelta?.action === 'stop' ||
      (ef.resilienceDelta ?? 0) >= 9
    ) {
      return 'positive'
    }
    return 'neutral'
  }
  const impactLevel = computeImpactLevel()

  const choiceBalanceDelta = balance - state.balance
  const choiceSavingsDelta = savings - state.savings
  const choiceDebtDelta = debt - state.debt

  // Check for immediate same-day multi-stage branching FIRST (e.g. Blind Box pull -> chase 2nd box, Gaming -> Steam / Fajar pushback!)
  if (resolvedNextEvent) {
    if (ef.stressDelta && ef.stressDelta <= -4 && choice.category !== 'pinjol' && choice.category !== 'judol') {
      funCount += 1
      socialDeclineCount = 0
    }
    const branchEntry: FeedEntry = {
      id: `${state.currentEvent.id}-${Date.now()}`,
      month: state.currentEvent.month,
      day: state.currentEvent.day,
      title: state.language === 'en' ? state.currentEvent.titleEn ?? state.currentEvent.title : state.currentEvent.title,
      category: state.currentEvent.category,
      theme: state.currentEvent.theme,
      storyBeats: state.currentEvent.storyBeats.map((b) => ({
        speaker: state.language === 'en' && b.speakerEn ? b.speakerEn : b.speaker,
        text: state.language === 'en' && b.textEn ? b.textEn : b.text,
      })),
      choiceLabel: state.language === 'en' && choice.labelEn ? choice.labelEn : choice.label,
      choiceCategory: choice.category,
      outcomeSpeaker: resolvedOutcomeSpeaker,
      outcomeText: sanitizeEducationalText(resolvedOutcomeText),
      choiceBalanceDelta,
      choiceSavingsDelta,
      funding, fundingPurpose,
      choiceDebtDelta,
      balanceAfter: balance,
      savingsAfter: savings,
      debtAfter: debt,
      stressAfter: stress,
      impactLevel,
      decisionTimeMs,
    }
    const branchedRaw: ScenarioEvent = {
      ...resolvedNextEvent,
      month: state.currentEvent.month,
      day: state.currentEvent.day,
      isSameDayBranch: true,
    }
    const branched = finalizeEventForState(branchedRaw, { ...state, balance, needsBalance, wantsBalance, savings, debt }, true)
    return {
      ...state,
      balance,
      needsBalance,
      wantsBalance,
      savings,
      debt,
      stress,
      resilienceScore,
      vulnerabilities,
      triggeredEscalations,
      tookPinjol,
      tookJudol,
      judolCount,
      lifestyleCount,
      funCount,
      socialDeclineCount,
      storyFlags,
      habits,
      healthRisk,
      paylaterCount,
      relationships,
      parentsHelpUsed,
      allowanceCutRatio,
      spending,
      ledger,
      trajectory,
      emotionalMemory,
      judolExposure,
      freelanceStatus,
      bankRestrictedUntilTurn,
      hadCreditFacility,
      externalHardship,
      decisionQualityScore,
      monthlyInstallment,
      monthlySubscriptions,
      lentToFriend,
      installmentEventFired,
      friendFollowUpFired,
      usedEmergencyFund,
      dcHarassmentCount,
      observations,
      feed: [branchEntry, ...state.feed],
      currentEvent: branched,
      usedEventIds: [...state.usedEventIds, branched.id],
      eventShownAt: Date.now(),
    }
  }

  // NOTE: Routine living-cost burn + active habit drains are intentionally NOT deducted inside the choice click!
  // They are applied cleanly via applyBetweenTurnLivingBurn() inside continueAfterEpilogue() as days pass between turns,
  // so clicking a -Rp48.000 choice ALWAYS deducts EXACTLY -Rp48.000!
  const nextTurnIndex = state.turnIndex + 1

  // Subjective Life Balance, Functional Stress & Frugality Trap:
  // Repeatedly denying ALL joy/meals, living at razor-thin cash, or carrying debt drives stress -> healthRisk (risking Crisis #3 Maag/Tipes!)
  if (ef.stressDelta && ef.stressDelta <= -4 && choice.category !== 'pinjol' && choice.category !== 'judol') {
    funCount += 1
    socialDeclineCount = 0
  } else if (choice.category === 'safe' && ef.stressDelta && ef.stressDelta >= 3 && (!ef.balanceDelta || ef.balanceDelta >= -25000)) {
    socialDeclineCount += 1
    healthRisk = clamp(healthRisk + 3, 0, 100)
    if (socialDeclineCount % 2 === 0) {
      stress = clamp(stress + 4, 0, 100)
    }
  }
  if (balance < 100000 && state.turnIndex >= 6 && state.turnIndex % 2 === 0) {
    stress = clamp(stress + 2, 0, 100)
  }
  if (debt > 0 && state.turnIndex % 2 === 0) {
    stress = clamp(stress + 2, 0, 100)
  }
  if (stress >= 58) {
    healthRisk = clamp(healthRisk + 3, 0, 100)
  }

  const entry: FeedEntry = {
    id: `${state.currentEvent.id}-${Date.now()}`,
    month: state.currentEvent.month,
    day: state.currentEvent.day,
    title: state.language === 'en' ? state.currentEvent.titleEn ?? state.currentEvent.title : state.currentEvent.title,
    category: state.currentEvent.category,
    theme: state.currentEvent.theme,
    storyBeats: state.currentEvent.storyBeats.map((b) => ({
      speaker: state.language === 'en' && b.speakerEn ? b.speakerEn : b.speaker,
      text: state.language === 'en' && b.textEn ? b.textEn : b.text,
    })),
    choiceLabel: state.language === 'en' && choice.labelEn ? choice.labelEn : choice.label,
    choiceCategory: choice.category,
    outcomeSpeaker: resolvedOutcomeSpeaker,
    outcomeText: sanitizeEducationalText(resolvedOutcomeText),
    choiceBalanceDelta,
    choiceSavingsDelta,
    funding, fundingPurpose,
    choiceDebtDelta,
    balanceAfter: balance,
    savingsAfter: savings,
    debtAfter: debt,
    stressAfter: stress,
    impactLevel,
    decisionTimeMs,
  }

  // NOTE: Month 2 allowance is intentionally NOT credited here during Month 1's epilogue!
  // It is credited cleanly via applyMonth2Allowance() in useGameStore.continueAfterEpilogue()
  // right when the player enters Month 2, so the HUD never confusingly jumps UP when clicking a -Rp option!
  const month = nextTurnIndex >= 11 ? 2 : state.currentEvent.month

  // Record clean end-of-turn snapshot in financial trajectory for Debrief chart
  trajectory.push({
    month: state.currentEvent.month,
    day: state.currentEvent.day,
    turnIndex: state.turnIndex,
    balance,
    savings,
    debt,
    label: state.language === 'en' ? state.currentEvent.titleEn ?? state.currentEvent.title : state.currentEvent.title,
    isCrisis: state.currentEvent.category === 'shock',
  })

  const updatedState: GameState = {
    ...state,
    month,
    day: state.currentEvent.day,
    turnIndex: nextTurnIndex,
    balance,
    needsBalance,
    wantsBalance,
    savings,
    debt,
    stress,
    resilienceScore,
    vulnerabilities,
    triggeredEscalations,
    tookPinjol,
    tookJudol,
    judolCount,
    lifestyleCount,
    funCount,
    socialDeclineCount,
    storyFlags,
    habits,
    healthRisk,
    paylaterCount,
    relationships,
    parentsHelpUsed,
    allowanceCutRatio,
    spending,
    ledger,
    trajectory,
    emotionalMemory,
    judolExposure,
    freelanceStatus,
    bankRestrictedUntilTurn,
    hadCreditFacility,
    externalHardship,
    decisionQualityScore,
    monthlyInstallment,
    monthlySubscriptions,
    lentToFriend,
    installmentEventFired,
    friendFollowUpFired,
    usedEmergencyFund,
    dcHarassmentCount,
    observations,
    feed: [entry, ...state.feed],
    eventShownAt: Date.now(),
  }

  const calibrateFinalScore = (s: GameState): number => {
    let score = s.resilienceScore
    if (s.debt > 0) score -= Math.min(26, 10 + Math.round(s.debt / 40000))
    if (s.balance === 0 && s.savings === 0) score -= 8
    if (s.stress >= 75) score -= 10
    else if (s.stress >= 60) score -= 5
    return clamp(score, 5, 100)
  }

  if (stress >= 98) {
    const ending = determineEnding(updatedState)
    const finalized: GameState = {
      ...updatedState,
      resilienceScore: calibrateFinalScore(updatedState),
    }
    return {
      ...finalized,
      phase: 'debrief',
      currentEvent: null,
      ending,
      aiDebrief: generateDeterministicDebrief(finalized, ending),
    }
  }

  // Determine affordability using the balance the player will actually see after the epilogue.
  const nextEvent = getNextEvent(nextTurnIndex === 11 ? applyMonth2Allowance(updatedState).next : updatedState)
  if (!nextEvent) {
    const ending = determineEnding(updatedState)
    const finalized: GameState = {
      ...updatedState,
      resilienceScore: calibrateFinalScore(updatedState),
    }
    return {
      ...finalized,
      phase: 'debrief',
      currentEvent: null,
      ending,
      aiDebrief: generateDeterministicDebrief(finalized, ending),
    }
  }

  const baseId = nextEvent.id.replace(/-m\d+.*$/, '')
  return {
    ...updatedState,
    month: nextEvent.month,
    day: nextEvent.day,
    currentEvent: nextEvent,
    usedEventIds: [...updatedState.usedEventIds, nextEvent.id, baseId],
  }
}

/** Credits Month 2 monthly allowance cleanly right as the player enters Month 2 (NOT during Month 1's epilogue!). */
export function applyMonth2Allowance(state: GameState): { next: GameState; inflow: number } {
  const { disposable, fixedTotal } = computeEffectiveFinances(state.persona, state.profile)
  const effectiveRatio = Math.max(0.65, 1 - state.allowanceCutRatio)
  const grossAllowance = Math.max(0, Math.round((disposable * 0.54 * effectiveRatio) / 5000) * 5000)
  const sidejobPay = state.storyFlags.monthly_sidejob_library ? 350000 : 0
  const renewal = Math.min(grossAllowance + sidejobPay, state.monthlySubscriptions)
  const month2Inflow = grossAllowance + sidejobPay - renewal
  const allocTotal = Math.max(1, state.allocation.needs + state.allocation.wants)
  const needsShare = state.unbudgetedMode ? 1 : state.allocation.needs / allocTotal
  const addNeeds = state.unbudgetedMode ? month2Inflow : Math.min(month2Inflow, Math.round((month2Inflow * needsShare) / 10000) * 10000)
  const addWants = state.unbudgetedMode ? 0 : Math.max(0, month2Inflow - addNeeds)
  const needsBalance = state.needsBalance + addNeeds
  const wantsBalance = state.wantsBalance + addWants
  const newBalance = needsBalance + wantsBalance
  const nextLedger: LedgerEntry[] = [...state.ledger]
  if (grossAllowance > 0) {
    nextLedger.push({
      id: `lg-m2-inflow-${nextLedger.length}`,
      month: 2,
      day: 1,
      turnIndex: state.turnIndex,
      title: 'Kiriman Bulanan Bulan 2 (bersih setelah kos & kuliah)',
      titleEn: 'Month 2 Allowance (net after fixed costs)',
      category: 'income',
      amount: grossAllowance,
      direction: 'in',
      balanceAfter: state.balance + grossAllowance,
      savingsAfter: state.savings,
      debtAfter: state.debt,
    })
  }
  if (sidejobPay > 0) {
    nextLedger.push({
      id: `lg-m2-sidejob-${nextLedger.length}`,
      month: 2,
      day: 1,
      turnIndex: state.turnIndex,
      title: 'Gaji Part-Time Perpustakaan (Bulan 2)',
      titleEn: 'Library Part-Time Stipend (Month 2)',
      category: 'income',
      amount: sidejobPay,
      direction: 'in',
      balanceAfter: state.balance + grossAllowance + sidejobPay,
      savingsAfter: state.savings,
      debtAfter: state.debt,
    })
  }
  if (renewal > 0) {
    nextLedger.push({
      id: `lg-m2-subs-${nextLedger.length}`,
      month: 2,
      day: 1,
      turnIndex: state.turnIndex,
      title: 'Perpanjangan langganan rutin (auto-debit)',
      titleEn: 'Recurring subscription auto-renewal',
      category: 'housing_academic',
      amount: renewal,
      direction: 'out',
      balanceAfter: newBalance,
      savingsAfter: state.savings,
      debtAfter: state.debt,
    })
  }
  return {
    inflow: month2Inflow,
    next: {
      ...state,
      needsBalance,
      wantsBalance,
      balance: newBalance,
      ledger: nextLedger,
      spending: {
        ...state.spending,
        essentials: state.spending.essentials + fixedTotal,
        microLeaks: state.spending.microLeaks + renewal,
      },
    },
  }
}

export interface BetweenTurnExpenseSummary {
  total: number
  food: number
  transport: number
  other: number
  habitsAndSubs: number
  month2Inflow?: number
}

/**
 * Applies routine multi-day living costs (daily meals/transport) & active recurring habits
 * cleanly BETWEEN turns when days advance on the Day Transition Slide — NEVER mixed into a choice click!
 */
export function applyBetweenTurnLivingBurn(
  state: GameState,
  justStartedHabitKey?: HabitKey
): { next: GameState; totalDrain: number; summary: BetweenTurnExpenseSummary | null } {
  // Proportional daily living burn on EVERY day jump (excluding turn 0 and Month 2 allowance turn 11).
  if (state.turnIndex < 1 || state.turnIndex === 11) {
    return { next: state, totalDrain: 0, summary: null }
  }
  const CALENDAR_DAYS = [2, 3, 8, 11, 14, 17, 20, 22, 24, 27, 29, 2, 5, 8, 11, 14, 17, 20, 22, 25, 27, 29]
  const currDay = CALENDAR_DAYS[state.turnIndex] ?? state.day
  const prevDay = CALENDAR_DAYS[state.turnIndex - 1] ?? Math.max(1, currDay - 2)
  const daysPassed = Math.max(1, currDay - prevDay)

  // Financial Integrity Rule: NEVER silently auto-deduct consumable habits (coffee/nicotine/alcohol) without player consent!
  // Only deduct explicitly agreed recurring digital/major commitments ('ai_subs', 'major_resupply') on weekly checkpoints.
  const SUBSCRIPTION_HABITS: HabitKey[] = ['ai_subs', 'major_resupply']
  const isSubCheckpoint = [3, 6, 9, 13, 16, 19].includes(state.turnIndex)
  const habitDrainEntries = isSubCheckpoint
    ? (Object.entries(state.habits) as [HabitKey, ActiveHabit][]).filter(
        ([k, h]) => h && h.cycleCost > 0 && k !== justStartedHabitKey && SUBSCRIPTION_HABITS.includes(k)
      )
    : []
  const habitDrain = habitDrainEntries.reduce((sum, [, h]) => sum + h.cycleCost, 0)
  const dailyRate = Math.max(10000, Math.round((state.persona.routineBurn * 0.085) / 5000) * 5000)
  // Preventive ownership payoff: maintaining your motorbike reduces ongoing daily commute fuel/upkeep by ~15%
  const maintenanceDiscount = state.storyFlags.motor_well_maintained ? 0.88 : 1
  const cycleRoutineBurn = Math.max(10000, Math.round((dailyRate * daysPassed * maintenanceDiscount) / 5000) * 5000)
  const lowCashShortfall = Math.max(0, cycleRoutineBurn - state.balance)

  let needsBalance = state.needsBalance
  let wantsBalance = state.wantsBalance

  const fromNeeds = Math.min(needsBalance, cycleRoutineBurn)
  needsBalance -= fromNeeds
  const needsSpill = cycleRoutineBurn - fromNeeds
  if (needsSpill > 0) wantsBalance = Math.max(0, wantsBalance - needsSpill)

  const discretionaryDrain = habitDrain
  if (discretionaryDrain > 0) {
    const fromWants = Math.min(wantsBalance, discretionaryDrain)
    wantsBalance -= fromWants
    const wantsSpill = discretionaryDrain - fromWants
    if (wantsSpill > 0) needsBalance = Math.max(0, needsBalance - wantsSpill)
  }

  const newBalance = needsBalance + wantsBalance
  const totalDrain = Math.max(0, state.balance - newBalance)

  // Realistic itemized split of routine multi-day spending for the Day Transition Slide + M-Banking Ledger
  const actualRoutine = Math.min(totalDrain, cycleRoutineBurn)
  const actualHabits = Math.max(0, totalDrain - actualRoutine)
  const food = Math.min(actualRoutine, Math.round((actualRoutine * 0.55) / 5000) * 5000)
  const transport = Math.min(actualRoutine - food, Math.round((actualRoutine * 0.28) / 5000) * 5000)
  const other = Math.max(0, actualRoutine - food - transport)

  const nextLedger: LedgerEntry[] = [...state.ledger]
  let runningBal = state.balance
  if (food > 0) {
    runningBal -= food
    nextLedger.push({
      id: `lg-burn-food-${state.turnIndex}-${nextLedger.length}`,
      month: state.month,
      day: state.day,
      turnIndex: state.turnIndex,
      title: 'Makan harian (jeda hari)',
      titleEn: 'Daily meals (between scenes)',
      category: 'daily_food',
      amount: food,
      direction: 'out',
      balanceAfter: runningBal,
      savingsAfter: state.savings,
      debtAfter: state.debt,
    })
  }
  if (transport > 0) {
    runningBal -= transport
    nextLedger.push({
      id: `lg-burn-trans-${state.turnIndex}-${nextLedger.length}`,
      month: state.month,
      day: state.day,
      turnIndex: state.turnIndex,
      title: 'Transport & ongkos kampus',
      titleEn: 'Campus commute & transport',
      category: 'transport',
      amount: transport,
      direction: 'out',
      balanceAfter: runningBal,
      savingsAfter: state.savings,
      debtAfter: state.debt,
    })
  }
  if (other > 0) {
    runningBal -= other
    nextLedger.push({
      id: `lg-burn-other-${state.turnIndex}-${nextLedger.length}`,
      month: state.month,
      day: state.day,
      turnIndex: state.turnIndex,
      title: 'Kebutuhan harian rutin',
      titleEn: 'Routine daily essentials',
      category: 'housing_academic',
      amount: other,
      direction: 'out',
      balanceAfter: runningBal,
      savingsAfter: state.savings,
      debtAfter: state.debt,
    })
  }
  if (actualHabits > 0) {
    runningBal -= actualHabits
    nextLedger.push({
      id: `lg-burn-subs-${state.turnIndex}-${nextLedger.length}`,
      month: state.month,
      day: state.day,
      turnIndex: state.turnIndex,
      title: 'Langganan & kebutuhan kuliah rutin',
      titleEn: 'Recurring study tools & supplies',
      category: 'housing_academic',
      amount: actualHabits,
      direction: 'out',
      balanceAfter: runningBal,
      savingsAfter: state.savings,
      debtAfter: state.debt,
    })
  }

  const burnedState: GameState = {
    ...state,
    needsBalance,
    wantsBalance,
    balance: newBalance,
    ledger: nextLedger,
    spending: {
      ...state.spending,
      essentials: state.spending.essentials + actualRoutine + actualHabits,
    },
  }
  const currentMonth = burnedState.currentEvent?.month ?? state.month
  const alreadyHadSurvivalThisMonth = burnedState.usedEventIds.some((id) =>
    id.startsWith(`surv-low-cash-m${currentMonth}`)
  )
  const shouldTriggerLowCashSurvival =
    lowCashShortfall >= 30000 &&
    state.turnIndex >= 5 &&
    state.turnIndex < 21 &&
    Boolean(burnedState.currentEvent) &&
    burnedState.currentEvent?.category !== 'shock' &&
    burnedState.currentEvent?.id !== 'm2-final-check' &&
    !alreadyHadSurvivalThisMonth

  const fajarMentioned = burnedState.feed.some(
    (f) => f.storyBeats?.some((b) => b.text.includes('Fajar')) || f.choiceLabel.includes('Fajar')
  )
  const nextEventAfterBurn = shouldTriggerLowCashSurvival
    ? finalizeEventForState(
        buildLowCashSurvivalEvent(
          lowCashShortfall,
          burnedState.currentEvent!.month,
          burnedState.currentEvent!.day,
          Boolean(burnedState.unbudgetedMode),
          burnedState.savings,
          Boolean(burnedState.storyFlags.declined_fajar_loan),
          {
            borrowedFajarSurvival: Boolean(burnedState.storyFlags.borrowed_fajar_survival),
            usedNoodles: Boolean(burnedState.storyFlags.used_survival_noodles),
            friendName: fajarMentioned
              ? 'Fajar'
              : burnedState.language === 'en'
                ? 'a close friend'
                : 'teman dekatmu',
            allowDesperateJudol:
              burnedState.debt > 0 ||
              burnedState.balance < 50000 ||
              Boolean(burnedState.storyFlags.raka_warkop_won),
          }
        ),
        burnedState,
        false
      )
    : burnedState.currentEvent
      ? finalizeEventForState(burnedState.currentEvent, burnedState, false)
      : null

  return {
    totalDrain,
    summary:
      totalDrain > 0
        ? {
            total: totalDrain,
            food,
            transport,
            other,
            habitsAndSubs: actualHabits,
          }
        : null,
    next: nextEventAfterBurn
      ? {
          ...burnedState,
          currentEvent: nextEventAfterBurn,
          usedEventIds: shouldTriggerLowCashSurvival
            ? [...burnedState.usedEventIds, nextEventAfterBurn.id]
            : burnedState.usedEventIds,
        }
      : burnedState,
  }
}

export function buildCompletedRunRecord(state: GameState, classCode?: string): CompletedRunRecord {
  const choicesSummary = {
    safe: 0,
    lifestyle: 0,
    emergency_fund: 0,
    family: 0,
    pinjol: 0,
    judol: 0,
  }
  let totalTime = 0
  const riskyEventsHit: { title: string; category: string }[] = []
  for (const item of state.feed) {
    choicesSummary[item.choiceCategory] += 1
    totalTime += item.decisionTimeMs
    if (item.choiceCategory === 'pinjol' || item.choiceCategory === 'judol' || item.impactLevel === 'fatal') {
      riskyEventsHit.push({ title: item.title, category: item.choiceCategory })
    }
  }
  const avgDecisionTimeMs = state.feed.length > 0 ? Math.round(totalTime / state.feed.length) : 0
  const pillars = computeLifePillars(state)
  const archetypeMeta = getFinancialArchetype(state)

  const judolStage: CompletedRunRecord['judolStage'] = state.judolExposure.stoppedAfterInvolvement
    ? 'stopped'
    : state.judolExposure.usedOwnMoney || state.tookJudol
      ? 'own_money'
      : state.judolExposure.triedOtherPhone
        ? 'other_phone'
        : state.judolExposure.witnessed
          ? 'witnessed'
          : 'none'

  const scamFell =
    Boolean(state.storyFlags.pinjol_contacts_exposed) ||
    state.ledger.some((e) => e.category === 'loss_scam')

  const spendingBreakdown = {
    emergency: 0,
    daily_food: 0,
    transport: 0,
    hobby_fun: 0,
    social_family: 0,
    housing_academic: 0,
    debt_fees: 0,
  }
  for (const entry of state.ledger) {
    if (entry.direction !== 'out') continue
    if (entry.category === 'emergency') spendingBreakdown.emergency += entry.amount
    else if (entry.category === 'daily_food') spendingBreakdown.daily_food += entry.amount
    else if (entry.category === 'transport') spendingBreakdown.transport += entry.amount
    else if (entry.category === 'hobby_fun') spendingBreakdown.hobby_fun += entry.amount
    else if (entry.category === 'social_family') spendingBreakdown.social_family += entry.amount
    else if (entry.category === 'housing_academic') spendingBreakdown.housing_academic += entry.amount
    else if (entry.category === 'debt_fees' || entry.category === 'loss_scam') spendingBreakdown.debt_fees += entry.amount
  }

  const keyDecisions = [...state.feed]
    .sort(
      (a, b) =>
        Math.abs(b.choiceBalanceDelta ?? 0) +
        Math.abs(b.choiceDebtDelta ?? 0) -
        (Math.abs(a.choiceBalanceDelta ?? 0) + Math.abs(a.choiceDebtDelta ?? 0))
    )
    .slice(0, 5)
    .map((f) => ({
      month: f.month,
      day: f.day,
      title: f.title,
      choiceLabel: f.choiceLabel,
      balanceDelta: f.choiceBalanceDelta ?? 0,
      debtDelta: f.choiceDebtDelta ?? 0,
    }))

  return {
    id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    playerName: state.playerName,
    classCode: classCode || undefined,
    personaId: state.persona.id,
    living: state.profile.living,
    major: state.profile.major,
    attemptNumber: state.attemptNumber,
    unbudgetedMode: Boolean(state.unbudgetedMode),
    allocation: state.allocation,
    ending: state.ending ?? 'survived',
    archetype: archetypeMeta.id,
    finalBalance: state.balance,
    finalSavings: state.savings,
    finalDebt: state.debt,
    finalStress: state.stress,
    resilienceScore: state.resilienceScore,
    decisionQualityScore: state.decisionQualityScore,
    externalHardship: state.externalHardship,
    slikCode: pillars.slik.code,
    academicGrade: pillars.academic.grade,
    socialStatus: pillars.social.statusId,
    judolStage,
    scamFell,
    dominantVulnerability: getDominantVulnerability(state.vulnerabilities),
    tookPinjol: state.tookPinjol,
    tookJudol: state.tookJudol,
    usedEmergencyFund: state.usedEmergencyFund,
    avgDecisionTimeMs,
    totalTurns: state.turnIndex,
    choicesSummary,
    spendingBreakdown,
    riskyEventsHit: riskyEventsHit.slice(0, 8),
    trajectory: state.trajectory.map((t) => ({
      month: t.month,
      day: t.day,
      balance: t.balance,
      debt: t.debt,
    })),
    keyDecisions,
  }
}

export interface FinancialArchetypeMeta {
  id: FinancialArchetypeId
  titleId: string
  titleEn: string
  descId: string
  descEn: string
  accent: string
}

export function getFinancialArchetype(state: GameState): FinancialArchetypeMeta {
  if (state.tookJudol || state.tookPinjol || state.debt > 0) {
    return {
      id: 'paylater_gambler',
      titleId: 'The Shortcut Chaser',
      titleEn: 'The Shortcut Chaser',
      descId: 'Cepat tergiur solusi instan (cicilan/pinjol/taruhan) saat kepepet, yang akhirnya membebani bulan berikutnya.',
      descEn: 'Quick to lean on instant shortcuts (PayLater/loans/bets) under pressure, shifting heavier costs into next month.',
      accent: '#FCA5A5',
    }
  }
  if (state.ending === 'burnout' || (state.stress >= 72 && state.funCount === 0)) {
    return {
      id: 'spartan_burnout',
      titleId: 'The Spartan Burnout',
      titleEn: 'The Spartan Burnout',
      descId: 'Sangat disiplin menjaga saldo, tapi terlalu sering mengorbankan istirahat, kesehatan, atau kebahagiaan kecil.',
      descEn: 'Iron-willed about saving cash, yet repeatedly sacrificed rest, health, or healthy breaks to protect the balance.',
      accent: '#FCD34D',
    }
  }
  if (state.vulnerabilities.social_fomo >= 26) {
    return {
      id: 'people_pleaser',
      titleId: 'The Social People-Pleaser',
      titleEn: 'The Social People-Pleaser',
      descId: 'Sering mendahulukan perasaan teman, gengsi sirkel, dan solidaritas patungan meski amplop pribadi ikut tertekan.',
      descEn: 'Frequently prioritizes friends’ feelings and group belonging even when your personal budget absorbs the strain.',
      accent: '#FDBA74',
    }
  }
  if (state.spending.microLeaks > state.spending.essentials * 0.45 || Object.keys(state.habits).length >= 2) {
    return {
      id: 'silent_micro_leaker',
      titleId: 'The Silent Micro-Leaker',
      titleEn: 'The Silent Micro-Leaker',
      descId: 'Bukan boros di satu barang besar, tapi pengeluaran kecil berulang (kopi, delivery, promo, kebiasaan) diam-diam menumpuk.',
      descEn: 'Rarely splurges on one big item, yet small recurring habits (coffee, delivery, promos) quietly stack up.',
      accent: '#FDBA74',
    }
  }
  if (state.resilienceScore >= 70 && state.savings > 0 && state.funCount >= 1) {
    return {
      id: 'balanced_strategist',
      titleId: 'The Balanced Strategist',
      titleEn: 'The Balanced Strategist',
      descId: 'Mampu menjaga Dana Darurat dan batas utang nol, sambil tetap tahu kapan boleh self-reward secara sadar.',
      descEn: 'Balances emergency reserves and zero debt while still allowing mindful self-rewards and social moments.',
      accent: '#6EE7B7',
    }
  }
  return {
    id: 'calculated_risk_taker',
    titleId: 'The Adaptive Survivor',
    titleEn: 'The Adaptive Survivor',
    descId: 'Fleksibel menghadapi situasi tak terduga dan berani menimbang trade-off nyata antara uang, nilai, dan relasi.',
    descEn: 'Adapts pragmatically to surprises, weighing real-world trade-offs between money, academics, and relationships.',
    accent: '#7DD3FC',
  }
}
