import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  YAxis,
} from 'recharts'

export function Sparkline({ values }: { values: number[] }) {
  const data = values.map((v, i) => ({ i, v }))
  if (data.length === 0) return <div className="sparkline-empty">—</div>
  return (
    <div className="sparkline-wrap">
      <ResponsiveContainer width="100%" height={40}>
        <LineChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
          <YAxis hide domain={['dataMin - 1', 'dataMax + 1']} />
          <Tooltip
            contentStyle={{
              background: '#1A1A2E',
              border: '1px solid rgba(0,212,170,0.35)',
              borderRadius: 8,
              fontSize: 12,
            }}
            labelStyle={{ display: 'none' }}
            formatter={(v) => [Number(v).toLocaleString(), '']}
          />
          <Line
            type="monotone"
            dataKey="v"
            stroke="#00D4AA"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
