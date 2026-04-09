import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { IndustryBadge } from '../components/IndustryBadge'
import { Layout } from '../components/Layout'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { formatCurrency, formatPct, trendArrow } from '../lib/format'
import type { Alert, Client, FinancialSnapshot, Industry, KpiSnapshot, Severity } from '../types'

type SortKey = 'runway' | 'revenue' | 'alerts'

function latestMap<T extends { client_id: string }>(
  rows: T[],
  sortKey: keyof T,
  ascending = false,
): Map<string, T> {
  const m = new Map<string, T>()
  const sorted = [...rows].sort((a, b) => {
    const av = a[sortKey] as string | number
    const bv = b[sortKey] as string | number
    const cmp =
      typeof av === 'number' && typeof bv === 'number'
        ? av - bv
        : String(av).localeCompare(String(bv))
    return ascending ? cmp : -cmp
  })
  for (const r of sorted) {
    if (!m.has(r.client_id)) m.set(r.client_id, r)
  }
  return m
}

export default function AdvisorHome() {
  const [clients, setClients] = useState<Client[]>([])
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [kpis, setKpis] = useState<KpiSnapshot[]>([])
  const [financials, setFinancials] = useState<FinancialSnapshot[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [industryFilter, setIndustryFilter] = useState<Industry | 'all'>('all')
  const [severityFilter, setSeverityFilter] = useState<Severity | 'all' | 'any_alert'>('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortKey>('runway')

  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) {
      setError(
        'Supabase is not configured. Copy .env.example to .env and add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      )
      setLoading(false)
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const [cRes, aRes, kRes, fRes] = await Promise.all([
          supabase.from('clients').select('*').order('name'),
          supabase.from('alerts').select('*'),
          supabase.from('kpi_snapshots').select('*').order('snapshot_date', { ascending: false }),
          supabase.from('financial_snapshots').select('*').order('month', { ascending: false }),
        ])
        if (cRes.error) throw cRes.error
        if (aRes.error) throw aRes.error
        if (kRes.error) throw kRes.error
        if (fRes.error) throw fRes.error
        if (!cancelled) {
          setClients((cRes.data ?? []) as Client[])
          setAlerts((aRes.data ?? []) as Alert[])
          setKpis((kRes.data ?? []) as KpiSnapshot[])
          setFinancials((fRes.data ?? []) as FinancialSnapshot[])
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load data')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const latestKpiByClient = useMemo(
    () => latestMap(kpis, 'snapshot_date', false),
    [kpis],
  )

  const lastTwoFinByClient = useMemo(() => {
    const m = new Map<string, FinancialSnapshot[]>()
    const sorted = [...financials].sort(
      (a, b) => new Date(b.month).getTime() - new Date(a.month).getTime(),
    )
    for (const r of sorted) {
      const arr = m.get(r.client_id) ?? []
      if (arr.length < 2) {
        arr.push(r)
        m.set(r.client_id, arr)
      }
    }
    return m
  }, [financials])

  const alertCounts = useMemo(() => {
    const m = new Map<string, { urgent: number; warning: number; total: number }>()
    for (const a of alerts) {
      const cur = m.get(a.client_id) ?? { urgent: 0, warning: 0, total: 0 }
      cur.total += 1
      if (a.severity === 'urgent') cur.urgent += 1
      if (a.severity === 'warning') cur.warning += 1
      m.set(a.client_id, cur)
    }
    return m
  }, [alerts])

  const portfolio = useMemo(() => {
    const urgentClients = new Set(
      alerts.filter((a) => a.severity === 'urgent').map((a) => a.client_id),
    )
    let runwaySum = 0
    let runwayN = 0
    for (const c of clients) {
      const k = latestKpiByClient.get(c.id)
      if (k) {
        runwaySum += Number(k.cash_runway_weeks)
        runwayN += 1
      }
    }
    const mrr = clients.reduce((s, c) => s + Number(c.monthly_revenue), 0)
    return {
      totalClients: clients.length,
      urgentClientCount: urgentClients.size,
      mrr,
      avgRunway: runwayN ? runwaySum / runwayN : 0,
    }
  }, [alerts, clients, latestKpiByClient])

  const filteredClients = useMemo(() => {
    let list = [...clients]
    if (industryFilter !== 'all') {
      list = list.filter((c) => c.industry === industryFilter)
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter((c) => c.name.toLowerCase().includes(q))
    }
    if (severityFilter === 'urgent') {
      list = list.filter((c) => (alertCounts.get(c.id)?.urgent ?? 0) > 0)
    } else if (severityFilter === 'warning') {
      list = list.filter((c) => (alertCounts.get(c.id)?.warning ?? 0) > 0)
    } else if (severityFilter === 'any_alert') {
      list = list.filter((c) => (alertCounts.get(c.id)?.total ?? 0) > 0)
    }
    list.sort((a, b) => {
      if (sort === 'revenue') {
        return Number(b.monthly_revenue) - Number(a.monthly_revenue)
      }
      if (sort === 'alerts') {
        return (
          (alertCounts.get(b.id)?.total ?? 0) - (alertCounts.get(a.id)?.total ?? 0)
        )
      }
      const ka = latestKpiByClient.get(a.id)
      const kb = latestKpiByClient.get(b.id)
      const ra = ka ? Number(ka.cash_runway_weeks) : 9999
      const rb = kb ? Number(kb.cash_runway_weeks) : 9999
      return ra - rb
    })
    return list
  }, [
    alertCounts,
    clients,
    industryFilter,
    latestKpiByClient,
    search,
    severityFilter,
    sort,
  ])

  if (loading) {
    return (
      <Layout>
        <div className="state-block">Loading advisory portfolio…</div>
      </Layout>
    )
  }

  if (error) {
    return (
      <Layout>
        <div className="state-block state-block--error">{error}</div>
      </Layout>
    )
  }

  return (
    <Layout>
      <section className="page-head">
        <h1 className="page-title">Advisor home</h1>
        <p className="page-lead">
          Your client book at a glance — KPIs, runway, and alerts in one place.
        </p>
      </section>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-label">Total clients</div>
          <div className="stat-value">{portfolio.totalClients}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Clients with urgent alerts</div>
          <div className="stat-value stat-value--accent">{portfolio.urgentClientCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Advisory MRR (book)</div>
          <div className="stat-value">{formatCurrency(portfolio.mrr)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg cash runway</div>
          <div className="stat-value">
            {portfolio.avgRunway > 0 ? `${portfolio.avgRunway.toFixed(1)} wk` : '—'}
          </div>
        </div>
      </div>

      <div className="toolbar">
        <input
          type="search"
          className="input"
          placeholder="Search clients…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search clients"
        />
        <select
          className="select"
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value as Industry | 'all')}
          aria-label="Filter by industry"
        >
          <option value="all">All industries</option>
          <option value="professional_services">Professional services</option>
          <option value="retail">Retail</option>
          <option value="construction">Construction</option>
          <option value="healthcare">Healthcare</option>
          <option value="saas">SaaS</option>
          <option value="restaurant">Restaurant</option>
        </select>
        <select
          className="select"
          value={severityFilter}
          onChange={(e) =>
            setSeverityFilter(e.target.value as Severity | 'all' | 'any_alert')
          }
          aria-label="Filter by alert severity"
        >
          <option value="all">All clients</option>
          <option value="any_alert">Has any alert</option>
          <option value="urgent">Has urgent alert</option>
          <option value="warning">Has warning</option>
        </select>
        <select
          className="select"
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          aria-label="Sort clients"
        >
          <option value="runway">Sort: Cash runway (urgent first)</option>
          <option value="revenue">Sort: Revenue</option>
          <option value="alerts">Sort: Alert count</option>
        </select>
      </div>

      <div className="client-grid">
        {filteredClients.map((c) => {
          const k = latestKpiByClient.get(c.id)
          const fins = lastTwoFinByClient.get(c.id) ?? []
          const mom =
            fins.length >= 2
              ? ((Number(fins[0]!.revenue) - Number(fins[1]!.revenue)) /
                  Math.max(Number(fins[1]!.revenue), 1)) *
                100
              : 0
          const tr = trendArrow(mom)
          const ac = alertCounts.get(c.id) ?? { urgent: 0, warning: 0, total: 0 }
          return (
            <article key={c.id} className="client-card">
              <div className="client-card__head">
                <div>
                  <h2 className="client-card__name">{c.name}</h2>
                  <IndustryBadge industry={c.industry} />
                </div>
                {ac.total > 0 ? (
                  <span
                    className={`alert-pill ${ac.urgent > 0 ? 'alert-pill--urgent' : 'alert-pill--warn'}`}
                  >
                    {ac.urgent > 0 ? `${ac.urgent} urgent` : `${ac.warning} warn`}
                    {ac.total > ac.urgent + ac.warning ? ` · ${ac.total} total` : ''}
                  </span>
                ) : null}
              </div>
              <div className="client-card__metrics">
                <div>
                  <span className="muted">Gross margin</span>
                  <strong>{k ? formatPct(Number(k.gross_margin)) : '—'}</strong>
                </div>
                <div>
                  <span className="muted">Runway</span>
                  <strong>
                    {k ? `${Number(k.cash_runway_weeks).toFixed(1)} wk` : '—'}
                  </strong>
                </div>
                <div>
                  <span className="muted">Rev. trend</span>
                  <strong className={`trend trend--${tr}`}>
                    {tr === 'up' ? '↑' : tr === 'down' ? '↓' : '→'}{' '}
                    {fins.length >= 2 ? formatPct(mom, 1) : '—'}
                  </strong>
                </div>
              </div>
              <div className="client-card__actions">
                <Link className="btn btn--primary" to={`/client/${c.id}`}>
                  View Dashboard
                </Link>
              </div>
            </article>
          )
        })}
      </div>
    </Layout>
  )
}
