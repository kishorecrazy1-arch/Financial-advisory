import { benchmarkBlurb } from '../../lib/benchmarks'
import { getIndustryKpiRows } from '../../lib/industryKpis'
import type { Client, FinancialSnapshot, KpiSnapshot } from '../../types'
import { Sparkline } from '../Sparkline'
import { formatPct } from '../../lib/format'

export function ClientKpisTab({
  client,
  financialsAsc,
  latestKpi,
}: {
  client: Client
  financialsAsc: FinancialSnapshot[]
  latestKpi: KpiSnapshot | null
}) {
  const rows = getIndustryKpiRows(client.industry, financialsAsc)
  const gm = latestKpi ? Number(latestKpi.gross_margin) : 0

  return (
    <div className="tab-panel tab-panel--enter">
      <div className="glass-panel">
        <h3 className="panel-title">Industry KPI panel</h3>
        <p className="muted small">
          Metrics are modeled from financial history for demo purposes; wire your GL rules next.
        </p>
        <div className="industry-kpi-grid">
          {rows.map((row) => (
            <div key={row.label} className="industry-kpi-card">
              <div className="industry-kpi-card__head">
                <span className="industry-kpi-card__label">{row.label}</span>
                <span className="industry-kpi-card__value">{row.value}</span>
              </div>
              <Sparkline values={row.history} />
            </div>
          ))}
        </div>
      </div>

      <div className="glass-panel">
        <h3 className="panel-title">Benchmark comparison</h3>
        <p className="benchmark-line">{benchmarkBlurb(client.industry, gm)}</p>
        {latestKpi ? (
          <ul className="benchmark-list">
            <li>Net margin: {formatPct(Number(latestKpi.net_margin))}</li>
            <li>Expense ratio: {formatPct(Number(latestKpi.expense_ratio))}</li>
            <li>Cash runway: {Number(latestKpi.cash_runway_weeks).toFixed(1)} weeks</li>
          </ul>
        ) : null}
      </div>
    </div>
  )
}
