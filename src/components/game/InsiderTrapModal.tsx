import { useEffect, useState } from 'react'
import { AlertTriangle, Eye, Lock, Play, Smartphone, X } from 'lucide-react'
import { formatIDR } from '../../engine/gameEngine'
import type { Language, ScenarioChoice } from '../../engine/types'

interface InsiderTrapModalProps {
  choice: ScenarioChoice
  lang: Language
  onConfirm: (extraFlags?: Record<string, boolean>) => void
  onCancel: () => void
}

const SYMBOLS = ['7', '♦', '★', '●', '✕']

/* -------------------------------------------------------------------------- */
/* MINI-GAME #1: RIGGED JUDOL 3-REEL SLOT SIMULATOR (EXPOSES HONEYMOON RTP)   */
/* -------------------------------------------------------------------------- */
function JudolSlotMiniGame({
  stake,
  isEn,
  onDone,
}: {
  stake: number
  isEn: boolean
  onDone: () => void
}) {
  const minWithdraw = Math.round((stake * 3.4) / 50000) * 50000
  const winAmount = Math.round((stake * 2.25) / 10000) * 10000
  const midAmount1 = Math.round((stake * 1.4) / 10000) * 10000
  const midAmount2 = Math.round((stake * 0.55) / 10000) * 10000

  const [spinCount, setSpinCount] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [reels, setReels] = useState<[string, string, string]>(['7', '♦', '★'])
  const [wallet, setWallet] = useState(stake)
  const [withdrawBlocked, setWithdrawBlocked] = useState(false)
  const [statusMsg, setStatusMsg] = useState(
    isEn
      ? `Deposit ${formatIDR(stake)} loaded. Tap Spin to test your luck.`
      : `Deposit ${formatIDR(stake)} masuk. Tap Putar untuk mulai main.`
  )
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    if (!spinning) return
    const tick = window.setInterval(() => {
      setReels([
        SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
        SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
        SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
      ])
    }, 75)
    return () => window.clearInterval(tick)
  }, [spinning])

  const triggerSpin = () => {
    if (spinning || finished) return
    const nextSpin = spinCount + 1
    setSpinning(true)
    setWithdrawBlocked(false)

    window.setTimeout(() => {
      setSpinning(false)
      setSpinCount(nextSpin)

      if (nextSpin === 1) {
        setReels(['7', '7', '7'])
        setWallet(winAmount)
        setStatusMsg(
          isEn
            ? `MINI JACKPOT! Balance jumped to ${formatIDR(winAmount)} (+${formatIDR(winAmount - stake)})!`
            : `JACKPOT MINI! Saldo langsung naik ke ${formatIDR(winAmount)} (+${formatIDR(winAmount - stake)})!`
        )
      } else if (nextSpin === 2) {
        setReels(['7', '7', '✕'])
        setWallet(midAmount1)
        setStatusMsg(
          isEn
            ? 'SO CLOSE! Just 1 symbol away from 5x Jackpot! Try once more...'
            : 'NYARIS!! Kurang 1 simbol lagi buat Jackpot 5x! Coba sekali lagi...'
        )
      } else if (nextSpin === 3) {
        setReels(['♦', '♦', '✕'])
        setWallet(midAmount2)
        setStatusMsg(
          isEn
            ? 'Almost hit Scatter bonus! Only one spin left to recover...'
            : 'Hampir kena bonus Scatter! Sisa modal tinggal sekali putar...'
        )
      } else {
        setReels(['✕', '●', '✕'])
        setWallet(0)
        setFinished(true)
        setStatusMsg(
          isEn
            ? 'Balance empty: Rp0. Top up to keep playing.'
            : 'Saldo habis: Rp0. Deposit lagi untuk melanjutkan permainan.'
        )
      }
    }, 620)
  }

  const progressPct = Math.min(100, Math.round((wallet / minWithdraw) * 100))

  return (
    <div
      className="glass-panel"
      style={{
        width: '100%',
        padding: '14px 14px 13px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        borderColor: finished
          ? 'rgba(248, 113, 113, 0.5)'
          : spinCount === 1
            ? 'rgba(16, 185, 129, 0.5)'
            : 'rgba(255, 255, 255, 0.18)',
      }}
    >
      {/* Authentic Predatory Gambling App Header (ZERO educational spoilers during play — X-Ray revealed at Debrief!) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', color: '#FCD34D' }}>
          MEGA777 · VIP ROOM
        </span>
        <span className="tabular-nums" style={{ fontSize: 12, fontWeight: 700, color: wallet >= winAmount ? '#6EE7B7' : '#FFFFFF' }}>
          {formatIDR(wallet)}
        </span>
      </div>

      {/* Turnover & Min-Withdraw Progress Bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: '#A1A1AA' }}>
          <span>{isEn ? `Min. Withdraw: ${formatIDR(minWithdraw)}` : `Min. Withdraw: ${formatIDR(minWithdraw)}`}</span>
          <span className="tabular-nums">Turnover {spinCount}/5x</span>
        </div>
        <div style={{ height: 5, borderRadius: 2, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
          <div
            style={{
              width: `${progressPct}%`,
              height: '100%',
              background: wallet >= winAmount ? '#10B981' : '#F59E0B',
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      </div>

      {/* 3 Interactive Animated Slot Reels */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
        {reels.map((sym, idx) => (
          <div
            key={idx}
            style={{
              height: 64,
              borderRadius: 2,
              background: 'rgba(10, 10, 14, 0.9)',
              border: `1px solid ${
                !spinning && spinCount === 1
                  ? 'rgba(16, 185, 129, 0.65)'
                  : !spinning && spinCount >= 2 && idx < 2 && spinCount < 4
                    ? 'rgba(251, 191, 36, 0.5)'
                    : 'rgba(255,255,255,0.16)'
              }`,
              display: 'grid',
              placeItems: 'center',
              fontSize: 26,
              fontWeight: 700,
              color:
                sym === '7'
                  ? '#6EE7B7'
                  : sym === '♦'
                    ? '#38BDF8'
                    : sym === '✕'
                      ? '#FCA5A5'
                      : '#FCD34D',
            }}
          >
            {sym}
          </div>
        ))}
      </div>

      {/* Live App Status Banner */}
      <div
        style={{
          padding: '8px 10px',
          borderRadius: 2,
          background: withdrawBlocked || finished ? 'rgba(127, 29, 29, 0.45)' : 'rgba(255,255,255,0.05)',
          border: `1px solid ${withdrawBlocked || finished ? 'rgba(248, 113, 113, 0.45)' : 'rgba(255,255,255,0.1)'}`,
          fontSize: 12,
          lineHeight: 1.45,
          color: withdrawBlocked || finished ? '#FECACA' : '#E4E4E7',
        }}
      >
        {withdrawBlocked ? (
          <span style={{ display: 'inline-flex', alignItems: 'flex-start', gap: 6 }}>
            <Lock size={13} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              {isEn
                ? `WITHDRAW REJECTED: Balance must reach ${formatIDR(minWithdraw)} & 5x Turnover (currently ${spinCount}/5x).`
                : `WITHDRAW DITOLAK: Saldo wajib mencapai ${formatIDR(minWithdraw)} & Turnover 5x (saat ini baru ${spinCount}/5x).`}
            </span>
          </span>
        ) : (
          statusMsg
        )}
      </div>

      {/* Authentic Slot App Action Buttons */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {!finished ? (
          <>
            <button
              type="button"
              disabled={spinning || wallet <= 0}
              onClick={triggerSpin}
              className="m-btn"
              style={{
                width: '100%',
                padding: '10px',
                background: '#0F766E',
                borderColor: '#14B8A6',
                color: '#FFFFFF',
                fontSize: 13,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                opacity: spinning ? 0.65 : 1,
              }}
            >
              <Play size={13} fill="#FFFFFF" />
              {spinning
                ? isEn
                  ? 'Spinning...'
                  : 'Memutar...'
                : spinCount === 0
                  ? isEn
                    ? `Spin #1 (${formatIDR(stake)})`
                    : `Putar #1 (Modal ${formatIDR(stake)})`
                  : isEn
                    ? `Spin Again (#${spinCount + 1})`
                    : `Putar Lagi (#${spinCount + 1})`}
            </button>

            {spinCount >= 1 && wallet > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <button
                  type="button"
                  disabled={spinning}
                  onClick={() => setWithdrawBlocked(true)}
                  className="glass-btn"
                  style={{ padding: '8px', fontSize: 11.5, fontWeight: 600, color: '#6EE7B7' }}
                >
                  {isEn ? 'Withdraw Now' : 'Tarik Dana'}
                </button>
                <button
                  type="button"
                  disabled={spinning}
                  onClick={onDone}
                  className="glass-btn"
                  style={{ padding: '8px', fontSize: 11.5, fontWeight: 500, color: '#A1A1AA' }}
                >
                  {isEn ? 'Close App' : 'Tutup Aplikasi'}
                </button>
              </div>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={onDone}
            className="m-btn"
            style={{
              width: '100%',
              padding: '10px',
              background: '#27272A',
              borderColor: 'rgba(255,255,255,0.2)',
              color: '#FFFFFF',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {isEn ? 'Close App' : 'Tutup Aplikasi'}
          </button>
        )}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* MINI-GAME #2: PINJOL / PAYLATER CHECKOUT & FINE-PRINT PERMISSION TRAP      */
/* -------------------------------------------------------------------------- */
function PinjolCheckoutMiniGame({
  choice,
  isEn,
  onConfirm,
  onCancel,
}: {
  choice: ScenarioChoice
  isEn: boolean
  onConfirm: (extraFlags?: Record<string, boolean>) => void
  onCancel: () => void
}) {
  const principal = choice.effect.pinjolPrincipal ?? 600000
  const isPayLater = Boolean(choice.effect.installmentDelta)
  const [tenor, setTenor] = useState<'14d' | '30d' | '3m'>(isPayLater ? '3m' : '30d')
  const [showFinePrint, setShowFinePrint] = useState(false)
  const [permBlockedMsg, setPermBlockedMsg] = useState<string | null>(null)

  // Realistic fee math per tenor
  const feeRate = tenor === '14d' ? 0.22 : tenor === '30d' ? 0.28 : 0.34
  const aprEstimate = tenor === '14d' ? 570 : tenor === '30d' ? 336 : 136
  const upfrontCut = isPayLater ? 0 : Math.round((principal * 0.24) / 10000) * 10000
  const receivedNet = Math.max(0, principal - upfrontCut)
  const totalRepay = isPayLater
    ? Math.round((principal * (1 + feeRate * 0.65)) / 10000) * 10000
    : Math.round((principal * (1 + feeRate)) / 10000) * 10000
  const monthlySlice = tenor === '3m' ? Math.round(totalRepay / 3 / 5000) * 5000 : totalRepay

  const permissions = isPayLater
    ? [
        { id: 'slik', label: isEn ? 'SLIK OJK National Credit Report' : 'Pelaporan Otomatis SLIK OJK' },
        { id: 'autodebit', label: isEn ? 'Daily Late-Fee Compounding (0.4%/day)' : 'Denda Keterlambatan Harian' },
      ]
    : [
        { id: 'contacts', label: isEn ? 'Phone Contacts (412 numbers)' : 'Akses Daftar Kontak (412 nomor)' },
        { id: 'calls', label: isEn ? 'Call Logs & SMS History' : 'Log Panggilan & Riwayat SMS' },
        { id: 'gallery', label: isEn ? 'Camera & Photo Gallery' : 'Akses Galeri Foto & Lokasi' },
      ]

  return (
    <div
      className="glass-panel"
      style={{
        width: '100%',
        padding: '14px 14px 13px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        borderColor: 'rgba(248, 113, 113, 0.42)',
      }}
    >
      {/* Simulated Fintech Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 700, color: '#FCA5A5' }}>
          {isPayLater ? <AlertTriangle size={13} /> : <Smartphone size={13} />}
          {isPayLater
            ? isEn
              ? 'PAYLATER INSTANT · CHECKOUT'
              : 'PAYLATER INSTAN · SIMULASI'
            : isEn
              ? 'KILATDANA · FAST LOAN APP'
              : 'KILATDANA · PINJOL CEPAT'}
        </div>
        <button
          type="button"
          onClick={onCancel}
          style={{ background: 'transparent', border: 'none', color: '#A1A1AA', cursor: 'pointer', padding: 2 }}
        >
          <X size={15} />
        </button>
      </div>

      {/* Interactive Tenor Selector */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5 }}>
        {(
          [
            { id: '14d', label: isEn ? '14 Days' : '14 Hari' },
            { id: '30d', label: isEn ? '30 Days' : '30 Hari' },
            { id: '3m', label: isEn ? '3 Months' : '3 Bulan' },
          ] as const
        ).map((opt) => {
          const active = tenor === opt.id
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTenor(opt.id)}
              style={{
                padding: '6px',
                borderRadius: 2,
                border: `1px solid ${active ? 'rgba(94,234,212,0.55)' : 'rgba(255,255,255,0.12)'}`,
                background: active ? 'rgba(15,118,110,0.4)' : 'rgba(255,255,255,0.04)',
                color: active ? '#FFFFFF' : '#A1A1AA',
                fontSize: 11.5,
                fontWeight: active ? 600 : 500,
                cursor: 'pointer',
              }}
            >
              {opt.label}
            </button>
          )
        })}
      </div>

      {/* Marketing Hook vs X-Ray Fine Print Toggle */}
      <div
        style={{
          padding: '10px 11px',
          borderRadius: 2,
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.12)',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ fontSize: 11, color: '#A1A1AA' }}>
            {tenor === '3m'
              ? isEn
                ? 'Advertised Monthly Payment'
                : 'Tampilan Cicilan / Bulan'
              : isEn
                ? 'Cash Today'
                : 'Bayar Hari Ini'}
          </span>
          <span className="tabular-nums" style={{ fontSize: 16, fontWeight: 700, color: '#6EE7B7' }}>
            {tenor === '3m' ? `${formatIDR(monthlySlice)}/${isEn ? 'mo' : 'bln'}` : 'Rp0'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowFinePrint((v) => !v)}
          style={{
            padding: '6px 8px',
            borderRadius: 2,
            border: '1px solid rgba(251, 191, 36, 0.35)',
            background: showFinePrint ? 'rgba(251, 191, 36, 0.14)' : 'rgba(255,255,255,0.04)',
            color: '#FCD34D',
            fontSize: 11.5,
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            cursor: 'pointer',
          }}
        >
          <Eye size={12} />
          {showFinePrint
            ? isEn
              ? 'Hide Real Contract Fine Print'
              : 'Sembunyikan Rincian Biaya Asli'
            : isEn
              ? 'Inspect Hidden Fees & Effective APR'
              : 'Bongkar Biaya Tersembunyi & Bunga Asli'}
        </button>

        {showFinePrint && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, paddingTop: 4, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#A1A1AA' }}>{isEn ? 'Principal' : 'Pokok Pinjaman'}</span>
              <span className="tabular-nums" style={{ color: '#FFFFFF' }}>{formatIDR(principal)}</span>
            </div>
            {!isPayLater && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#A1A1AA' }}>{isEn ? 'Upfront Admin Cut (-24%)' : 'Potongan Admin di Muka (-24%)'}</span>
                <span className="tabular-nums" style={{ color: '#FCA5A5' }}>-{formatIDR(upfrontCut)} (Cair: {formatIDR(receivedNet)})</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#A1A1AA' }}>{isEn ? 'Total Repayment' : 'Total Wajib Dibayar'}</span>
              <span className="tabular-nums" style={{ fontWeight: 700, color: '#FCA5A5' }}>{formatIDR(totalRepay)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#A1A1AA' }}>{isEn ? 'Effective Annual Rate (APR)' : 'Bunga Efektif (APR/tahun)'}</span>
              <span className="tabular-nums" style={{ fontWeight: 700, color: '#FCD34D' }}>~{aprEstimate}%/thn</span>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Un-Disableable Permission Toggles */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <div style={{ fontSize: 10.5, fontWeight: 600, color: '#A1A1AA' }}>
          {isPayLater
            ? isEn
              ? 'MANDATORY CREDIT TERMS (TAP TO TRY DISABLING)'
              : 'SYARAT KREDIT WAJIB (COBA MATIKAN)'
            : isEn
              ? 'MANDATORY PHONE PERMISSIONS (TAP TO TRY DISABLING)'
              : 'IZIN AKSES HP WAJIB (COBA MATIKAN)'}
        </div>
        {permissions.map((perm) => (
          <button
            key={perm.id}
            type="button"
            onClick={() =>
              setPermBlockedMsg(
                isPayLater
                  ? isEn
                    ? 'Cannot be disabled — all PayLater bills are legally reported to SLIK OJK.'
                    : 'Tidak bisa dimatikan — setiap tagihan PayLater otomatis tercatat di SLIK OJK.'
                  : isEn
                    ? 'Cannot be disabled — illegal loan apps refuse disbursement unless you surrender full Contacts & Gallery access.'
                    : 'Tidak bisa dimatikan — aplikasi pinjol menolak pencairan kecuali kamu menyerahkan akses Kontak & Galeri.'
              )
            }
            style={{
              padding: '7px 9px',
              borderRadius: 2,
              border: '1px solid rgba(255,255,255,0.1)',
              background: 'rgba(255,255,255,0.03)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 11.5,
              color: '#E4E4E7',
              cursor: 'pointer',
            }}
          >
            <span>{perm.label}</span>
            <span
              style={{
                padding: '2px 6px',
                borderRadius: 2,
                background: 'rgba(220, 38, 38, 0.35)',
                border: '1px solid rgba(248, 113, 113, 0.5)',
                color: '#FECACA',
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              ON · LOCKED
            </span>
          </button>
        ))}

        {permBlockedMsg && (
          <div style={{ fontSize: 11, color: '#FCA5A5', lineHeight: 1.4, padding: '2px 2px 0' }}>
            {permBlockedMsg}
          </div>
        )}
      </div>

      {/* Confirm vs Escape Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <button
          type="button"
          onClick={() => onConfirm(isPayLater ? undefined : { pinjol_contacts_exposed: true })}
          className="glass-btn"
          style={{
            width: '100%',
            padding: '9px 12px',
            borderColor: 'rgba(248, 113, 113, 0.45)',
            background: 'rgba(127, 29, 29, 0.45)',
            color: '#FECACA',
            fontSize: 12.5,
            fontWeight: 600,
          }}
        >
          {isPayLater
            ? isEn
              ? 'Accept Terms & Confirm PayLater'
              : 'Setuju Syarat & Lanjut PayLater'
            : isEn
              ? 'Allow All Permissions & Disburse'
              : 'Izinkan Semua Akses & Cairkan'}
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="m-btn"
          style={{
            width: '100%',
            padding: '9px 12px',
            background: '#0F766E',
            borderColor: '#14B8A6',
            color: '#FFFFFF',
            fontSize: 12.5,
            fontWeight: 600,
          }}
        >
          {isEn ? 'Cancel — Pick Safer Option' : 'Batalkan — Cari Opsi Lebih Aman'}
        </button>
      </div>
    </div>
  )
}

export default function InsiderTrapModal({
  choice,
  lang,
  onConfirm,
  onCancel,
}: InsiderTrapModalProps) {
  const isEn = lang === 'en'
  const isJudol = choice.category === 'judol' && Boolean(choice.effect.judolBet)

  return (
    <div
      className="animate-in"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 30,
        background: 'rgba(9, 9, 12, 0.9)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
      }}
    >
      {isJudol ? (
        <JudolSlotMiniGame
          stake={choice.effect.judolBet ?? 150000}
          isEn={isEn}
          onDone={() => onConfirm({ judol_saw_insider: true })}
        />
      ) : (
        <PinjolCheckoutMiniGame
          choice={choice}
          isEn={isEn}
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      )}
    </div>
  )
}
