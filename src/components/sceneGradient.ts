import type { SceneKey } from '../engine/types'

/**
 * Returns an ultra-dark, scene-harmonized RGB triple (near-black with a subtle environmental hue)
 * so top & bottom gradients blend naturally into each 3D Roblox world instead of dead pure black.
 */
export function getSceneTintRgb(sceneKey: SceneKey): string {
  switch (sceneKey) {
    // Deep espresso / warm umber-black (matches cafes, warm rooms, flash sales, parents/staff/unbox)
    case 'hangout-cafe':
    case 'flashsale':
    case 'birthday-dinner':
    case 'npc-parent':
    case 'npc-staff':
    case 'aftermath-unbox':
    case 'major-studio':
      return '18, 13, 8'

    // Deep plum / midnight-violet black (matches night, concert, judol, phishing, phone POV, fomo)
    case 'midnight-delivery':
    case 'concert':
    case 'judol':
    case 'shock-phishing':
    case 'pov-phone':
    case 'aftermath-fomo':
      return '15, 8, 20'

    // Deep forest / pine-black (matches green/teal campus, kost, friends, relief & victory floors)
    case 'campus-town':
    case 'kost':
    case 'victory':
    case 'freelance':
    case 'weekend-healing':
    case 'npc-friend':
    case 'aftermath-relief':
    case 'major-lab':
      return '6, 18, 15'

    // Deep crimson / burgundy-black (matches debt, pinjol, medical, crisis shocks)
    case 'pinjol':
    case 'shock-kost':
    case 'shock-medical':
    case 'lifestyle-drain':
    case 'aftermath-debt':
      return '20, 8, 10'

    // Deep slate-navy black (matches budget-plan, campus asphalt, motor, laptop/phone shocks)
    default:
      return '9, 13, 21'
  }
}

/**
 * Rich, high-contrast top & bottom scene-tinted gradient scrims.
 * Keeps top bar & bottom prompts 100% legible over bright rugs/floors without boxed borders.
 */
export function getSceneScrimGradient(
  sceneKey: SceneKey,
  bottomIntensity: 'normal' | 'tall' = 'normal'
): string {
  const rgb = getSceneTintRgb(sceneKey)
  if (bottomIntensity === 'tall') {
    return `linear-gradient(180deg, rgba(${rgb},0.94) 0%, rgba(${rgb},0.68) 15%, rgba(${rgb},0.0) 29%, rgba(${rgb},0.0) 34%, rgba(${rgb},0.86) 49%, rgba(${rgb},0.97) 66%, rgba(${rgb},1) 100%)`
  }
  return `linear-gradient(180deg, rgba(${rgb},0.94) 0%, rgba(${rgb},0.66) 15%, rgba(${rgb},0.0) 30%, rgba(${rgb},0.0) 40%, rgba(${rgb},0.85) 58%, rgba(${rgb},0.97) 78%, rgba(${rgb},1) 100%)`
}
