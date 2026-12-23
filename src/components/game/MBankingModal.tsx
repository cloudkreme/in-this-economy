import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Landmark, ShieldAlert, X } from 'lucide-react'
import { formatIDR } from '../../engine/gameEngine'
import { formatSimDate } from '../../engine/i18n'
import type { GameState, LedgerCategory, LedgerEntry } from '../../engine/types'

interface MBankingModalProps {
  game: GameState
  onClose: () => void
}

const CATEGORY_LABELS: Record<LedgerCategory, { id: string; en: string }> = {
  income: { id: 'Dana Masuk', en: 'Inflow' },
  housing_academic: { id: 'Kos & Akademik', en: 'Housing & Study' },
  daily_food: { id: 'Makan & Harian', en: 'Food & Daily' },
  transport: { id: 'Transportasi', en: 'Transport' },
  hobby_fun: { id: 'Hiburan & Hobi', en: 'Hobbies & Fun' },
  social_family: { id: 'Teman & Keluarga', en: 'Social & Family' },
  emergency: { id: 'Darurat', en: 'Emergency' },
  debt_fees: { id: 'Cicilan & Utang', en: 'Debt & Fees' },
  loss_scam: { id: 'Kerugian Lain', en: 'Loss / Incident' },
  transfer: { id: 'Pindah Pos', en: 'Transfer' },
}

