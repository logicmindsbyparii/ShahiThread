import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { policyIds, policyOf } from './src/data/policies'
import { average, reviewsOf } from './src/data/reviews'
import { priceFrom, range, site, type RangeItem } from './src/data/site'

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

/** What Google needs to show a price beside the result. */
function facts(item: RangeItem, url: string, image: string): string {
  const prices = item.sizes.flatMap((s) => (s.price === null ? [] : [s.price]))
  const list = reviewsOf(range.filter((r) => r.product === item.product).map((r) => r.id))
  const data = {
    '@context': 'https://schema.org', '@type': 'Product', name: item.name, description: item.about, image, url, color: item.colour, material: 'Linen', sku: item.id, brand: { '@type': 'Brand', name: site.name },
    ...(prices.length && { offers: { '@type': 'AggregateOffer', priceCurrency: 'INR', lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: prices.length, availability: `https://schema.org/${item.sizes.every((s) => s.gone) ? 'OutOfStock' : 'InStock'}` } }),
    ...(list.length && { aggregateRating: { '@type': 'AggregateRating', ratingValue: average(list), reviewCount: list.length } }),
  }
  return `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`
}

/**
 * WhatsApp and Google read a page without running it, so each product and policy gets its own copy of
 * index.html with its own title, picture and price. Runs at the end of every build.
 */
export function sharePages(): Plugin {
  return {
    name: 'share-pages',
    apply: 'build',
    writeBundle({ dir }) {
      const html = fs.readFileSync(path.join(dir!, 'index.html'), 'utf8')
      const write = (at: string, title: string, about: string, image: string, extra = '') => {
        const url = site.url + at
        const head = `<title>${esc(title)}</title>
    <meta name="description" content="${esc(about)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${esc(site.name)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(about)}" />
    <meta property="og:image" content="${image}" />
    <meta name="twitter:card" content="summary_large_image" />${extra}`
        const page = html.replace(/<title>[\s\S]*?<\/title>/, '').replace(/\s*<meta (?:name="(?:description|twitter:card)"|property="og:\w+")[^>]*>/g, '').replace('</head>', () => `  ${head}\n  </head>`)
        const file = path.join(dir!, at, 'index.html')
        fs.mkdirSync(path.dirname(file), { recursive: true })
        fs.writeFileSync(file, page)
      }
      const main = `${site.url}/images/share/home.jpg`
      for (const r of range) {
        const image = `${site.url}/images/share/${r.id}.jpg`
        write(`/p/${r.id}`, `${r.name} | ${site.name}`, `${priceFrom(r.price)}. ${r.about}`, image, facts(r, `${site.url}/p/${r.id}`, image))
      }
      for (const id of policyIds) write(`/${id}`, `${policyOf(id).title} | ${site.name}`, policyOf(id).parts[0]!.text[0]!, main)
      write('/outfit', `Make your own outfit | ${site.name}`, 'Any linen shirt with any trousers. Choose the colours and see them together in 3D.', main)
      write('/', 'Shahi Thread | Linen shirts and trousers', 'Linen shirts and trousers for women and men. Every thread tells a Shahi story.', main)
      const all = ['/', '/outfit', ...range.map((r) => `/p/${r.id}`), ...policyIds.map((id) => `/${id}`)]
      fs.writeFileSync(path.join(dir!, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${all.map((u) => `<url><loc>${site.url}${u}</loc></url>`).join('')}</urlset>\n`)
      fs.writeFileSync(path.join(dir!, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${site.url}/sitemap.xml\n`)
    },
  }
}
