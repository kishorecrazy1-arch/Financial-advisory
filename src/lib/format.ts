export function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n)
}

export function formatPct(n: number, digits = 1): string {
  return `${n.toFixed(digits)}%`
}

export function trendArrow(mom: number): 'up' | 'down' | 'flat' {
  if (mom > 0.5) return 'up'
  if (mom < -0.5) return 'down'
  return 'flat'
}

export function statusTriple(
  value: number,
  good: number,
  warn: number,
  higherIsBetter = true,
): 'green' | 'yellow' | 'red' {
  if (higherIsBetter) {
    if (value >= good) return 'green'
    if (value >= warn) return 'yellow'
    return 'red'
  }
  if (value <= good) return 'green'
  if (value <= warn) return 'yellow'
  return 'red'
}
