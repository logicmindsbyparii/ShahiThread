import { useEffect, useRef, useState } from 'react'
import { pieceOf, priceFrom, priceOf } from '../data/site'
import { addToBag, openShop } from '../shop/store'
import { outfits, turntable } from '../three/turntable'
import { useFront } from './Turntable'

/** Buys the shirt that stands in front. The outfits wait while this is in use. */
export function HeroBuy() {
  const item = pieceOf(outfits[useFront()]!.id)
  const [step, setStep] = useState<'rest' | 'size' | 'added'>('rest')
  const [note, setNote] = useState('')
  const [over, setOver] = useState(false)
  const row = useRef<HTMLDivElement>(null)
  const moved = useRef(false)

  useEffect(() => {
    turntable.hold = over || step !== 'rest'
    return () => { turntable.hold = false }
  }, [over, step])
  useEffect(() => {
    // Keep the keyboard where the pressed button was.
    if (moved.current) row.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true })
    moved.current = false
    if (step !== 'added') return
    const id = setTimeout(() => setStep('rest'), 6000)
    return () => clearTimeout(id)
  }, [step])

  const to = (next: typeof step) => { moved.current = true; setStep(next) }
  const add = (size: string) => {
    setNote(addToBag(item.id, size) ? `${item.name}, size ${size}, is in your cart.` : 'Your cart is full. Please order these pieces first.')
    to('added')
  }

  return (
    <div onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOver(true) }} onPointerLeave={() => setOver(false)} onKeyDown={(e) => { if (e.key === 'Escape' && step === 'size') to('rest') }}>
      <p role={step === 'added' ? 'status' : undefined} className={`body hero-line mt-3 wide:mt-5 ${step === 'rest' ? '' : 'font-semibold text-shahi!'}`}>
        {step === 'rest' ? 'Linen shirts and trousers for women and men, cut loose and made for warm days.' : step === 'size' ? `${item.name}, ${priceFrom(item.price).replace('From', 'from')}. Choose your size.` : note}
      </p>
      <div ref={row} className="hero-buy mt-4 wide:mt-10">
        <div className="cloth" data-step={step} data-pale={item.colour === 'Sand' ? '' : undefined} style={{ ['--dye' as string]: item.swatch }}>
          <span key={item.id} aria-hidden="true" className="cloth-dye" />
          <img key={`${item.id}-shirt`} src={`/images/pop/${item.id}.webp`} alt="" width={226} height={260} className="cloth-shirt" />
          {step === 'size' ? (
            <div role="group" aria-label={`Size for ${item.name}`} className="cloth-sizes">
              {item.sizes.map((s) => <button key={s.name} type="button" disabled={s.gone} aria-label={`${s.name}, ${s.gone ? 'Sold out' : priceOf(s.price)}`} onClick={() => add(s.name)}>{s.name}</button>)}
              <button type="button" aria-label="Cancel" onClick={() => to('rest')} className="cloth-cancel"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13" /></svg></button>
            </div>
          ) : step === 'added'
            ? <button type="button" onClick={() => { setStep('rest'); openShop({ page: 'bag' }) }} className="cloth-press"><b>View cart</b></button>
            : <button type="button" onClick={() => to('size')} aria-label={`Add to cart: ${item.name}`} className="cloth-press"><b>Add to cart</b><small>{priceFrom(item.price)}</small></button>}
        </div>
      </div>
    </div>
  )
}
