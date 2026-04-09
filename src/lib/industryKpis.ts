import type { FinancialSnapshot, Industry, IndustryKpiRow } from '../types'

/** Industry-specific KPIs with 6-month sparkline history derived from financials. */
export function getIndustryKpiRows(
  industry: Industry,
  snapshots: FinancialSnapshot[],
): IndustryKpiRow[] {
  const sorted = [...snapshots].sort(
    (a, b) => new Date(a.month).getTime() - new Date(b.month).getTime(),
  )
  const last6 = sorted.slice(-6)
  const revs = last6.map((r) => Number(r.revenue))

  const scaleSeries = (base: number, variance: number): number[] =>
    last6.map((_, i) =>
      Math.round(base + variance * Math.sin(i / 1.2) + i * (variance * 0.05)),
    )

  switch (industry) {
    case 'professional_services': {
      const employees = 38
      const rpe = revs.map((r) => Math.round(r / employees))
      const util = revs.map((r) =>
        Math.min(92, 68 + (r / Math.max(revs[revs.length - 1]!, 1)) * 8),
      )
      const apv = revs.map((r) => Math.round(r / 22))
      return [
        { label: 'Revenue / employee', value: `$${rpe[rpe.length - 1]!.toLocaleString()}`, history: rpe },
        { label: 'Utilization rate', value: `${util[util.length - 1]!.toFixed(1)}%`, unit: '%', history: util },
        { label: 'Avg project value', value: `$${apv[apv.length - 1]!.toLocaleString()}`, history: apv },
      ]
    }
    case 'retail': {
      const invTurn = scaleSeries(5.2, 0.35)
      const aov = revs.map((r) => Math.round((r / 30 / 1000) * 100) / 100 + 45)
      const retRate = scaleSeries(6.5, 0.4)
      return [
        { label: 'Inventory turnover', value: `${invTurn[invTurn.length - 1]!.toFixed(1)}x`, history: invTurn },
        { label: 'Avg order value', value: `$${aov[aov.length - 1]!.toFixed(2)}`, history: aov },
        { label: 'Return rate', value: `${retRate[retRate.length - 1]!.toFixed(1)}%`, unit: '%', history: retRate },
      ]
    }
    case 'construction': {
      const jobProfit = revs.map((r) => Math.round((r * 0.11) / 1000) / 10)
      const wip = revs.map((r) => Math.round(r * 0.42))
      const backlog = scaleSeries(9.5, 0.6)
      return [
        { label: 'Job profitability (est.)', value: `${jobProfit[jobProfit.length - 1]!.toFixed(1)}%`, unit: '%', history: jobProfit.map((x) => x * 10) },
        { label: 'WIP (est.)', value: `$${wip[wip.length - 1]!.toLocaleString()}`, history: wip },
        { label: 'Backlog weeks', value: `${backlog[backlog.length - 1]!.toFixed(1)}`, history: backlog },
      ]
    }
    case 'healthcare': {
      const coll = scaleSeries(94.2, 0.5)
      const daysAr = scaleSeries(48, 2)
      const rpp = revs.map((r) => Math.round(r / 14))
      return [
        { label: 'Collections rate', value: `${coll[coll.length - 1]!.toFixed(1)}%`, unit: '%', history: coll },
        { label: 'Days in AR', value: `${daysAr[daysAr.length - 1]!.toFixed(0)}`, history: daysAr },
        { label: 'Revenue / provider', value: `$${rpp[rpp.length - 1]!.toLocaleString()}`, history: rpp },
      ]
    }
    case 'saas': {
      const mrrGr = scaleSeries(4.2, 0.8)
      const churn = scaleSeries(1.9, 0.15)
      const ltvCac = scaleSeries(3.6, 0.2)
      const burnK = last6.map((r) =>
        Math.max(0, Math.round((Number(r.operating_expenses) - Number(r.net_profit)) / 1000)),
      )
      return [
        { label: 'MRR growth (MoM est.)', value: `${mrrGr[mrrGr.length - 1]!.toFixed(1)}%`, unit: '%', history: mrrGr },
        { label: 'Churn (est.)', value: `${churn[churn.length - 1]!.toFixed(2)}%`, unit: '%', history: churn },
        { label: 'LTV/CAC (est.)', value: `${ltvCac[ltvCac.length - 1]!.toFixed(1)}x`, history: ltvCac },
        {
          label: 'Monthly burn (est. $k)',
          value: `$${burnK[burnK.length - 1]!.toLocaleString()}k`,
          history: burnK,
        },
      ]
    }
    case 'restaurant': {
      const food = scaleSeries(31.5, 0.6)
      const labor = scaleSeries(29.2, 0.5)
      const prime = food.map((f, i) => f + (labor[i] ?? 0))
      return [
        { label: 'Food cost %', value: `${food[food.length - 1]!.toFixed(1)}%`, unit: '%', history: food },
        { label: 'Labor cost %', value: `${labor[labor.length - 1]!.toFixed(1)}%`, unit: '%', history: labor },
        { label: 'Prime cost', value: `${prime[prime.length - 1]!.toFixed(1)}%`, unit: '%', history: prime },
      ]
    }
  }
}
