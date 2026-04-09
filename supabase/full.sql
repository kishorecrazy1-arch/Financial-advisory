-- =============================================================================
-- Advisory Intelligence — ONE-SHOT SETUP (schema + demo seed)
-- =============================================================================
-- Supabase: SQL Editor → New query → paste this entire file → Run.
--
-- First run: creates tables, RLS policies, and demo data.
-- Re-run: schema is idempotent. Seed uses ON CONFLICT DO NOTHING on
-- clients, financial_snapshots, kpi_snapshots. Re-running duplicates
-- alerts and ai_insights unless you truncate first (see bottom).
-- =============================================================================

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


-- Seed demo data (run after schema.sql). Uses fixed client UUIDs for stable references.

INSERT INTO clients (id, name, industry, monthly_revenue, monthly_expenses, cash_balance, gross_margin_target, created_at)
VALUES
  ('c0000001-0000-4000-8000-000000000001', 'Meridian Partners LLP', 'professional_services', 142000, 98500, 318000, 42, now() - interval '400 days'),
  ('c0000002-0000-4000-8000-000000000002', 'Harbor Retail Collective', 'retail', 890000, 812000, 156000, 35, now() - interval '380 days'),
  ('c0000003-0000-4000-8000-000000000003', 'Summit Ridge Builders', 'construction', 520000, 468000, 89000, 28, now() - interval '360 days'),
  ('c0000004-0000-4000-8000-000000000004', 'Lakeside Health Group', 'healthcare', 2100000, 1785000, 445000, 32, now() - interval '340 days'),
  ('c0000005-0000-4000-8000-000000000005', 'Nimbus SaaS Inc', 'saas', 380000, 295000, 512000, 75, now() - interval '320 days')
ON CONFLICT (id) DO NOTHING;

