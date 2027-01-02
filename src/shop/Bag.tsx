import { useState, type FormEvent, type Ref } from 'react'
import { DELIVERY, discountOf, MAX_QTY, totalOf, unitPrice, type Coupon, type Line } from '../data/prices'
import { partsFor, pieceOf, priceOf, range, type RangeItem } from '../data/site'
import { openShop, setCoupon, setOutfit, setQty, useShop } from './store'

/** What the bag costs, and what the coupon takes off it. */
export function due(lines: readonly Line[], coupon: Coupon | null) {
  const full = totalOf(lines)
  const pieces = full - DELIVERY
  const off = discountOf(coupon, pieces)
  return { pieces, off, total: full - off }
}

export function Totals({ lines }: { lines: readonly Line[] }) {
  const { coupon } = useShop()
  const { pieces, off, total } = due(lines, coupon)
  return (
    <dl className="totals">
      <div><dt>Pieces</dt><dd>{priceOf(pieces)}</dd></div>
      {off > 0 && <div><dt>{`Coupon ${coupon!.code}`}</dt><dd>−{priceOf(off)}</dd></div>}
      <div><dt>Delivery</dt><dd>{DELIVERY ? priceOf(DELIVERY) : 'Free'}</dd></div>
      <div className="totals-all"><dt>Total</dt><dd>{priceOf(total)}</dd></div>
    </dl>
  )
}

function CouponBox({ lines }: { lines: readonly Line[] }) {
  const { coupon } = useShop()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const apply = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const code = String(new FormData(e.currentTarget).get('code')).trim()
    if (!code || busy) return
    setBusy(true)
    setError('')
    const res = await fetch('/api/coupon', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (res?.ok && data) setCoupon(data)
    else setError(data?.error ?? 'We could not check the code. Please try again.')
  }
  if (coupon) {
    const { pieces, off } = due(lines, coupon)
    return (
      <div className="coupon-on">
        <p role="status">{off ? `${coupon.code} is on. You save ${priceOf(off)}.` : `${coupon.code} needs ${priceOf(coupon.min - pieces)} more in your cart.`}</p>
        <button type="button" onClick={() => setCoupon(null)} aria-label={`Remove ${coupon.code}`} className="shop-link">Remove</button>
      </div>
    )
  }
  return (
    <form onSubmit={apply} className="coupon">
      <label className="field"><span>Coupon code</span><input name="code" autoComplete="off" autoCapitalize="characters" maxLength={30} /></label>
      <button type="submit" disabled={busy} className="button key key-light">{busy ? 'Checking…' : 'Apply'}</button>
      <p role="alert" className="col-span-2 font-semibold text-shahi">{error}</p>
    </form>
  )
}

/** A colour from the outfit page is shown there, with its matching half. */
function see(item: RangeItem) {
  if (range.includes(item)) return openShop({ page: 'products', item })
  const { shirts, trousers } = partsFor(item.for)
  setOutfit(item.kind === 'Shirts' ? { shirt: item.id, trouser: trousers[0]!.id } : { shirt: shirts[0]!.id, trouser: item.id })
  openShop({ page: 'outfit' })
}

export function Bag({ title }: { title: Ref<HTMLHeadingElement> }) {
  const { lines } = useShop()
  return (
    <div className="mx-auto max-w-[46rem]">
      <h2 ref={title} id="range-title" tabIndex={-1} className="display raised look-title">Your cart</h2>
      {!lines.length ? (
        <>
          <p className="body mt-4">Nothing here yet. Choose a piece and a size to start.</p>
          <button type="button" onClick={() => openShop({ page: 'products', item: null })} className="button key mt-6">View all products</button>
        </>
      ) : (
        <>
          <ul className="mt-6">
            {lines.map((l) => {
              const item = pieceOf(l.id)
              const name = `${item.name}, ${`size ${l.size}`}`
              return (
                <li key={l.id + l.size} className="bag-line">
                  <button type="button" onClick={() => see(item)} aria-label={`See ${item.name}`} className="cursor-pointer"><img src={item.photos[0]!.src} alt="" width={800} height={1000} /></button>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold leading-snug text-shahi">{item.name}</p>
                    <p className="mt-0.5">{`Size ${l.size}`}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <div className="qty">
                        <button type="button" aria-label={`One less: ${name}`} onClick={() => setQty(l.id, l.size, l.qty - 1)}>−</button>
                        <span aria-live="polite">{l.qty}</span>
                        <button type="button" aria-label={`One more: ${name}`} disabled={l.qty >= MAX_QTY} onClick={() => setQty(l.id, l.size, l.qty + 1)}>+</button>
                      </div>
                      <p className="text-lg font-semibold">{priceOf(unitPrice(l.id, l.size)! * l.qty)}</p>
                    </div>
                    <button type="button" aria-label={`Remove ${name}`} onClick={() => setQty(l.id, l.size, 0)} className="shop-link">Remove</button>
                  </div>
                </li>
              )
            })}
          </ul>
          <CouponBox lines={lines} />
          <Totals lines={lines} />
          <div className="buy-actions mt-6">
            <button type="button" onClick={() => openShop({ page: 'checkout' })} className="button key">Check out</button>
            <button type="button" onClick={() => openShop({ page: 'products', item: null })} className="button key key-light">Add more</button>
          </div>
        </>
      )}
    </div>
  )
}
