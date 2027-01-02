import { isSoldOut, ITEMS, nameOf, PRODUCTS } from './prices'

/**
 * All copy and contact details live here; names, prices and sizes are in prices.js.
 * Product descriptions, fits and care notes are SAMPLE content based on the two
 * concept photos. Replace them with the real ones before taking orders.
 */
export const site = {
  name: 'Shahi Thread',
  /** The live address, without a slash at the end. Change it when you connect your own domain. */
  url: 'https://shahi-thread.vercel.app',
  /** Country code + number, digits only, e.g. '919876543210'. Empty = WhatsApp asks who to send to. */
  whatsapp: '',
  /** Shown on the contact and policy pages (policies.ts). Anything left empty is not shown. The days are SAMPLES. */
  business: {
    legalName: '',
    email: '',
    phone: '',
    address: '',
    hours: '',
    /** Name and contact of the person who answers complaints. Indian e-commerce rules ask for one. */
    grievanceOfficer: '',
    packDays: '2',
    deliveryDays: '5 to 7',
    returnDays: '7',
    refundDays: '7',
  },
  /** Put a real model in /public/models and set e.g. '/models/garment.glb' to get a full 360° garment. */
  garmentModel: null as string | null,
}

export type ShirtColour = { id: string; name: string; hex: string | null }

/** `hex: null` keeps the photographed colour. */
export const shirtColours: readonly ShirtColour[] = [
  { id: 'coffee', name: 'Coffee', hex: null },
  { id: 'maroon', name: 'Shahi maroon', hex: '#6a1c1e' },
  { id: 'olive', name: 'Olive', hex: '#6b6f4b' },
  { id: 'terracotta', name: 'Terracotta', hex: '#b5654a' },
  { id: 'sand', name: 'Sand', hex: '#cbb491' },
]

export const weaveLines = [
  { title: 'It breathes', body: 'Linen is woven with small gaps between the threads, so air moves through and heat moves out.' },
  { title: 'It softens', body: 'Flax fibre relaxes with every wash. The shirt you wear next summer feels better than the one you bought.' },
  { title: 'It lasts', body: 'Flax is a long, strong fibre, and it is even stronger wet than dry, so it stands up well to washing.' },
] as const

export const flaxSteps = [
  { title: 'Flax', body: 'A slim plant with blue flowers. The fibre runs the full length of its stem.' },
  { title: 'Fibre', body: 'Stems are soaked, broken and combed until only the long, pale strands are left.' },
  { title: 'Thread', body: 'Strands are drawn out and twisted together. The twist is what holds them.' },
  { title: 'Cloth', body: 'Over, under, over, under. Follow the maroon thread and you can see it happen.' },
] as const

export type Product = {
  id: string
  name: string
  detail: string
  for: 'Women' | 'Men'
  image: 'woman' | 'man'
  crop: 'look' | 'shirt' | 'trouser'
  ground: string
  /** In rupees, for the smallest size; larger sizes add to it (see prices.js). null shows "Price on request". */
  price: number | null
}

export const products: readonly Product[] = [
  { id: 'w-look', name: PRODUCTS['w-look']!.name, detail: 'Roll-sleeve shirt with wide-leg trousers', for: 'Women', image: 'woman', crop: 'look', ground: '#d3b893', price: PRODUCTS['w-look']!.price },
  { id: 'w-shirt', name: PRODUCTS['w-shirt']!.name, detail: 'Open collar, tabbed cuffs', for: 'Women', image: 'woman', crop: 'shirt', ground: '#e3d0b6', price: PRODUCTS['w-shirt']!.price },
  { id: 'w-trouser', name: PRODUCTS['w-trouser']!.name, detail: 'Pleated front, full length', for: 'Women', image: 'woman', crop: 'trouser', ground: '#d8a487', price: PRODUCTS['w-trouser']!.price },
  { id: 'm-shirt', name: PRODUCTS['m-shirt']!.name, detail: 'Short turned sleeves, chest pocket', for: 'Men', image: 'man', crop: 'shirt', ground: '#dccdaf', price: PRODUCTS['m-shirt']!.price },
  { id: 'm-trouser', name: PRODUCTS['m-trouser']!.name, detail: 'Straight leg, pressed crease', for: 'Men', image: 'man', crop: 'trouser', ground: '#bcbd98', price: PRODUCTS['m-trouser']!.price },
  { id: 'm-look', name: PRODUCTS['m-look']!.name, detail: 'Camp-collar shirt with pleated trousers', for: 'Men', image: 'man', crop: 'look', ground: '#d3b893', price: PRODUCTS['m-look']!.price },
]

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
export const priceOf = (price: number | null) => (price === null ? 'Price on request' : rupees.format(price))
/** Before a size is chosen. */
export const priceFrom = (price: number | null) => (price === null ? priceOf(null) : `From ${priceOf(price)}`)

