import type {
  Alert,
  Client,
  FinancialSnapshot,
  InsightType,
  KpiSnapshot,
  MeetingPrepResult,
} from '../types'

const MODEL = 'claude-sonnet-4-20250514'
const API_URL = 'https://api.anthropic.com/v1/messages'

function industryLabel(industry: Client['industry']): string {
  return industry.replace(/_/g, ' ')
}

function buildContextPayload(
  client: Client,
  financialHistory: FinancialSnapshot[],
  kpis: KpiSnapshot[],
  alerts: Alert[],
  opts?: { finMonths?: number; kpiMonths?: number },
): string {
  const finN = opts?.finMonths ?? 12
  const kpiN = opts?.kpiMonths ?? 6
  const fin = financialHistory
    .slice(-finN)
    .map(
      (r) =>
        `${r.month}: rev ${r.revenue}, cogs ${r.cogs}, gp ${r.gross_profit}, opex ${r.operating_expenses}, net ${r.net_profit}, cash ${r.cash_balance}, AR ${r.accounts_receivable}, AR60+ ${r.ar_over_60_days}`,
    )
    .join('\n')
  const k = kpis
    .slice(-kpiN)
    .map(
      (s) =>
        `${s.snapshot_date}: GM ${s.gross_margin}%, NM ${s.net_margin}%, runway ${s.cash_runway_weeks}wk, rev MoM ${s.revenue_growth_mom}%, AR60+ ${s.ar_aging_60_plus_pct}%, exp ratio ${s.expense_ratio}%`,
    )
    .join('\n')
  const a = alerts
    .filter((x) => !x.is_read)
    .map((x) => `- [${x.severity}] ${x.alert_type}: ${x.message}`)
    .join('\n')
  return `Client: ${client.name} (${client.industry})
Monthly revenue (profile): ${client.monthly_revenue}, expenses: ${client.monthly_expenses}, cash: ${client.cash_balance}, GM target: ${client.gross_margin_target}%

Financial snapshots (last ${finN} month(s)):
${fin}

KPI snapshots (last ${kpiN}):
${k}

Open alerts:
${a || '(none)'}`
}

function promptForType(
  type: InsightType,
  context: string,
  industryPeersLabel: string,
): string {
  switch (type) {
    case 'weekly_brief':
      return `${context}\n\nWrite a Weekly Brief of 150-200 words: cash position, trend, 1 risk, 1 opportunity. Professional advisor tone.`
    case 'monthly_report':
      return `${context}\n\nWrite a Monthly Report of 400-500 words: performance narrative, drivers, and exactly 3 specific recommendations with rationale.`
    case 'quarterly_review':
      return `${context}\n\nWrite a Quarterly Review of 600-800 words: YTD analysis, benchmarking vs. typical ${industryPeersLabel} industry peers, and 3 next-quarter priorities with projected impact.`
    case 'meeting_prep':
      return `${context}\n\nYou are preparing for a client advisory meeting. Return VALID JSON ONLY (no markdown) with this shape:
{
  "agenda": ["...","...","..."],
  "key_talking_points": ["...","...","..."],
  "questions_to_ask": ["...","...","..."],
  "recommended_actions": [
    {"action":"...","projected_impact":"...","priority":"high"},
    {"action":"...","projected_impact":"...","priority":"medium"}
  ],
  "financial_summary": "Two sentences on current financial state."
}
Use at least 3 items in each array where applicable. Priorities: high|medium|low only.`
    default:
      return context
  }
}

async function callAnthropic(prompt: string): Promise<string> {
  const key = import.meta.env.VITE_ANTHROPIC_API_KEY
  if (!key) throw new Error('Missing VITE_ANTHROPIC_API_KEY')

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    }),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Claude API error ${res.status}: ${errText}`)
  }
  const data = (await res.json()) as {
    content?: { type: string; text?: string }[]
  }
  const text = data.content?.find((b) => b.type === 'text')?.text
  if (!text) throw new Error('Empty Claude response')
  return text
}

function extractJsonObject(raw: string): string {
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fence?.[1]) return fence[1].trim()
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start >= 0 && end > start) return raw.slice(start, end + 1)
  return raw.trim()
}

export function parseMeetingPrepJson(text: string): MeetingPrepResult {
  const slice = extractJsonObject(text)
  const parsed = JSON.parse(slice) as MeetingPrepResult
  if (!parsed.agenda || !parsed.financial_summary) {
    throw new Error('Invalid meeting prep JSON shape')
  }
  return parsed
}

/**
 * Generates AI insight text, or structured meeting prep when type is meeting_prep.
 */
export async function generateInsight(
  type: InsightType,
  client: Client,
  financialHistory: FinancialSnapshot[],
  kpis: KpiSnapshot[],
  alerts: Alert[],
): Promise<string | MeetingPrepResult> {
  const contextOpts =
    type === 'meeting_prep'
      ? { finMonths: 3, kpiMonths: 3 }
      : { finMonths: 12, kpiMonths: 6 }
  const context = buildContextPayload(
    client,
    financialHistory,
    kpis,
    alerts,
    contextOpts,
  )
  const prompt = promptForType(type, context, industryLabel(client.industry))
  const text = await callAnthropic(prompt)
  if (type === 'meeting_prep') {
    return parseMeetingPrepJson(text)
  }
  return text
}

export function insightLabel(type: InsightType): string {
  switch (type) {
    case 'weekly_brief':
      return 'Weekly Brief'
    case 'monthly_report':
      return 'Monthly Report'
    case 'quarterly_review':
      return 'Quarterly Review'
    case 'meeting_prep':
      return 'Meeting Prep'
    default:
      return type
  }
}

export function mockInsight(type: InsightType, clientName: string): string {
  switch (type) {
    case 'weekly_brief':
      return `${clientName} — Weekly brief (offline demo): Cash is stable versus prior month with runway within policy. Watch AR aging if growth accelerates. Opportunity: tighten billing cadence on largest engagements.`
    case 'monthly_report':
      return `${clientName} — Monthly report (offline demo): Revenue and margin trends are directionally positive. Operating leverage is improving. Recommendations: (1) refresh rolling forecast, (2) stress-test top-3 expense categories, (3) align capex with cash runway policy.`
    case 'quarterly_review':
      return `${clientName} — Quarterly review (offline demo): YTD performance shows balanced growth and margin discipline versus peer benchmarks. Next quarter priorities: sharpen working capital, validate pricing on new contracts, and build a simple KPI cockpit for leadership.`
    case 'meeting_prep':
      return '{}'
    default:
      return ''
  }
}

export function mockMeetingPrep(clientName: string): MeetingPrepResult {
  return {
    agenda: [
      `Review cash and runway — ${clientName}`,
      'Discuss margin drivers and cost levers',
      'Agree on 30-day actions',
    ],
    key_talking_points: [
      'Trailing performance vs. plan',
      'Working capital and collections',
      'Growth investments vs. risk appetite',
    ],
    questions_to_ask: [
      'Where do you see the largest revenue uncertainty?',
      'What cost items are non-negotiable next quarter?',
      'How do you want to measure success in 90 days?',
    ],
    recommended_actions: [
      {
        action: 'Publish a 13-week cash forecast',
        projected_impact: 'Earlier visibility on liquidity gaps',
        priority: 'high',
      },
      {
        action: 'Tiered collections playbook for AR60+',
        projected_impact: 'Faster cash conversion',
        priority: 'medium',
      },
    ],
    financial_summary: `${clientName} is operating with manageable leverage on cash; margins are close to target with some AR risk to monitor.`,
  }
}
