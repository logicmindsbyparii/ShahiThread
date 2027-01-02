import { createHmac, timingSafeEqual } from 'node:crypto'
import { announce } from './_email.js'
import { keys, razorpay, read, reply } from './_razorpay.js'

/** Checks that a payment really came from Razorpay, and collects it if the bank has only approved it so far. */
export async function POST(request) {
  const k = keys()
  const body = await read(request)
  const { orderId, paymentId, signature } = body ?? {}
  if (!k || !/^order_\w+$/.test(orderId) || !/^pay_\w+$/.test(paymentId) || !/^[0-9a-f]{64}$/.test(signature)) return reply(400, { ok: false })
  const expected = createHmac('sha256', k.secret).update(`${orderId}|${paymentId}`).digest()
  if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) return reply(400, { ok: false })
  try {
    let payment = await razorpay(`payments/${paymentId}`)
    if (payment.status === 'authorized') payment = await razorpay(`payments/${paymentId}/capture`, { amount: payment.amount, currency: payment.currency })
    if (payment.status !== 'captured' || payment.order_id !== orderId) return reply(200, { ok: false })
    // The payment is safe by now, so trouble with the email must not look like trouble with the money.
    const mailed = await razorpay(`orders/${orderId}`).then((o) => announce({ number: o.receipt, total: o.amount / 100, notes: o.notes })).catch((e) => (console.error(e), false))
    return reply(200, { ok: true, mailed })
  } catch (e) {
    console.error(e)
    return reply(502, { ok: false })
  }
}
