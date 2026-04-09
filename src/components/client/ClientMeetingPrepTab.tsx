import { useMemo, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { generateInsight, mockMeetingPrep } from '../../lib/claude'
import type { AiInsight, Alert, Client, FinancialSnapshot, MeetingPrepResult, KpiSnapshot } from '../../types'

function parseStoredPrep(content: string): MeetingPrepResult | null {
  try {
    return JSON.parse(content) as MeetingPrepResult
  } catch {
    return null
  }
}

export function ClientMeetingPrepTab({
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
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [active, setActive] = useState<MeetingPrepResult | null>(null)

  const history = useMemo(
    () =>
      insights
        .filter((i) => i.insight_type === 'meeting_prep')
        .sort((a, b) => new Date(b.generated_at).getTime() - new Date(a.generated_at).getTime()),
    [insights],
  )

  const displayPrep =
    active ?? (history[0] ? parseStoredPrep(history[0].content) : null)

  async function handleGenerate() {
    setBusy(true)
    setErr(null)
    try {
      const hasKey = Boolean(import.meta.env.VITE_ANTHROPIC_API_KEY)
      const result = hasKey
        ? ((await generateInsight(
            'meeting_prep',
            client,
            financialsAsc,
            kpisAsc,
            alerts,
          )) as MeetingPrepResult)
        : mockMeetingPrep(client.name)

      const { error } = await supabase.from('ai_insights').insert({
        client_id: client.id,
        insight_type: 'meeting_prep',
        content: JSON.stringify(result),
      })
      if (error) throw error
      setActive(result)
      await onRefreshInsights()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to generate meeting prep')
    } finally {
      setBusy(false)
    }
  }

  function copyPrep(p: MeetingPrepResult) {
    return JSON.stringify(p, null, 2)
  }

  async function copyToClipboard() {
    if (!displayPrep) return
    await navigator.clipboard.writeText(copyPrep(displayPrep))
  }

  const mailtoHref = displayPrep
    ? `mailto:?subject=${encodeURIComponent(`Meeting prep — ${client.name}`)}&body=${encodeURIComponent(copyPrep(displayPrep))}`
    : '#'

  return (
    <div className="tab-panel tab-panel--enter">
      <div className="glass-panel meeting-toolbar">
        <button
          type="button"
          className="btn btn--primary"
          disabled={busy}
          onClick={() => void handleGenerate()}
        >
          {busy ? 'Generating…' : 'Generate meeting prep'}
        </button>
        {!import.meta.env.VITE_ANTHROPIC_API_KEY ? (
          <p className="muted small">Demo mode without Anthropic key — structured template will be used.</p>
        ) : null}
        {err ? <p className="error-text">{err}</p> : null}
      </div>

      {displayPrep ? (
        <div className="meeting-prep glass-panel">
          <div className="meeting-actions">
            <button type="button" className="btn btn--ghost" onClick={() => void copyToClipboard()}>
              Copy to clipboard
            </button>
            <a className="btn btn--ghost" href={mailtoHref}>
              Email to self
            </a>
          </div>

          <section className="mp-section">
            <h3>Financial summary</h3>
            <p>{displayPrep.financial_summary}</p>
          </section>

          <section className="mp-section">
            <h3>Agenda</h3>
            <ol>
              {(displayPrep.agenda ?? []).map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ol>
          </section>

          <section className="mp-section">
            <h3>Key talking points</h3>
            <ul>
              {(displayPrep.key_talking_points ?? []).map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          </section>

          <section className="mp-section">
            <h3>Questions to ask</h3>
            <ul>
              {(displayPrep.questions_to_ask ?? []).map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          </section>

          <section className="mp-section">
            <h3>Recommended actions</h3>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Projected impact</th>
                    <th>Priority</th>
                  </tr>
                </thead>
                <tbody>
                  {(displayPrep.recommended_actions ?? []).map((r, i) => (
                    <tr key={i}>
                      <td>{r.action}</td>
                      <td>{r.projected_impact}</td>
                      <td>{r.priority}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <p className="muted">Generate meeting prep to see structured output.</p>
      )}

      {history.length > 1 ? (
        <div className="glass-panel">
          <h3 className="panel-title">Past meeting prep</h3>
          <ul className="muted small">
            {history.slice(1, 6).map((h) => (
              <li key={h.id}>
                {new Date(h.generated_at).toLocaleString()}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
