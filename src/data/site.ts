/**
 * All copy, products and contact details live here.
 * Product names and descriptions are SAMPLE content based on the two concept
 * photos. Replace them, and add prices, when the real range is ready.
 */
export const site = {
  name: 'Shahi Thread',
  /** Country code + number, digits only, e.g. '919876543210'. Empty = WhatsApp asks who to send to. */
  whatsapp: '',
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
  /** In rupees. null shows "Price on request". */
  price: number | null
}

export const products: readonly Product[] = [
  { id: 'w-look', name: 'The courtyard set', detail: 'Roll-sleeve shirt with wide-leg trousers', for: 'Women', image: 'woman', crop: 'look', ground: '#d3b893', price: null },
  { id: 'w-shirt', name: 'Roll-sleeve shirt', detail: 'Open collar, tabbed cuffs', for: 'Women', image: 'woman', crop: 'shirt', ground: '#e3d0b6', price: null },
  { id: 'w-trouser', name: 'Wide-leg trousers', detail: 'Pleated front, full length', for: 'Women', image: 'woman', crop: 'trouser', ground: '#d8a487', price: null },
  { id: 'm-shirt', name: 'Camp-collar shirt', detail: 'Short turned sleeves, chest pocket', for: 'Men', image: 'man', crop: 'shirt', ground: '#dccdaf', price: null },
  { id: 'm-trouser', name: 'Pleated trousers', detail: 'Straight leg, pressed crease', for: 'Men', image: 'man', crop: 'trouser', ground: '#bcbd98', price: null },
  { id: 'm-look', name: 'The evening walk set', detail: 'Camp-collar shirt with pleated trousers', for: 'Men', image: 'man', crop: 'look', ground: '#d3b893', price: null },
]

export const callouts = [
  { id: 'w-collar', look: 'woman', label: 'Open collar', at: [0.0, 1.36, 0.16], side: 'left' },
  { id: 'w-cuff', look: 'woman', label: 'Tabbed cuff', at: [-0.43, 0.9, 0.1], side: 'left' },
  { id: 'w-leg', look: 'woman', label: 'Wide leg', at: [0.2, -0.35, 0.2], side: 'right' },
  { id: 'm-collar', look: 'man', label: 'Camp collar', at: [0.05, 1.33, 0.16], side: 'right' },
  { id: 'm-cuff', look: 'man', label: 'Short sleeve', at: [0.5, 0.93, 0.1], side: 'right' },
  { id: 'm-crease', look: 'man', label: 'Crease', at: [-0.2, -0.45, 0.16], side: 'left' },
] as const

export function enquiryLink(product?: string): string {
  const text = product ? `Hello Shahi Thread, I would like to know more about: ${product}` : 'Hello Shahi Thread, I would like to know more about your linen.'
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`
}