-- Financial snapshots: 12 months ending 2026-04-01
INSERT INTO financial_snapshots (client_id, month, revenue, cogs, gross_profit, operating_expenses, net_profit, cash_balance, accounts_receivable, accounts_payable, ar_over_60_days)
VALUES
  ('c0000001-0000-4000-8000-000000000001', '2025-05-01', 118000, 68200, 49800, 31200, 18600, 210000, 42000, 28000, 5200),
  ('c0000001-0000-4000-8000-000000000001', '2025-06-01', 121000, 69800, 51200, 31800, 19400, 222000, 43500, 26500, 5400),
  ('c0000001-0000-4000-8000-000000000001', '2025-07-01', 124000, 70500, 53500, 32200, 21300, 235000, 44800, 27000, 6100),
  ('c0000001-0000-4000-8000-000000000001', '2025-08-01', 126500, 71800, 54700, 32600, 22100, 248000, 45200, 27500, 6300),
  ('c0000001-0000-4000-8000-000000000001', '2025-09-01', 129000, 72800, 56200, 33000, 23200, 258000, 46800, 28200, 7200),
  ('c0000001-0000-4000-8000-000000000001', '2025-10-01', 131000, 73600, 57400, 33400, 24000, 268000, 47500, 28800, 7800),
  ('c0000001-0000-4000-8000-000000000001', '2025-11-01', 133500, 74400, 59100, 33800, 25300, 278000, 48200, 29000, 8200),
  ('c0000001-0000-4000-8000-000000000001', '2025-12-01', 136000, 75200, 60800, 34200, 26600, 288000, 49000, 29500, 8500),
  ('c0000001-0000-4000-8000-000000000001', '2026-01-01', 138000, 75800, 62200, 34600, 27600, 298000, 49800, 30000, 8800),
  ('c0000001-0000-4000-8000-000000000001', '2026-02-01', 139500, 76200, 63300, 35000, 28300, 305000, 50500, 30200, 9000),
  ('c0000001-0000-4000-8000-000000000001', '2026-03-01', 141000, 76800, 64200, 35200, 29000, 312000, 51200, 30500, 9200),
  ('c0000001-0000-4000-8000-000000000001', '2026-04-01', 142000, 77200, 64800, 35500, 29300, 318000, 51800, 30800, 9400),

  ('c0000002-0000-4000-8000-000000000002', '2025-05-01', 780000, 585000, 195000, 168000, 27000, 118000, 95000, 112000, 28000),
  ('c0000002-0000-4000-8000-000000000002', '2025-06-01', 800000, 598000, 202000, 171000, 31000, 125000, 98000, 115000, 30000),
  ('c0000002-0000-4000-8000-000000000002', '2025-07-01', 815000, 608000, 207000, 173000, 34000, 132000, 101000, 118000, 32000),
  ('c0000002-0000-4000-8000-000000000002', '2025-08-01', 828000, 618000, 210000, 175000, 35000, 136000, 104000, 120000, 34000),
  ('c0000002-0000-4000-8000-000000000002', '2025-09-01', 842000, 628000, 214000, 177000, 37000, 140000, 106000, 122000, 36000),
  ('c0000002-0000-4000-8000-000000000002', '2025-10-01', 855000, 638000, 217000, 179000, 38000, 144000, 108000, 124000, 38000),
  ('c0000002-0000-4000-8000-000000000002', '2025-11-01', 868000, 648000, 220000, 181000, 39000, 148000, 110000, 126000, 40000),
  ('c0000002-0000-4000-8000-000000000002', '2025-12-01', 875000, 655000, 220000, 183000, 37000, 150000, 112000, 128000, 42000),
  ('c0000002-0000-4000-8000-000000000002', '2026-01-01', 882000, 662000, 220000, 184000, 36000, 152000, 114000, 130000, 44000),
  ('c0000002-0000-4000-8000-000000000002', '2026-02-01', 886000, 667000, 219000, 185000, 34000, 154000, 116000, 131000, 46000),
  ('c0000002-0000-4000-8000-000000000002', '2026-03-01', 888000, 670000, 218000, 186000, 32000, 155000, 118000, 132000, 48000),
  ('c0000002-0000-4000-8000-000000000002', '2026-04-01', 890000, 672000, 218000, 187000, 31000, 156000, 120000, 133000, 50000),

  ('c0000003-0000-4000-8000-000000000003', '2025-05-01', 440000, 352000, 88000, 78500, 9500, 62000, 180000, 195000, 22000),
  ('c0000003-0000-4000-8000-000000000003', '2025-06-01', 455000, 364000, 91000, 79800, 11200, 68000, 188000, 200000, 24000),
  ('c0000003-0000-4000-8000-000000000003', '2025-07-01', 468000, 374000, 94000, 80800, 13200, 72000, 195000, 205000, 26000),
  ('c0000003-0000-4000-8000-000000000003', '2025-08-01', 478000, 382000, 96000, 81800, 14200, 76000, 200000, 208000, 28000),
  ('c0000003-0000-4000-8000-000000000003', '2025-09-01', 488000, 390000, 98000, 82500, 15500, 80000, 205000, 210000, 30000),
  ('c0000003-0000-4000-8000-000000000003', '2025-10-01', 498000, 398000, 100000, 83200, 16800, 82000, 210000, 212000, 32000),
  ('c0000003-0000-4000-8000-000000000003', '2025-11-01', 505000, 404000, 101000, 83800, 17200, 84000, 215000, 214000, 34000),
  ('c0000003-0000-4000-8000-000000000003', '2025-12-01', 510000, 408000, 102000, 84200, 17800, 86000, 218000, 216000, 36000),
  ('c0000003-0000-4000-8000-000000000003', '2026-01-01', 514000, 412000, 102000, 84500, 17500, 87000, 220000, 218000, 38000),
  ('c0000003-0000-4000-8000-000000000003', '2026-02-01', 517000, 414000, 103000, 84800, 18200, 88000, 222000, 220000, 40000),
  ('c0000003-0000-4000-8000-000000000003', '2026-03-01', 519000, 416000, 103000, 85000, 18000, 88500, 224000, 221000, 42000),
  ('c0000003-0000-4000-8000-000000000003', '2026-04-01', 520000, 418000, 102000, 85200, 16800, 89000, 226000, 222000, 45000),

  ('c0000004-0000-4000-8000-000000000004', '2025-05-01', 1850000, 1258000, 592000, 498000, 94000, 380000, 420000, 310000, 88000),
  ('c0000004-0000-4000-8000-000000000004', '2025-06-01', 1900000, 1290000, 610000, 505000, 105000, 395000, 435000, 318000, 92000),
  ('c0000004-0000-4000-8000-000000000004', '2025-07-01', 1940000, 1315000, 625000, 512000, 113000, 410000, 448000, 325000, 95000),
  ('c0000004-0000-4000-8000-000000000004', '2025-08-01', 1980000, 1340000, 640000, 518000, 122000, 418000, 460000, 330000, 98000),
  ('c0000004-0000-4000-8000-000000000004', '2025-09-01', 2010000, 1360000, 650000, 524000, 126000, 425000, 472000, 335000, 102000),
  ('c0000004-0000-4000-8000-000000000004', '2025-10-01', 2040000, 1382000, 658000, 530000, 128000, 430000, 480000, 340000, 105000),
  ('c0000004-0000-4000-8000-000000000004', '2025-11-01', 2065000, 1398000, 667000, 535000, 132000, 435000, 488000, 342000, 108000),
  ('c0000004-0000-4000-8000-000000000004', '2025-12-01', 2080000, 1410000, 670000, 538000, 132000, 438000, 492000, 345000, 110000),
  ('c0000004-0000-4000-8000-000000000004', '2026-01-01', 2090000, 1418000, 672000, 540000, 132000, 440000, 495000, 348000, 112000),
  ('c0000004-0000-4000-8000-000000000004', '2026-02-01', 2095000, 1422000, 673000, 542000, 131000, 442000, 498000, 350000, 114000),
  ('c0000004-0000-4000-8000-000000000004', '2026-03-01', 2098000, 1425000, 673000, 543000, 130000, 444000, 500000, 352000, 115000),
  ('c0000004-0000-4000-8000-000000000004', '2026-04-01', 2100000, 1428000, 672000, 544000, 128000, 445000, 502000, 354000, 118000),

  ('c0000005-0000-4000-8000-000000000005', '2025-05-01', 285000, 62000, 223000, 198000, 25000, 380000, 52000, 18000, 4000),
  ('c0000005-0000-4000-8000-000000000005', '2025-06-01', 298000, 64500, 233500, 205000, 28500, 395000, 54000, 19000, 4200),
  ('c0000005-0000-4000-8000-000000000005', '2025-07-01', 310000, 66800, 243200, 211000, 32200, 412000, 56000, 20000, 4500),
  ('c0000005-0000-4000-8000-000000000005', '2025-08-01', 322000, 69000, 253000, 216000, 37000, 428000, 58000, 21000, 4800),
  ('c0000005-0000-4000-8000-000000000005', '2025-09-01', 335000, 71200, 263800, 222000, 41800, 445000, 60000, 22000, 5000),
  ('c0000005-0000-4000-8000-000000000005', '2025-10-01', 348000, 73500, 274500, 228000, 46500, 462000, 62000, 23000, 5200),
  ('c0000005-0000-4000-8000-000000000005', '2025-11-01', 358000, 75200, 282800, 232000, 50800, 478000, 63500, 24000, 5400),
  ('c0000005-0000-4000-8000-000000000005', '2025-12-01', 368000, 77000, 291000, 236000, 55000, 492000, 65000, 25000, 5600),
  ('c0000005-0000-4000-8000-000000000005', '2026-01-01', 372000, 77800, 294200, 238000, 56200, 500000, 66000, 25500, 5800),
  ('c0000005-0000-4000-8000-000000000005', '2026-02-01', 376000, 78500, 297500, 240000, 57500, 505000, 66800, 26000, 6000),
  ('c0000005-0000-4000-8000-000000000005', '2026-03-01', 378000, 79000, 299000, 242000, 57000, 508000, 67200, 26200, 6200),
  ('c0000005-0000-4000-8000-000000000005', '2026-04-01', 380000, 79500, 300500, 245000, 55500, 512000, 68000, 26500, 6500)
