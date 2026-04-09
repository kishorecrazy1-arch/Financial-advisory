import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ClientAlertsTab } from '../components/client/ClientAlertsTab'
import { ClientCashFlowTab } from '../components/client/ClientCashFlowTab'
import { ClientInsightsTab } from '../components/client/ClientInsightsTab'
import { ClientKpisTab } from '../components/client/ClientKpisTab'
import { ClientMeetingPrepTab } from '../components/client/ClientMeetingPrepTab'
import { ClientOverviewTab } from '../components/client/ClientOverviewTab'
import { IndustryBadge } from '../components/IndustryBadge'
import { Layout } from '../components/Layout'
import { evaluateAndInsertAlerts } from '../lib/alerts'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { AiInsight, Alert, Client, FinancialSnapshot, KpiSnapshot } from '../types'

type TabId =
  | 'overview'
  | 'cashflow'
  | 'kpis'
  | 'insights'
  | 'alerts'
  | 'meeting'

const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'cashflow', label: 'Cash flow' },
  { id: 'kpis', label: 'KPIs' },
  { id: 'insights', label: 'Insights' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'meeting', label: 'Meeting prep' },
]

export default function ClientDashboard() {
  const { id } = useParams<{ id: string }>()
  const [tab, setTab] = useState<TabId>('overview')
  const [client, setClient] = useState<Client | null>(null)
  const [financials, setFinancials] = useState<FinancialSnapshot[]>([])
  const [kpis, setKpis] = useState<KpiSnapshot[]>([])
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [insights, setInsights] = useState<AiInsight[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const financialsAsc = useMemo(
    () =>
      [...financials].sort(
        (a, b) => new Date(a.month).getTime() - new Date(b.month).getTime(),
      ),
    [financials],
  )

  const kpisAsc = useMemo(
    () =>
      [...kpis].sort(
        (a, b) =>
          new Date(a.snapshot_date).getTime() - new Date(b.snapshot_date).getTime(),
      ),
    [kpis],
  )

  const latestKpi = kpisAsc[kpisAsc.length - 1] ?? null
  const latestFin = financialsAsc[financialsAsc.length - 1] ?? null
  const prevFin = financialsAsc[financialsAsc.length - 2] ?? null

  const weeklyBrief = useMemo(() => {
    const w = insights
      .filter((i) => i.insight_type === 'weekly_brief')
      .sort(
        (a, b) =>
          new Date(b.generated_at).getTime() - new Date(a.generated_at).getTime(),
      )
    return w[0] ?? null
  }, [insights])

  const urgentCount = useMemo(
    () => alerts.filter((a) => a.severity === 'urgent' && !a.is_read).length,
    [alerts],
  )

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
      const c = cRow as Client

      const [fRes, kRes, aRes, iRes] = await Promise.all([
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
        supabase.from('alerts').select('*').eq('client_id', id),
        supabase
          .from('ai_insights')
          .select('*')
          .eq('client_id', id)
          .order('generated_at', { ascending: false }),
      ])
      if (fRes.error) throw fRes.error
      if (kRes.error) throw kRes.error
      if (aRes.error) throw aRes.error
      if (iRes.error) throw iRes.error

      const finAsc = ((fRes.data ?? []) as FinancialSnapshot[]).sort(
        (a, b) => new Date(a.month).getTime() - new Date(b.month).getTime(),
      )
      const kAsc = ((kRes.data ?? []) as KpiSnapshot[]).sort(
        (a, b) =>
          new Date(a.snapshot_date).getTime() -
          new Date(b.snapshot_date).getTime(),
      )
      const lk = kAsc[kAsc.length - 1] ?? null
      const lf = finAsc[finAsc.length - 1] ?? null
      const pf = finAsc[finAsc.length - 2] ?? null

      await evaluateAndInsertAlerts(supabase, c, lk, lf, pf)

      const { data: alertsFresh, error: a2e } = await supabase
        .from('alerts')
        .select('*')
        .eq('client_id', id)
        .order('created_at', { ascending: false })
      if (a2e) throw a2e

      setClient(c)
      setFinancials(finAsc)
      setKpis(kAsc)
      setAlerts((alertsFresh ?? []) as Alert[])
      setInsights((iRes.data ?? []) as AiInsight[])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load client')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) {
      setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.')
      setLoading(false)
      return
    }
    void load()
  }, [load])

  const refreshAlerts = useCallback(async () => {
    if (!id || !supabase) return
    const { data, error: e } = await supabase
      .from('alerts')
      .select('*')
      .eq('client_id', id)
      .order('created_at', { ascending: false })
    if (!e && data) setAlerts(data as Alert[])
  }, [id])

  const refreshInsights = useCallback(async () => {
    if (!id || !supabase) return
    const { data, error: e } = await supabase
      .from('ai_insights')
      .select('*')
      .eq('client_id', id)
      .order('generated_at', { ascending: false })
    if (!e && data) setInsights(data as AiInsight[])
  }, [id])

  if (loading) {
    return (
      <Layout>
        <div className="state-block">Loading client dashboard…</div>
      </Layout>
    )
  }

  if (error || !client || !supabase) {
    return (
      <Layout>
        <div className="state-block state-block--error">
          {error ?? 'Client not found.'}
        </div>
        <Link to="/" className="btn btn--ghost">
          ← Back to portfolio
        </Link>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="dash-head">
        <div>
          <Link to="/" className="back-link">
            ← Portfolio
          </Link>
          <h1 className="page-title">{client.name}</h1>
          <div className="dash-meta">
            <IndustryBadge industry={client.industry} />
            {urgentCount > 0 ? (
              <span className="alert-pill alert-pill--urgent alert-pill--pulse">
                {urgentCount} urgent
              </span>
            ) : null}
          </div>
        </div>
        <div className="dash-head__actions">
          <Link className="btn btn--secondary" to={`/client/${client.id}/report`}>
            Monthly report
          </Link>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Client dashboard sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`tab-btn ${tab === t.id ? 'tab-btn--active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="tab-panels">
        {tab === 'overview' ? (
          <ClientOverviewTab
            client={client}
            financialsAsc={financialsAsc}
            kpisAsc={kpisAsc}
            weeklyBrief={weeklyBrief}
          />
        ) : null}
        {tab === 'cashflow' ? (
          <ClientCashFlowTab
            client={client}
            financialsAsc={financialsAsc}
            latestKpi={latestKpi}
          />
        ) : null}
        {tab === 'kpis' ? (
          <ClientKpisTab
            client={client}
            financialsAsc={financialsAsc}
            latestKpi={latestKpi}
          />
        ) : null}
        {tab === 'insights' ? (
          <ClientInsightsTab
            supabase={supabase}
            client={client}
            financialsAsc={financialsAsc}
            kpisAsc={kpisAsc}
            alerts={alerts}
            insights={insights}
            onRefreshInsights={refreshInsights}
          />
        ) : null}
        {tab === 'alerts' ? (
          <ClientAlertsTab
            supabase={supabase}
            client={client}
            alerts={alerts}
            latestKpi={latestKpi}
            latestFin={latestFin}
            prevFin={prevFin}
            onRefreshAlerts={refreshAlerts}
          />
        ) : null}
        {tab === 'meeting' ? (
          <ClientMeetingPrepTab
            supabase={supabase}
            client={client}
            financialsAsc={financialsAsc}
            kpisAsc={kpisAsc}
            alerts={alerts}
            insights={insights}
            onRefreshInsights={refreshInsights}
          />
        ) : null}
      </div>
    </Layout>
  )
}