const CARE = 'Wash cool with like colours. Dry in the shade. Iron while still damp.'

/** What a buyer asks about each product. SAMPLE details: check them against the real garments. */
const facts: Record<string, { sizeLabel: string; about: string; fit: string; colour: string; includes?: string; views: [string, string, string, string] }> = {
  'w-look': { sizeLabel: 'Size', about: 'An open-collar shirt and high-waisted wide trousers, made to be worn together or apart.', fit: 'Relaxed shirt, wide leg', colour: 'Coffee shirt, natural trousers', includes: 'Shirt and trousers', views: ['Full outfit', 'The shirt', 'Pleated waist', 'Wide hem'] },
  'm-look': { sizeLabel: 'Size', about: 'A short-sleeved camp-collar shirt with pleated straight trousers, for warm evenings.', fit: 'Relaxed shirt, straight leg', colour: 'Coffee shirt, natural trousers', includes: 'Shirt and trousers', views: ['Full outfit', 'The shirt', 'Pleated waist', 'Straight leg'] },
  'w-shirt': { sizeLabel: 'Size', about: 'Sleeves roll up and button in place with a tab. The hem is curved, so it can be worn out or tucked in.', fit: 'Relaxed', colour: '', views: ['Front', 'Open collar', 'Tabbed cuff', 'Curved hem'] },
  'm-shirt': { sizeLabel: 'Size', about: 'A flat open collar, turned-up sleeves and one chest pocket. Made to be worn untucked.', fit: 'Relaxed', colour: '', views: ['Front', 'Camp collar', 'Turned sleeve', 'Hem'] },
  'w-trouser': { sizeLabel: 'Size', about: 'Pleats at the front give room at the hip, then the leg falls wide to the floor.', fit: 'High waist, wide leg', colour: 'Natural', views: ['Front', 'Pleated waist', 'How it falls', 'Wide hem'] },
  'm-trouser': { sizeLabel: 'Waist, in inches', about: 'A pleated front and a pressed crease keep the line sharp while the linen stays light.', fit: 'Straight leg', colour: 'Natural', views: ['Front', 'Pleated waist', 'Pressed crease', 'Straight leg'] },
}

/** One product in one colour, with four photos in /images/range. `tile` is its place on the sheet of eight photos in the closing 3D rings. */
export type RangeItem = { id: string; product: string; for: 'Women' | 'Men'; kind: 'Shirts' | 'Trousers' | 'Sets'; colour: string; /** The dye for the 3D figure. null is the cloth as photographed. */ hex: string | null; /** What its colour button shows. */ swatch: string; /** Ids of pieces to wear it with. */ goesWith: string[]; name: string; detail: string; price: number | null; tile?: number; about: string; sizes: { name: string; price: number | null; gone: boolean }[]; sizeLabel: string; photos: { src: string; label: string }[] }

const KINDS = { look: 'Sets', shirt: 'Shirts', trouser: 'Trousers' } as const
/** Which product each one is worn with, in every colour it comes in. Sets are complete already. */
const PAIRS: Record<string, string> = { 'w-shirt': 'w-trouser', 'w-trouser': 'w-shirt', 'm-shirt': 'm-trouser', 'm-trouser': 'm-shirt' }

/** Trouser dyes. Shirts use `shirtColours`. */
const TROUSER_DYES: Record<string, string> = { Olive: '#6b6f4b', Coffee: '#4b2f1f', Black: '#262423' }

