import type { GameState, ScenarioChoice, BudgetAllocation } from './types'

export type PaymentRoute = 'daily' | 'reserve' | 'fun'
export interface PaymentPlan extends BudgetAllocation {
  route: PaymentRoute
}
type Wallet = Pick<GameState, 'needsBalance' | 'wantsBalance' | 'savings' | 'unbudgetedMode'>

export function paymentOptions(s: Wallet, c: ScenarioChoice) {
  const e = c.effect
  const cost = Math.max(0, -(e.balanceDelta ?? 0)) + (e.judolBet ?? 0)
  const reserveCost = Math.max(0, -(e.savingsDelta ?? 0))
  const wantsFirst = !s.unbudgetedMode && (c.category === 'lifestyle' || !!e.judolBet)
  const primary = wantsFirst ? 'wants' : 'needs'
  const cash = s.needsBalance + s.wantsBalance
  const primaryAvailable = wantsFirst ? s.wantsBalance : s.needsBalance
  const crisis = !!c.chooseFunding && !s.unbudgetedMode
  const short = Math.max(0, cost - primaryAvailable)
  const confirm = !s.unbudgetedMode && (crisis || short > 0)
  const plans: PaymentPlan[] = []
  const result = { plans, cost, reserveCost, confirm, primary, short, crisis }

  // An explicit savings withdrawal or a transfer INTO savings is source-specific.
  // Never permit a deposit to finance itself.
  const reserve = s.unbudgetedMode || e.savingsDelta ? 0 : s.savings
  if (c.disabledReason || Math.max(reserveCost, c.requiresSavings ?? 0) > s.savings ||
      Math.max(cost, c.requiresBalance ?? 0) > cash + reserve) return result

  // Ordinary purchases exhaust their own envelope before using the selected backup.
  // A crisis lets the player preserve either the daily balance or the reserve.
  function add(route: PaymentRoute, draw: number) {
    const daily = cost - draw
    const wants = wantsFirst || route === 'fun' ? Math.min(daily, s.wantsBalance) : Math.max(0, daily - s.needsBalance)
    const needs = daily - wants
    const emergency = draw + reserveCost
    if (plans.some(p => p.emergency === emergency && p.wants === wants)) return
    plans.push({ route, needs, wants, emergency })
  }
  const minDraw = Math.max(0, cost - cash)
  const maxDraw = Math.min(reserve, crisis ? cost : short)
  add('daily', minDraw)
  if (crisis) add('fun', minDraw)
  if (maxDraw > minDraw) add('reserve', maxDraw)
  return result
}

export function resolvePayment(s: Wallet, c: ScenarioChoice, route?: PaymentRoute) {
  const {plans, confirm} = paymentOptions(s,c)
  if (!confirm && !route) return plans[0]
  return plans.find(p => p.route === route)
}
