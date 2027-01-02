import { useEffect, useLayoutEffect, useRef } from 'react'
import { lockScroll, scrollToId } from '../animations/useScroll'
import { story } from '../animations/story'
import { WhatsAppFloat } from '../components/WhatsAppFloat'
import { Bag } from './Bag'
import { BagKey } from './BagKey'
import { Checkout, Thanks } from './Checkout'
import { Outfit } from './Outfit'
import { Policy } from './Policy'
import { Products } from './Products'
import { ShopFooter } from './ShopFooter'
import { policyOf } from '../data/policies'
import { closeShop, pathOf, useShop, type View } from './store'

const HOME_TITLE = 'Shahi Thread | Linen shirts and trousers'

/** Products, bag and checkout, on one sheet of linen over the page. */
export function Shop({ view }: { view: View }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const away = useRef(false)
  const goingTo = useRef('')
  const home = useRef('/')
  useShop()

  useEffect(() => {
    const el = dialog.current!
    lockScroll(true)
    story.paused = true
    // Someone who came straight to a product or to /returns finds the home page underneath.
    if (/^\/(p\/|\w+\/?$)/.test(location.pathname)) {
      if (!history.state?.shop) history.replaceState(null, '', '/')
    } else home.current = location.pathname + location.search + location.hash
    // The phone's back button closes the sheet instead of leaving the site.
    if (!history.state?.shop) history.pushState({ shop: true }, '')
    const back = () => el.close()
    addEventListener('popstate', back)
    return () => {
      removeEventListener('popstate', back)
      lockScroll(false)
      story.paused = false
      document.title = HOME_TITLE
    }
  }, [])

  useEffect(() => {
    history.replaceState({ shop: true }, '', pathOf(view) ?? home.current)
    const own = view.page === 'policy' ? policyOf(view.id).title : view.page === 'products' ? view.item && view.item.name : view.page === 'outfit' ? 'Make your own outfit' : ''
    document.title = own ? `${own} | Shahi Thread` : HOME_TITLE
  }, [view])

  // Every page of the sheet opens at its top, with its title announced.
  useLayoutEffect(() => {
    const el = dialog.current!
    if (!el.open && !away.current) el.showModal()
    el.scrollTo(0, 0)
    title.current?.focus({ preventScroll: true })
  }, [view])

  const aside = (on: boolean) => {
    away.current = on
    if (on) dialog.current?.close()
    else if (dialog.current && !dialog.current.open) dialog.current.showModal()
  }
  const closed = () => {
    // `close` is reported a moment later, by which time the sheet may be back.
    if (away.current || dialog.current?.open) return
    const id = goingTo.current
    // The section is scrolled to once the browser has finished stepping back.
    const go = () => { if (id) setTimeout(() => scrollToId(id), 60) }
    if (history.state?.shop) {
      addEventListener('popstate', go, { once: true })
      history.back()
    } else go()
    closeShop()
  }

  const leave = (id: string) => {
    goingTo.current = id
    dialog.current?.close()
  }
  const toTop = () => dialog.current?.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })

  return (
    <dialog ref={dialog} onClose={closed} aria-labelledby="range-title" data-lenis-prevent className="range">
      <div className="range-page">
      <div className="range-bar">
        <span className="font-display text-lg uppercase tracking-[.04em] text-shahi md:text-[1.375rem]">Shahi Thread</span>
        <div className="flex items-center gap-2.5">
          {(view.page === 'products' || view.page === 'outfit') && <BagKey />}
          <button type="button" onClick={() => dialog.current?.close()} className="key min-h-11 cursor-pointer px-5 text-base font-semibold">Close</button>
        </div>
      </div>
      <div className="mx-auto w-full max-w-[84rem] flex-1 px-5 pb-16 pt-4 md:px-12 md:pt-8">
        {view.page === 'products' && <Products item={view.item} title={title} />}
        {view.page === 'bag' && <Bag title={title} />}
        {view.page === 'checkout' && <Checkout title={title} aside={aside} />}
        {view.page === 'outfit' && <Outfit title={title} />}
        {view.page === 'policy' && <Policy id={view.id} title={title} />}
        {view.page === 'done' && <Thanks order={view.order} title={title} />}
      </div>
      <ShopFooter leave={leave} toTop={toTop} />
      </div>
      {/* Not while paying: there it would only be in the way. */}
      {(view.page === 'products' || view.page === 'outfit' || view.page === 'policy') && <WhatsAppFloat product={view.page === 'products' ? view.item?.name : undefined} />}
    </dialog>
  )
}
