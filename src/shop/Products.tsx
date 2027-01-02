import { useEffect, useRef, useState, type PointerEvent, type Ref } from 'react'
import { detailsOf, enquiryLink, priceFrom, priceOf, range, type RangeItem } from '../data/site'
import { filterNothing, Filters, matches } from './Filters'
import { SaveKey } from './Heart'
import { Pair } from './Pair'
import { Rating, Reviews } from './Reviews'
import { Share } from './Share'
import { SizeGuide } from './SizeGuide'
import { addToBag, openShop, setFilter, useShop } from './store'

/** Four photos in a row: swipe the large one, or choose a small one. */
function Gallery({ item }: { item: RangeItem }) {
  const strip = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const show = (n: number) => {
    const el = strip.current!
    el.scrollTo({ left: n * el.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  return (
    <div className="range-gallery">
      <div ref={strip} className="range-strip" onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {item.photos.map((p) => <img key={p.src} src={p.src} alt={`${item.name}: ${p.label}`} width={800} height={1000} />)}
      </div>
      <div className="range-thumbs">
        {item.photos.map((p, n) => (
          <button key={p.src} type="button" aria-label={`Show photo: ${p.label}`} aria-current={n === at} onClick={() => show(n)}><img src={p.src} alt="" /></button>
        ))}
      </div>
    </div>
  )
}

function Chosen({ item, title }: { item: RangeItem; title: Ref<HTMLHeadingElement> }) {
  const [size, setSize] = useState<RangeItem['sizes'][number] | null>(null)
  const [note, setNote] = useState('')
  const [guide, setGuide] = useState(false)
  const gone = item.sizes.every((s) => s.gone)
  const sizes = useRef<HTMLFieldSetElement>(null)
  const needSize = () => {
    setNote('Please choose a size first.')
    sizes.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    sizes.current?.querySelector<HTMLInputElement>('input:enabled')?.focus({ preventScroll: true })
  }
  const add = (then: 'stay' | 'bag') => {
    if (!size) return needSize()
    if (!addToBag(item.id, size.name, then === 'bag')) setNote('Your cart is full. Please order these pieces first.')
    else if (then === 'bag') openShop({ page: 'bag' })
    else setNote(`Size ${size.name} is in your cart.`)
  }
  return (
    <div className="range-chosen">
      <Gallery item={item} />
      <div>
        <h2 ref={title} id="range-title" tabIndex={-1} className="display raised look-title">{item.name}</h2>
        <Rating item={item} />
        <p className="mt-3 text-[1.5rem] font-semibold text-shahi" aria-live="polite">{size ? priceOf(size.price) : priceFrom(item.price)}</p>
        <p className="body mt-3 max-w-[44ch]!">{item.about}</p>
        <fieldset ref={sizes} className="mt-6">
          <legend className="font-semibold text-shahi">{item.sizeLabel}{size && `: ${size.name}`}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {item.sizes.map((s) => (
              <label key={s.name} className="range-size">
                <input type="radio" name="size" value={s.name} checked={size === s} disabled={s.gone} onChange={() => { setSize(s); setNote('') }} className="sr-only" />
                {s.name}
                {s.price !== null && <small>{s.gone ? 'Sold out' : priceOf(s.price)}</small>}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="button" aria-expanded={guide} aria-controls="size-guide" onClick={() => setGuide(!guide)} className="shop-link mt-1">{guide ? 'Hide size guide' : 'Size guide'}</button>
        {guide && <SizeGuide product={item.product} size={size?.name} />}
        <p role="status" className="mt-3 min-h-6 font-semibold text-shahi">{gone ? 'Sold out for now. Ask us on WhatsApp when it will be back.' : note}</p>
        {!gone && item.price !== null && (
          <div className="buy-actions">
            <button type="button" onClick={() => add('bag')} className="button key">Buy now</button>
            <button type="button" onClick={() => add('stay')} className="button key key-light">Add to cart</button>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-x-6">
          <SaveKey id={item.id} name={item.name} label />
          <Share name={item.name} path={`/p/${item.id}`} />
          <a href={enquiryLink(item.name, size)} target="_blank" rel="noreferrer" className="shop-link">Ask on WhatsApp</a>
        </div>
        {!gone && item.price !== null && <Pair item={item} size={size} needSize={needSize} say={setNote} />}
        <dl className="range-facts">
          {detailsOf(item).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </div>
    </div>
  )
}

/** The close-up opens from wherever the pointer comes in, and closes where it leaves. */
const aim = (e: PointerEvent<HTMLElement>) => {
  if (e.pointerType !== 'mouse') return
  const photo = e.currentTarget.querySelector<HTMLElement>('.range-photo')!
  const r = photo.getBoundingClientRect()
  photo.style.setProperty('--x', `${e.clientX - r.left}px`)
  photo.style.setProperty('--y', `${e.clientY - r.top}px`)
}

/** Photos uncover as they scroll in. Without a mouse, the row in mid-screen shows its close-up for a moment. */
function useCardEffects(shown: string) {
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const ul = list.current
    if (!ul) return
    const root = ul.closest('.range')
    const seen = new IntersectionObserver((all) => {
      for (const e of all) if (e.isIntersecting) {
        e.target.classList.add('seen')
        // Browsers don't lazy-load a fully clipped image in time, so ask for the close-up here.
        e.target.querySelector<HTMLImageElement>('.range-close')!.loading = 'eager'
        seen.unobserve(e.target)
      }
    }, { root, rootMargin: '0px 0px -8% 0px' })
    const middle = new IntersectionObserver((all) => {
      for (const e of all) if (e.isIntersecting) e.target.classList.add('peek')
    }, { root, rootMargin: '-45% 0px -45% 0px' })
    const done = (e: AnimationEvent) => { if (e.animationName === 'peek') (e.target as Element).closest('li')?.classList.remove('peek') }
    const touch = matchMedia('(hover: none) and (prefers-reduced-motion: no-preference)').matches
    for (const li of ul.children) { seen.observe(li); if (touch) middle.observe(li) }
    ul.addEventListener('animationend', done)
    return () => { seen.disconnect(); middle.disconnect(); ul.removeEventListener('animationend', done) }
  }, [shown])
  return list
}

function Card({ item }: { item: RangeItem }) {
  return (
    <button type="button" onClick={() => openShop({ page: 'products', item })} onPointerEnter={aim} onPointerLeave={aim} className="range-card">
      <span className="range-photo">
        <img src={item.photos[0]!.src} alt="" width={800} height={1000} />
        <img src={item.photos[1]!.src} alt="" loading="lazy" width={800} height={1000} className="range-close" />
      </span>
      <span className="mt-3 block text-base font-semibold leading-snug text-shahi md:text-lg"><span className="range-name">{item.name}</span></span>
      <span className="mt-1 block text-base">{item.sizes.every((s) => s.gone) ? 'Sold out' : priceFrom(item.price)}</span>
    </button>
  )
}

/** The chosen product first, everything else below it. */
export function Products({ item, title }: { item: RangeItem | null; title: Ref<HTMLHeadingElement> }) {
  const { filter, saved } = useShop()
  const shown = item ? range.filter((r) => r !== item) : range.filter(matches(filter, saved))
  const list = useCardEffects(shown.map((r) => r.id).join())
  return (
    <>
      {item && <Chosen key={item.id} item={item} title={title} />}
      {item && <Reviews key={`r-${item.id}`} item={item} />}
      {item ? (
        <h3 className="display mt-14 text-[1.75rem] md:mt-20 md:text-[2.25rem]">More to look at</h3>
      ) : (
        <h2 ref={title} id="range-title" tabIndex={-1} className="display raised look-title">All products</h2>
      )}
      {!item && (
        <button type="button" onClick={() => openShop({ page: 'outfit' })} className="outfit-door">
          <span><b className="display">Make your own outfit</b><span>Any shirt with any trousers, in 3D</span></span>
          <span className="button key">Start</span>
        </button>
      )}
      {!item && <Filters found={shown.length} />}
      {!shown.length && (
        <div className="mt-8">
          <p className="body">{filter.who === 'Saved' && !saved.length ? 'Nothing saved yet. Tap the heart on a product to keep it here.' : 'Nothing matches all of these together.'}</p>
          <button type="button" onClick={() => setFilter(filterNothing)} className="button key mt-5">Show all products</button>
        </div>
      )}
      <ul ref={list} className={`mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:mt-8 md:gap-x-8 md:gap-y-12 ${item ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}>
        {shown.map((r) => <li key={r.id} className="relative"><Card item={r} /><SaveKey id={r.id} name={r.name} /></li>)}
      </ul>
    </>
  )
}
