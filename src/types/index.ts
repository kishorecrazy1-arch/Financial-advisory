export type Industry =
  | 'professional_services'
  | 'retail'
  | 'construction'
  | 'healthcare'
  | 'saas'
  | 'restaurant'

export type AlertType =
  | 'cash_runway'
  | 'margin_drop'
  | 'ar_aging'
  | 'revenue_drop'
  | 'concentration_risk'

export type Severity = 'urgent' | 'warning' | 'info'

export type InsightType =
  | 'weekly_brief'
  | 'monthly_report'
  | 'quarterly_review'
  | 'meeting_prep'

export interface Client {
  id: string
  name: string
  industry: Industry
  monthly_revenue: number
  monthly_expenses: number
  cash_balance: number
  gross_margin_target: number
  created_at: string
}

export interface FinancialSnapshot {
  id: string
  client_id: string
  month: string
  revenue: number
  cogs: number
  gross_profit: number
  operating_expenses: number
  net_profit: number
  cash_balance: number
  accounts_receivable: number
  accounts_payable: number
  ar_over_60_days: number
  created_at: string
}

export interface KpiSnapshot {
  id: string
  client_id: string
  snapshot_date: string
  gross_margin: number
  net_margin: number
  cash_runway_weeks: number
  revenue_growth_mom: number
  ar_aging_60_plus_pct: number
  expense_ratio: number
  created_at: string
}

export interface Alert {
  id: string
  client_id: string
  alert_type: AlertType
  severity: Severity
  message: string
  is_read: boolean
  created_at: string
}

export interface AiInsight {
  id: string
  client_id: string
  insight_type: InsightType
  content: string
  generated_at: string
}

export interface MeetingPrepResult {
  agenda: string[]
  key_talking_points: string[]
  questions_to_ask: string[]
  recommended_actions: {
    action: string
    projected_impact: string
    priority: 'high' | 'medium' | 'low'
  }[]
  financial_summary: string
}

export interface CashFlowWeekRow {
  week: number
  opening: number
  inflows: number
  outflows: number
  closing: number
  runwayWeeks: number
  signal: 'green' | 'yellow' | 'red'
}

export interface IndustryKpiRow {
  label: string
  value: string
  unit?: string
  history: number[]
}
