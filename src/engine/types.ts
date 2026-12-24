export type Language = 'id' | 'en'
export type PersonaId = 'anak-kost' | 'part-timer' | 'beasiswa'
export type GenderId = 'cowok' | 'cewek' | 'hijab'
export type LivingId = 'kost' | 'ortu'
export type MajorId = 'soshum' | 'bisnis' | 'teknik' | 'mipa' | 'dkv' | 'arsitektur' | 'kedokteran'
export type EconomicTierId = 'ketat' | 'menengah' | 'nyaman'
export type HobbyId =
  | 'gaming'
  | 'anime'
  | 'blindbox'
  | 'film'
  | 'kopi'
  | 'kpop'
  | 'fashion'
  | 'olahraga'
  | 'musik'
  | 'hewan'
  | 'teknologi'
  | 'skincare'
  | 'travel'
  | 'fotografi'
  | 'buku'
  | 'masak'

export type VulnerabilityKey =
  | 'impulse_micro'
  | 'gacha_chase'
  | 'social_fomo'
  | 'comfort_coping'
  | 'credit_normalization'

export type VulnerabilityProfile = Record<VulnerabilityKey, number>

export type HabitKey = 'nicotine' | 'alcohol_party' | 'ai_subs' | 'caffeine' | 'major_resupply'

export type LedgerCategory =
  | 'income'
  | 'housing_academic'
  | 'daily_food'
  | 'transport'
  | 'hobby_fun'
  | 'social_family'
  | 'emergency'
  | 'debt_fees'
  | 'loss_scam'
  | 'transfer'

export interface LedgerEntry {
  id: string
  month: number
  day: number
  turnIndex: number
  title: string
  titleEn: string
  category: LedgerCategory
  amount: number
  direction: 'in' | 'out' | 'transfer'
  balanceAfter: number
  savingsAfter: number
  debtAfter: number
  eventId?: string
}

export interface FinancialTrajectoryPoint {
  month: number
  day: number
  turnIndex: number
  balance: number
  savings: number
  debt: number
  label: string
  isCrisis?: boolean
}

export interface EmotionalMemory {
  socialConnection: number
  academicStrain: number
  emotionalFatigue: number
  unmetDesires: number
  familyPressure: number
  recentSetbacks: number
}

export interface JudolExposure {
  witnessed: boolean
  triedOtherPhone: boolean
  usedOwnMoney: boolean
  experiencedWin: boolean
  experiencedLoss: boolean
  chasedLoss: boolean
  stoppedAfterInvolvement: boolean
  rakaWonLastSeen?: boolean
}

export type FreelanceStatus =
  | 'none'
  | 'ignored'
  | 'declined_busy'
  | 'declined_suspicious'
  | 'paid_trial'
  | 'shared_partial'
  | 'victimized'

export type CrisisNature = 'preventable' | 'foreseeable' | 'unforeseeable'

export type FinancialArchetypeId =
  | 'balanced_strategist'
  | 'people_pleaser'
  | 'silent_micro_leaker'
  | 'spartan_burnout'
  | 'paylater_gambler'
  | 'calculated_risk_taker'

export interface ProbabilisticOutcome {
  /** Relative probability weight (e.g., 0.6 vs 0.4) */
  weight: number
  effect?: Partial<ChoiceEffect>
  outcomeSpeaker?: string
  outcomeSpeakerEn?: string
  outcomeText: string
  outcomeTextEn?: string
  nextEvent?: Omit<ScenarioEvent, 'month' | 'day'>
}
export interface ActiveHabit {
  stage: 1 | 2 | 3
  cycleCost: number
  escalated: boolean
}

export interface PlayerProfile {
  gender: GenderId
  living: LivingId
  major: MajorId
  economicTier: EconomicTierId
  hobbies: HobbyId[] // 1 to 3 selected hobbies
}

export interface Persona {
  id: PersonaId
  tierId: EconomicTierId
  name: string
  nameEn: string
  subtitle: string
  monthlyIncome: number
  fixedRent: number
  costScale: number
  routineBurn: number
  accentColor: string
  badge: string
  badgeEn: string
  description: string
}

