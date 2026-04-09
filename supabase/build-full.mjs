import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const header = `-- =============================================================================
-- Advisory Intelligence — ONE-SHOT SETUP (schema + demo seed)
-- =============================================================================
-- Supabase: SQL Editor → New query → paste this entire file → Run.
--
-- First run: creates tables, RLS policies, and demo data.
-- Re-run: schema is idempotent. Seed uses ON CONFLICT DO NOTHING on
-- clients, financial_snapshots, kpi_snapshots. Re-running duplicates
-- alerts and ai_insights unless you truncate first (see bottom).
-- =============================================================================

`
const footer = `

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
`
const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8')
const seed = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8')
fs.writeFileSync(path.join(__dirname, 'full.sql'), header + schema + '\n\n' + seed + footer)
console.log('Wrote full.sql')
