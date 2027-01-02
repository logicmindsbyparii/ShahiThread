import { randomBytes } from 'node:crypto'
import { DELIVERY, discountOf, isSoldOut, ITEMS, MAX_LINES, nameOf, totalOf } from '../src/data/prices.js'
import { couponFor } from './_coupons.js'
import { announce } from './_email.js'
import { keys, razorpay, read, reply } from './_razorpay.js'

/** Tells the checkout page whether orders can be taken. */
export function GET() {
  return reply(200, { ready: keys() !== null, test: true })
}

const clean = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')

function readCustomer(c) {
  const out = {
    name: clean(c?.name, 80),
    phone: clean(c?.phone, 20).replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''),
    email: clean(c?.email, 120),
    address: clean(c?.address, 240),
    city: clean(c?.city, 60),
    state: clean(c?.state, 60),
    pin: clean(c?.pin, 10).replace(/\s/g, ''),
  }
  if (out.name.length < 2) return 'Please enter your name.'
  if (!/^[6-9]\d{9}$/.test(out.phone)) return 'Please enter a 10-digit mobile number.'
  if (out.email && !/^\S+@\S+\.\S+$/.test(out.email)) return 'Please check the email address.'
  if (out.address.length < 8) return 'Please enter your full address.'
  if (out.city.length < 2 || out.state.length < 2) return 'Please enter your city and state.'
  if (!/^[1-9]\d{5}$/.test(out.pin)) return 'Please enter a 6-digit PIN code.'
  return out
}

/**
 * Places an order. Every order, paid online or in cash, is recorded in Razorpay with the buyer's
 * address and the pieces in its notes, so there is one list to work from and no database to run.
 */
export async function POST(request) {
  if (!keys()) return reply(503, { error: 'Online ordering is not switched on yet.' })
  const body = await read(request)
  const online = body?.method === 'online'
  if (!body || (!online && body.method !== 'cod')) return reply(400, { error: 'Please choose how to pay.' })
  const customer = readCustomer(body.customer)
  if (typeof customer === 'string') return reply(400, { error: customer })

  const lines = Array.isArray(body.lines) ? body.lines : []
  if (!lines.length || lines.length > MAX_LINES) return reply(400, { error: 'Your cart is empty or too full for one order.' })
  const gone = lines.find((l) => isSoldOut(l?.id, l?.size))
  if (gone) return reply(409, { error: `${nameOf(ITEMS.find((x) => x.id === gone.id))} in size ${gone.size} has sold out. Please remove it from your cart and try again.`, gone: { id: gone.id, size: gone.size } })
  let total
  try {
    // The amount is always worked out here, never taken from the browser.
    total = totalOf(lines)
  } catch {
    return reply(400, { error: 'Something in your cart is no longer on sale. Please remove it and try again.' })
  }

  const rule = body.coupon ? couponFor(body.coupon) : null
  const off = discountOf(rule, total - DELIVERY)
  if (body.coupon && !off) return reply(400, { error: 'Your coupon no longer works for this bag. Please remove it and try again.' })
  total -= off

  const number = `ST-${new Date().toISOString().slice(2, 10).replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`
  const notes = {
    payment: online ? 'Online' : 'CASH ON DELIVERY',
    name: customer.name,
    phone: customer.phone,
    address: customer.address,
    place: `${customer.city}, ${customer.state} ${customer.pin}`,
    ...(customer.email && { email: customer.email }),
    ...(off && { coupon: `${rule.code}, ₹${off} off` }),
  }
  lines.forEach((l, i) => {
    notes[`item_${i + 1}`] = `${l.qty} x ${nameOf(ITEMS.find((x) => x.id === l.id))}, size ${l.size}`
  })
  try {
    const order = await razorpay('orders', { amount: total * 100, currency: 'INR', receipt: number, notes })
    // An online order is announced once it is paid, in verify.js.
    const mailed = !online && (await announce({ number, total, notes }))
    return reply(200, { number, total, mailed, ...(online && { orderId: order.id, key: keys().id }) })
  } catch (e) {
    console.error(e)
    return reply(502, { error: 'We could not place the order just now. Nothing was charged. Please try again.' })
  }
}
