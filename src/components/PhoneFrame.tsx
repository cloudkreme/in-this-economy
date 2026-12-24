import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Lock, RotateCcw, Smartphone } from 'lucide-react'
import { useGameStore } from '../store/useGameStore'

const css = `
.phone-outer {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 20px 16px;
  background: #0e0e10;
}

.desktop-topbar {
  width: 390px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #a1a1aa;
  font-size: 12px;
  font-weight: 500;
}

.desktop-topbar-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #d4d4d8;
}

.desktop-topbar-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 3px;
  background: #18181b;
  border: 1px solid #27272a;
  color: #e4e4e7;
  text-decoration: none;
  font-weight: 500;
  transition: border-color 0.15s ease, color 0.15s ease;
}
.desktop-topbar-link:hover {
  border-color: #52525b;
  color: #ffffff;
}

.phone-frame {
  position: relative;
  width: 390px;
  height: 844px;
  max-height: calc(100vh - 76px);
  border-radius: 3px;
  background: #fafafa;
  border: 1px solid #27272a;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.phone-scroll {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}

@media (max-width: 500px) {
  .phone-outer {
    display: block;
    min-height: 0;
    padding: 0;
    background: #fafafa;
  }
  .desktop-topbar {
    display: none;
  }
  .phone-frame {
    width: 100%;
    height: 100dvh;
    max-height: none;
    border-radius: 0;
    border: none;
  }
}
`

export default function PhoneFrame({ children }: { children: ReactNode }) {
  const resetToLanding = useGameStore((s) => s.resetToLanding)
  const phase = useGameStore((s) => s.game.phase)
  const savedActiveSession = useGameStore((s) => s.savedActiveSession)
  const isEducator = useGameStore((s) => s.authProfile?.role === 'educator')
  const isLocalDev = typeof window !== 'undefined' && (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost')
  const canReset = isEducator || isLocalDev
  const isLockedPlaying = (phase === 'playing' || Boolean(savedActiveSession)) && !canReset

  return (
    <div className="phone-outer">
      <style>{css}</style>
      <div className="desktop-topbar">
        <span className="desktop-topbar-badge">
          <Smartphone size={13} />
          390×844
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {isLockedPlaying ? (
            <span
              className="desktop-topbar-link"
              style={{ color: '#5EEAD4', borderColor: 'rgba(20,184,166,0.35)', fontSize: 11.5 }}
              title="Sesi tersimpan otomatis — selesaikan simulasi sebelum memulai run baru"
            >
              <Lock size={11} />
              Auto-Save
            </span>
          ) : (
            <button
              type="button"
              onClick={resetToLanding}
              className="desktop-topbar-link"
              style={{ cursor: 'pointer', fontFamily: 'inherit', fontSize: 12 }}
              title="Reset simulasi"
            >
              <RotateCcw size={12} />
              Reset
            </button>
          )}
          <Link to="/educator" className="desktop-topbar-link">
            <BarChart3 size={13} />
            Educator
          </Link>
        </div>
      </div>
      <div className="phone-frame">{children}</div>
    </div>
  )
}
