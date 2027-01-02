import type { Line } from '../data/prices'
import { pieceOf, site } from '../data/site'

export type Customer = { name: string; phone: string; email: string; address: string; city: string; state: string; pin: string }
export type Placed = { number: string; total: number; mailed?: boolean; orderId?: string; key?: string }
type Paid = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }

declare global {
  interface Window { Razorpay?: new (options: object) => { open: () => void } }
}

const post = (path: string, body: object) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

export async function shopStatus(): Promise<{ ready: boolean; test: boolean }> {
  try {
    return await (await fetch('/api/order')).json()
  } catch {
    return { ready: false, test: false }
  }
}

export async function placeOrder(lines: readonly Line[], customer: Customer, method: 'online' | 'cod', coupon?: string): Promise<Placed> {
  const res = await post('/api/order', { lines, customer, method, coupon }).catch(() => null)
  const data = await res?.json().catch(() => null)
  if (!res?.ok || !data) {
    const gone = data?.gone
    throw new Error(gone ? `${pieceOf(gone.id).name} in size ${gone.size} has sold out. Please remove it from your cart and try again.` : data?.error ?? 'We could not reach the shop. Please check your connection and try again.')
  }
  return data
}

let script: Promise<void> | null = null
/** Razorpay's own payment window. Loaded only when someone pays. */
export function loadRazorpay(): Promise<void> {
  script ??= new Promise<void>((done, fail) => {
    const el = document.createElement('script')
    el.src = 'https://checkout.razorpay.com/v1/checkout.js'
    el.onload = () => done()
    el.onerror = () => {
      script = null
      el.remove()
      fail(new Error('The payment window could not open. Please check your connection and try again.'))
    }
    document.head.append(el)
  })
  return script
}

/** Opens the payment window. Answers null if the buyer closes it without paying. */
export function pay(order: Placed, customer: Customer): Promise<Paid | null> {
  return new Promise((done) => {
    new window.Razorpay!({
      key: order.key,
      order_id: order.orderId,
      amount: order.total * 100,
      currency: 'INR',
      name: site.name,
      description: `Order ${order.number}`,
      prefill: { name: customer.name, contact: `+91${customer.phone.replace(/\D/g, '').slice(-10)}`, ...(customer.email && { email: customer.email }) },
      theme: { color: '#4a0e10' },
      handler: done,
      modal: { ondismiss: () => done(null) },
    }).open()
  })
}

export async function verify(orderId: string, paid: Paid): Promise<{ ok: boolean; mailed?: boolean }> {
  const body = { orderId, paymentId: paid.razorpay_payment_id, signature: paid.razorpay_signature }
  // The money may already have moved, so a dropped connection gets a second try.
  for (let i = 0; i < 2; i++) {
    const res = await post('/api/verify', body).catch(() => null)
    const data = await res?.json().catch(() => null)
    if (data?.ok) return data
  }
  return { ok: false }
}
