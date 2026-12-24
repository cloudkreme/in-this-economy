import type { CompletedRunRecord, GameState } from '../engine/types'
import { isSupabaseConfigured, supabase } from './supabase'

export type UserRole = 'student' | 'educator'

export interface UserProfile {
  id: string
  displayName: string
  role: UserRole
  classCode: string | null
  email?: string
}

export interface EducatorClassRow {
  code: string
  name: string
  educatorId: string
  createdAt: string
}

export interface ActiveSessionSummary {
  userId: string
  playerName: string
  classCode: string | null
  attemptNumber: number
  month: number
  day: number
  turnIndex: number
  balance: number
  debt: number
  stress: number
  updatedAt: string
}

export async function fetchCurrentProfile(): Promise<UserProfile | null> {
  if (!supabase) return null
  const { data: userData } = await supabase.auth.getUser()
  const user = userData.user
  if (!user) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, role, class_code')
    .eq('id', user.id)
    .maybeSingle()

  if (error || !data) {
    // Fallback if SQL migration trigger hasn't created profile yet
    const fallbackRole = user.user_metadata?.role === 'educator' ? 'educator' : 'student'
    return {
      id: user.id,
      displayName: (user.user_metadata?.display_name as string) || user.email?.split('@')[0] || 'Mahasiswa',
      role: fallbackRole,
      classCode: (user.user_metadata?.class_code as string) || null,
      email: user.email,
    }
  }

  return {
    id: data.id,
    displayName: data.display_name,
    role: data.role as UserRole,
    classCode: data.class_code,
    email: user.email,
  }
}

export async function signUpAccount(params: {
  email: string
  password: string
  displayName: string
  role: UserRole
  classCode?: string
}): Promise<{ profile: UserProfile | null; error: string | null; needsEmailConfirm?: boolean }> {
  if (!supabase) return { profile: null, error: 'Supabase belum terkonfigurasi.' }
  const cleanCode = params.classCode?.trim().toUpperCase() || null
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: {
        display_name: params.displayName.trim() || 'Mahasiswa',
        role: params.role,
        class_code: cleanCode,
      },
    },
  })
  if (error) return { profile: null, error: error.message }
  if (!data.session) {
    return {
      profile: null,
      error: null,
      needsEmailConfirm: true,
    }
  }
  const profile = await fetchCurrentProfile()
  return { profile, error: null }
}

export async function signInAccount(
  email: string,
  password: string
): Promise<{ profile: UserProfile | null; error: string | null }> {
  if (!supabase) return { profile: null, error: 'Supabase belum terkonfigurasi.' }
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) return { profile: null, error: error.message }
  const profile = await fetchCurrentProfile()
  return { profile, error: null }
}

export async function signOutAccount(): Promise<void> {
  if (!supabase) return
  await supabase.auth.signOut()
}

export async function updateProfileClassCode(classCode: string | null): Promise<string | null> {
  if (!supabase) return null
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return 'Belum login'
  const cleanCode = classCode?.trim().toUpperCase() || null
  const { error } = await supabase
    .from('profiles')
    .update({ class_code: cleanCode, updated_at: new Date().toISOString() })
    .eq('id', userData.user.id)
  return error ? error.message : null
}

export async function saveActiveSessionCloud(
  state: GameState,
  profile: UserProfile | null
): Promise<void> {
  if (!supabase || !profile || state.phase !== 'playing') return
  await supabase.from('active_sessions').upsert(
    {
      user_id: profile.id,
      class_code: profile.classCode,
      player_name: state.playerName,
      attempt_number: state.attemptNumber,
      month: state.month,
      day: state.day,
      turn_index: state.turnIndex,
      balance: state.balance,
      debt: state.debt,
      stress: state.stress,
      state_json: state,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  )
}

export async function loadActiveSessionCloud(userId: string): Promise<GameState | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('active_sessions')
    .select('state_json')
    .eq('user_id', userId)
    .maybeSingle()
  if (error || !data?.state_json) return null
  const parsed = data.state_json as GameState
  return parsed.phase === 'playing' && parsed.currentEvent ? parsed : null
}

export async function clearActiveSessionCloud(userId: string): Promise<void> {
  if (!supabase) return
  await supabase.from('active_sessions').delete().eq('user_id', userId)
}

