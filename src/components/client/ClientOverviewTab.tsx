import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { KpiCard } from '../KpiCard'
import type { AiInsight, Client, FinancialSnapshot, KpiSnapshot } from '../../types'
import { formatCurrency, formatPct, statusTriple } from '../../lib/format'

const chartTheme = {
  grid: 'rgba(255,255,255,0.06)',
  tick: '#8b8fa3',
  tooltipBg: '#1A1A2E',
}

export function ClientOverviewTab({
  client,
  financialsAsc,
  kpisAsc,
  weeklyBrief,
}: {
  client: Client
  financialsAsc: FinancialSnapshot[]
  kpisAsc: KpiSnapshot[]
  weeklyBrief: AiInsight | null
}) {
  const last = kpisAsc[kpisAsc.length - 1]
  const prev = kpisAsc[kpisAsc.length - 2]

  const gm = last ? Number(last.gross_margin) : 0
  const gmPrev = prev ? Number(prev.gross_margin) : gm
  const nm = last ? Number(last.net_margin) : 0
  const nmPrev = prev ? Number(prev.net_margin) : nm
  const runway = last ? Number(last.cash_runway_weeks) : 0
  const runwayPrev = prev ? Number(prev.cash_runway_weeks) : runway
  const revG = last ? Number(last.revenue_growth_mom) : 0
  const revGPrev = prev ? Number(prev.revenue_growth_mom) : revG
  const ar60 = last ? Number(last.ar_aging_60_plus_pct) : 0
  const ar60Prev = prev ? Number(prev.ar_aging_60_plus_pct) : ar60
  const expR = last ? Number(last.expense_ratio) : 0
  const expRPrev = prev ? Number(prev.expense_ratio) : expR

  const target = Number(client.gross_margin_target)
  const gmStatus = statusTriple(gm, target, target - 3, true)
  const nmStatus = statusTriple(nm, 12, 6, true)
  const runwayStatus = statusTriple(runway, 12, 6, true)
  const revStatus = statusTriple(revG, 2, 0, true)
  const arStatus = statusTriple(ar60, 15, 25, false)
  const expStatus = statusTriple(expR, 55, 65, false)

  const trendStr = (cur: number, p: number, mode: 'pp' | 'pct' | 'wk' = 'pp') => {
    const d = cur - p
    const sign = d >= 0 ? '+' : ''
    if (mode === 'wk') return `${sign}${d.toFixed(1)} wk vs last month`
    if (mode === 'pct') return `${sign}${d.toFixed(1)}% vs last month`
    return `${sign}${d.toFixed(1)} pp vs last month`
  }

  const lineData = financialsAsc.slice(-12).map((r) => ({
    m: new Date(r.month).toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
    revenue: Number(r.revenue),
    opex: Number(r.operating_expenses),
  }))

  const barData = financialsAsc.slice(-12).map((r) => ({
    m: new Date(r.month).toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
    gp: Number(r.gross_profit),
  }))

  return (
    <div className="tab-panel tab-panel--enter">
      <div className="kpi-grid">
        <KpiCard
          title="Gross margin"
          value={last ? formatPct(gm) : '—'}
          sub={`Target ${formatPct(target)}`}
          trend={prev ? trendStr(gm, gmPrev, 'pp') : undefined}
          status={gmStatus}
        />
        <KpiCard
          title="Net margin"
          value={last ? formatPct(nm) : '—'}
          trend={prev ? trendStr(nm, nmPrev, 'pp') : undefined}
          status={nmStatus}
        />
        <KpiCard
          title="Cash runway"
          value={last ? `${runway.toFixed(1)} wk` : '—'}
          trend={
            prev
              ? `${(runway - runwayPrev).toFixed(1)} wk vs last mo`
              : undefined
          }
          status={runwayStatus}
        />
        <KpiCard
          title="Revenue growth MoM"
          value={last ? formatPct(revG) : '—'}
          trend={prev ? trendStr(revG, revGPrev, 'pct') : undefined}
          status={revStatus}
        />
        <KpiCard
          title="AR over 60 days"
          value={last ? formatPct(ar60) : '—'}
          trend={prev ? trendStr(ar60, ar60Prev, 'pp') : undefined}
          status={arStatus}
        />
        <KpiCard
          title="Expense ratio"
          value={last ? formatPct(expR) : '—'}
          trend={prev ? trendStr(expR, expRPrev, 'pp') : undefined}
          status={expStatus}
        />
      </div>

      <div className="panel-grid-2">
        <div className="glass-panel">
          <h3 className="panel-title">Revenue vs. operating expenses</h3>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={lineData}>
                <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
                <XAxis dataKey="m" stroke={chartTheme.tick} tick={{ fontSize: 11 }} />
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
                <Line type="monotone" dataKey="revenue" stroke="#00D4AA" strokeWidth={2} dot={false} name="Revenue" />
                <Line type="monotone" dataKey="opex" stroke="#F59E0B" strokeWidth={2} dot={false} name="OpEx" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="glass-panel">
          <h3 className="panel-title">Gross profit trend</h3>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={barData}>
                <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
                <XAxis dataKey="m" stroke={chartTheme.tick} tick={{ fontSize: 11 }} />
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
                <Bar dataKey="gp" fill="#00D4AA" name="Gross profit" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="glass-panel ai-brief">
        <h3 className="panel-title">AI weekly brief</h3>
        {weeklyBrief ? (
          <p className="ai-brief__text">{weeklyBrief.content}</p>
        ) : (
          <p className="muted">No weekly brief yet — generate one in the Insights tab.</p>
        )}
      </div>
    </div>
  )
}
