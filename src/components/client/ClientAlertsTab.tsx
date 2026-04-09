import { useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { evaluateAndInsertAlerts } from '../../lib/alerts'
import type { Alert, Client, FinancialSnapshot, KpiSnapshot } from '../../types'

function severityClass(s: Alert['severity']): string {
  if (s === 'urgent') return 'sev sev--urgent'
  if (s === 'warning') return 'sev sev--warn'
  return 'sev sev--info'
}

export function ClientAlertsTab({
  supabase,
  client,
  alerts,
  latestKpi,
  latestFin,
  prevFin,
  onRefreshAlerts,
}: {
  supabase: SupabaseClient
  client: Client
  alerts: Alert[]
  latestKpi: KpiSnapshot | null
  latestFin: FinancialSnapshot | null
  prevFin: FinancialSnapshot | null
  onRefreshAlerts: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const sorted = [...alerts].sort((a, b) => {
    const order = { urgent: 0, warning: 1, info: 2 }
    const so = order[a.severity] - order[b.severity]
    if (so !== 0) return so
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })

  async function markRead(id: string) {
    const { error } = await supabase.from('alerts').update({ is_read: true }).eq('id', id)
    if (error) setErr(error.message)
    else await onRefreshAlerts()
  }

  async function runCheck() {
    setBusy(true)
    setErr(null)
    try {
      await evaluateAndInsertAlerts(supabase, client, latestKpi, latestFin, prevFin)
      await onRefreshAlerts()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Alert check failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="tab-panel tab-panel--enter">
      <div className="glass-panel alerts-toolbar">
        <button
          type="button"
          className="btn btn--secondary"
          disabled={busy}
          onClick={() => void runCheck()}
        >
          {busy ? 'Running…' : 'Run alert check'}
        </button>
        {err ? <p className="error-text">{err}</p> : null}
      </div>

      <div className="alerts-list">
        {sorted.length === 0 ? (
          <p className="muted">No alerts for this client.</p>
        ) : (
          sorted.map((a) => (
            <article key={a.id} className="alert-row">
              <div className="alert-row__top">
                <span className={severityClass(a.severity)}>{a.severity}</span>
                <span className="alert-type">{a.alert_type.replace(/_/g, ' ')}</span>
                <time className="muted small" dateTime={a.created_at}>
                  {new Date(a.created_at).toLocaleString()}
                </time>
              </div>
              <p className="alert-row__msg">{a.message}</p>
              {!a.is_read ? (
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => void markRead(a.id)}
                >
                  Mark as read
                </button>
              ) : (
                <span className="muted small">Read</span>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  )
}
