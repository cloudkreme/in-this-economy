import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronDown } from 'lucide-react'
import { HOBBY_OPTIONS } from '../../engine/hobbyScenarios'
import { UI_COPY } from '../../engine/i18n'
import { MAJOR_OPTIONS, getMajorOption } from '../../engine/majorScenarios'
import { PERSONAS } from '../../engine/scenarios'
import { computeEffectiveFinances, formatIDR } from '../../engine/gameEngine'
import type { EconomicTierId, GenderId, HobbyId, LivingId, MajorId, SceneKey } from '../../engine/types'
import { useGameStore } from '../../store/useGameStore'
import RobloxDiorama from '../RobloxDiorama'
import { getSceneScrimGradient } from '../sceneGradient'

const TIER_SCENE: Record<EconomicTierId, SceneKey> = {
  ketat: 'campus-fee',
  menengah: 'kost',
  nyaman: 'hangout-cafe',
}

const MAJOR_SCENE: Record<MajorId, SceneKey> = {
  kedokteran: 'major-lab',
  mipa: 'major-lab',
  dkv: 'major-studio',
  arsitektur: 'major-studio',
  teknik: 'major-tech',
  bisnis: 'budget-plan',
  soshum: 'npc-lecturer',
}

const HOBBY_SCENE: Record<HobbyId, SceneKey> = {
  gaming: 'major-tech',
  anime: 'aftermath-unbox',
  blindbox: 'aftermath-unbox',
  skincare: 'aftermath-unbox',
  travel: 'weekend-healing',
  fotografi: 'weekend-healing',
  buku: 'aftermath-relief',
  masak: 'hangout-cafe',
  film: 'concert',
  kopi: 'hangout-cafe',
  kpop: 'concert',
  fashion: 'flashsale',
  olahraga: 'campus-town',
  musik: 'concert',
  hewan: 'kost',
  teknologi: 'major-tech',
}

