import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes, type Ref } from 'react'
import { enquiryLink, pieceOf, priceOf, site } from '../data/site'
import { due, Totals } from './Bag'
import { loadRazorpay, pay, placeOrder, shopStatus, verify, type Customer, type Placed } from './pay'
import { emptyBag, openShop, useShop, type Done } from './store'

function Field({ label, wide, ...input }: { label: string; wide?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`field ${wide ? 'field-wide' : ''}`}>
      <span>{label}</span>
      <input {...input} />
    </label>
  )
}

/** `aside` puts the sheet away while Razorpay's own window is open, because nothing can appear above an open sheet. */
export function Checkout({ title, aside }: { title: Ref<HTMLHeadingElement>; aside: (away: boolean) => void }) {
  const { lines, coupon } = useShop()
  const [method, setMethod] = useState<'online' | 'cod'>('online')
  const [status, setStatus] = useState<{ ready: boolean; test: boolean } | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  /** An unpaid order is used again if the buyer closes the payment window and retries without changing anything. */
  const waiting = useRef<{ for: string; order: Placed } | null>(null)
  useEffect(() => { void shopStatus().then(setStatus) }, [])

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const customer = Object.fromEntries(new FormData(e.currentTarget)) as unknown as Customer
    setError('')
    setBusy(method === 'online' ? 'Opening payment…' : 'Placing your order…')
    const pieces = lines.map((l) => `${l.qty} x ${pieceOf(l.id).name}, ${`size ${l.size}`}`)
    // A coupon that asks for more than is in the bag is simply not used.
    const code = due(lines, coupon).off ? coupon!.code : undefined
    const finish = (order: Placed, mailed?: boolean, unsure?: string) => {
      const done: Done = { number: order.number, total: order.total, method, name: customer.name.trim(), place: `${customer.address.trim()}, ${customer.city.trim()}, ${customer.state.trim()} ${customer.pin.trim()}`, pieces, mailed: mailed ? customer.email.trim() : undefined, unsure }
      emptyBag()
      openShop({ page: 'done', order: done })
    }
    try {
      if (method === 'cod') {
        const order = await placeOrder(lines, customer, 'cod', code)
        finish(order, order.mailed)
        return
      }
      await loadRazorpay()
      const same = JSON.stringify([lines, customer, code])
      const order = waiting.current?.for === same ? waiting.current.order : await placeOrder(lines, customer, 'online', code)
      waiting.current = { for: same, order }
      aside(true)
      const paid = await pay(order, customer)
      aside(false)
      if (!paid) {
        setError('The payment was not finished. Your cart is still here, so you can try again or pay in cash.')
        return
      }
      setBusy('Checking your payment…')
      const checked = await verify(order.orderId!, paid)
      finish(order, checked.mailed, checked.ok ? undefined : paid.razorpay_payment_id)
    } catch (x) {
      setError(x instanceof Error ? x.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy('')
    }
  }

  if (!lines.length) return <h2 ref={title} id="range-title" tabIndex={-1} className="display raised look-title">Your cart is empty</h2>
  const total = priceOf(due(lines, coupon).total)
  return (
    <form onSubmit={submit} className="checkout">
      <div>
        <h2 ref={title} id="range-title" tabIndex={-1} className="display raised look-title">Check out</h2>
        <button type="button" onClick={() => openShop({ page: 'bag' })} className="shop-link">Back to cart</button>
        {status && !status.ready && (
          <p className="notice">Online ordering is not switched on yet. <a href={enquiryLink()} target="_blank" rel="noreferrer" className="underline">Order on WhatsApp for now</a></p>
        )}
        {status?.ready && status.test && <p className="notice">Test mode: no real money is taken and nothing is delivered.</p>}
        <fieldset className="mt-6">
          <legend className="shop-legend">Where should it go?</legend>
          <div className="fields">
            <Field label="Full name" name="name" autoComplete="name" required minLength={2} maxLength={80} wide />
            <Field label="Mobile number" name="phone" type="tel" inputMode="tel" autoComplete="tel" required pattern="(\+?91[\s\-]?|0)?[6-9](\s?\d){9}" title="10-digit mobile number" maxLength={18} />
            <Field label="Email (optional)" name="email" type="email" autoComplete="email" maxLength={120} />
            <Field label="House, street, area" name="address" autoComplete="street-address" required minLength={8} maxLength={240} wide />
            <Field label="City" name="city" autoComplete="address-level2" required minLength={2} maxLength={60} />
            <Field label="State" name="state" autoComplete="address-level1" required minLength={2} maxLength={60} />
            <Field label="PIN code" name="pin" inputMode="numeric" autoComplete="postal-code" required pattern="[1-9][0-9]{2}\s?[0-9]{3}" title="6-digit PIN code" maxLength={7} />
          </div>
        </fieldset>
        <fieldset className="mt-8">
          <legend className="shop-legend">How would you like to pay?</legend>
          {([['online', 'Pay online', 'Card, UPI or net banking, through Razorpay'], ['cod', 'Cash on delivery', 'Pay when your order arrives']] as const).map(([id, name, about]) => (
            <label key={id} className="pay-way">
              <input type="radio" name="way" checked={method === id} onChange={() => { setMethod(id); setError('') }} />
              <span><b>{name}</b><small>{about}</small></span>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="checkout-side">
        <h3 className="shop-legend">{`${lines.reduce((n, l) => n + l.qty, 0)} in your cart`}</h3>
        <Totals lines={lines} />
        <p role="alert" className="mt-4 font-semibold text-shahi">{error}</p>
        <button type="submit" disabled={!!busy || !status?.ready} className="button key mt-3 w-full justify-center disabled:opacity-60">{busy || (method === 'online' ? `Pay ${total}` : `Place order for ${total}`)}</button>
        <p className="mt-4">By ordering you agree to these rules: <a href="/terms" target="_blank" className="underline underline-offset-4">Terms</a>, <a href="/returns" target="_blank" className="underline underline-offset-4">Returns</a></p>
      </div>
    </form>
  )
}

export function Thanks({ order, title }: { order: Done; title: Ref<HTMLHeadingElement> }) {
  return (
    <div className="mx-auto max-w-[40rem]">
      <h2 ref={title} id="range-title" tabIndex={-1} className="display raised look-title">{order.unsure ? 'We are checking your payment' : `Thank you, ${order.name.split(' ')[0]!}`}</h2>
      <p className="body mt-4 max-w-[46ch]!">
        {order.unsure
          ? `Your bank may have taken the money, but we could not confirm it yet. Please do not pay again. Keep this payment number: ${order.unsure}`
          : order.method === 'cod' ? `Your order is placed. Please keep ${priceOf(order.total)} ready for when it arrives.` : `Your payment of ${priceOf(order.total)} went through and your order is placed.`}
        {order.mailed && ` ${`We have emailed the details to ${order.mailed}.`}`}
      </p>
      <dl className="range-facts">
        <div><dt>Order</dt><dd className="font-semibold">{order.number}</dd></div>
        <div><dt>Pieces</dt><dd>{order.pieces.map((p) => <span key={p} className="block">{p}</span>)}</dd></div>
        <div><dt>Payment</dt><dd>{order.method === 'cod' ? 'Cash on delivery' : order.unsure ? 'Being checked' : 'Paid online'}</dd></div>
        <div><dt>Going to</dt><dd>{order.place}</dd></div>
      </dl>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={() => openShop({ page: 'products', item: null })} className="button key">Keep looking</button>
        {site.whatsapp && <a href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent([`Hello Shahi Thread, I have placed order ${order.number}.`, ...order.pieces, `Total ${priceOf(order.total)}`].join('\n'))}`} target="_blank" rel="noreferrer" className="button key key-light">Send it on WhatsApp too</a>}
      </div>
    </div>
  )
}