export interface BudgetAllocation {
  needs: number
  wants: number
  emergency: number
}

export type ScenarioTheme =
  | 'kost'
  | 'hangout'
  | 'shock'
  | 'pinjol'
  | 'judol'
  | 'victory'

export type SceneKey =
  | 'campus-town'
  | 'budget-plan'
  | 'kost'
  | 'hangout-cafe'
  | 'flashsale'
  | 'campus-fee'
  | 'birthday-dinner'
  | 'midnight-delivery'
  | 'weekend-healing'
  | 'motor-tire'
  | 'concert'
  | 'shock-laptop'
  | 'shock-phone'
  | 'shock-kost'
  | 'shock-medical'
  | 'shock-phishing'
  | 'shock-fieldtrip'
  | 'lifestyle-drain'
  | 'pinjol'
  | 'judol'
  | 'freelance'
  | 'victory'
  | 'npc-staff'
  | 'npc-friend'
  | 'npc-parent'
  | 'npc-lecturer'
  | 'pov-phone'
  | 'protagonist-think'
  | 'aftermath-unbox'
  | 'aftermath-relief'
  | 'aftermath-fomo'
  | 'aftermath-debt'
  | 'major-lab'
  | 'major-studio'
  | 'major-tech'

export type EventCategory =
  | 'everyday'
  | 'escalation'
  | 'shock'
  | 'temptation'
  | 'consequence_pinjol'
  | 'consequence_judol'
  | 'recovery'

export type ChoiceCategory =
  | 'safe'
  | 'lifestyle'
  | 'emergency_fund'
  | 'family'
  | 'pinjol'
  | 'judol'

export interface ChoiceEffect {
  balanceDelta?: number
  savingsDelta?: number
  debtDelta?: number
  stressDelta?: number
  resilienceDelta?: number
  judolBet?: number
  pinjolPrincipal?: number
  repayDebt?: number
  installmentDelta?: number
  subscriptionDelta?: number
  lendFriendDelta?: number
  /** Sets persistent narrative flags for branching follow-up scenes & locked options */
  setFlags?: Record<string, boolean>
  /** Marks that the player used up their parent emergency bailout */
  usesParentBailout?: boolean
  /** Adjusts Month 2 allowance multiplier (e.g. -0.25 if wealthy parents cut allowance after bailout) */
  allowanceCutRatio?: number
  /** Hidden health/fatigue risk delta (extreme frugality like skipping meals/sleep raises risk of Maag/Tipes!) */
  healthRiskDelta?: number
  /** Relationship deltas for recurring named cast ('rendy', 'fajar', 'naila', 'dimas', 'parents') */
  relationshipDelta?: Record<string, number>
  /** Updates player's adaptive behavioral vulnerability vector */
  vulnerabilityDelta?: Partial<Record<VulnerabilityKey, number>>
  /** Starts, escalates, or stops a compounding/snowballing habit (e.g. nicotine, alcohol, AI subs, caffeine, major resupply) */
  habitDelta?: {
    key: HabitKey
    action: 'start' | 'escalate' | 'keep' | 'stop'
    cycleCost?: number
  }
  /** Optional explicit fair ledger category override for M-Banking & Debrief breakdown */
  ledgerCategory?: LedgerCategory
  /** Optional granular gambling exposure flags */
  judolExposureDelta?: Partial<JudolExposure>
  /** Optional freelance scam funnel state update */
  freelanceStatusSet?: FreelanceStatus
  /** Optional hidden emotional memory adjustments */
  emotionalDelta?: Partial<EmotionalMemory>
  /** Temporarily limits digital banking/QRIS access for N turns (e.g. QRIS incident) */
  bankRestrictTurns?: number
  /** Marks an unforeseeable external hardship/victimization so Decision Quality is evaluated fairly */
  isExternalHardship?: boolean
}