ON CONFLICT (client_id, month) DO NOTHING;

INSERT INTO kpi_snapshots (client_id, snapshot_date, gross_margin, net_margin, cash_runway_weeks, revenue_growth_mom, ar_aging_60_plus_pct, expense_ratio)
VALUES
  ('c0000001-0000-4000-8000-000000000001', '2025-05-01', 42.2, 15.8, 18.5, 2.1, 12.4, 26.4),
  ('c0000001-0000-4000-8000-000000000001', '2025-06-01', 42.3, 16.0, 19.2, 2.5, 12.4, 26.3),
  ('c0000001-0000-4000-8000-000000000001', '2025-07-01', 43.1, 17.2, 20.1, 2.5, 13.6, 26.0),
  ('c0000001-0000-4000-8000-000000000001', '2025-08-01', 43.3, 17.5, 21.0, 2.0, 13.9, 25.8),
  ('c0000001-0000-4000-8000-000000000001', '2025-09-01', 43.6, 18.0, 21.8, 2.0, 15.4, 25.6),
  ('c0000001-0000-4000-8000-000000000001', '2025-10-01', 43.8, 18.3, 22.5, 1.6, 16.4, 25.5),
  ('c0000001-0000-4000-8000-000000000001', '2025-11-01', 44.2, 18.9, 23.2, 1.9, 17.0, 25.3),
  ('c0000001-0000-4000-8000-000000000001', '2025-12-01', 44.7, 19.6, 24.0, 1.9, 17.3, 25.2),
  ('c0000001-0000-4000-8000-000000000001', '2026-01-01', 45.1, 20.0, 24.8, 1.5, 17.6, 25.1),
  ('c0000001-0000-4000-8000-000000000001', '2026-02-01', 45.3, 20.3, 25.4, 1.1, 17.8, 25.1),
  ('c0000001-0000-4000-8000-000000000001', '2026-03-01', 45.5, 20.6, 26.0, 1.1, 18.0, 24.9),
  ('c0000001-0000-4000-8000-000000000001', '2026-04-01', 45.6, 20.6, 26.5, 0.7, 18.1, 25.0),

  ('c0000002-0000-4000-8000-000000000002', '2025-05-01', 25.0, 3.5, 4.2, 1.8, 29.5, 21.5),
  ('c0000002-0000-4000-8000-000000000002', '2025-06-01', 25.3, 3.9, 4.5, 2.6, 30.6, 21.4),
  ('c0000002-0000-4000-8000-000000000002', '2025-07-01', 25.4, 4.2, 4.8, 1.9, 31.7, 21.2),
  ('c0000002-0000-4000-8000-000000000002', '2025-08-01', 25.4, 4.2, 5.0, 1.6, 32.7, 21.1),
  ('c0000002-0000-4000-8000-000000000002', '2025-09-01', 25.4, 4.4, 5.2, 1.7, 34.0, 21.0),
  ('c0000002-0000-4000-8000-000000000002', '2025-10-01', 25.4, 4.4, 5.4, 1.5, 35.2, 20.9),
  ('c0000002-0000-4000-8000-000000000002', '2025-11-01', 25.3, 4.5, 5.5, 1.5, 36.4, 20.9),
  ('c0000002-0000-4000-8000-000000000002', '2025-12-01', 25.1, 4.2, 5.6, 0.8, 37.5, 20.9),
  ('c0000002-0000-4000-8000-000000000002', '2026-01-01', 24.9, 4.1, 5.7, 0.8, 38.6, 20.9),
  ('c0000002-0000-4000-8000-000000000002', '2026-02-01', 24.7, 3.8, 5.8, 0.5, 39.7, 20.9),
  ('c0000002-0000-4000-8000-000000000002', '2026-03-01', 24.5, 3.6, 5.9, 0.2, 40.7, 20.9),
  ('c0000002-0000-4000-8000-000000000002', '2026-04-01', 24.5, 3.5, 6.0, 0.2, 41.7, 21.0),

  ('c0000003-0000-4000-8000-000000000003', '2025-05-01', 20.0, 2.2, 3.1, 2.4, 12.2, 17.8),
  ('c0000003-0000-4000-8000-000000000003', '2025-06-01', 20.0, 2.5, 3.4, 3.4, 12.8, 17.5),
  ('c0000003-0000-4000-8000-000000000003', '2025-07-01', 20.1, 2.8, 3.6, 2.9, 13.3, 17.3),
  ('c0000003-0000-4000-8000-000000000003', '2025-08-01', 20.1, 3.0, 3.8, 2.1, 14.0, 17.1),
  ('c0000003-0000-4000-8000-000000000003', '2025-09-01', 20.1, 3.2, 4.0, 2.1, 14.6, 16.9),
  ('c0000003-0000-4000-8000-000000000003', '2025-10-01', 20.1, 3.4, 4.1, 2.0, 15.2, 16.7),
  ('c0000003-0000-4000-8000-000000000003', '2025-11-01', 20.0, 3.4, 4.2, 1.4, 15.8, 16.6),
  ('c0000003-0000-4000-8000-000000000003', '2025-12-01', 20.0, 3.5, 4.3, 1.0, 16.5, 16.5),
  ('c0000003-0000-4000-8000-000000000003', '2026-01-01', 19.8, 3.4, 4.4, 0.8, 17.3, 16.4),
  ('c0000003-0000-4000-8000-000000000003', '2026-02-01', 19.9, 3.5, 4.5, 0.6, 18.0, 16.4),
  ('c0000003-0000-4000-8000-000000000003', '2026-03-01', 19.8, 3.5, 4.5, 0.4, 18.8, 16.4),
  ('c0000003-0000-4000-8000-000000000003', '2026-04-01', 19.6, 3.2, 4.6, 0.2, 19.9, 16.4),

  ('c0000004-0000-4000-8000-000000000004', '2025-05-01', 32.0, 5.1, 12.2, 2.0, 21.0, 26.9),
  ('c0000004-0000-4000-8000-000000000004', '2025-06-01', 32.1, 5.5, 12.8, 2.7, 21.1, 26.6),
  ('c0000004-0000-4000-8000-000000000004', '2025-07-01', 32.2, 5.8, 13.4, 2.1, 21.8, 26.4),
  ('c0000004-0000-4000-8000-000000000004', '2025-08-01', 32.3, 6.2, 14.0, 2.1, 21.3, 26.2),
  ('c0000004-0000-4000-8000-000000000004', '2025-09-01', 32.3, 6.3, 14.5, 1.5, 21.6, 26.1),
  ('c0000004-0000-4000-8000-000000000004', '2025-10-01', 32.3, 6.3, 15.0, 1.5, 21.9, 26.0),
  ('c0000004-0000-4000-8000-000000000004', '2025-11-01', 32.3, 6.4, 15.4, 1.2, 22.1, 25.9),
  ('c0000004-0000-4000-8000-000000000004', '2025-12-01', 32.2, 6.3, 15.8, 0.7, 22.4, 25.9),
  ('c0000004-0000-4000-8000-000000000004', '2026-01-01', 32.2, 6.3, 16.2, 0.5, 22.6, 25.9),
  ('c0000004-0000-4000-8000-000000000004', '2026-02-01', 32.1, 6.3, 16.5, 0.2, 22.9, 25.9),
  ('c0000004-0000-4000-8000-000000000004', '2026-03-01', 32.1, 6.2, 16.8, 0.1, 23.0, 25.9),
  ('c0000004-0000-4000-8000-000000000004', '2026-04-01', 32.0, 6.1, 17.0, 0.1, 23.5, 25.9),

  ('c0000005-0000-4000-8000-000000000005', '2025-05-01', 78.2, 8.8, 48.0, 4.2, 7.7, 69.4),
  ('c0000005-0000-4000-8000-000000000005', '2025-06-01', 78.4, 9.6, 50.2, 4.6, 7.8, 68.8),
  ('c0000005-0000-4000-8000-000000000005', '2025-07-01', 78.5, 10.4, 52.5, 4.0, 8.0, 68.1),
  ('c0000005-0000-4000-8000-000000000005', '2025-08-01', 78.6, 11.5, 54.8, 3.9, 8.3, 67.1),
  ('c0000005-0000-4000-8000-000000000005', '2025-09-01', 78.7, 12.5, 57.2, 4.0, 8.3, 66.3),
  ('c0000005-0000-4000-8000-000000000005', '2025-10-01', 78.9, 13.4, 59.6, 3.9, 8.4, 65.5),
  ('c0000005-0000-4000-8000-000000000005', '2025-11-01', 79.0, 14.2, 61.8, 2.9, 8.5, 64.8),
  ('c0000005-0000-4000-8000-000000000005', '2025-12-01', 79.1, 14.9, 64.0, 2.7, 8.6, 64.1),
  ('c0000005-0000-4000-8000-000000000005', '2026-01-01', 79.1, 15.1, 65.5, 1.1, 8.8, 64.0),
  ('c0000005-0000-4000-8000-000000000005', '2026-02-01', 79.1, 15.3, 66.8, 1.1, 9.0, 63.8),
  ('c0000005-0000-4000-8000-000000000005', '2026-03-01', 79.1, 15.1, 67.5, 0.5, 9.2, 64.0),
  ('c0000005-0000-4000-8000-000000000005', '2026-04-01', 79.1, 14.6, 68.2, 0.5, 9.6, 64.5)
