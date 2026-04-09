# Advisory Intelligence

AI-powered **client advisory and financial intelligence dashboard** for accounting firms. Stack: **React**, **TypeScript**, **Vite**, **Supabase**, **Claude API** (Sonnet), **Recharts**.

## Prerequisites

- **Node.js 18+** (tested with Vite 5 on Node 20.18)
- A **Supabase** project
- An **Anthropic** API key (optional for UI demo; insights use template copy without it)

## 1. Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, choose **one** of these:
   - **One paste:** open `supabase/full.sql` and run the whole file (schema + seed + optional reset notes at the bottom).
   - **Two steps:** run `supabase/schema.sql`, then `supabase/seed.sql`.

To regenerate `full.sql` after editing `schema.sql` or `seed.sql`:

```bash
npm run db:full
```

> **Security:** `schema.sql` allows `anon` full access for local demos. Before production, replace policies with **Supabase Auth** and firm-scoped rules.

## 2. Environment variables

```bash
cp .env.example .env
```

Fill in:

| Variable | Purpose |
|----------|---------|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | Project anon key |
| `VITE_ANTHROPIC_API_KEY` | Claude API key (`sk-ant-...`) |

`VITE_*` variables are exposed to the browser. For production, call Anthropic from a **backend or Edge Function** instead of embedding the key in the client.

## 3. Install and run

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

```bash
npm run build   # production build → dist/
npm run preview # serve dist locally
```

## Routes

| Path | Description |
|------|-------------|
| `/` | Advisor home — portfolio, filters, client cards |
| `/client/:id` | Client dashboard — Overview, Cash flow, KPIs, Insights, Alerts, Meeting prep |
| `/client/:id/report` | Printable monthly report |

## Features (checklist)

- **Supabase:** clients, financial_snapshots, kpi_snapshots, alerts, ai_insights (+ seed data).
- **Dashboard tabs:** KPI cards, Recharts, 13-week cash forecast, 12-month scenarios, industry KPIs, benchmarks.
- **Claude:** `src/lib/claude.ts` — `generateInsight()` for weekly brief, monthly report, quarterly review, and meeting prep (JSON).
- **Alerts:** `src/lib/alerts.ts` — rules on load + **Run alert check**; deduped by type per UTC day.
- **Meeting prep:** structured JSON rendered as agenda, talking points, questions, actions; copy + `mailto:`.
- **Monthly report:** print-optimized layout (`@media print` in `src/index.css`).

## Repo layout

```
supabase/full.sql     # schema + seed (single paste); run `npm run db:full` to rebuild
supabase/schema.sql   # DDL + RLS policies
supabase/seed.sql     # Demo data
src/lib/supabase.ts   # Browser client
src/lib/claude.ts     # Anthropic Messages API
src/lib/alerts.ts     # Alert engine
src/lib/cashflow.ts   # 13-week + scenario projection
src/pages/            # AdvisorHome, ClientDashboard, MonthlyReport
src/components/client/# Tab panels
```

## Next steps (your roadmap)

1. Wire **QuickBooks / Xero** (or your pipeline) instead of seed-only data.
2. **Supabase Auth** + firm/tenant model and tight RLS.
3. **White-label** branding from settings.
4. **n8n** (or cron) webhooks for weekly insight generation.
