import { useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { generateInsight, insightLabel, mockInsight } from '../../lib/claude'
import type { AiInsight, Alert, Client, FinancialSnapshot, InsightType, KpiSnapshot } from '../../types'

const DROPDOWN_TYPES = [
  'weekly_brief',
  'monthly_report',
  'quarterly_review',
] as const

type GeneratedInsightType = (typeof DROPDOWN_TYPES)[number]

export function ClientInsightsTab({
  supabase,
  client,
  financialsAsc,
  kpisAsc,
  alerts,
  insights,
  onRefreshInsights,
}: {
  supabase: SupabaseClient
  client: Client
  financialsAsc: FinancialSnapshot[]
  kpisAsc: KpiSnapshot[]
  alerts: Alert[]
  insights: AiInsight[]
  onRefreshInsights: () => Promise<void>
}) {
  const [type, setType] = useState<GeneratedInsightType>('weekly_brief')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const list = insights.filter((i) =>
    (DROPDOWN_TYPES as readonly string[]).includes(i.insight_type),
  )

  async function handleGenerate() {
    setBusy(true)
    setErr(null)
    try {
      const hasKey = Boolean(import.meta.env.VITE_ANTHROPIC_API_KEY)
      const text = hasKey
        ? ((await generateInsight(
            type as InsightType,
            client,
            financialsAsc,
            kpisAsc,
            alerts,
          )) as string)
        : mockInsight(type as InsightType, client.name)

      const { error } = await supabase.from('ai_insights').insert({
        client_id: client.id,
        insight_type: type,
        content: text,
      })
      if (error) throw error
      await onRefreshInsights()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to generate insight')
    } finally {
      setBusy(false)
    }
  }

  async function copyText(text: string) {
    await navigator.clipboard.writeText(text)
  }

  return (
    <div className="tab-panel tab-panel--enter">
      <div className="glass-panel insights-toolbar">
        <div className="insights-toolbar__row">
          <label className="muted small" htmlFor="insight-type">
            Insight type
          </label>
          <select
            id="insight-type"
            className="select"
            value={type}
            onChange={(e) => setType(e.target.value as GeneratedInsightType)}
          >
            {DROPDOWN_TYPES.map((t) => (
              <option key={t} value={t}>
                {insightLabel(t)}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn--primary"
            disabled={busy}
            onClick={() => void handleGenerate()}
          >
            {busy ? 'Generating…' : 'Generate Insights'}
          </button>
        </div>
        {!import.meta.env.VITE_ANTHROPIC_API_KEY ? (
          <p className="muted small">
            No <code>VITE_ANTHROPIC_API_KEY</code> — using offline demo copy. Add your key for live Claude
            output.
          </p>
        ) : null}
        {err ? <p className="error-text">{err}</p> : null}
      </div>

      <div className="insights-list">
        {list.length === 0 ? (
          <p className="muted">No insights yet for this client.</p>
        ) : (
          list.map((i) => (
            <article key={i.id} className="insight-card">
              <div className="insight-card__head">
                <span className="insight-badge">{insightLabel(i.insight_type)}</span>
                <time className="muted small" dateTime={i.generated_at}>
                  {new Date(i.generated_at).toLocaleString()}
                </time>
              </div>
              <div className="insight-card__body">{i.content}</div>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => void copyText(i.content)}
              >
                Copy
              </button>
            </article>
          ))
        )}
      </div>
    </div>
  )
}
