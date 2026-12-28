import { TIER_NAMES } from '../../components/labels'
import { formatEur } from '../../domain/money'
import type { PriceQuote } from '../../domain/types'
import { useIsDesktop } from '../../hooks/useMediaQuery'

/** What a booking would cost at today's rates. */
export function PriceBreakdown({ quote }: { quote: PriceQuote }) {
  return useIsDesktop() ? <BreakdownTable quote={quote} /> : <BreakdownLines quote={quote} />
}

function BreakdownTable({ quote }: { quote: PriceQuote }) {
  return (
    <div className="flex flex-col gap-gutter-sm rounded border border-outline-variant bg-surface-base p-gutter-md">
      <div className="flex items-center justify-between">
        <span className="font-label text-label-md text-on-surface">Rate Engine Breakdown</span>
        <span className="font-label text-label-sm text-on-surface-muted">EUR</span>
      </div>
      <table className="w-full border-collapse text-left">
        <thead className="border-b border-outline-variant">
          <tr className="font-label text-label-sm text-on-surface-muted">
            <th scope="col" className="py-1">
              Tier
            </th>
            <th scope="col" className="py-1 text-right">
              Qty
            </th>
            <th scope="col" className="py-1 text-right">
              Rate
            </th>
            <th scope="col" className="py-1 text-right">
              Total
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant font-body text-body-sm tabular-nums">
          {quote.lines.map(({ unit, quantity, rateCents, totalCents }) => (
            <tr key={unit}>
              <td className="py-1 text-on-surface">{TIER_NAMES[unit]}</td>
              <td className="py-1 text-right text-on-surface-body">{quantity}</td>
              <td className="py-1 text-right text-on-surface-body">{formatEur(rateCents)}</td>
              <td className="py-1 text-right font-medium text-on-surface">
                {formatEur(totalCents)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t border-outline-variant">
          <tr>
            <td colSpan={3} className="pt-2 font-label text-label-md text-on-surface">
              Estimated Total (EUR)
            </td>
            <td className="pt-2 text-right font-headline text-headline-sm text-primary tabular-nums">
              {formatEur(quote.totalCents)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

function BreakdownLines({ quote }: { quote: PriceQuote }) {
  return (
    <div className="flex flex-col gap-gutter-xs rounded border border-outline-variant bg-surface-base p-gutter-sm">
      <div className="flex items-center justify-between">
        <span className="font-label text-label-md text-on-surface">Rate Engine Breakdown</span>
        <span className="font-label text-label-sm text-on-surface-muted">EUR</span>
      </div>
      {quote.lines.map(({ unit, quantity, totalCents }) => (
        <div key={unit} className="flex justify-between text-body-sm tabular-nums">
          <span className="text-on-surface-body">
            {quantity}x {TIER_NAMES[unit]}
          </span>
          <span className="font-medium text-on-surface">{formatEur(totalCents)}</span>
        </div>
      ))}
      <div className="flex items-center justify-between border-t border-outline-variant pt-gutter-xs">
        <span className="font-label text-label-md text-on-surface">Estimated Total</span>
        <span className="font-headline text-headline-sm text-primary tabular-nums">
          {formatEur(quote.totalCents)}
        </span>
      </div>
    </div>
  )
}