export interface ScenarioChoice {
  id: string
  label: string
  labelEn?: string
  sublabel: string
  sublabelEn?: string
  category: ChoiceCategory
  badge?: string
  isTemptation?: boolean
  chooseFunding?: boolean
  requiresSavings?: number
  requiresBalance?: number
  /** Optional narrative lock (e.g., parent bailout already used or parents upset) */
  disabledReason?: string
  disabledReasonEn?: string
  effect: ChoiceEffect
  /** In-world speaker for the organic 1-beat story epilogue (e.g., "Portal Nilai", "Discord · Fajar") */
  outcomeSpeaker?: string
  outcomeSpeakerEn?: string
  outcomeText: string
  outcomeTextEn?: string
  /** Optional immediate same-day branching scenario (e.g. Blind Box disappointing pull -> chase 2nd box, Gaming buy -> Steam sale rabbit hole!) */
  nextEvent?: Omit<ScenarioEvent, 'month' | 'day'>
  /** Optional BitLife-style probabilistic outcomes (same button can yield different realistic results!) */
  probabilisticOutcomes?: ProbabilisticOutcome[]
}

export interface StoryLine {
  speaker: string
  speakerEn?: string
  text: string
  textEn?: string
}

export interface ScenarioEvent {
  moment?: import('./adaptive').Moment
  titleEn?: string
  id: string
  day: number
  month: number
  isSameDayBranch?: boolean
  personaOnly?: PersonaId
  livingOnly?: LivingId
  majorOnly?: MajorId
  vulnerabilityTarget?: VulnerabilityKey
  escalationStage?: 1 | 2
  category: EventCategory
  theme: ScenarioTheme
  sceneKey: SceneKey
  sceneImage: string
  tag: string
  title: string
  promptSummary: string
  promptSummaryEn?: string
  sender?: string
  dialogue?: string
  storyBeats: StoryLine[]
  body: string
  bodyEn?: string
  shockAmount?: number
  choices: ScenarioChoice[]
}

export interface FeedEntry {
  id: string
  month: number
  day: number
  title: string
  category: EventCategory
  theme: ScenarioTheme
  storyBeats?: StoryLine[]
  choiceLabel: string
  choiceCategory: ChoiceCategory
  outcomeSpeaker?: string
  outcomeText: string
  /** Exact net cash fluctuation caused by this choice (e.g. -150000, +350000, 0) for History display */
  choiceBalanceDelta?: number
  choiceSavingsDelta?: number
  funding?: BudgetAllocation
  fundingPurpose?: 'wants' | 'needs' | 'crisis'
  choiceDebtDelta?: number
  balanceAfter: number
  savingsAfter: number
  debtAfter: number
  stressAfter: number
  /** Visual impact severity for Debrief full-action timeline highlighting */
  impactLevel?: 'fatal' | 'warning' | 'positive' | 'neutral'
  decisionTimeMs: number
}

export type EndingType =
  | 'thriving'
  | 'survived'
  | 'burnout'
  | 'debt_spiral'
  | 'gambling_spiral'
  | 'bankrupt'

export interface SpendingBreakdown {
  essentials: number
  microLeaks: number
  debtAndScam: number
}