export async function saveCompletedRunCloud(
  record: CompletedRunRecord,
  profile: UserProfile | null
): Promise<void> {
  if (!supabase) return
  const payload = {
    id: record.id,
    user_id: profile?.id ?? null,
    class_code: profile?.classCode ?? record.classCode ?? 'PUBLIC-PILOT',
    player_name: record.playerName || 'Mahasiswa',
    persona_id: record.personaId,
    living: record.living ?? 'kost',
    major: record.major ?? 'teknik',
    attempt_number: record.attemptNumber,
    unbudgeted_mode: Boolean(record.unbudgetedMode),
    ending: record.ending,
    archetype: record.archetype ?? null,
    dominant_vulnerability: record.dominantVulnerability ?? 'none',
    final_balance: record.finalBalance,
    final_savings: record.finalSavings,
    final_debt: record.finalDebt,
    final_stress: record.finalStress,
    resilience_score: record.resilienceScore,
    decision_quality_score: record.decisionQualityScore ?? record.resilienceScore,
    external_hardship: record.externalHardship ?? 0,
    slik_code: record.slikCode ?? 'Kol 1',
    academic_grade: record.academicGrade ?? 'A-',
    social_status: record.socialStatus ?? 'Hangat',
    took_pinjol: record.tookPinjol,
    took_judol: record.tookJudol,
    judol_stage: record.judolStage ?? 'none',
    used_emergency_fund: record.usedEmergencyFund,
    avg_decision_time_ms: record.avgDecisionTimeMs,
    total_turns: record.totalTurns,
    record_json: {
      ...record,
      classCode: profile?.classCode ?? record.classCode ?? 'PUBLIC-PILOT',
    },
  }
  if (profile) {
    await supabase.from('completed_runs').upsert(payload, { onConflict: 'id' })
  } else {
    // Guest pilot run: pure INSERT so anon role never needs UPDATE privileges
    await supabase.from('completed_runs').insert(payload)
  }
}

export async function loadStudentRunsCloud(userId: string): Promise<CompletedRunRecord[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('completed_runs')
    .select('record_json')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error || !data) return []
  return data.map((row) => row.record_json as CompletedRunRecord).filter(Boolean)
}

export async function loadEducatorDashboardData(isEducatorSignedIn = false): Promise<{
  classes: EducatorClassRow[]
  runs: CompletedRunRecord[]
  activeSessions: ActiveSessionSummary[]
  error: string | null
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { classes: [], runs: [], activeSessions: [], error: null }
  }

  if (!isEducatorSignedIn) {
    // Public demo / pilot read mode: fetch completed runs without requiring educator login
    const runsRes = await supabase
      .from('completed_runs')
      .select('record_json, class_code')
      .order('created_at', { ascending: false })
      .limit(500)

    const runs: CompletedRunRecord[] = []
    for (const row of runsRes.data ?? []) {
      const rec = row.record_json as CompletedRunRecord | null
      if (!rec) continue
      const cc = (row.class_code as string | null) ?? rec.classCode
      runs.push(cc ? { ...rec, classCode: cc } : rec)
    }

    return {
      classes: [],
      runs,
      activeSessions: [],
      error: runsRes.error?.message ?? null,
    }
  }

  const [clsRes, runsRes, activeRes] = await Promise.all([
    supabase.from('classes').select('code, name, educator_id, created_at').order('created_at', { ascending: false }),
    supabase.from('completed_runs').select('record_json, class_code').order('created_at', { ascending: false }).limit(500),
    supabase
      .from('active_sessions')
      .select('user_id, player_name, class_code, attempt_number, month, day, turn_index, balance, debt, stress, updated_at')
      .order('updated_at', { ascending: false }),
  ])

  const classes: EducatorClassRow[] = (clsRes.data ?? []).map((c) => ({
    code: c.code,
    name: c.name,
    educatorId: c.educator_id,
    createdAt: c.created_at,
  }))

  const runs: CompletedRunRecord[] = (runsRes.data ?? [])
    .map((r): CompletedRunRecord | null => {
      const rec = r.record_json as CompletedRunRecord | null
      if (!rec) return null
      return { ...rec, classCode: (r.class_code as string | null) ?? rec.classCode }
    })
    .filter((x): x is CompletedRunRecord => x !== null)

  const activeSessions: ActiveSessionSummary[] = (activeRes.data ?? []).map((a) => ({
    userId: a.user_id,
    playerName: a.player_name,
    classCode: a.class_code,
    attemptNumber: a.attempt_number,
    month: a.month,
    day: a.day,
    turnIndex: a.turn_index,
    balance: a.balance,
    debt: a.debt,
    stress: a.stress,
    updatedAt: a.updated_at,
  }))

  const errMsg = clsRes.error?.message ?? runsRes.error?.message ?? activeRes.error?.message ?? null
  return { classes, runs, activeSessions, error: errMsg }
}

export async function createEducatorClass(
  code: string,
  name: string,
  educatorId: string
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase belum terkonfigurasi.' }
  const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '')
  if (cleanCode.length < 3) return { error: 'Kode kelas minimal 3 karakter (huruf/angka).' }
  const { error } = await supabase.from('classes').insert({
    code: cleanCode,
    name: name.trim() || cleanCode,
    educator_id: educatorId,
  })
  return { error: error ? error.message : null }
}
