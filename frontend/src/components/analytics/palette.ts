/**
 * Every chart colour comes from the Spargs brand tokens (brand/tokens.ts);
 * nothing here invents a value. Ordered for categorical series so adjacent
 * slices stay distinguishable.
 */
export const CHART = {
  primary: '#00468B',
  midnight: '#002B5C',
  orange: '#F37021',
  orangeHighlight: '#FF8538',
  mist: '#A8C5DF',
  paleBlue: '#DDEAF6',
  powder: '#EDF4FB',
  paper: '#F8FAFC',
  dark: '#0A1628',
  muted: '#64748B',
  success: '#0D9488',
  warning: '#B45309',
  error: '#DC2626',
} as const

/** Categorical series, brand-family first. */
export const CATEGORICAL: readonly string[] = [
  CHART.primary,
  CHART.orange,
  CHART.mist,
  CHART.midnight,
  CHART.orangeHighlight,
  CHART.muted,
  CHART.success,
]

/** Grid line / hairline used inside charts. */
export const HAIRLINE = '#E2E8F0'