export interface GameState {
  observations: import('./adaptive').Observation[]
  language: Language
  phase: 'landing' | 'persona' | 'budget' | 'playing' | 'debrief'
  playerName: string
  profile: PlayerProfile
  attemptNumber: number
  persona: Persona
  allocation: BudgetAllocation
  /** True when the player chose to skip budgeting and keep 1 combined unsegmented cash balance */
  unbudgetedMode?: boolean
  month: number
  day: number
  turnIndex: number
  balance: number
  /** Separate live envelope balances reflecting the student's BudgetScreen allocation! */
  needsBalance: number
  wantsBalance: number
  savings: number
  debt: number
  stress: number
  resilienceScore: number
  vulnerabilities: VulnerabilityProfile
  triggeredEscalations: VulnerabilityKey[]
  tookPinjol: boolean
  tookJudol: boolean
  judolCount: number
  lifestyleCount: number
  funCount: number
  socialDeclineCount: number
  /** Persistent narrative flags (e.g. gaming_skipped, skipped_pulang_kampung, dkv_grade_b) */
  storyFlags: Record<string, boolean>
  /** Active compounding/snowballing habits & recurring supplies (nicotine, alcohol, AI subs, caffeine, major resupply) */
  habits: Partial<Record<HabitKey, ActiveHabit>>
  /** Hidden physical fatigue / health risk (NOT displayed in HUD — triggers Maag/Tipes if student over-sacrifices health!) */
  healthRisk: number
  /** Tracks smooth PayLater normalization count to trigger "Limit Naik Jadi Rp3jt!" slippery-slope event */
  paylaterCount: number
  /** Recurring cast relationship memory ('rendy', 'fajar', 'naila', 'dimas', 'parents') */
  relationships: Record<string, number>
  /** How many times player asked parents for emergency bailout (max 1!) */
  parentsHelpUsed: number
  /** Penalty cut applied to Month 2 allowance (0..0.35) from parent disappointment or Mapan spending audit */
  allowanceCutRatio: number
  /** Accurate 2-month spending receipt tracker for Debrief "Struk Bocor Halus" */
  spending: SpendingBreakdown
  /** Full accounting transaction ledger powering M-Banking & 100%-reconciled Debrief breakdown */
  ledger: LedgerEntry[]
  /** Starting cash + emergency reserve at Turn 0 (for exact accounting reconciliation) */
  initialBalanceTotal: number
  /** Balance / savings / debt trajectory across the 2-month simulation */
  trajectory: FinancialTrajectoryPoint[]
  /** Hidden multi-dimensional emotional memory powering subtle post-crisis aftermath interludes */
  emotionalMemory: EmotionalMemory
  /** Granular gambling exposure history (separating witnessing, trying on friend's phone, own money, etc.) */
  judolExposure: JudolExposure
  /** Tracks deceptive freelance funnel progression for Wave 2 continuity */
  freelanceStatus: FreelanceStatus
  /** Optional turn index until which temporary bank/QRIS restriction lasts */
  bankRestrictedUntilTurn?: number
  /** Whether the player ever used any credit/PayLater/loan facility during the run */
  hadCreditFacility: boolean
  /** Count/weight of unforeseeable external hardships or victimization faced this run */
  externalHardship: number
  /** Separate fair Decision Quality score (0-100) independent of starting tier or bad luck */
  decisionQualityScore: number
  monthlyInstallment: number
  monthlySubscriptions: number
  lentToFriend: number
  installmentEventFired: boolean
  friendFollowUpFired: boolean
  usedEventIds: string[]
  usedEmergencyFund: boolean
  dcHarassmentCount: number
  currentEvent: ScenarioEvent | null
  eventShownAt: number
  feed: FeedEntry[]
  ending: EndingType | null
  aiDebrief: string | null
  aiDebriefMode?: 'gemini_guarded' | 'deterministic_fallback' | 'filtered_fallback'
}

export interface CompletedRunRecord {
  id: string
  timestamp: string
  playerName: string
  classCode?: string
  personaId: PersonaId
  living?: LivingId
  major?: MajorId
  attemptNumber: number
  unbudgetedMode?: boolean
  allocation: BudgetAllocation
  ending: EndingType
  archetype?: FinancialArchetypeId
  finalBalance: number
  finalSavings: number
  finalDebt: number
  finalStress: number
  resilienceScore: number
  decisionQualityScore?: number
  externalHardship?: number
  slikCode?: string
  academicGrade?: string
  socialStatus?: string
  judolStage?: 'none' | 'witnessed' | 'other_phone' | 'own_money' | 'stopped'
  scamFell?: boolean
  dominantVulnerability?: VulnerabilityKey | 'none'
  tookPinjol: boolean
  tookJudol: boolean
  usedEmergencyFund: boolean
  avgDecisionTimeMs: number
  totalTurns: number
  choicesSummary: {
    safe: number
    lifestyle: number
    emergency_fund: number
    family: number
    pinjol: number
    judol: number
  }
  spendingBreakdown?: {
    emergency: number
    daily_food: number
    transport: number
    hobby_fun: number
    social_family: number
    housing_academic: number
    debt_fees: number
  }
  riskyEventsHit?: { title: string; category: string }[]
  trajectory?: { month: number; day: number; balance: number; debt: number }[]
  keyDecisions?: {
    month: number
    day: number
    title: string
    choiceLabel: string
    balanceDelta: number
    debtDelta: number
  }[]
  isDemoSeed?: boolean
}
