import { useId } from 'react'
import { priceFrom, priceOf, type RangeItem } from '../data/site'

/** Every size of a piece in one short row, with the price of the chosen one above it. */
export function SizeRow({ item, size, onSize, missing }: { item: RangeItem; size: string; onSize: (s: string) => void; missing: boolean }) {
  const name = useId()
  const chosen = item.sizes.find((s) => s.name === size && !s.gone)
  return (
    <fieldset className="size-row" data-missing={missing ? '' : undefined}>
      <legend className="sr-only">{item.name}: {item.sizeLabel}</legend>
      <p className="size-row-head" aria-live="polite">
        <span>{item.sizeLabel}: {chosen ? chosen.name : 'choose one'}</span>
        <b>{chosen ? priceOf(chosen.price) : priceFrom(item.price)}</b>
      </p>
      <div>
        {item.sizes.map((s) => (
          <label key={s.name} className="range-size">
            <input type="radio" name={name} value={s.name} checked={chosen === s} disabled={s.gone} aria-label={`${s.name}, ${s.gone ? 'Sold out' : priceOf(s.price)}`} onChange={() => onSize(s.name)} className="sr-only" />
            {s.name}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