export default function MBankingModal({ game, onClose }: MBankingModalProps) {
  const lang = game.language
  const isEn = lang === 'en'
  const unbudgeted = Boolean(game.unbudgetedMode)

  const totalAvailable = game.balance + (unbudgeted ? 0 : game.savings)
  const totalInflow =
    game.initialBalanceTotal +
    game.ledger.filter((e) => e.direction === 'in').reduce((s, e) => s + e.amount, 0)
  const totalOutflow = game.ledger
    .filter((e) => e.direction === 'out')
    .reduce((s, e) => s + e.amount, 0)

  // Include initial Month 1 disposable deposit at the chronological start so every rupiah is traceable
  const openingEntry: LedgerEntry = {
    id: 'lg-initial-m1',
    month: 1,
    day: 1,
    turnIndex: 0,
    title: 'Kiriman Bulanan Bulan 1 (bersih setelah kos & kuliah)',
    titleEn: 'Month 1 Allowance (net after fixed costs)',
    category: 'income',
    amount: game.initialBalanceTotal,
    direction: 'in',
    balanceAfter: game.initialBalanceTotal,
    savingsAfter: 0,
    debtAfter: 0,
  }

  const allEntries = [openingEntry, ...game.ledger].reverse()

  // Group transactions cleanly by calendar date (just like real Indonesian M-Banking!)
  const groupedByDate: { dateKey: string; dateLabel: string; entries: LedgerEntry[] }[] = []
  for (const entry of allEntries) {
    const dateKey = `${entry.month}-${entry.day}`
    const last = groupedByDate[groupedByDate.length - 1]
    if (last && last.dateKey === dateKey) {
      last.entries.push(entry)
    } else {
      groupedByDate.push({
        dateKey,
        dateLabel: formatSimDate(entry.month, entry.day, lang, false),
        entries: [entry],
      })
    }
  }

  const isBankRestricted =
    game.bankRestrictedUntilTurn !== undefined && game.turnIndex < game.bankRestrictedUntilTurn

  return (
    <div
      className="animate-in"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 22,
        background: 'rgba(10, 12, 15, 0.96)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Minimalist Digital Bank Header */}
      <div
        style={{
          padding: '13px 14px',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 14, fontWeight: 600, color: '#FFFFFF' }}>
          <Landmark size={15} color="#5EEAD4" />
          M-Banking
        </div>
        <button
          type="button"
          onClick={onClose}
          className="glass-btn"
          aria-label="Close M-Banking"
          style={{ width: 30, height: 30, display: 'grid', placeItems: 'center' }}
        >
          <X size={15} />
        </button>
      </div>

      {/* Scrollable Account Overview + Date-Grouped Mutasi Rekening */}
      <div
        className="phone-scroll"
        style={{
          padding: '14px 14px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {isBankRestricted && (
          <div
            style={{
              padding: '9px 11px',
              borderRadius: 2,
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(251, 191, 36, 0.35)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
              fontSize: 11.5,
              lineHeight: 1.45,
              color: '#FDE68A',
            }}
          >
            <ShieldAlert size={14} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              {isEn
                ? 'Account verification in progress: outbound QRIS/transfer features are temporarily limited until bank review completes.'
                : 'Verifikasi transaksi berlangsung: fitur transfer & QRIS dibatasi sementara sampai pemeriksaan bank selesai.'}
            </span>
          </div>
        )}

        {/* Primary Account Card */}
        <div
          style={{
            padding: '13px 13px',
            borderRadius: 2,
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 500, color: '#A1A1AA' }}>
              {unbudgeted
                ? isEn
                  ? 'Available Balance'
                  : 'Saldo Rekening Utama'
                : isEn
                  ? 'Total Available Funds'
                  : 'Total Dana Tersedia'}
            </div>
            <div
              className="tabular-nums"
              style={{ fontSize: 22, fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.02em', marginTop: 2 }}
            >
              {formatIDR(totalAvailable)}
            </div>
          </div>

          {!unbudgeted && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: 8,
                paddingTop: 9,
                borderTop: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div>
                <div style={{ fontSize: 10, color: '#A1A1AA' }}>{isEn ? 'Essentials' : 'Makan & Kuliah'}</div>
                <div className="tabular-nums" style={{ fontSize: 12, fontWeight: 600, color: '#7DD3FC', marginTop: 2 }}>
                  {formatIDR(game.needsBalance)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 10, color: '#A1A1AA' }}>{isEn ? 'Fun' : 'Nongkrong & Jajan'}</div>
                <div className="tabular-nums" style={{ fontSize: 12, fontWeight: 600, color: '#FDBA74', marginTop: 2 }}>
                  {formatIDR(game.wantsBalance)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 10, color: '#A1A1AA' }}>{isEn ? 'Reserve' : 'Dana Darurat'}</div>
                <div className="tabular-nums" style={{ fontSize: 12, fontWeight: 600, color: '#6EE7B7', marginTop: 2 }}>
                  {formatIDR(game.savings)}
                </div>
              </div>
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: game.debt > 0 ? '1fr 1fr 1fr' : '1fr 1fr',
              gap: 8,
              paddingTop: 9,
              borderTop: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <div>
              <div style={{ fontSize: 10, color: '#A1A1AA' }}>{isEn ? 'Total In' : 'Uang Masuk'}</div>
              <div className="tabular-nums" style={{ fontSize: 12, fontWeight: 600, color: '#6EE7B7', marginTop: 2 }}>
                +{formatIDR(totalInflow)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 10, color: '#A1A1AA' }}>{isEn ? 'Total Out' : 'Uang Keluar'}</div>
              <div className="tabular-nums" style={{ fontSize: 12, fontWeight: 600, color: '#E4E4E7', marginTop: 2 }}>
                -{formatIDR(totalOutflow)}
              </div>
            </div>
            {game.debt > 0 && (
              <div>
                <div style={{ fontSize: 10, color: '#FCA5A5' }}>{isEn ? 'Active Debt' : 'Tagihan Aktif'}</div>
                <div className="tabular-nums" style={{ fontSize: 12, fontWeight: 600, color: '#FCA5A5', marginTop: 2 }}>
                  {formatIDR(game.debt)}
                </div>
              </div>
            )}
          </div>
        </div>

        {(game.monthlyInstallment > 0 || game.monthlySubscriptions > 0) && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 2,
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.09)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, color: '#D4D4D8' }}>
              {isEn ? 'Scheduled Bills & Subscriptions' : 'Tagihan & Langganan Terjadwal'}
            </div>
            {game.monthlyInstallment > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                <span style={{ color: '#A1A1AA' }}>{isEn ? 'PayLater / Installment' : 'Cicilan / PayLater'}</span>
                <span className="tabular-nums" style={{ fontWeight: 600, color: '#FCA5A5' }}>
                  {formatIDR(game.monthlyInstallment)}/{isEn ? 'mo' : 'bln'}
                </span>
              </div>
            )}
            {game.monthlySubscriptions > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                <span style={{ color: '#A1A1AA' }}>
                  {isEn ? 'Active Auto-Debit Subscriptions' : 'Langganan Auto-Debit Aktif'}
                </span>
                <span className="tabular-nums" style={{ fontWeight: 600, color: '#FDBA74' }}>
                  {formatIDR(game.monthlySubscriptions)}/{isEn ? 'mo' : 'bln'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Date-Grouped Mutasi Rekening (Player choices subtly highlighted vs Between-day routine costs) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: 11.5, fontWeight: 600, color: '#E4E4E7' }}>
              {isEn ? 'Account Statement' : 'Mutasi Rekening'}
            </span>
            <span className="tabular-nums" style={{ fontSize: 10.5, color: '#71717A' }}>
              {allEntries.length} {isEn ? 'entries' : 'transaksi'}
            </span>
          </div>

          {groupedByDate.map((group) => (
            <div key={group.dateKey} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  color: '#A1A1AA',
                  paddingLeft: 2,
                  letterSpacing: '0.01em',
                }}
              >
                {group.dateLabel}
              </div>
              <div
                style={{
                  borderRadius: 2,
                  border: '1px solid rgba(255,255,255,0.09)',
                  background: 'rgba(255,255,255,0.025)',
                  overflow: 'hidden',
                }}
              >
                {group.entries.map((entry, idx) => {
                  const isIn = entry.direction === 'in'
                  const isTransfer = entry.direction === 'transfer'
                  const isBurn = entry.id.startsWith('lg-burn-')
                  const isChoice = Boolean(entry.eventId) && !isBurn
                  const catMeta = CATEGORY_LABELS[entry.category]
                  const label = isEn ? entry.titleEn || entry.title : entry.title
                  const catLabel = isEn ? catMeta.en : catMeta.id

                  return (
                    <div
                      key={entry.id}
                      style={{
                        padding: '9px 11px',
                        borderBottom: idx === group.entries.length - 1 ? 'none' : '1px solid rgba(255,255,255,0.07)',
                        borderLeft: isChoice ? '2px solid rgba(94, 234, 212, 0.55)' : '2px solid transparent',
                        background: isChoice ? 'rgba(94, 234, 212, 0.035)' : 'transparent',
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, minWidth: 0 }}>
                        <div
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 2,
                            background: isIn
                              ? 'rgba(16, 185, 129, 0.14)'
                              : isTransfer
                                ? 'rgba(56, 189, 248, 0.14)'
                                : isChoice
                                  ? 'rgba(94, 234, 212, 0.1)'
                                  : 'rgba(255, 255, 255, 0.05)',
                            display: 'grid',
                            placeItems: 'center',
                            flexShrink: 0,
                            marginTop: 1,
                          }}
                        >
                          {isIn ? (
                            <ArrowDownLeft size={12} color="#6EE7B7" />
                          ) : isTransfer ? (
                            <ArrowLeftRight size={12} color="#7DD3FC" />
                          ) : (
                            <ArrowUpRight size={12} color={isChoice ? '#5EEAD4' : '#71717A'} />
                          )}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 12,
                              fontWeight: isChoice ? 500 : 400,
                              color: isBurn ? '#CBD5E1' : '#F4F4F5',
                              lineHeight: 1.35,
                              overflowWrap: 'anywhere',
                            }}
                          >
                            {label}
                          </div>
                          <div style={{ fontSize: 10.5, color: '#71717A', marginTop: 2, display: 'flex', alignItems: 'center', gap: 5 }}>
                            <span>{catLabel}</span>
                            {isChoice && (
                              <span style={{ color: '#5EEAD4', fontWeight: 500 }}>
                                · {isEn ? 'Decision' : 'Pilihanmu'}
                              </span>
                            )}
                            {isBurn && (
                              <span style={{ color: '#71717A' }}>
                                · {isEn ? 'Between days' : 'Jeda hari'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div
                        className="tabular-nums"
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          color: isIn ? '#6EE7B7' : isTransfer ? '#7DD3FC' : isChoice ? '#FFFFFF' : '#A1A1AA',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }}
                      >
                        {isIn ? '+' : isTransfer ? '' : '-'}
                        {formatIDR(entry.amount)}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
