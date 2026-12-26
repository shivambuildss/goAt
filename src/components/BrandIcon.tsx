import { ICON_SIZE, iconPath } from '../lib/brandIcon'

/** Takes its color from the text around it. Decorative: always pair it with the brand name. */
export function BrandIcon({ className }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${ICON_SIZE} ${ICON_SIZE}`} fill="currentColor" aria-hidden="true" className={className}>
      <path d={iconPath} />
    </svg>
  )
}
