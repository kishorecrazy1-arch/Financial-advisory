import type { CashFlowWeekRow } from '../types'
import type { FinancialSnapshot } from '../types'

function avg(nums: number[]): number {
  if (nums.length === 0) return 0
  return nums.reduce((a, b) => a + b, 0) / nums.length
}

/** 13-week forecast from latest cash and trailing monthly patterns. */
export function buildThirteenWeekForecast(
  currentCash: number,
  history: FinancialSnapshot[],
): CashFlowWeekRow[] {
  const sorted = [...history].sort(
    (a, b) => new Date(a.month).getTime() - new Date(b.month).getTime(),
  )
  const last6 = sorted.slice(-6)
  const monthlyRev = avg(last6.map((r) => Number(r.revenue)))
  const monthlyOpex = avg(last6.map((r) => Number(r.operating_expenses)))
  const weeklyIn = monthlyRev / 4.33
  const weeklyOut = monthlyOpex / 4.33

  const rows: CashFlowWeekRow[] = []
  let opening = currentCash
  for (let w = 1; w <= 13; w++) {
    const inflows = weeklyIn
    const outflows = weeklyOut
    const closing = opening + inflows - outflows
    const runwayWeeks = outflows > 0 ? closing / outflows : 999
    let signal: CashFlowWeekRow['signal'] = 'green'
    if (runwayWeeks < 4) signal = 'red'
    else if (runwayWeeks < 8) signal = 'yellow'
    rows.push({
      week: w,
      opening,
      inflows,
      outflows,
      closing,
      runwayWeeks,
      signal,
    })
    opening = closing
  }
  return rows
}

export interface ScenarioPoint {
  month: string
  base: number
  optimistic: number
  conservative: number
}

/** 12-month cash projection: base trend, +15% rev / flat opex, -10% rev / +5% opex. */
export function buildTwelveMonthScenarios(
  history: FinancialSnapshot[],
): ScenarioPoint[] {
  const sorted = [...history].sort(
    (a, b) => new Date(a.month).getTime() - new Date(b.month).getTime(),
  )
  const last = sorted[sorted.length - 1]
  if (!last) return []

  const last6 = sorted.slice(-6)
  const avgRev = avg(last6.map((r) => Number(r.revenue)))
  const avgOpex = avg(last6.map((r) => Number(r.operating_expenses)))
  const momRev =
    sorted.length >= 2
      ? (Number(last.revenue) -
          Number(sorted[sorted.length - 2].revenue)) /
        Math.max(Number(sorted[sorted.length - 2].revenue), 1)
      : 0
  const trend = momRev * 0.5

  const points: ScenarioPoint[] = []
  let baseCash = Number(last.cash_balance)
  let optCash = baseCash
  let consCash = baseCash
  const start = new Date(last.month)

  for (let m = 1; m <= 12; m++) {
    const d = new Date(start)
    d.setMonth(d.getMonth() + m)
    const label = d.toLocaleDateString('en-US', {
      month: 'short',
      year: '2-digit',
    })

    const baseRev = avgRev * (1 + trend * m)
    const baseOpex = avgOpex
    baseCash = baseCash + baseRev - baseOpex

    const optRev = avgRev * (1 + trend * m) * 1.15
    const optOpex = avgOpex
    optCash = optCash + optRev - optOpex

    const consRev = avgRev * (1 + trend * m) * 0.9
    const consOpex = avgOpex * 1.05
    consCash = consCash + consRev - consOpex

    points.push({
      month: label,
      base: Math.round(baseCash),
      optimistic: Math.round(optCash),
      conservative: Math.round(consCash),
    })
  }
  return points
}

export function cashRunwayCommentary(
  runwayWeeks: number,
  weeklyOutflow: number,
  hints?: { ar60Pct?: number; marginVsTarget?: number },
): string {
  if (weeklyOutflow <= 0) {
    return 'At current patterns, weekly outflows are negligible — confirm recurring cost coverage.'
  }
  const w = runwayWeeks.toFixed(1)
  let risk =
    'The largest near-term risk is a sustained gap between inflows and operating outflows if revenue softens.'
  if (runwayWeeks < 8) {
    risk =
      'The largest risk is liquidity: runway is under eight weeks, so any revenue slip or timing delay on collections could force urgent financing or cost decisions.'
  } else if (hints?.ar60Pct !== undefined && hints.ar60Pct > 25) {
    risk =
      'The largest risk is working capital: elevated AR over 60 days can starve cash even when P&L looks acceptable — tighten collections before growth spend.'
  } else if (hints?.marginVsTarget !== undefined && hints.marginVsTarget < -5) {
    risk =
      'The largest risk is margin leakage: performance well below gross-margin target erodes cash generation faster than top-line growth can offset.'
  }
  return `At current burn rate, approximately ${w} weeks of runway on a cash-only basis. ${risk}`
}
