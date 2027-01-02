import { useEffect, type MouseEvent, type PointerEvent } from 'react'
import { enquiryLink, range } from '../data/site'
import { rings, tileAt } from '../three/rings'
import { openShop } from '../shop/store'

const onControl = (e: MouseEvent) => e.target instanceof Element && e.target.closest('a, button') !== null

export function Closing({ webgl }: { webgl: boolean }) {
  useEffect(() => () => { rings.hot = -1 }, [])

  const point = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return
    rings.hot = onControl(e) ? -1 : rings.pick(e.clientX, e.clientY)
    e.currentTarget.style.cursor = rings.hot < 0 ? '' : 'pointer'
  }
  const leave = (e: PointerEvent<HTMLElement>) => {
    rings.hot = -1
    e.currentTarget.style.cursor = ''
  }
  const open = (e: MouseEvent) => {
    if (onControl(e)) return
    const index = rings.pick(e.clientX, e.clientY)
    if (index < 0) return
    openShop({ page: 'products', item: range.find((r) => r.tile === tileAt(index)) ?? null })
  }

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative h-[130vh]">
      <div onClick={webgl ? open : undefined} onPointerMove={webgl ? point : undefined} onPointerLeave={leave} className="pin dusk flex items-end px-5 pb-7 md:px-12 md:pb-12 wide:items-center wide:px-12 wide:pb-0">
        {!webgl && <img src="/images/shirt-man.webp" alt="Olive linen shirt with a camp collar" className="absolute right-[12%] top-[16%] hidden h-[68%] wide:block" />}
        <div className="closing-copy w-full wide:max-w-[36vw]">
          <h2 id="contact-title" className="display raised headline">Find your linen</h2>
          <p className="body mt-4 wide:mt-5">{webgl ? 'Tap any piece to see it up close, or message us and we will help you choose.' : 'Tell us your size and the colour you like. We will help you choose.'}</p>
          <div className="closing-actions mt-5 wide:mt-7">
            <button type="button" onClick={() => openShop({ page: 'products', item: null })} className="button key cursor-pointer">View all products</button>
            <a href={enquiryLink()} target="_blank" rel="noreferrer" className="button key key-light">WhatsApp us</a>
          </div>
        </div>
      </div>
    </section>
  )
}
