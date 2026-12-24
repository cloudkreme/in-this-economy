import type { PaymentRoute } from '../engine/payment'
import { create } from 'zustand'
import {
  applyBetweenTurnLivingBurn,
  applyDecision,
  applyMonth2Allowance,
  buildCompletedRunRecord,
  computeEffectiveFinances,
  createInitialGameState,
  startSimulationWithBudget,
  type BetweenTurnExpenseSummary,
} from '../engine/gameEngine'
import {
  clearLocalRuns,
  loadLocalActiveSession,
  loadLocalRuns,
  saveLocalActiveSession,
  saveLocalRun,
} from '../engine/storage'
import {
  clearActiveSessionCloud,
  fetchCurrentProfile,
  loadActiveSessionCloud,
  loadStudentRunsCloud,
  saveActiveSessionCloud,
  saveCompletedRunCloud,
  signInAccount,
  signOutAccount,
  signUpAccount,
  updateProfileClassCode,
  type UserProfile,
  type UserRole,
} from '../lib/cloudSync'
import type {
  BudgetAllocation,
  CompletedRunRecord,
  GameState,
  Language,
  Persona,
  PlayerProfile,
  ScenarioChoice,
  SceneKey,
} from '../engine/types'

export interface HudDeltaFlash {
  id: number
  balance: number
  wants: number
  savings: number
  debt: number
  stress: number
  isMonthTransition: boolean
}

/** Organic in-world 1-beat story epilogue (e.g. Grade Portal, Discord reply, Mom's WhatsApp — NEVER a preachy lecture!) */
export interface EpilogueBeat {
  speaker: string
  text: string
  sceneKey: SceneKey
}

interface ITEStore {
  game: GameState
  runs: CompletedRunRecord[]
  authProfile: UserProfile | null
  authReady: boolean
  savedActiveSession: GameState | null
  lastHudDelta: HudDeltaFlash | null
  epilogueBeat: EpilogueBeat | null
  pendingNextGame: GameState | null
  pendingStartedHabit?: import('../engine/types').HabitKey | null
  betweenTurnSummary: BetweenTurnExpenseSummary | null
  initAuth: () => Promise<void>
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (params: {
    email: string
    password: string
    displayName: string
    role: UserRole
    classCode?: string
  }) => Promise<{ error: string | null; needsEmailConfirm?: boolean }>
  signOut: () => Promise<void>
  joinClassCode: (code: string) => Promise<{ error: string | null }>
  resumeSavedSession: () => void
  setLanguage: (lang: Language) => void
  setPlayerName: (name: string) => void
  goToPersona: () => void
  selectPersonaWithProfile: (persona: Persona, profile: PlayerProfile) => void
  selectPersona: (persona: Persona) => void
  updateAllocation: (allocation: BudgetAllocation) => void
  startGame: () => void
  startGameUnbudgeted: () => void
  setStoryFlag: (flag: string) => void
  chooseOption: (choice: ScenarioChoice, route?: PaymentRoute) => void
  continueAfterEpilogue: () => void
  replayNewAttempt: () => void
  resetToLanding: () => void
  clearHistory: () => void
}

function persistActive(state: GameState, profile: UserProfile | null) {
  saveLocalActiveSession(state)
  void saveActiveSessionCloud(state, profile).catch(() => {})
}

