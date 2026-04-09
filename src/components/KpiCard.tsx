type Status = 'green' | 'yellow' | 'red'

export function KpiCard({
  title,
  value,
  sub,
  trend,
  status,
}: {
  title: string
  value: string
  sub?: string
  trend?: string
  status: Status
}) {
  return (
    <div className={`kpi-card kpi-card--${status}`}>
      <div className="kpi-card__title">{title}</div>
      <div className="kpi-card__value">{value}</div>
      {sub ? <div className="kpi-card__sub">{sub}</div> : null}
      {trend ? <div className="kpi-card__trend">{trend}</div> : null}
    </div>
  )
}
