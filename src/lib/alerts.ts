import type { SupabaseClient } from '@supabase/supabase-js'
import type { AlertType, Client, FinancialSnapshot, KpiSnapshot, Severity } from '../types'

function startOfUtcDayIso(): string {
  const d = new Date()
  d.setUTCHours(0, 0, 0, 0)
  return d.toISOString()
}

async function hasAlertToday(
  sb: SupabaseClient,
  clientId: string,
  alertType: AlertType,
): Promise<boolean> {
  const { data, error } = await sb
    .from('alerts')
    .select('id')
    .eq('client_id', clientId)
    .eq('alert_type', alertType)
    .gte('created_at', startOfUtcDayIso())
    .limit(1)
  if (error) throw error
  return (data?.length ?? 0) > 0
}

async function insertAlert(
  sb: SupabaseClient,
  clientId: string,
  alertType: AlertType,
  severity: Severity,
  message: string,
): Promise<void> {
  const { error } = await sb.from('alerts').insert({
    client_id: clientId,
    alert_type: alertType,
    severity,
    message,
    is_read: false,
  })
  if (error) throw error
}

/**
 * Evaluates advisory rules and inserts alerts (deduped per type per UTC day).
 */
export async function evaluateAndInsertAlerts(
  sb: SupabaseClient,
  client: Client,
  latestKpi: KpiSnapshot | null,
  latestFin: FinancialSnapshot | null,
  prevFin: FinancialSnapshot | null,
): Promise<void> {
  if (!latestKpi || !latestFin) return

  const runway = Number(latestKpi.cash_runway_weeks)
  if (runway < 4) {
    if (!(await hasAlertToday(sb, client.id, 'cash_runway'))) {
      await insertAlert(
        sb,
        client.id,
        'cash_runway',
        'urgent',
        `Cash runway is critically low at ~${runway.toFixed(1)} weeks. Review liquidity and financing options immediately.`,
      )
    }
  } else if (runway < 8) {
    if (!(await hasAlertToday(sb, client.id, 'cash_runway'))) {
      await insertAlert(
        sb,
        client.id,
        'cash_runway',
        'warning',
        `Cash runway has fallen below 8 weeks (~${runway.toFixed(1)} weeks). Tighten collections and spending.`,
      )
    }
  }

  const gm = Number(latestKpi.gross_margin)
  const target = Number(client.gross_margin_target)
  if (gm < target - 5) {
    if (!(await hasAlertToday(sb, client.id, 'margin_drop'))) {
      await insertAlert(
        sb,
        client.id,
        'margin_drop',
        'warning',
        `Gross margin (${gm.toFixed(1)}%) is more than 5 points below your ${target}% target. Review pricing and COGS.`,
      )
    }
  }

  const arPct = Number(latestKpi.ar_aging_60_plus_pct)
  if (arPct > 25) {
    if (!(await hasAlertToday(sb, client.id, 'ar_aging'))) {
      await insertAlert(
        sb,
        client.id,
        'ar_aging',
        'warning',
        `AR over 60 days is ${arPct.toFixed(1)}% of receivables (above 25% threshold). Escalate collections.`,
      )
    }
  }

  const mom = Number(latestKpi.revenue_growth_mom)
  if (mom <= -20) {
    if (!(await hasAlertToday(sb, client.id, 'revenue_drop'))) {
      await insertAlert(
        sb,
        client.id,
        'revenue_drop',
        'urgent',
        `Revenue dropped ${Math.abs(mom).toFixed(1)}% month over month. Investigate pipeline and seasonality.`,
      )
    }
  }

  if (prevFin) {
    const curR = Number(latestFin.revenue)
    const prevR = Number(prevFin.revenue)
    if (prevR > 0) {
      const drop = ((curR - prevR) / prevR) * 100
      if (drop <= -20) {
        if (!(await hasAlertToday(sb, client.id, 'revenue_drop'))) {
          await insertAlert(
            sb,
            client.id,
            'revenue_drop',
            'urgent',
            `Revenue fell ${Math.abs(drop).toFixed(1)}% vs. prior month on books. Validate timing and one-offs.`,
          )
        }
      }
    }
  }
}