function finalizeToDebrief(
  next: GameState,
  flash: HudDeltaFlash | null,
  profile: UserProfile | null,
  set: (partial: Partial<ITEStore> | ((s: ITEStore) => Partial<ITEStore>)) => void
) {
  const record = buildCompletedRunRecord(next, profile?.classCode ?? 'PUBLIC-PILOT')
  const updatedRuns = saveLocalRun(record)
  saveLocalActiveSession(null)
  if (profile) {
    void clearActiveSessionCloud(profile.id).catch(() => {})
  }
  // Always sync completed runs (signed-in students AND guest pilot players) to Supabase
  void saveCompletedRunCloud(record, profile).catch(() => {})
  set({
    game: next,
    runs: updatedRuns,
    savedActiveSession: null,
    lastHudDelta: flash,
    epilogueBeat: null,
    pendingNextGame: null,
  })

  fetch('/api/debrief', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      language: next.language,
      attemptNumber: next.attemptNumber,
      unbudgetedMode: next.unbudgetedMode,
      ending: next.ending,
      archetype: record.archetype,
      dominantVulnerability: record.dominantVulnerability,
      balance: next.balance,
      savings: next.savings,
      debt: next.debt,
      stress: next.stress,
      resilienceScore: next.resilienceScore,
      decisionQualityScore: next.decisionQualityScore,
      tookPinjol: next.tookPinjol,
      tookJudol: next.tookJudol,
      usedEmergencyFund: next.usedEmergencyFund,
    }),
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data?.debrief && typeof data.debrief === 'string') {
        set((s) => ({
          game:
            s.game.phase === 'debrief'
              ? {
                  ...s.game,
                  aiDebrief: data.debrief,
                  aiDebriefMode: data.mode === 'gemini_guarded' ? 'gemini_guarded' : 'deterministic_fallback',
                }
              : s.game,
        }))
      }
    })
    .catch(() => {})
}

