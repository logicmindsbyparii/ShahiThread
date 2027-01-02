import { couponFor } from './_coupons.js'
import { read, reply } from './_razorpay.js'

/** Looks up a coupon code for the bag. The order itself checks it again. */
export async function POST(request) {
  const rule = couponFor((await read(request))?.code)
  return rule ? reply(200, rule) : reply(404, { error: 'That code is not valid. Please check the spelling.' })
}
