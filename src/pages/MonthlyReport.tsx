import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Layout } from '../components/Layout'
import { benchmarkBlurb } from '../lib/benchmarks'
import { formatCurrency, formatPct } from '../lib/format'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { AiInsight, Client, FinancialSnapshot, KpiSnapshot } from '../types'

export default function MonthlyReport() {
  const { id } = useParams<{ id: string }>()
  const [client, setClient] = useState<Client | null>(null)
  const [financials, setFinancials] = useState<FinancialSnapshot[]>([])
  const [kpis, setKpis] = useState<KpiSnapshot[]>([])
  const [insights, setInsights] = useState<AiInsight[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!id || !supabase) return
    setLoading(true)
    setError(null)
    try {
      const { data: cRow, error: cErr } = await supabase
        .from('clients')
        .select('*')
        .eq('id', id)
        .single()
      if (cErr) throw cErr

      const [fRes, kRes, iRes] = await Promise.all([
        supabase
          .from('financial_snapshots')
          .select('*')
          .eq('client_id', id)
          .order('month', { ascending: true }),
        supabase
          .from('kpi_snapshots')
          .select('*')
          .eq('client_id', id)
          .order('snapshot_date', { ascending: true }),
        supabase
          .from('ai_insights')
          .select('*')
          .eq('client_id', id)
          .order('generated_at', { ascending: false }),
      ])
      if (fRes.error) throw fRes.error
      if (kRes.error) throw kRes.error
      if (iRes.error) throw iRes.error

      setClient(cRow as Client)
      setFinancials((fRes.data ?? []) as FinancialSnapshot[])
      setKpis((kRes.data ?? []) as KpiSnapshot[])
      setInsights((iRes.data ?? []) as AiInsight[])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load report')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    void load()
  }, [load])

  const finAsc = useMemo(
    () =>
      [...financials].sort(
        (a, b) => new Date(a.month).getTime() - new Date(b.month).getTime(),
      ),
    [financials],
  )

  const kAsc = useMemo(
    () =>
      [...kpis].sort(
        (a, b) =>
          new Date(a.snapshot_date).getTime() -
          new Date(b.snapshot_date).getTime(),
      ),
    [kpis],
  )

  const last = finAsc[finAsc.length - 1]
  const prev = finAsc[finAsc.length - 2]
  const latestKpi = kAsc[kAsc.length - 1]

  const monthlyInsight = useMemo(() => {
    return insights.find((i) => i.insight_type === 'monthly_report') ?? null
  }, [insights])

  const recommendations = monthlyInsight?.content ?? 'Generate a monthly report from the Insights tab to populate this section.'

  if (loading) {
    return (
      <Layout>
        <div className="state-block">Loading report…</div>
      </Layout>
    )
  }

  if (error || !client) {
    return (
      <Layout>
        <div className="state-block state-block--error">{error ?? 'Not found'}</div>
        <Link to="/">Home</Link>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="report-toolbar no-print">
        <Link to={`/client/${client.id}`} className="btn btn--ghost">
          ← Dashboard
        </Link>
        <button type="button" className="btn btn--primary" onClick={() => window.print()}>
          Print
        </button>
      </div>

      <article className="print-report">
        <header className="print-report__header">
          <h1>Monthly advisory report</h1>
          <p className="print-report__sub">
            {client.name} · {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </p>
        </header>

        <section className="print-section">
          <h2>Executive summary</h2>
          <p>
            {last
              ? `Latest month revenue ${formatCurrency(Number(last.revenue))}, net profit ${formatCurrency(Number(last.net_profit))}, ending cash ${formatCurrency(Number(last.cash_balance))}.`
              : 'Financial data not available.'}
            {latestKpi
              ? ` Gross margin ${formatPct(Number(latestKpi.gross_margin))} with ${Number(latestKpi.cash_runway_weeks).toFixed(1)} weeks of runway.`
              : ''}
          </p>
        </section>

        <section className="print-section">
          <h2>Financial performance</h2>
          {last && prev ? (
            <ul>
              <li>
                Revenue MoM change:{' '}
                {(
                  ((Number(last.revenue) - Number(prev.revenue)) /
                    Math.max(Number(prev.revenue), 1)) *
                  100
                ).toFixed(1)}
                %
              </li>
              <li>Gross profit: {formatCurrency(Number(last.gross_profit))}</li>
              <li>Operating expenses: {formatCurrency(Number(last.operating_expenses))}</li>
              <li>Accounts receivable: {formatCurrency(Number(last.accounts_receivable))}</li>
              <li>AR over 60 days: {formatCurrency(Number(last.ar_over_60_days))}</li>
            </ul>
          ) : (
            <p className="muted">Insufficient history.</p>
          )}
        </section>

        <section className="print-section">
          <h2>Cash flow outlook</h2>
          <p>
            {latestKpi
              ? `Cash runway indicator: ${Number(latestKpi.cash_runway_weeks).toFixed(1)} weeks. Expense ratio ${formatPct(Number(latestKpi.expense_ratio))}.`
              : 'KPI data not loaded.'}
          </p>
        </section>

        <section className="print-section">
          <h2>KPI dashboard</h2>
          {latestKpi ? (
            <ul>
              <li>Gross margin: {formatPct(Number(latestKpi.gross_margin))}</li>
              <li>Net margin: {formatPct(Number(latestKpi.net_margin))}</li>
              <li>Revenue growth (MoM): {formatPct(Number(latestKpi.revenue_growth_mom))}</li>
              <li>AR 60+ %: {formatPct(Number(latestKpi.ar_aging_60_plus_pct))}</li>
            </ul>
          ) : null}
          <p>{benchmarkBlurb(client.industry, latestKpi ? Number(latestKpi.gross_margin) : 0)}</p>
        </section>

        <section className="print-section">
          <h2>Recommendations</h2>
          <div className="print-prose">{recommendations}</div>
        </section>

        <section className="print-section">
          <h2>Next steps</h2>
          <ol>
            <li>Review 13-week cash forecast with leadership.</li>
            <li>Align on AR collections cadence and margin guardrails.</li>
            <li>Schedule follow-up with updated KPI pack.</li>
          </ol>
        </section>
      </article>
    </Layout>
  )
}
