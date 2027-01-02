/**
 * Names, prices and sizes. The page and the order server both read this file, so what a buyer
 * sees and what they are charged can never differ. Plain JavaScript, because the server runs it as it is.
 *
 * ALL AMOUNTS AND SIZES ARE SAMPLES: put the real ones here before taking orders.
 */

/** Each size, and how many rupees it adds to the product's price. */
const LETTERS = { S: 0, M: 100, L: 200, XL: 300, XXL: 400 }
const WAISTS = { 28: 0, 30: 100, 32: 200, 34: 300, 36: 400, 38: 500 }

/** `price` is in rupees, for the smallest size. null shows "Price on request" and cannot be ordered online. */
export const PRODUCTS = {
  'w-look': { name: 'The courtyard set', price: 4999, sizes: LETTERS },
  'w-shirt': { name: 'Roll-sleeve shirt', price: 2499, sizes: LETTERS },
  'w-trouser': { name: 'Wide-leg trousers', price: 2799, sizes: LETTERS },
  'm-shirt': { name: 'Camp-collar shirt', price: 2299, sizes: LETTERS },
  'm-trouser': { name: 'Pleated trousers', price: 2699, sizes: WAISTS },
  'm-look': { name: 'The evening walk set', price: 4799, sizes: LETTERS },
}

/** Everything that can be ordered: a product, in a colour where there is a choice. */
export const ITEMS = [
  { id: 'w-look', product: 'w-look' },
  { id: 'm-look', product: 'm-look' },
  { id: 'w-shirt-maroon', product: 'w-shirt', colour: 'Shahi maroon' },
  { id: 'm-shirt-olive', product: 'm-shirt', colour: 'Olive' },
  { id: 'w-shirt-coffee', product: 'w-shirt', colour: 'Coffee' },
  { id: 'm-shirt-sand', product: 'm-shirt', colour: 'Sand' },
  { id: 'w-trouser', product: 'w-trouser' },
  { id: 'm-trouser', product: 'm-trouser' },
  { id: 'w-shirt-terracotta', product: 'w-shirt', colour: 'Terracotta' },
  // Colours offered only on the "Make your own outfit" page. SAMPLES: remove the ones you will not make.
  { id: 'w-shirt-olive', product: 'w-shirt', colour: 'Olive' },
  { id: 'w-shirt-sand', product: 'w-shirt', colour: 'Sand' },
  { id: 'm-shirt-coffee', product: 'm-shirt', colour: 'Coffee' },
  { id: 'm-shirt-maroon', product: 'm-shirt', colour: 'Shahi maroon' },
  { id: 'm-shirt-terracotta', product: 'm-shirt', colour: 'Terracotta' },
  { id: 'w-trouser-olive', product: 'w-trouser', colour: 'Olive' },
  { id: 'w-trouser-coffee', product: 'w-trouser', colour: 'Coffee' },
  { id: 'w-trouser-black', product: 'w-trouser', colour: 'Black' },
  { id: 'm-trouser-olive', product: 'm-trouser', colour: 'Olive' },
  { id: 'm-trouser-coffee', product: 'm-trouser', colour: 'Coffee' },
  { id: 'm-trouser-black', product: 'm-trouser', colour: 'Black' },
]

/**
 * Sizes that have run out, by the ids above, e.g. 'm-look': ['S', 'XL']. Write 'all' when every size is gone.
 * They show as "Sold out" and cannot be ordered. SAMPLE: one size is listed to show how it looks.
 */
export const SOLD_OUT = {
  'm-shirt-sand': ['XXL'],
}
export const isSoldOut = (id, size) => Object.hasOwn(SOLD_OUT, id) && (SOLD_OUT[id] === 'all' || SOLD_OUT[id].includes(String(size)))

/** Rupees added to every order. */
export const DELIVERY = 0
export const MAX_QTY = 10
/** Different lines in one bag. */
export const MAX_LINES = 8

export const nameOf = (item) => PRODUCTS[item.product].name + (item.colour ? ` in ${item.colour}` : '')

/** Price of one piece in one size, or null when it cannot be ordered. */
export function unitPrice(id, size) {
  const item = ITEMS.find((x) => x.id === id)
  const product = item && PRODUCTS[item.product]
  if (!product || product.price === null || !Object.hasOwn(product.sizes, size) || isSoldOut(id, size)) return null
  return product.price + product.sizes[size]
}

/** Rupees a coupon takes off pieces costing this much. 0 when they cost less than it asks for. */
export function discountOf(rule, pieces) {
  if (!rule || pieces < rule.min) return 0
  const off = Math.floor((pieces * rule.percent) / 100)
  return rule.max === null ? off : Math.min(off, rule.max)
}

/** Whole rupees for a bag of { id, size, qty }. Throws on anything that is not on sale. */
export function totalOf(lines) {
  let total = DELIVERY
  for (const l of lines) {
    const price = unitPrice(l.id, l.size)
    if (price === null || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > MAX_QTY) throw new Error('Not on sale')
    total += price * l.qty
  }
  return total
}