const piece = (id: string, tile?: number): RangeItem => {
  const item = ITEMS.find((x) => x.id === id)!
  const { product, colour } = item
  const p = products.find((x) => x.id === product)!
  const f = facts[product]!
  const shade = colour ?? f.colour.split(' ')[0]!
  const hex = p.crop === 'trouser' ? (TROUSER_DYES[shade] ?? null) : (shirtColours.find((c) => c.name === shade)?.hex ?? null)
  return { id, product, for: p.for, kind: KINDS[p.crop], colour: shade, hex, swatch: hex ?? (p.crop === 'trouser' ? '#e9dfcf' : '#4b2f1f'), goesWith: ITEMS.filter((x) => x.product === PAIRS[product]).map((x) => x.id), name: nameOf(item), detail: p.detail, price: p.price, tile, about: f.about, sizes: Object.entries(PRODUCTS[product]!.sizes).map(([name, more]) => ({ name, price: p.price === null ? null : p.price + more, gone: isSoldOut(id, name) })), sizeLabel: f.sizeLabel, photos: f.views.map((label, n) => ({ src: `/images/range/${id}-${n + 1}.webp`, label })) }
}

/** The rows under a product. */
export function detailsOf(item: RangeItem): [string, string][] {
  const f = facts[item.product]!
  return [
    ['Fabric', 'Linen'],
    ['Colour', item.kind === 'Sets' ? f.colour : item.colour],
    ['Fit', f.fit],
    ['Made with', item.detail],
    ...(f.includes ? [['In the set', f.includes] as [string, string]] : []),
    ['Made for', item.for],
    ['Care', CARE],
    ['Delivery', `${site.business.deliveryDays} working days after packing`],
    ['Returns', `Within ${site.business.returnDays} days, unworn with tags`],
  ]
}

/** Everything on sale, colour by colour. Names and prices come from `products`. */
export const range: readonly RangeItem[] = [
  piece('w-look', 0),
  piece('m-look', 4),
  piece('w-shirt-maroon', 7),
  piece('m-shirt-olive', 1),
  piece('w-shirt-coffee', 6),
  piece('m-shirt-sand', 3),
  piece('w-trouser', 2),
  piece('m-trouser', 5),
  piece('w-shirt-terracotta'),
]

/** Everything that can be ordered, with the extra colours of the outfit page. Those have one photo each. */
const pieces: readonly RangeItem[] = ITEMS.map(({ id }) => {
  const listed = range.find((r) => r.id === id)
  if (listed) return listed
  const extra = piece(id)
  return { ...extra, photos: extra.photos.slice(0, 1) }
})
export const pieceOf = (id: string) => pieces.find((p) => p.id === id)!
/** What the outfit page offers, one of each colour. */
export const partsFor = (who: 'Women' | 'Men') => {
  const of = (kind: RangeItem['kind']) => pieces.filter((p) => p.for === who && p.kind === kind)
  return { shirts: of('Shirts'), trousers: of('Trousers') }
}

export const callouts = [
  { id: 'w-collar', look: 'woman', label: 'Open collar', at: [0.0, 1.36, 0.16], side: 'left' },
  { id: 'w-cuff', look: 'woman', label: 'Tabbed cuff', at: [-0.43, 0.9, 0.1], side: 'left' },
  { id: 'w-leg', look: 'woman', label: 'Wide leg', at: [0.2, -0.35, 0.2], side: 'right' },
  { id: 'm-collar', look: 'man', label: 'Camp collar', at: [0.05, 1.33, 0.16], side: 'right' },
  { id: 'm-cuff', look: 'man', label: 'Short sleeve', at: [0.5, 0.93, 0.1], side: 'right' },
  { id: 'm-crease', look: 'man', label: 'Crease', at: [-0.2, -0.45, 0.16], side: 'left' },
] as const

export function enquiryLink(product?: string, size?: { name: string; price: number | null } | null): string {
  const text = product ? `Hello Shahi Thread, I would like to ${size ? `order: ${product}, size ${size.name}${size.price === null ? '' : `, ${priceOf(size.price)}`}` : `know more about: ${product}`}` : 'Hello Shahi Thread, I would like to know more about your linen.'
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`
}