/** Determines the natural in-world speaker & matching Aftermath 3D illustration for EVERY choice! */
function resolveAftermathPresentation(
  game: GameState,
  choice: ScenarioChoice
): { speaker: string; sceneKey: SceneKey } {
  const isEn = game.language === 'en'
  const ev = game.currentEvent
  const evId = ev?.id ?? ''
  const cId = choice.id

  // 1. Natural In-World Speaker (NEVER a generic "Akibat Keputusan" header!)
  const explicitSpeaker = isEn && choice.outcomeSpeakerEn ? choice.outcomeSpeakerEn : choice.outcomeSpeaker
  let speaker = explicitSpeaker
  if (!speaker) {
    if (choice.category === 'pinjol' || choice.effect.installmentDelta) {
      speaker = isEn ? 'Payment App · Confirmation' : 'Notifikasi Aplikasi · Berhasil'
    } else if (choice.category === 'judol') {
      speaker = isEn ? 'Phone Screen · Minutes Later' : 'Layar HP · Beberapa Menit Kemudian'
    } else if (choice.category === 'family') {
      speaker = isEn ? 'WhatsApp · Parents' : 'WhatsApp · Orang Tua'
    } else if (ev?.sceneKey === 'hangout-cafe' || ev?.sceneKey === 'birthday-dinner') {
      speaker = isEn ? 'Cafe · Later That Day' : 'Kafe · Sore Hari'
    } else if (ev?.sceneKey === 'weekend-healing') {
      speaker = isEn ? 'Weekend · Later' : 'Akhir Pekan · Sore'
    } else if (ev?.sceneKey === 'flashsale') {
      speaker = isEn ? 'Later That Day' : 'Beberapa Saat Kemudian'
    } else if (ev?.sceneKey === 'campus-fee' || ev?.sceneKey === 'campus-town') {
      speaker = isEn ? 'Campus · Later' : 'Kampus · Sore Hari'
    } else {
      speaker = isEn ? 'Later That Evening' : 'Malam Harinya'
    }
  }

  // 2. Contextual Aftermath 3D Illustration matching what ACTUALLY happened!
  let sceneKey: SceneKey = 'aftermath-relief'
  const speakerLow = speaker.toLowerCase()
  const isUnboxingOrBuy =
    (cId.startsWith('bb-') && cId !== 'bb-skip' && cId !== 'bb-chase-stop' && cId !== 'bb-stay-strong' && cId !== 'bb-walk-out') ||
    cId === 'game-steam-buy' ||
    cId === 'film-popcorn-buy' ||
    cId === 'film-reg-pop-buy' ||
    cId === 'trav-extra-full' ||
    cId === 'fash-buy' ||
    cId === 'kpop-buy' ||
    cId === 'buku-borong' ||
    cId === 'buku-satu' ||
    cId === 'tech-buy' ||
    cId === 'tech-stand' ||
    cId === 'tt-buy' ||
    cId === 'tt-upsell-add' ||
    cId === 'esc-imp-buy' ||
    cId === 'skin-trusted' ||
    cId === 'skin-mini' ||
    cId === 'hijab-full-set' ||
    cId === 'hijab-mix-match' ||
    cId === 'cewek-bundle-treat' ||
    cId === 'mus-buy' ||
    cId === 'foto-full'

  if (choice.category === 'judol') {
    sceneKey = 'judol'
  } else if (
    choice.category === 'pinjol' ||
    cId === 'scam-freelance-fall' ||
    cId === 'scam-rek-accept' ||
    cId === 'inst-delay-fee' ||
    cId === 'joki-pay-extra' ||
    cId === 'snow-nic-escalate' ||
    cId === 'snow-alc-join' ||
    cId === 'snow-ai-keepall'
  ) {
    sceneKey = 'aftermath-debt'
  } else if (cId === 'joki-use' || cId === 'turnitin-bot') {
    sceneKey = 'pov-phone'
  } else if (cId === 'film-after-join' || cId === 'film-light-join' || cId === 'kopi-r2-order' || cId === 'snow-caf-keep') {
    sceneKey = 'hangout-cafe'
  } else if (cId === 'after-bottle-join') {
    sceneKey = 'concert'
  } else if (isUnboxingOrBuy) {
    sceneKey = 'aftermath-unbox'
  } else if (speakerLow.includes('portal') || speakerLow.includes('dosen') || speakerLow.includes('jury') || speakerLow.includes('grade')) {
    sceneKey = 'npc-lecturer'
  } else if (speakerLow.includes('ibu') || speakerLow.includes('ayah') || speakerLow.includes('orang tua') || speakerLow.includes('mom') || speakerLow.includes('dad') || choice.category === 'family') {
    sceneKey = 'npc-parent'
  } else if (speakerLow.includes('discord') || speakerLow.includes('fajar') || speakerLow.includes('grup') || speakerLow.includes('warkop') || speakerLow.includes('bioskop') || speakerLow.includes('bowling')) {
    sceneKey = 'npc-friend'
  } else if (cId.includes('pulang-nyaman') || cId.includes('pulang-ekonomi') || cId.includes('trav-book') || cId.includes('trav-daytrip')) {
    sceneKey = 'weekend-healing'
  } else if (cId.includes('kopi') || cId.includes('masak-hiddengem') || evId.includes('dating')) {
    sceneKey = 'hangout-cafe'
  } else if ((!choice.effect.balanceDelta || choice.effect.balanceDelta === 0) && (choice.effect.stressDelta ?? 0) >= 4) {
    sceneKey = 'aftermath-fomo'
  } else if (choice.category === 'emergency_fund' || choice.category === 'safe') {
    sceneKey = 'aftermath-relief'
  } else {
    sceneKey = ev?.sceneKey ?? 'aftermath-relief'
  }

  return { speaker, sceneKey }
}

const initialLocalSaved = loadLocalActiveSession()

