import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { CashFlowWeekRow, Client, FinancialSnapshot, KpiSnapshot } from '../../types'
import {
  buildThirteenWeekForecast,
  buildTwelveMonthScenarios,
  cashRunwayCommentary,
} from '../../lib/cashflow'
import { formatCurrency } from '../../lib/format'

const chartTheme = {
  grid: 'rgba(255,255,255,0.06)',
  tick: '#8b8fa3',
  tooltipBg: '#1A1A2E',
}

function signalClass(s: CashFlowWeekRow['signal']): string {
  if (s === 'green') return 'cf-signal cf-signal--green'
  if (s === 'yellow') return 'cf-signal cf-signal--yellow'
  return 'cf-signal cf-signal--red'
}

export function ClientCashFlowTab({
  client,
  financialsAsc,
  latestKpi,
}: {
  client: Client
  financialsAsc: FinancialSnapshot[]
  latestKpi: KpiSnapshot | null
}) {
  const cash = Number(client.cash_balance)
  const weeks = buildThirteenWeekForecast(cash, financialsAsc)
  const scenarios = buildTwelveMonthScenarios(financialsAsc)
  const lastFin = financialsAsc[financialsAsc.length - 1]
  const avgOpex =
    financialsAsc.slice(-6).reduce((s, r) => s + Number(r.operating_expenses), 0) /
    Math.max(financialsAsc.slice(-6).length, 1)
  const weeklyOut = avgOpex / 4.33
  const runwayW = latestKpi ? Number(latestKpi.cash_runway_weeks) : 0
  const ar60 = latestKpi ? Number(latestKpi.ar_aging_60_plus_pct) : undefined
  const marginGap = latestKpi
    ? Number(latestKpi.gross_margin) - Number(client.gross_margin_target)
    : undefined
  const commentary = cashRunwayCommentary(runwayW, weeklyOut, {
    ar60Pct: ar60,
    marginVsTarget: marginGap,
  })

  return (
    <div className="tab-panel tab-panel--enter">
      <div className="glass-panel">
        <h3 className="panel-title">13-week cash flow forecast</h3>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Week</th>
                <th>Opening balance</th>
                <th>Expected inflows</th>
                <th>Expected outflows</th>
                <th>Closing balance</th>
                <th>Runway (wk)</th>
                <th>Runway signal</th>
              </tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.week}>
                  <td>{w.week}</td>
                  <td>{formatCurrency(w.opening)}</td>
                  <td>{formatCurrency(w.inflows)}</td>
                  <td>{formatCurrency(w.outflows)}</td>
                  <td>{formatCurrency(w.closing)}</td>
                  <td>{w.runwayWeeks > 200 ? '∞' : w.runwayWeeks.toFixed(1)}</td>
                  <td>
                    <span className={signalClass(w.signal)}>
                      {w.signal === 'green' ? '>8 wk' : w.signal === 'yellow' ? '4–8 wk' : '<4 wk'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="glass-panel">
        <h3 className="panel-title">12-month cash scenarios</h3>
        <p className="muted small">
          Base: trend extrapolation. Optimistic: +15% revenue, expenses flat. Conservative: −10%
          revenue, +5% expenses.
        </p>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={scenarios}>
              <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
              <XAxis dataKey="month" stroke={chartTheme.tick} tick={{ fontSize: 11 }} />
              <YAxis
                stroke={chartTheme.tick}
                tick={{ fontSize: 11 }}
                tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  background: chartTheme.tooltipBg,
                  border: '1px solid rgba(0,212,170,0.35)',
                  borderRadius: 8,
                }}
                formatter={(v) => formatCurrency(Number(v))}
              />
              <Legend />
              <Line type="monotone" dataKey="base" stroke="#00D4AA" strokeWidth={2} dot={false} name="Base" />
              <Line type="monotone" dataKey="optimistic" stroke="#34D399" strokeWidth={2} dot={false} name="Optimistic" />
              <Line type="monotone" dataKey="conservative" stroke="#F87171" strokeWidth={2} dot={false} name="Conservative" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass-panel cash-summary">
        <h3 className="panel-title">Cash flow summary</h3>
        <p>
          {commentary}{' '}
          {lastFin
            ? `Latest books cash (snapshot): ${formatCurrency(Number(lastFin.cash_balance))}.`
            : ''}
        </p>
      </div>
    </div>
  )
}
