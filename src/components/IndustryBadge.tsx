import type { Industry } from '../types'

const LABELS: Record<Industry, string> = {
  professional_services: 'Professional services',
  retail: 'Retail',
  construction: 'Construction',
  healthcare: 'Healthcare',
  saas: 'SaaS',
  restaurant: 'Restaurant',
}

export function IndustryBadge({ industry }: { industry: Industry }) {
  return <span className="industry-badge">{LABELS[industry]}</span>
}
