import { classNames } from './classNames'
import { Icon } from './Icon'

/** The brand mark and name. */
export function Logo({ large = false }: { large?: boolean }) {
  return (
    <div className="flex items-center gap-gutter-sm">
      <div
        className={classNames(
          'flex shrink-0 items-center justify-center rounded bg-primary text-on-primary',
          large ? 'h-8 w-8' : 'h-7 w-7',
        )}
      >
        <Icon name="precision_manufacturing" size={large ? 18 : 16} />
      </div>
      <span className="font-title text-title-md text-on-surface">EquipLedger</span>
    </div>
  )
}
