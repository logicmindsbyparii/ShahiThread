import { createHash } from 'node:crypto'
import { ITEMS, nameOf } from '../src/data/prices.js'
import { canSend, page, send } from './_email.js'
import { keys, razorpay, read, reply } from './_razorpay.js'

const clean = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')

/**
 * Takes a review from someone who really ordered the piece: the order number, the phone number and the
 * piece must all match an order. It is emailed to the shop, and appears on the site once it is added to src/data/reviews.ts.
 */
export async function POST(request) {
  const shop = process.env.ORDER_EMAIL_TO?.trim()
  if (!keys() || !canSend() || !shop) return reply(503, { error: 'Reviews are not switched on yet. Please send yours on WhatsApp.' })
  const body = await read(request, 1_500_000)
  const item = ITEMS.find((x) => x.id === body?.item)
  const number = clean(body?.number, 30).toUpperCase()
  const phone = clean(body?.phone, 20).replace(/\D/g, '').slice(-10)
  const name = clean(body?.name, 40)
  const text = clean(body?.text, 600)
  const photo = typeof body?.photo === 'string' ? body.photo : ''
  if (!item || !Number.isInteger(body.stars) || body.stars < 1 || body.stars > 5) return reply(400, { error: 'Please choose from 1 to 5 stars.' })
  if (name.length < 2 || text.length < 10) return reply(400, { error: 'Please enter your name and a few words about the piece.' })
  if (photo && !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(photo)) return reply(400, { error: 'That photo could not be read. Please try another one.' })
  const wrong = () => reply(400, { error: 'We could not find this piece in an order with that number and mobile number. Please check both.' })
  if (!/^ST-\d{6}-[0-9A-F]{6}$/.test(number) || phone.length !== 10) return wrong()
  let order
  try {
    order = (await razorpay(`orders?receipt=${number}`)).items.find((o) => o.receipt === number)
  } catch (e) {
    console.error(e)
    return reply(502, { error: 'We could not check your order just now. Please try again.' })
  }
  const notes = order?.notes ?? {}
  const bought = Object.entries(notes).some(([k, v]) => k.startsWith('item_') && String(v).includes(` x ${nameOf(item)}, size `))
  if (!bought || notes.phone !== phone || (notes.payment === 'Online' && order.status !== 'paid')) return wrong()

  const date = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10)
  const entry = `{ item: '${item.id}', name: ${JSON.stringify(name)}, stars: ${body.stars}, date: '${date}', text: ${JSON.stringify(text)}${photo ? `, photo: '/images/reviews/${number}.jpg'` : ''} },`
  const sent = await send({
    from: process.env.ORDER_EMAIL_FROM?.trim() || 'Shahi Thread <onboarding@resend.dev>',
    to: [shop],
    subject: `New review, ${body.stars} of 5: ${nameOf(item)}`,
    html: page('New review', `From a buyer whose order was checked. To show it, add the last line below to src/data/reviews.ts${photo ? ` and save the photo as public/images/reviews/${number}.jpg` : ''}.`, [['Piece', nameOf(item)], ['Stars', `${body.stars} of 5`], ['Name', name], ['Review', text], ['Order', number], ['To add', entry]]),
    ...(photo && { attachments: [{ filename: `${number}.jpg`, content: photo }] }),
  }, `review/${number}/${createHash('sha256').update(JSON.stringify(body)).digest('hex').slice(0, 24)}`)
  return sent ? reply(200, { ok: true }) : reply(502, { error: 'We could not send your review just now. Please try again.' })
}
