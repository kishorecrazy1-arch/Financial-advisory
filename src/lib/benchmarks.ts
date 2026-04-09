import type { Industry } from '../types'

/** Hardcoded industry medians for advisory copy (extend later with real data). */
export const INDUSTRY_BENCHMARKS: Record<
  Industry,
  { grossMarginMedian: number; netMarginMedian: number; label: string }
> = {
  professional_services: { grossMarginMedian: 42, netMarginMedian: 18, label: 'Professional services' },
  retail: { grossMarginMedian: 38, netMarginMedian: 6, label: 'Retail' },
  construction: { grossMarginMedian: 24, netMarginMedian: 4, label: 'Construction' },
  healthcare: { grossMarginMedian: 40, netMarginMedian: 8, label: 'Healthcare' },
  saas: { grossMarginMedian: 78, netMarginMedian: 15, label: 'SaaS' },
  restaurant: { grossMarginMedian: 62, netMarginMedian: 8, label: 'Restaurant' },
}

export function benchmarkBlurb(
  industry: Industry,
  grossMargin: number,
): string {
  const b = INDUSTRY_BENCHMARKS[industry]
  const diff = grossMargin - b.grossMarginMedian
  const abs = Math.abs(diff).toFixed(0)
  if (Math.abs(diff) < 0.5) {
    return `Your gross margin is ${grossMargin.toFixed(1)}%, in line with the ${b.label} median (~${b.grossMarginMedian}%).`
  }
  if (diff >= 0) {
    return `Your gross margin is ${grossMargin.toFixed(1)}%. Industry median is ${b.grossMarginMedian}%. You are ${abs} pts above benchmark.`
  }
  return `Your gross margin is ${grossMargin.toFixed(1)}%. Industry median is ${b.grossMarginMedian}%. You are ${abs} pts below benchmark.`
}
