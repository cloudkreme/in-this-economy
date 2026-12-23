import { ArrowLeft, Play } from 'lucide-react'
import { computeEffectiveFinances, formatIDR } from '../../engine/gameEngine'
import { UI_COPY } from '../../engine/i18n'
import { useGameStore } from '../../store/useGameStore'
import RobloxDiorama from '../RobloxDiorama'
import { getSceneScrimGradient } from '../sceneGradient'

export default function BudgetScreen() {
  const { game, updateAllocation, startGame, startGameUnbudgeted, goToPersona } = useGameStore()
  const { persona, allocation } = game
  const isEn = game.language === 'en'
  const t = UI_COPY[game.language]
  const { disposable } = computeEffectiveFinances(persona, game.profile)

  // Realistic minimum food & study threshold (25% rounded to Rp25rb)
  const minNeeds = Math.max(250000, Math.round((disposable * 0.25) / 25000) * 25000)

  const totalAllocated = allocation.needs + allocation.wants + allocation.emergency
  const unallocated = Math.max(0, disposable - totalAllocated)
  const isFullyAllocated = unallocated === 0 && totalAllocated === disposable
  const hasMinNeeds = allocation.needs >= minNeeds
  const canStart = isFullyAllocated && hasMinNeeds

  const handleSlider = (field: 'needs' | 'wants' | 'emergency', rawValue: number) => {
    const snapped = Math.max(0, Math.min(disposable, Math.round(rawValue / 25000) * 25000))
    const next = { ...allocation, [field]: snapped }
    let overflow = next.needs + next.wants + next.emergency - disposable
    if (overflow > 0) {
      // Smoothly trim overflow from the other buckets so the slider NEVER feels stuck!
      const trimOrder: ('needs' | 'wants' | 'emergency')[] =
        field === 'needs'
          ? ['wants', 'emergency']
          : field === 'wants'
            ? ['emergency', 'needs']
            : ['wants', 'needs']
      for (const other of trimOrder) {
        if (overflow <= 0) break
        const deduct = Math.min(next[other], overflow)
        next[other] -= deduct
        overflow -= deduct
      }
    }
    updateAllocation(next)
  }

  const pctNeeds = Math.round((allocation.needs / disposable) * 100)
  const pctWants = Math.round((allocation.wants / disposable) * 100)
  const pctEmergency = Math.round((allocation.emergency / disposable) * 100)

  // Purely mechanical lock hint (shown ONLY when 100% / minimum needs isn't met yet)
  const mechanicalHint = !isFullyAllocated
    ? isEn
      ? `Allocate the remaining ${formatIDR(unallocated)} across the three buckets to begin.`
      : `Alokasikan sisa ${formatIDR(unallocated)} ke tiga pos di atas untuk memulai.`
    : !hasMinNeeds
      ? isEn
        ? `Food & Study requires at least ${formatIDR(minNeeds)} (25%) for basic monthly living.`
        : `Makan & Kuliah minimal ${formatIDR(minNeeds)} (25%) untuk kebutuhan dasar bulanan.`
      : null

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* Neutral 3D Person + Live Bar Chart Diorama (ZERO mood hints or spoilers!) */}
      <RobloxDiorama
        sceneKey="budget-plan"
        gender={game.profile.gender}
        chartRatios={[pctNeeds / 100, pctWants / 100, pctEmergency / 100]}
        fullBleed
      />

      {/* Scene-Matched Deep-Tinted Top + Bottom Gradient */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: getSceneScrimGradient('budget-plan'),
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={goToPersona}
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
                {t.budgetTitle}
              </h2>
            </div>

            <span
              className="tabular-nums"
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                color: isFullyAllocated ? '#6EE7B7' : '#FCD34D',
              }}
            >
              {isFullyAllocated
                ? `100% · ${formatIDR(disposable)}`
                : `${isEn ? 'Left' : 'Sisa'} ${formatIDR(unallocated)}`}
            </span>
          </div>

          {/* Slim Allocation Progress Bar */}
          <div style={{ height: 4, borderRadius: 2, overflow: 'hidden', display: 'flex', background: 'rgba(255,255,255,0.18)' }}>
            <div style={{ width: `${pctNeeds}%`, background: '#38BDF8', transition: 'width 0.15s' }} />
            <div style={{ width: `${pctWants}%`, background: '#FB923C', transition: 'width 0.15s' }} />
            <div style={{ width: `${pctEmergency}%`, background: '#10B981', transition: 'width 0.15s' }} />
          </div>
        </div>

        {/* Bottom Borderless Sliders + CTA (zero prescriptive advice, locked layout height so sliders never jump!) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            userSelect: 'none',
            WebkitUserSelect: 'none',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: '#F4F4F5' }}>
                  {t.needs} <span style={{ color: '#A1A1AA' }}>({pctNeeds}%)</span>
                </span>
                <span className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 600, color: '#7DD3FC' }}>
                  {formatIDR(allocation.needs)}
                </span>
              </div>
              <input
                type="range"
                className="ite-slider"
                min={0}
                max={disposable}
                step={25000}
                value={allocation.needs}
                onChange={(e) => handleSlider('needs', Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #38BDF8 0%, #38BDF8 ${pctNeeds}%, rgba(255,255,255,0.2) ${pctNeeds}%, rgba(255,255,255,0.2) 100%)`,
                }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: '#F4F4F5' }}>
                  {t.wants} <span style={{ color: '#A1A1AA' }}>({pctWants}%)</span>
                </span>
                <span className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 600, color: '#FDBA74' }}>
                  {formatIDR(allocation.wants)}
                </span>
              </div>
              <input
                type="range"
                className="ite-slider"
                min={0}
                max={disposable}
                step={25000}
                value={allocation.wants}
                onChange={(e) => handleSlider('wants', Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #FB923C 0%, #FB923C ${pctWants}%, rgba(255,255,255,0.2) ${pctWants}%, rgba(255,255,255,0.2) 100%)`,
                }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: '#F4F4F5' }}>
                  {t.emergency} <span style={{ color: '#A1A1AA' }}>({pctEmergency}%)</span>
                </span>
                <span className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 600, color: '#6EE7B7' }}>
                  {formatIDR(allocation.emergency)}
                </span>
              </div>
              <input
                type="range"
                className="ite-slider"
                min={0}
                max={disposable}
                step={25000}
                value={allocation.emergency}
                onChange={(e) => handleSlider('emergency', Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #10B981 0%, #10B981 ${pctEmergency}%, rgba(255,255,255,0.2) ${pctEmergency}%, rgba(255,255,255,0.2) 100%)`,
                }}
              />
            </div>
          </div>

          <div
            style={{
              minHeight: 34,
              fontSize: 12,
              lineHeight: 1.4,
              color: !isFullyAllocated ? '#A1A1AA' : '#FCA5A5',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {mechanicalHint ?? ''}
          </div>

          <button
            type="button"
            disabled={!canStart}
            onClick={() => canStart && startGame()}
            className="m-btn"
            style={{
              width: '100%',
              padding: '11px 16px',
              background: canStart ? '#0F766E' : 'rgba(255,255,255,0.08)',
              borderColor: canStart ? '#14B8A6' : 'rgba(255,255,255,0.14)',
              color: canStart ? '#FFFFFF' : '#71717A',
              fontSize: 13.5,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              cursor: canStart ? 'pointer' : 'not-allowed',
            }}
          >
            <Play size={14} fill={canStart ? '#FFFFFF' : '#71717A'} />
            {t.lockBudget}
          </button>

          <button
            type="button"
            onClick={startGameUnbudgeted}
            className="glass-btn"
            style={{
              width: '100%',
              padding: '9px 14px',
              fontSize: 12,
              fontWeight: 500,
              color: '#D4D4D8',
              textAlign: 'center',
              cursor: 'pointer',
            }}
          >
            {game.language === 'en'
              ? 'Skip budgeting — keep 1 combined balance'
              : 'Lewati alokasi — pakai 1 saldo gabungan aja'}
          </button>
        </div>
      </div>
    </div>
  )
}
