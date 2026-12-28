import type { BarTone } from './calendar'

export const BAR_TONES: Record<BarTone, string> = {
  info: 'border-info bg-info-container text-on-info-container',
  warning: 'border-warning bg-warning-container text-on-warning-container',
  danger: 'border-danger bg-danger-container text-on-danger-container',
  neutral: 'border-outline bg-surface-subtle text-on-surface-body',
}