export const useGameStore = create<ITEStore>((set, get) => ({
  game: createInitialGameState(1, initialLocalSaved?.playerName ?? 'Mahasiswa'),
  runs: loadLocalRuns(),
  authProfile: null,
  authReady: false,
  savedActiveSession: initialLocalSaved,
  lastHudDelta: null,
  epilogueBeat: null,
  pendingNextGame: null,
  betweenTurnSummary: null,

  initAuth: async () => {
    const profile = await fetchCurrentProfile().catch(() => null)
    if (!profile) {
      set({ authProfile: null, authReady: true })
      return
    }
    const [cloudSession, cloudRuns] = await Promise.all([
      loadActiveSessionCloud(profile.id).catch(() => null),
      loadStudentRunsCloud(profile.id).catch(() => []),
    ])
    const localRuns = loadLocalRuns()
    const mergedMap = new Map<string, CompletedRunRecord>()
    for (const r of [...cloudRuns, ...localRuns]) mergedMap.set(r.id, r)
    const mergedRuns = [...mergedMap.values()].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
    const localActive = get().savedActiveSession
    const active = cloudSession ?? localActive
    if (active) saveLocalActiveSession(active)
    set((s) => ({
      authProfile: profile,
      authReady: true,
      runs: mergedRuns,
      savedActiveSession: active,
      game:
        s.game.phase === 'landing'
          ? {
              ...s.game,
              playerName: profile.displayName || s.game.playerName,
              attemptNumber: Math.max(1, mergedRuns.length + 1),
            }
          : s.game,
    }))
  },

  signIn: async (email, password) => {
    const { profile, error } = await signInAccount(email, password)
    if (error || !profile) return { error: error ?? 'Gagal masuk.' }
    await get().initAuth()
    return { error: null }
  },

  signUp: async (params) => {
    const { profile, error, needsEmailConfirm } = await signUpAccount(params)
    if (error) return { error }
    if (needsEmailConfirm) return { error: null, needsEmailConfirm: true }
    if (profile) await get().initAuth()
    return { error: null }
  },

  signOut: async () => {
    await signOutAccount()
    saveLocalActiveSession(null)
    const lang = get().game.language
    set({
      authProfile: null,
      savedActiveSession: null,
      game: createInitialGameState(1, 'Mahasiswa', undefined, lang),
      lastHudDelta: null,
      epilogueBeat: null,
      pendingNextGame: null,
      betweenTurnSummary: null,
    })
  },

  joinClassCode: async (code) => {
    const clean = code.trim().toUpperCase()
    const err = await updateProfileClassCode(clean || null)
    if (err) return { error: err }
    set((s) => ({
      authProfile: s.authProfile ? { ...s.authProfile, classCode: clean || null } : null,
    }))
    return { error: null }
  },

  resumeSavedSession: () => {
    const saved = get().savedActiveSession
    if (!saved || saved.phase !== 'playing') return
    set({
      game: { ...saved, eventShownAt: Date.now() },
      lastHudDelta: null,
      epilogueBeat: null,
      pendingNextGame: null,
      betweenTurnSummary: null,
    })
  },

  setLanguage: (lang) =>
    set((s) => ({
      game: { ...s.game, language: lang },
    })),

  setPlayerName: (name) =>
    set((s) => ({
      game: { ...s.game, playerName: name },
    })),

  goToPersona: () => {
    const { savedActiveSession, authProfile } = get()
    // Enforce Anti-New-Game Lock for students while an unfinished run exists!
    if (savedActiveSession && authProfile?.role !== 'educator') {
      get().resumeSavedSession()
      return
    }
    set((s) => ({
      game: { ...s.game, phase: 'persona' },
      lastHudDelta: null,
      epilogueBeat: null,
      pendingNextGame: null,
    }))
  },

  selectPersonaWithProfile: (persona, profile) => {
    // ZERO default budget allocation — player must consciously slide & distribute 100% of their disposable cash!
    set((s) => ({
      game: {
        ...s.game,
        persona,
        profile,
        allocation: { needs: 0, wants: 0, emergency: 0 },
        phase: 'budget',
      },
      lastHudDelta: null,
      epilogueBeat: null,
      pendingNextGame: null,
    }))
  },

  selectPersona: (persona) => {
    const { game, selectPersonaWithProfile } = get()
    selectPersonaWithProfile(persona, game.profile)
  },

  updateAllocation: (allocation) =>
    set((s) => ({
      game: { ...s.game, allocation },
    })),

  startGame: () => {
    const { game, authProfile } = get()
    const started = startSimulationWithBudget(game, game.persona, game.allocation, false)
    persistActive(started, authProfile)
    set({
      game: started,
      savedActiveSession: started,
      lastHudDelta: null,
      epilogueBeat: null,
      pendingNextGame: null,
    })
  },

  startGameUnbudgeted: () => {
    const { game, authProfile } = get()
    const { disposable } = computeEffectiveFinances(game.persona, game.profile)
    const combinedAllocation: BudgetAllocation = { needs: disposable, wants: 0, emergency: 0 }
    const started = startSimulationWithBudget(game, game.persona, combinedAllocation, true)
    persistActive(started, authProfile)
    set({
      game: started,
      savedActiveSession: started,
      lastHudDelta: null,
      epilogueBeat: null,
      pendingNextGame: null,
    })
  },

  setStoryFlag: (flag) =>
    set((s) => ({
      game: {
        ...s.game,
        storyFlags: { ...s.game.storyFlags, [flag]: true },
      },
    })),

  chooseOption: (choice, route) => {
    const { game, pendingNextGame, epilogueBeat } = get()
    if (pendingNextGame || epilogueBeat || !game.currentEvent?.choices.some(c => c.id === choice.id)) return
    const prevBalance = game.balance
    const prevSavings = game.savings
    const prevDebt = game.debt
    const prevStress = game.stress
    const prevMonth = game.month

    const next = applyDecision(game, choice, route)
    if (next === game) return
    const isMonthTransition = next.month > prevMonth && next.phase === 'playing'

    const flash: HudDeltaFlash = {
      id: Date.now(),
      balance: next.balance - prevBalance,
      wants: next.wantsBalance - game.wantsBalance,
      savings: next.savings - prevSavings,
      debt: next.debt - prevDebt,
      stress: next.stress - prevStress,
      isMonthTransition,
    }

    // ALWAYS show the exact natural in-world 1-beat Aftermath reaction (including probabilistic rolls!) before moving on!
    const latestEntry = next.feed[0]
    const { speaker: fallbackSpeaker, sceneKey } = resolveAftermathPresentation(game, choice)
    const speaker = latestEntry?.outcomeSpeaker ?? fallbackSpeaker
    const epilogueText =
      latestEntry?.outcomeText ??
      (game.language === 'en' && choice.outcomeTextEn ? choice.outcomeTextEn : choice.outcomeText)

    set({
      game: {
        ...game,
        balance: next.balance,
        needsBalance: next.needsBalance,
        wantsBalance: next.wantsBalance,
        savings: next.savings,
        debt: next.debt,
        stress: next.stress,
        resilienceScore: next.resilienceScore,
        feed: next.feed,
        ledger: next.ledger,
        trajectory: next.trajectory,
        bankRestrictedUntilTurn: next.bankRestrictedUntilTurn,
        monthlyInstallment: next.monthlyInstallment,
        monthlySubscriptions: next.monthlySubscriptions,
      },
      lastHudDelta: flash,
      epilogueBeat: {
        speaker,
        text: epilogueText,
        sceneKey,
      },
      pendingNextGame: next,
      pendingStartedHabit: choice.effect.habitDelta?.action === 'start' ? choice.effect.habitDelta.key : null,
    })
  },

  continueAfterEpilogue: () => {
    const { game, pendingNextGame, pendingStartedHabit, lastHudDelta, authProfile } = get()
    if (!pendingNextGame) {
      set({ epilogueBeat: null, pendingStartedHabit: null })
      return
    }
    if (pendingNextGame.phase === 'debrief') {
      finalizeToDebrief(pendingNextGame, lastHudDelta, authProfile, set)
      return
    }
    // Credit Month 2 allowance RIGHT as the player enters Month 2 (so Month 1's final choice delta stays 100% accurate!)
    if (game.month === 1 && pendingNextGame.month === 2) {
      const { next: withMonth2, inflow } = applyMonth2Allowance(pendingNextGame)
      const nextReady = { ...withMonth2, eventShownAt: Date.now() }
      persistActive(nextReady, authProfile)
      set({
        game: nextReady,
        savedActiveSession: nextReady,
        lastHudDelta: {
          id: Date.now(),
          balance: inflow,
          wants: withMonth2.wantsBalance - pendingNextGame.wantsBalance,
          savings: 0,
          debt: 0,
          stress: 0,
          isMonthTransition: true,
        },
        betweenTurnSummary: {
          total: 0,
          food: 0,
          transport: 0,
          other: 0,
          habitsAndSubs: 0,
          month2Inflow: inflow,
        },
        epilogueBeat: null,
        pendingNextGame: null,
        pendingStartedHabit: null,
      })
      return
    }
    // Apply routine multi-day living costs & recurring habits cleanly BETWEEN turns (as days advance, NEVER inside a choice click!)
    const isNewDayTurn = pendingNextGame.turnIndex > game.turnIndex
    if (isNewDayTurn) {
      const { next: afterLiving, totalDrain, summary } = applyBetweenTurnLivingBurn(
        pendingNextGame,
        pendingStartedHabit ?? undefined
      )
      const nextReady = { ...afterLiving, eventShownAt: Date.now() }
      persistActive(nextReady, authProfile)
      set({
        game: nextReady,
        savedActiveSession: nextReady,
        lastHudDelta:
          totalDrain > 0
            ? {
                id: Date.now(),
                balance: -totalDrain,
                wants: afterLiving.wantsBalance - pendingNextGame.wantsBalance,
                savings: 0,
                debt: 0,
                stress: 0,
                isMonthTransition: false,
              }
            : null,
        betweenTurnSummary: summary,
        epilogueBeat: null,
        pendingNextGame: null,
        pendingStartedHabit: null,
      })
      return
    }
    const nextReady = { ...pendingNextGame, eventShownAt: Date.now() }
    persistActive(nextReady, authProfile)
    set({
      game: nextReady,
      savedActiveSession: nextReady,
      betweenTurnSummary: null,
      epilogueBeat: null,
      pendingNextGame: null,
      pendingStartedHabit: null,
    })
  },

  replayNewAttempt: () => {
    const { game, savedActiveSession, authProfile } = get()
    if (savedActiveSession && authProfile?.role !== 'educator') {
      get().resumeSavedSession()
      return
    }
    const nextAttempt = game.attemptNumber + 1
    const fresh = createInitialGameState(nextAttempt, game.playerName, game.profile, game.language)
    set({
      game: { ...fresh, phase: 'persona' },
      lastHudDelta: null,
      epilogueBeat: null,
      pendingNextGame: null,
    })
  },

  resetToLanding: () => {
    const { game, authProfile } = get()
    const isLocalDev = typeof window !== 'undefined' && (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost')
    const canWipeActive = authProfile?.role === 'educator' || isLocalDev
    // Students in production CANNOT wipe an active playing session — only Educator role (or local dev testing) can reset!
    if ((game.phase === 'playing' || Boolean(get().savedActiveSession)) && !canWipeActive) {
      return
    }
    if (canWipeActive) {
      saveLocalActiveSession(null)
      if (authProfile) {
        void clearActiveSessionCloud(authProfile.id).catch(() => {})
      }
    }
    set({
      game: createInitialGameState(game.attemptNumber, game.playerName, game.profile, game.language),
      savedActiveSession: canWipeActive ? null : get().savedActiveSession,
      lastHudDelta: null,
      epilogueBeat: null,
      pendingNextGame: null,
    })
  },

  clearHistory: () => {
    clearLocalRuns()
    set({ runs: [] })
  },
}))
