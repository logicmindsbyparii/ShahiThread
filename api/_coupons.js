/**
 * Coupon codes. They stay on the server, so nobody can read them in the page.
 * percent: how much comes off the pieces (never off delivery). min: the least the pieces must cost, in rupees.
 * max: the most rupees that can come off, or null. until: last day it works, in India, or null.
 * SAMPLE: change or remove this one before taking orders. A code cannot be limited to one use per
 * person, because the shop keeps no list of customers.
 */
const COUPONS = {
  SHAHI10: { percent: 10, min: 2000, max: 500, until: null },
}

/** The rule for a code a buyer typed, or null. */
export function couponFor(typed) {
  const code = typeof typed === 'string' ? typed.trim().toUpperCase() : ''
  const c = Object.hasOwn(COUPONS, code) ? COUPONS[code] : null
  const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10)
  return c && (!c.until || today <= c.until) ? { code, percent: c.percent, min: c.min, max: c.max } : null
}