ON CONFLICT (client_id, snapshot_date) DO NOTHING;

INSERT INTO alerts (client_id, alert_type, severity, message, is_read)
VALUES
  ('c0000001-0000-4000-8000-000000000001', 'ar_aging', 'warning', 'AR over 60 days has ticked up to 18.1% — review collections cadence.', false),
  ('c0000001-0000-4000-8000-000000000001', 'margin_drop', 'info', 'Gross margin remains above target; monitor subcontractor cost pressure.', true),
  ('c0000002-0000-4000-8000-000000000002', 'cash_runway', 'urgent', 'Cash runway under 8 weeks at current burn — prioritize working capital.', false),
  ('c0000002-0000-4000-8000-000000000002', 'ar_aging', 'warning', 'Over-60 AR share exceeds 25% of receivables — tighten credit policy.', false),
  ('c0000002-0000-4000-8000-000000000002', 'revenue_drop', 'info', 'MoM revenue growth slowing; watch seasonal inventory buys.', true),
  ('c0000003-0000-4000-8000-000000000003', 'cash_runway', 'urgent', 'Runway below 4 weeks equivalent on cash — draw planning required.', false),
  ('c0000003-0000-4000-8000-000000000003', 'margin_drop', 'warning', 'Gross margin tracking below construction peer median.', false),
  ('c0000003-0000-4000-8000-000000000003', 'concentration_risk', 'info', 'Top 2 jobs represent a high share of WIP — diversify pipeline.', true),
  ('c0000004-0000-4000-8000-000000000004', 'ar_aging', 'warning', 'Days in AR elevated vs. target — consider payment plans.', false),
  ('c0000004-0000-4000-8000-000000000004', 'margin_drop', 'info', 'Net margin stable; gross margin slightly below healthcare benchmark.', true),
  ('c0000004-0000-4000-8000-000000000004', 'revenue_drop', 'info', 'Revenue growth moderating — pipeline review suggested.', true),
  ('c0000005-0000-4000-8000-000000000005', 'concentration_risk', 'warning', 'Customer concentration in top accounts — expand outbound motion.', false),
  ('c0000005-0000-4000-8000-000000000005', 'cash_runway', 'info', 'Strong cash position — opportunity to reinvest in GTM.', true),
  ('c0000005-0000-4000-8000-000000000005', 'margin_drop', 'info', 'Gross margin healthy vs. SaaS benchmark.', true);

