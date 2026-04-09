-- Advisory Intelligence — schema (run before seed.sql)
-- PostgreSQL / Supabase

CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  industry TEXT NOT NULL CHECK (
    industry IN (
      'professional_services',
      'retail',
      'construction',
      'healthcare',
      'saas',
      'restaurant'
    )
  ),
  monthly_revenue NUMERIC NOT NULL DEFAULT 0,
  monthly_expenses NUMERIC NOT NULL DEFAULT 0,
  cash_balance NUMERIC NOT NULL DEFAULT 0,
  gross_margin_target NUMERIC NOT NULL DEFAULT 40,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS financial_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
  month DATE NOT NULL,
  revenue NUMERIC NOT NULL DEFAULT 0,
  cogs NUMERIC NOT NULL DEFAULT 0,
  gross_profit NUMERIC NOT NULL DEFAULT 0,
  operating_expenses NUMERIC NOT NULL DEFAULT 0,
  net_profit NUMERIC NOT NULL DEFAULT 0,
  cash_balance NUMERIC NOT NULL DEFAULT 0,
  accounts_receivable NUMERIC NOT NULL DEFAULT 0,
  accounts_payable NUMERIC NOT NULL DEFAULT 0,
  ar_over_60_days NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (client_id, month)
);

CREATE TABLE IF NOT EXISTS kpi_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  gross_margin NUMERIC NOT NULL DEFAULT 0,
  net_margin NUMERIC NOT NULL DEFAULT 0,
  cash_runway_weeks NUMERIC NOT NULL DEFAULT 0,
  revenue_growth_mom NUMERIC NOT NULL DEFAULT 0,
  ar_aging_60_plus_pct NUMERIC NOT NULL DEFAULT 0,
  expense_ratio NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (client_id, snapshot_date)
);

CREATE TABLE IF NOT EXISTS alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (
    alert_type IN (
      'cash_runway',
      'margin_drop',
      'ar_aging',
      'revenue_drop',
      'concentration_risk'
    )
  ),
  severity TEXT NOT NULL CHECK (severity IN ('urgent', 'warning', 'info')),
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
  insight_type TEXT NOT NULL CHECK (
    insight_type IN (
      'weekly_brief',
      'monthly_report',
      'quarterly_review',
      'meeting_prep'
    )
  ),
  content TEXT NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_financial_snapshots_client_month ON financial_snapshots (client_id, month DESC);
CREATE INDEX IF NOT EXISTS idx_kpi_snapshots_client_date ON kpi_snapshots (client_id, snapshot_date DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_client ON alerts (client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_insights_client ON ai_insights (client_id, generated_at DESC);

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE kpi_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_insights ENABLE ROW LEVEL SECURITY;

-- Demo: allow anon/authenticated full access (replace with firm auth in production)
DROP POLICY IF EXISTS clients_all ON clients;
DROP POLICY IF EXISTS financial_snapshots_all ON financial_snapshots;
DROP POLICY IF EXISTS kpi_snapshots_all ON kpi_snapshots;
DROP POLICY IF EXISTS alerts_all ON alerts;
DROP POLICY IF EXISTS ai_insights_all ON ai_insights;

CREATE POLICY clients_all ON clients FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY financial_snapshots_all ON financial_snapshots FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY kpi_snapshots_all ON kpi_snapshots FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY alerts_all ON alerts FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY ai_insights_all ON ai_insights FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
