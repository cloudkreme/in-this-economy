import { useState } from 'react'
import { ArrowLeft, Play } from 'lucide-react'
import { computeEffectiveFinances, formatIDR } from '../../engine/gameEngine'
import { UI_COPY } from '../../engine/i18n'
import { useGameStore } from '../../store/useGameStore'
import RobloxDiorama from '../RobloxDiorama'
import { getSceneScrimGradient } from '../sceneGradient'

type BudgetField = 'needs' | 'wants' | 'emergency'

export default function BudgetScreen() {
  const { game, updateAllocation, startGame, startGameUnbudgeted, goToPersona } = useGameStore()
  const { persona, allocation } = game
  const isEn = game.language === 'en'
  const t = UI_COPY[game.language]
  const { disposable } = computeEffectiveFinances(persona, game.profile)

  const [editingField, setEditingField] = useState<BudgetField | null>(null)
  const [draftText, setDraftText] = useState('')

  // Realistic minimum food & study threshold (25% rounded to Rp25rb)
  const minNeeds = Math.max(250000, Math.round((disposable * 0.25) / 25000) * 25000)

  const totalAllocated = allocation.needs + allocation.wants + allocation.emergency
  const diff = disposable - totalAllocated // >0 means unallocated left, <0 means over-allocated
  const isOverAllocated = diff < 0
  const unallocated = Math.max(0, diff)
  const overAmount = Math.max(0, -diff)
  const isFullyAllocated = diff === 0
  const hasMinNeeds = allocation.needs >= minNeeds
  const canStart = isFullyAllocated && hasMinNeeds

  // Completely independent / static slider: NEVER steals from or modifies other buckets!
  const handleSlider = (field: BudgetField, rawValue: number) => {
    const snapped = Math.max(0, Math.min(disposable, Math.round(rawValue / 25000) * 25000))
    updateAllocation({ ...allocation, [field]: snapped })
  }

  const startEditing = (field: BudgetField) => {
    setEditingField(field)
    setDraftText(String(allocation[field]))
  }

  const commitEditing = () => {
    if (!editingField) return
    const digitsOnly = draftText.replace(/[^\d]/g, '')
    const parsed = digitsOnly ? parseInt(digitsOnly, 10) : 0
    const clamped = Math.max(0, Math.min(disposable, parsed))
    updateAllocation({ ...allocation, [editingField]: clamped })
    setEditingField(null)
  }

  const pctNeeds = Math.round((allocation.needs / disposable) * 100)
  const pctWants = Math.round((allocation.wants / disposable) * 100)
  const pctEmergency = Math.round((allocation.emergency / disposable) * 100)

  const barScale = totalAllocated > disposable ? disposable / totalAllocated : 1
  const barNeeds = (allocation.needs / disposable) * 100 * barScale
  const barWants = (allocation.wants / disposable) * 100 * barScale
  const barEmergency = (allocation.emergency / disposable) * 100 * barScale

  // Purely mechanical lock hint (shown ONLY when 100% / minimum needs isn't met yet)
  const mechanicalHint = isOverAllocated
    ? isEn
      ? `Over budget by ${formatIDR(overAmount)} — reduce any bucket to match ${formatIDR(disposable)}.`
      : `Kelebihan ${formatIDR(overAmount)} — kurangi salah satu pos agar pas ${formatIDR(disposable)}.`
    : !isFullyAllocated
      ? isEn
        ? `Allocate the remaining ${formatIDR(unallocated)} across the three buckets to begin.`
        : `Alokasikan sisa ${formatIDR(unallocated)} ke tiga pos di atas untuk memulai.`
      : !hasMinNeeds
        ? isEn
          ? `Food & Study requires at least ${formatIDR(minNeeds)} (25%) for basic monthly living.`
          : `Makan & Kuliah minimal ${formatIDR(minNeeds)} (25%) untuk kebutuhan dasar bulanan.`
        : null

  const renderAmountControl = (field: BudgetField, value: number, color: string) => {
    if (editingField === field) {
      return (
        <input
          type="text"
          inputMode="numeric"
          autoFocus
          value={draftText}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setDraftText(e.target.value.replace(/[^\d]/g, ''))}
          onBlur={commitEditing}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitEditing()
            if (e.key === 'Escape') setEditingField(null)
          }}
          className="tabular-nums"
          style={{
            width: 108,
            padding: '1px 6px',
            borderRadius: 2,
            border: `1px solid ${color}`,
            background: 'rgba(12, 12, 14, 0.9)',
            color,
            fontSize: 12.5,
            fontWeight: 600,
            textAlign: 'right',
            outline: 'none',
          }}
        />
      )
    }

    return (
      <button
        type="button"
        onClick={() => startEditing(field)}
        title={isEn ? 'Tap to type exact amount' : 'Klik untuk ketik nominal langsung'}
        className="tabular-nums"
        style={{
          background: 'transparent',
          border: 'none',
          borderBottom: `1px dashed ${color}66`,
          padding: '0 0 1px',
          fontSize: 12.5,
          fontWeight: 600,
          color,
          cursor: 'text',
        }}
      >
        {formatIDR(value)}
      </button>
    )
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* Neutral 3D Person + Live Bar Chart Diorama (ZERO mood hints or spoilers!) */}
      <RobloxDiorama
        sceneKey="budget-plan"
        gender={game.profile.gender}
        chartRatios={[Math.min(1, pctNeeds / 100), Math.min(1, pctWants / 100), Math.min(1, pctEmergency / 100)]}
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
                color: isOverAllocated ? '#FCA5A5' : isFullyAllocated ? '#6EE7B7' : '#FCD34D',
              }}
            >
              {isOverAllocated
                ? `${isEn ? 'Over' : 'Lebih'} ${formatIDR(overAmount)}`
                : isFullyAllocated
                  ? `100% · ${formatIDR(disposable)}`
                  : `${isEn ? 'Left' : 'Sisa'} ${formatIDR(unallocated)}`}
            </span>
          </div>

          {/* Slim Allocation Progress Bar */}
          <div style={{ height: 4, borderRadius: 2, overflow: 'hidden', display: 'flex', background: isOverAllocated ? 'rgba(239,68,68,0.35)' : 'rgba(255,255,255,0.18)' }}>
            <div style={{ width: `${barNeeds}%`, background: '#38BDF8', transition: 'width 0.15s' }} />
            <div style={{ width: `${barWants}%`, background: '#FB923C', transition: 'width 0.15s' }} />
            <div style={{ width: `${barEmergency}%`, background: '#10B981', transition: 'width 0.15s' }} />
          </div>
        </div>

        {/* Bottom Borderless Sliders + CTA (zero prescriptive advice, independent static sliders + clickable rupiah inputs!) */}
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: '#F4F4F5' }}>
                  {t.needs} <span style={{ color: '#A1A1AA' }}>({pctNeeds}%)</span>
                </span>
                {renderAmountControl('needs', allocation.needs, '#7DD3FC')}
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
                  background: `linear-gradient(to right, #38BDF8 0%, #38BDF8 ${Math.min(100, pctNeeds)}%, rgba(255,255,255,0.2) ${Math.min(100, pctNeeds)}%, rgba(255,255,255,0.2) 100%)`,
                }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: '#F4F4F5' }}>
                  {t.wants} <span style={{ color: '#A1A1AA' }}>({pctWants}%)</span>
                </span>
                {renderAmountControl('wants', allocation.wants, '#FDBA74')}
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
                  background: `linear-gradient(to right, #FB923C 0%, #FB923C ${Math.min(100, pctWants)}%, rgba(255,255,255,0.2) ${Math.min(100, pctWants)}%, rgba(255,255,255,0.2) 100%)`,
                }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: '#F4F4F5' }}>
                  {t.emergency} <span style={{ color: '#A1A1AA' }}>({pctEmergency}%)</span>
                </span>
                {renderAmountControl('emergency', allocation.emergency, '#6EE7B7')}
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
                  background: `linear-gradient(to right, #10B981 0%, #10B981 ${Math.min(100, pctEmergency)}%, rgba(255,255,255,0.2) ${Math.min(100, pctEmergency)}%, rgba(255,255,255,0.2) 100%)`,
                }}
              />
            </div>
          </div>

          <div
            style={{
              minHeight: 34,
              fontSize: 12,
              lineHeight: 1.4,
              color: isOverAllocated || !hasMinNeeds ? '#FCA5A5' : '#A1A1AA',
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