INSERT INTO ai_insights (client_id, insight_type, content, generated_at)
VALUES
  ('c0000001-0000-4000-8000-000000000001', 'weekly_brief',
   'Cash is stable with runway improving to ~26 weeks. Revenue continues a steady climb with gross margin above 45%. Primary risk: aging receivables creeping toward 20% of AR. Opportunity: lock in rate increases on renewal engagements while utilization stays high.',
   now() - interval '2 days'),
  ('c0000002-0000-4000-8000-000000000002', 'weekly_brief',
   'Working capital is tight: cash runway is under two months at recent burn. Revenue is still growing but margin compression and elevated over-60 AR are pressure points. Opportunity: negotiate supplier terms and trim slow-moving SKU buys ahead of peak season.',
   now() - interval '1 day'),
  ('c0000003-0000-4000-8000-000000000003', 'monthly_report',
   'Summit Ridge posted flat revenue growth with thin net margins. Job costing discipline will be critical next quarter. Recommend weekly WIP reviews, milestone billing on large jobs, and a short-term line of credit to smooth seasonality.',
   now() - interval '5 days'),
  ('c0000004-0000-4000-8000-000000000004', 'quarterly_review',
   'Lakeside Health shows resilient top-line with stable margins. Focus next quarter on AR velocity and payer mix. Consider automation for claims follow-up and a targeted initiative to reduce denial rates.',
   now() - interval '10 days'),
  ('c0000005-0000-4000-8000-000000000005', 'weekly_brief',
   'Nimbus remains well-capitalized with strong gross retention. Watch CAC payback if marketing spend ramps. Good moment to test expansion revenue with existing accounts.',
   now() - interval '3 days');


-- =============================================================================
-- OPTIONAL — full reset before re-seeding (uncomment and run once)
-- =============================================================================
-- TRUNCATE ai_insights, alerts, kpi_snapshots, financial_snapshots, clients CASCADE;
-- -- or drop everything:
-- DROP TABLE IF EXISTS ai_insights CASCADE;
-- DROP TABLE IF EXISTS alerts CASCADE;
-- DROP TABLE IF EXISTS kpi_snapshots CASCADE;
-- DROP TABLE IF EXISTS financial_snapshots CASCADE;
-- DROP TABLE IF EXISTS clients CASCADE;
-- =============================================================================
