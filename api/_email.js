import { keys } from './_razorpay.js'

/**
 * Sends the order emails through Resend (resend.com). Settings, in .env.local here and on Vercel:
 * RESEND_API_KEY    the key from Resend
 * ORDER_EMAIL_TO    where new orders are announced. Until a domain is verified, Resend only delivers to your own account's address.
 * ORDER_EMAIL_FROM  an address on your verified domain. Buyers are emailed only when this is set.
 * An email that fails is logged and never stops an order: the order itself is already safe in Razorpay.
 */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`

export const canSend = () => !!process.env.RESEND_API_KEY?.trim()

export const page = (title, intro, rows) => `<div style="background:#f5f0e6;padding:28px 16px;font-family:Arial,sans-serif;color:#2e2620;font-size:16px;line-height:1.5"><div style="max-width:560px;margin:auto">
<p style="margin:0;font-family:Georgia,serif;font-size:20px;letter-spacing:.04em;color:#4a0e10">SHAHI THREAD</p>
<h1 style="font-family:Georgia,serif;font-weight:400;font-size:28px;color:#4a0e10;margin:20px 0 8px">${esc(title)}</h1><p style="margin:0 0 20px">${esc(intro)}</p>
<table style="width:100%;border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:10px 16px 10px 0;border-top:1px solid #d9cdb8;vertical-align:top;font-weight:bold;color:#4a0e10;width:110px">${esc(k)}</td><td style="padding:10px 0;border-top:1px solid #d9cdb8">${esc(v)}</td></tr>`).join('')}</table></div></div>`

export async function send(mail, once) {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      // The same order is never announced twice, even if the page asks again.
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`, 'content-type': 'application/json', 'idempotency-key': once },
      body: JSON.stringify(mail),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`)
    return true
  } catch (e) {
    console.error(e)
    return false
  }
}

/** Tells the shop, and the buyer if they left an address. `notes` are the ones kept with the Razorpay order. Answers true when the buyer's email was sent. */
export async function announce({ number, total, notes }) {
  if (!canSend()) return false
  const shop = process.env.ORDER_EMAIL_TO?.trim()
  const own = process.env.ORDER_EMAIL_FROM?.trim()
  const from = own || 'Shahi Thread <onboarding@resend.dev>'
  const test = keys()?.id.startsWith('rzp_test_') ? '[TEST] ' : ''
  const cash = notes.payment !== 'Online'
  const pieces = Object.keys(notes).filter((k) => k.startsWith('item_')).map((k) => ['Piece', notes[k]])
  const money = [...(notes.coupon ? [['Coupon', notes.coupon]] : []), ['Total', rupees(total)], ['Payment', cash ? 'Cash on delivery' : 'Paid online']]

  const toShop = shop && send({
    from,
    to: [shop],
    ...(notes.email && { reply_to: notes.email }),
    subject: `${test}New order ${number}: ${rupees(total)}, ${cash ? 'cash on delivery' : 'paid'}`,
    html: page(`New order ${number}`, cash ? `Collect ${rupees(total)} on delivery.` : 'The payment has been received.', [...pieces, ...money, ['Name', notes.name], ['Phone', `+91 ${notes.phone}`], ['Address', `${notes.address}, ${notes.place}`], ...(notes.email ? [['Email', notes.email]] : [])]),
  }, `shop/${number}`)
  // Nothing the buyer typed is repeated here, so the form cannot be used to send someone else a message.
  const toBuyer = own && notes.email && send({
    from,
    to: [notes.email],
    ...(shop && { reply_to: shop }),
    subject: `${test}Your Shahi Thread order ${number}`,
    html: page('Your order is placed', cash ? `Please keep ${rupees(total)} ready for when it arrives.` : 'Your payment went through. Thank you.', [['Order', number], ...pieces, ...money]),
  }, `buyer/${number}`)
  const [, buyer] = await Promise.all([toShop, toBuyer])
  return buyer === true
}
