import type { CompletedRunRecord, GameState } from './types'

const STORAGE_KEY = 'ite_completed_runs_v1'
const ACTIVE_SESSION_KEY = 'ite_active_session_v1'

/**
 * Realistic sample classroom cohort (pre-seeded for Educator Dashboard demonstration).
 * Can be toggled on/off in the Educator Dashboard; real live plays are always stored separately.
 */
export const DEMO_COHORT_RUNS: CompletedRunRecord[] = [
  {
    id: 'demo-1',
    timestamp: '2026-12-20T09:12:00.000Z',
    playerName: 'Raka Pratama',
    personaId: 'anak-kost',
    living: 'kost',
    major: 'dkv',
    attemptNumber: 1,
    unbudgetedMode: true,
    allocation: { needs: 850000, wants: 450000, emergency: 100000 },
    ending: 'debt_spiral',
    archetype: 'paylater_gambler',
    slikCode: 'Kol 3–5',
    academicGrade: 'C+',
    socialStatus: 'Tercoreng',
    judolStage: 'witnessed',
    scamFell: true,
    classCode: 'DEMO-2026',
    riskyEventsHit: [
      { title: 'Krisis Beruntun: Administrasi Praktikum & Kerusakan Mendadak', category: 'pinjol' },
      { title: 'Afterparty Ngeroom / Clubbing Habis Proker', category: 'pinjol' },
    ],
    spendingBreakdown: { emergency: 650000, daily_food: 420000, transport: 180000, hobby_fun: 390000, social_family: 260000, housing_academic: 220000, debt_fees: 480000 },
    finalBalance: 120000,
    finalSavings: 0,
    finalDebt: 1420000,
    finalStress: 84,
    resilienceScore: 28,
    decisionQualityScore: 46,
    externalHardship: 1,
    dominantVulnerability: 'credit_normalization',
    tookPinjol: true,
    tookJudol: false,
    usedEmergencyFund: false,
    avgDecisionTimeMs: 6400,
    totalTurns: 7,
    choicesSummary: { safe: 2, lifestyle: 2, emergency_fund: 0, family: 0, pinjol: 2, judol: 0 },
    isDemoSeed: true,
  },
  {
    id: 'demo-2',
    timestamp: '2026-12-20T09:24:00.000Z',
    playerName: 'Raka Pratama',
    personaId: 'anak-kost',
    living: 'kost',
    major: 'dkv',
    attemptNumber: 2,
    unbudgetedMode: false,
    allocation: { needs: 750000, wants: 250000, emergency: 400000 },
    ending: 'thriving',
    archetype: 'balanced_strategist',
    slikCode: 'Kol 1',
    academicGrade: 'A-',
    socialStatus: 'Hangat',
    judolStage: 'witnessed',
    scamFell: false,
    classCode: 'DEMO-2026',
    riskyEventsHit: [],
    spendingBreakdown: { emergency: 950000, daily_food: 480000, transport: 195000, hobby_fun: 185000, social_family: 145000, housing_academic: 210000, debt_fees: 0 },
    finalBalance: 485000,
    finalSavings: 400000,
    finalDebt: 0,
    finalStress: 24,
    resilienceScore: 86,
    decisionQualityScore: 88,
    externalHardship: 0,
    dominantVulnerability: 'none',
    tookPinjol: false,
    tookJudol: false,
    usedEmergencyFund: true,
    avgDecisionTimeMs: 9200,
    totalTurns: 7,
    choicesSummary: { safe: 4, lifestyle: 0, emergency_fund: 2, family: 1, pinjol: 0, judol: 0 },
    isDemoSeed: true,
  },
  {
    id: 'demo-3',
    timestamp: '2026-12-20T10:05:00.000Z',
    playerName: 'Nadia Kusuma',
    personaId: 'beasiswa',
    living: 'kost',
    major: 'arsitektur',
    attemptNumber: 1,
    unbudgetedMode: true,
    allocation: { needs: 650000, wants: 350000, emergency: 150000 },
    ending: 'gambling_spiral',
    archetype: 'paylater_gambler',
    slikCode: 'Kol 2',
    academicGrade: 'B',
    socialStatus: 'Agak Jauh',
    judolStage: 'own_money',
    scamFell: false,
    classCode: 'DEMO-2026',
    riskyEventsHit: [
      { title: 'Di Warkop: Bang Raka Menyodorkan HP-nya', category: 'judol' },
      { title: 'Ajakan Nobar Big Match Bareng Anak Kampus', category: 'judol' },
    ],
    spendingBreakdown: { emergency: 700000, daily_food: 360000, transport: 140000, hobby_fun: 240000, social_family: 120000, housing_academic: 190000, debt_fees: 420000 },
    finalBalance: -140000,
    finalSavings: 150000,
    finalDebt: 0,
    finalStress: 88,
    resilienceScore: 22,
    decisionQualityScore: 42,
    externalHardship: 2,
    dominantVulnerability: 'gacha_chase',
    tookPinjol: false,
    tookJudol: true,
    usedEmergencyFund: false,
    avgDecisionTimeMs: 5100,
    totalTurns: 7,
    choicesSummary: { safe: 2, lifestyle: 2, emergency_fund: 0, family: 0, pinjol: 0, judol: 2 },
    isDemoSeed: true,
  },
  {
    id: 'demo-4',
    timestamp: '2026-12-20T10:19:00.000Z',
    playerName: 'Nadia Kusuma',
    personaId: 'beasiswa',
    living: 'kost',
    major: 'arsitektur',
    attemptNumber: 2,
    unbudgetedMode: false,
    allocation: { needs: 650000, wants: 150000, emergency: 350000 },
    ending: 'survived',
    archetype: 'calculated_risk_taker',
    slikCode: 'Kol 1',
    academicGrade: 'A-',
    socialStatus: 'Hangat',
    judolStage: 'stopped',
    scamFell: false,
    classCode: 'DEMO-2026',
    riskyEventsHit: [],
    spendingBreakdown: { emergency: 850000, daily_food: 410000, transport: 150000, hobby_fun: 140000, social_family: 110000, housing_academic: 180000, debt_fees: 0 },
    finalBalance: 290000,
    finalSavings: 320000,
    finalDebt: 0,
    finalStress: 34,
    resilienceScore: 79,
    decisionQualityScore: 85,
    externalHardship: 1,
    dominantVulnerability: 'none',
    tookPinjol: false,
    tookJudol: false,
    usedEmergencyFund: true,
    avgDecisionTimeMs: 8800,
    totalTurns: 7,
    choicesSummary: { safe: 4, lifestyle: 1, emergency_fund: 1, family: 1, pinjol: 0, judol: 0 },
    isDemoSeed: true,
  },
  {
    id: 'demo-5',
    timestamp: '2026-12-21T13:40:00.000Z',
    playerName: 'Dimas Mahendra',
    personaId: 'part-timer',
    living: 'ortu',
    major: 'bisnis',
    attemptNumber: 1,
    unbudgetedMode: true,
    allocation: { needs: 900000, wants: 500000, emergency: 300000 },
    ending: 'debt_spiral',
    archetype: 'paylater_gambler',
    slikCode: 'Kol 3–5',
    academicGrade: 'C+',
    socialStatus: 'Tercoreng',
    judolStage: 'witnessed',
    scamFell: true,
    classCode: 'DEMO-2026',
    riskyEventsHit: [
      { title: 'Krisis Beruntun: Administrasi Praktikum & Kerusakan Mendadak', category: 'pinjol' },
      { title: 'Afterparty Ngeroom / Clubbing Habis Proker', category: 'pinjol' },
    ],
    spendingBreakdown: { emergency: 650000, daily_food: 420000, transport: 180000, hobby_fun: 390000, social_family: 260000, housing_academic: 220000, debt_fees: 480000 },
    finalBalance: 210000,
    finalSavings: 300000,
    finalDebt: 850000,
    finalStress: 71,
    resilienceScore: 41,
    decisionQualityScore: 54,
    externalHardship: 1,
    dominantVulnerability: 'social_fomo',
    tookPinjol: true,
    tookJudol: false,
    usedEmergencyFund: false,
    avgDecisionTimeMs: 7300,
    totalTurns: 7,
    choicesSummary: { safe: 3, lifestyle: 2, emergency_fund: 0, family: 1, pinjol: 1, judol: 0 },
    isDemoSeed: true,
  },
  {
    id: 'demo-6',
    timestamp: '2026-12-21T14:02:00.000Z',
    playerName: 'Siti Aulia',
    personaId: 'anak-kost',
    living: 'ortu',
    major: 'kedokteran',
    attemptNumber: 1,
    unbudgetedMode: false,
    allocation: { needs: 700000, wants: 200000, emergency: 500000 },
    ending: 'thriving',
    archetype: 'balanced_strategist',
    slikCode: 'Kol 1',
    academicGrade: 'A-',
    socialStatus: 'Hangat',
    judolStage: 'witnessed',
    scamFell: false,
    classCode: 'DEMO-2026',
    riskyEventsHit: [],
    spendingBreakdown: { emergency: 950000, daily_food: 480000, transport: 195000, hobby_fun: 185000, social_family: 145000, housing_academic: 210000, debt_fees: 0 },
    finalBalance: 640000,
    finalSavings: 520000,
    finalDebt: 0,
    finalStress: 19,
    resilienceScore: 92,
    decisionQualityScore: 91,
    externalHardship: 0,
    dominantVulnerability: 'none',
    tookPinjol: false,
    tookJudol: false,
    usedEmergencyFund: true,
    avgDecisionTimeMs: 10500,
    totalTurns: 7,
    choicesSummary: { safe: 5, lifestyle: 0, emergency_fund: 2, family: 0, pinjol: 0, judol: 0 },
    isDemoSeed: true,
  },
]

export function loadLocalRuns(): CompletedRunRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveLocalRun(record: CompletedRunRecord): CompletedRunRecord[] {
  const existing = loadLocalRuns()
  const updated = [record, ...existing]
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  } catch {
    // ignore storage quota errors
  }
  return updated
}

export function clearLocalRuns(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

export function loadLocalActiveSession(): GameState | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as GameState
    if (parsed && parsed.phase === 'playing' && parsed.currentEvent) {
      return parsed
    }
    return null
  } catch {
    return null
  }
}

export function saveLocalActiveSession(state: GameState | null): void {
  try {
    if (!state || state.phase !== 'playing') {
      localStorage.removeItem(ACTIVE_SESSION_KEY)
      return
    }
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(state))
  } catch {
    // ignore quota errors
  }
}