export default function PersonaScreen() {
  const { game, selectPersonaWithProfile, resetToLanding } = useGameStore()
  const lang = game.language
  const isEn = lang === 'en'
  const t = UI_COPY[lang]

  // 2 spacious sub-steps so the 3D character stays completely visible and unobstructed
  const [step, setStep] = useState<1 | 2>(1)

  // ZERO defaults — player must consciously choose every attribute!
  const [gender, setGender] = useState<GenderId | null>(null)
  const [living, setLiving] = useState<LivingId | null>(null)
  const [major, setMajor] = useState<MajorId | null>(null)
  const [majorMenuOpen, setMajorMenuOpen] = useState(false)
  const [tier, setTier] = useState<EconomicTierId | null>(null)
  const [hobbies, setHobbies] = useState<HobbyId[]>([])

  const toggleHobby = (id: HobbyId) => {
    setHobbies((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id)
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id]
      }
      return [...prev, id]
    })
  }

  const persona = tier ? (PERSONAS.find((p) => p.tierId === tier) ?? PERSONAS[1]) : null
  const majorOpt = major ? getMajorOption(major) : null

  const finances =
    persona && major && living && gender
      ? computeEffectiveFinances(persona, {
          gender,
          living,
          major,
          economicTier: persona.tierId,
          hobbies,
        })
      : null

  // Dynamic 3D preview reacts immediately to Major (Step 1) and latest selected Hobby / Tier (Step 2)!
  const lastHobby = hobbies.length > 0 ? hobbies[hobbies.length - 1] : null
  const sceneKey: SceneKey =
    step === 2
      ? lastHobby
        ? HOBBY_SCENE[lastHobby]
        : tier
          ? TIER_SCENE[tier]
          : major
            ? MAJOR_SCENE[major]
            : 'kost'
      : major
        ? MAJOR_SCENE[major]
        : living === 'ortu'
          ? 'campus-town'
          : 'kost'

  const step1Ready = Boolean(gender && living && major)
  const step2Ready = Boolean(tier && hobbies.length >= 1)

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* Full-Height Live 3D Character Customizer Stage */}
      <RobloxDiorama sceneKey={sceneKey} gender={gender ?? 'cowok'} fullBleed />

      {/* Scene-Matched Deep-Tinted Top + Bottom Gradient */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: getSceneScrimGradient(sceneKey),
        }}
      />

      {/* Foreground */}
      <div
        className="animate-in"
        style={{
          position: 'relative',
          zIndex: 2,
          height: '100%',
          padding: '16px 18px 22px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Borderless Top Header over Top Gradient */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={() => (step === 2 ? setStep(1) : resetToLanding())}
              style={{
                background: 'transparent',
                border: 'none',
                padding: '4px 4px 4px 0',
                color: '#FFFFFF',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
              aria-label="Back"
            >
              <ArrowLeft size={19} />
            </button>
            <h2
              style={{
                margin: 0,
                fontSize: 18,
                fontWeight: 600,
                letterSpacing: '-0.02em',
                color: '#FFFFFF',
              }}
            >
              {step === 1 ? t.createChar : isEn ? 'Finances & Interests' : 'Ekonomi & Hobi'}
            </h2>
          </div>

          <span className="tabular-nums" style={{ fontSize: 12, fontWeight: 500, color: '#D4D4D8' }}>
            {step} / 2
          </span>
        </div>

        {/* Bottom Borderless Content Stack — sits directly on the gradient with generous spacing */}
        {step === 1 ? (
          <div key="step-1" className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* 1. Gender */}
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 500, color: '#D4D4D8', marginBottom: 7 }}>
                {t.gender}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                {/* 'hijab' option intentionally kept in code (types, i18n, diorama, scenarios) but hidden from selection for now */}
                {(['cowok', 'cewek'] as GenderId[]).map((g) => {
                  const active = gender === g
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className="glass-btn"
                      style={{
                        padding: '9px 6px',
                        borderColor: active ? 'rgba(94,234,212,0.75)' : 'rgba(255,255,255,0.16)',
                        background: active ? 'rgba(15,118,110,0.62)' : 'rgba(16,16,20,0.68)',
                        color: active ? '#FFFFFF' : '#D4D4D8',
                        fontSize: 12.5,
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      {t.genders[g]}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 2. Living Situation */}
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 500, color: '#D4D4D8', marginBottom: 7 }}>
                {t.living}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                {(['kost', 'ortu'] as LivingId[]).map((lv) => {
                  const active = living === lv
                  return (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => setLiving(lv)}
                      className="glass-btn"
                      style={{
                        padding: '9px 8px',
                        borderColor: active ? 'rgba(94,234,212,0.75)' : 'rgba(255,255,255,0.16)',
                        background: active ? 'rgba(15,118,110,0.62)' : 'rgba(16,16,20,0.68)',
                        color: active ? '#FFFFFF' : '#D4D4D8',
                        fontSize: 12.5,
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      {t.livings[lv]}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 3. Custom Dark-Glass University Major Dropdown (with clear non-UKT cost note!) */}
            <div style={{ position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 7 }}>
                <span style={{ fontSize: 11.5, fontWeight: 500, color: '#D4D4D8' }}>{t.major}</span>
                {majorOpt && (
                  <span className="tabular-nums" style={{ fontSize: 11, color: '#FDBA74', fontWeight: 500 }}>
                    {isEn ? 'Est. class/supply ~' : 'Est. biaya tugas/alat ~'}
                    {formatIDR(majorOpt.monthlyAcademicCost)}/{isEn ? 'mo' : 'bln'}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMajorMenuOpen((v) => !v)}
                className="glass-btn"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderColor: majorMenuOpen
                    ? 'rgba(94,234,212,0.65)'
                    : majorOpt
                      ? 'rgba(94,234,212,0.45)'
                      : 'rgba(255,255,255,0.18)',
                  background: 'rgba(16, 16, 20, 0.78)',
                  color: majorOpt ? '#FFFFFF' : '#A1A1AA',
                  fontSize: 12.5,
                  fontWeight: majorOpt ? 500 : 400,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  textAlign: 'left',
                }}
              >
                <span>
                  {majorOpt
                    ? isEn
                      ? majorOpt.labelEn
                      : majorOpt.label
                    : isEn
                      ? 'Select your major...'
                      : 'Pilih jurusan kuliahmu...'}
                </span>
                <ChevronDown
                  size={15}
                  color="#A1A1AA"
                  style={{
                    transform: majorMenuOpen ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.15s ease',
                    flexShrink: 0,
                  }}
                />
              </button>

              {/* Floating Upward Popover so it never overflows the bottom of the phone */}
              {majorMenuOpen && (
                <div
                  className="phone-scroll"
                  style={{
                    position: 'absolute',
                    bottom: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    maxHeight: 230,
                    zIndex: 20,
                    borderRadius: 2,
                    border: '1px solid rgba(255,255,255,0.2)',
                    background: 'rgba(14, 14, 18, 0.96)',
                    backdropFilter: 'blur(18px)',
                    WebkitBackdropFilter: 'blur(18px)',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {MAJOR_OPTIONS.map((m) => {
                    const selected = m.id === major
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setMajor(m.id)
                          setMajorMenuOpen(false)
                        }}
                        style={{
                          width: '100%',
                          padding: '9px 11px',
                          border: 'none',
                          borderBottom: '1px solid rgba(255,255,255,0.07)',
                          background: selected ? 'rgba(15,118,110,0.38)' : 'transparent',
                          color: selected ? '#FFFFFF' : '#E4E4E7',
                          fontSize: 12,
                          fontWeight: selected ? 600 : 400,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          {selected && <Check size={12} color="#5EEAD4" />}
                          {isEn ? m.labelEn : m.label}
                        </span>
                        <span className="tabular-nums" style={{ fontSize: 10.5, color: '#A1A1AA', flexShrink: 0 }}>
                          ~{formatIDR(m.monthlyAcademicCost)}/{isEn ? 'mo' : 'bln'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}

              {majorOpt && (
                <div style={{ fontSize: 11, color: '#A1A1AA', marginTop: 5 }}>
                  {isEn ? majorOpt.expenseNoteEn : majorOpt.expenseNote}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!step1Ready}
              onClick={() => setStep(2)}
              className="m-btn"
              style={{
                width: '100%',
                marginTop: 4,
                padding: '11px 16px',
                background: step1Ready ? '#0F766E' : 'rgba(255,255,255,0.08)',
                borderColor: step1Ready ? '#14B8A6' : 'rgba(255,255,255,0.14)',
                color: step1Ready ? '#FFFFFF' : '#71717A',
                fontSize: 13.5,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: step1Ready ? 'pointer' : 'not-allowed',
              }}
            >
              {isEn ? 'Continue' : 'Lanjut'}
              <ArrowRight size={15} />
            </button>
          </div>
        ) : (
          <div key="step-2" className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* 4. Economic Status */}
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 500, color: '#D4D4D8', marginBottom: 7 }}>
                {t.economy}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 7 }}>
                {PERSONAS.map((p) => {
                  const active = tier === p.tierId
                  return (
                    <button
                      key={p.tierId}
                      type="button"
                      onClick={() => setTier(p.tierId)}
                      className="glass-btn"
                      style={{
                        padding: '9px 6px',
                        borderColor: active ? 'rgba(94,234,212,0.75)' : 'rgba(255,255,255,0.16)',
                        background: active ? 'rgba(15,118,110,0.62)' : 'rgba(16,16,20,0.68)',
                        color: active ? '#FFFFFF' : '#D4D4D8',
                        fontSize: 12.5,
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      {isEn ? p.badgeEn : p.badge}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 5. Multi-Select Hobbies (pick 1 to 3 — ZERO pre-selected!) */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 500, color: '#D4D4D8', marginBottom: 7 }}>
                <span>{t.hobbies}</span>
                <span className="tabular-nums" style={{ color: hobbies.length > 0 ? '#5EEAD4' : '#A1A1AA' }}>
                  {hobbies.length}/3
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {HOBBY_OPTIONS.map((h) => {
                  const active = hobbies.includes(h.id)
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => toggleHobby(h.id)}
                      className="glass-btn"
                      style={{
                        padding: '6px 10px',
                        borderColor: active ? 'rgba(94,234,212,0.75)' : 'rgba(255,255,255,0.15)',
                        background: active ? 'rgba(15,118,110,0.62)' : 'rgba(16,16,20,0.65)',
                        color: active ? '#FFFFFF' : '#D4D4D8',
                        fontSize: 11.5,
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      {isEn ? h.shortEn : h.short}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Clean Borderless Financial Preview (appears once Economy is picked) */}
            {finances && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr',
                  gap: 8,
                  paddingTop: 10,
                  borderTop: '1px solid rgba(255,255,255,0.14)',
                }}
              >
                <div>
                  <div style={{ fontSize: 10.5, color: '#A1A1AA' }}>{t.income}</div>
                  <div className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 600, color: '#FFFFFF', marginTop: 2 }}>
                    {formatIDR(finances.monthlyIncome)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 10.5, color: '#A1A1AA' }}>
                    {living === 'ortu' ? t.fixedCostOrtu : t.rent}
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 600, color: '#FCA5A5', marginTop: 2 }}>
                    -{formatIDR(finances.fixedTotal)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 10.5, color: '#A1A1AA' }}>{t.netLeft}</div>
                  <div className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 600, color: '#5EEAD4', marginTop: 2 }}>
                    {formatIDR(finances.disposable)}
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={!step2Ready || !persona || !gender || !living || !major}
              onClick={() => {
                if (!persona || !gender || !living || !major) return
                selectPersonaWithProfile(persona, {
                  gender,
                  living,
                  major,
                  economicTier: persona.tierId,
                  hobbies,
                })
              }}
              className="m-btn"
              style={{
                width: '100%',
                marginTop: 2,
                padding: '11px 16px',
                background: step2Ready ? '#0F766E' : 'rgba(255,255,255,0.08)',
                borderColor: step2Ready ? '#14B8A6' : 'rgba(255,255,255,0.14)',
                color: step2Ready ? '#FFFFFF' : '#71717A',
                fontSize: 13.5,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: step2Ready ? 'pointer' : 'not-allowed',
              }}
            >
              {t.nextBudget}
              <ArrowRight size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
