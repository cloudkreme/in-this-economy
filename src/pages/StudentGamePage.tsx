import PhoneFrame from '../components/PhoneFrame'
import BudgetScreen from '../components/game/BudgetScreen'
import DebriefScreen from '../components/game/DebriefScreen'
import LandingScreen from '../components/game/LandingScreen'
import PersonaScreen from '../components/game/PersonaScreen'
import PlayScreen from '../components/game/PlayScreen'
import { useGameStore } from '../store/useGameStore'

export default function StudentGamePage() {
  const phase = useGameStore((s) => s.game.phase)

  return (
    <PhoneFrame>
      {phase === 'landing' && <LandingScreen />}
      {phase === 'persona' && <PersonaScreen />}
      {phase === 'budget' && <BudgetScreen />}
      {phase === 'playing' && <PlayScreen />}
      {phase === 'debrief' && <DebriefScreen />}
    </PhoneFrame>
  )
}
