import { useEffect, useRef, useState, type KeyboardEvent, type Ref } from 'react'
import { partsFor, pieceOf, priceOf, type RangeItem } from '../data/site'
import type { startOutfit } from '../three/OutfitScene'
import { Share } from './Share'
import { SizeRow } from './SizeRow'
import { addBoth, openShop, setOutfit, useShop } from './store'

/** The figure, in the chosen colours. Falls back to two photos where 3D is not available. */
function Stage({ shirt, trouser }: { shirt: RangeItem; trouser: RangeItem }) {
  const host = useRef<HTMLDivElement>(null)
  const stage = useRef<ReturnType<typeof startOutfit> | null>(null)
  const [state, setState] = useState<'wait' | 'on' | 'flat'>('wait')
  const dress = useRef({ look: 'woman' as 'woman' | 'man', shirt: null as string | null, trouser: null as string | null })
  dress.current = { look: shirt.for === 'Women' ? 'woman' : 'man', shirt: shirt.hex, trouser: trouser.hex }

  useEffect(() => {
    let gone = false
    void (async () => {
      try {
        if (new URLSearchParams(location.search).has('static')) throw new Error('No 3D')
        const { startOutfit } = await import('../three/OutfitScene')
        if (gone) return
        stage.current = startOutfit(host.current!, matchMedia('(prefers-reduced-motion: reduce)').matches)
        await stage.current.wear(dress.current)
        if (!gone) setState('on')
      } catch {
        if (gone) return
        stage.current?.stop()
        stage.current = null
        setState('flat')
      }
    })()
    return () => {
      gone = true
      stage.current?.stop()
      stage.current = null
    }
  }, [])
  useEffect(() => { void stage.current?.wear(dress.current).catch(() => setState('flat')) }, [shirt, trouser])

  return (
    <div ref={host} role="img" aria-label={`${shirt.name}, ${trouser.name}`} className="outfit-stage" data-state={state}>
      {state === 'flat' && <div className="outfit-flat"><img src={shirt.photos[0]!.src} alt="" /><img src={trouser.photos[0]!.src} alt="" /></div>}
      {state === 'on' && <p aria-hidden="true" className="outfit-hint">Drag to turn</p>}
    </div>
  )
}

function Part({ label, choices, chosen, size, onPick, onSize, missing }: { label: string; choices: RangeItem[]; chosen: RangeItem; size: string; onPick: (r: RangeItem) => void; onSize: (s: string) => void; missing: boolean }) {
  const group = useRef<HTMLDivElement>(null)
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (choices.indexOf(chosen) + step + choices.length) % choices.length
    onPick(choices[next]!)
    group.current?.querySelectorAll('button')[next]?.focus()
  }
  return (
    <section className="outfit-part">
      <h3 className="font-semibold text-shahi" aria-live="polite">{label}: {chosen.colour}</h3>
      <div ref={group} role="radiogroup" aria-label={label} onKeyDown={onKey} className="-ml-1.5 mt-1 flex flex-wrap gap-1">
        {choices.map((c) => <button key={c.id} type="button" role="radio" aria-checked={c === chosen} aria-label={c.colour} tabIndex={c === chosen ? 0 : -1} className="swatch" style={{ ['--c' as string]: c.swatch }} onClick={() => onPick(c)} />)}
      </div>
      <SizeRow item={chosen} size={size} onSize={onSize} missing={missing} />
    </section>
  )
}

/** Any shirt with any trousers, seen together before buying. */
export function Outfit({ title }: { title: Ref<HTMLHeadingElement> }) {
  const { outfit } = useShop()
  const shirt = pieceOf(outfit.shirt)
  const trouser = pieceOf(outfit.trouser)
  const [sizes, setSizes] = useState({ shirt: '', trouser: '' })
  const [note, setNote] = useState('')
  const [asked, setAsked] = useState(false)
  const parts = partsFor(shirt.for)
  const of = (r: RangeItem, name: string) => r.sizes.find((s) => s.name === name && !s.gone)
  const a = of(shirt, sizes.shirt)
  const b = of(trouser, sizes.trouser)

  const pick = (next: Partial<typeof outfit>) => { setOutfit({ ...outfit, ...next }); setNote('') }
  const wearer = (who: 'Women' | 'Men') => {
    const p = partsFor(who)
    const same = (list: RangeItem[], r: RangeItem) => (list.find((x) => x.colour === r.colour) ?? list[0]!).id
    setSizes({ shirt: '', trouser: '' })
    setAsked(false)
    pick({ shirt: same(p.shirts, shirt), trouser: same(p.trousers, trouser) })
  }
  const surprise = () => {
    const any = (list: RangeItem[], not: RangeItem) => { const rest = list.filter((r) => r !== not); return rest[Math.floor(Math.random() * rest.length)]!.id }
    pick({ shirt: any(parts.shirts, shirt), trouser: any(parts.trousers, trouser) })
  }
  const add = () => {
    setAsked(true)
    if (!a || !b) return setNote('Please choose a size for both pieces.')
    setNote(addBoth([shirt.id, a.name], [trouser.id, b.name]) ? 'Both pieces are in your cart.' : 'Your cart is full. Please order these pieces first.')
  }
  const change = (part: 'shirt' | 'trouser') => (s: string) => { setSizes({ ...sizes, [part]: s }); setNote('') }

  return (
    <div className="outfit">
      <Stage shirt={shirt} trouser={trouser} />
      <div className="outfit-panel">
        <h2 ref={title} id="range-title" tabIndex={-1} className="display raised look-title">Make your own outfit</h2>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <div role="group" aria-label="Made for" className="filter-who">
            {(['Women', 'Men'] as const).map((w) => <button key={w} type="button" aria-pressed={shirt.for === w} onClick={() => wearer(w)}>{w}</button>)}
          </div>
          <button type="button" onClick={surprise} className="shop-link">Surprise me</button>
        </div>
        <Part label="Shirt" choices={parts.shirts} chosen={shirt} size={sizes.shirt} onPick={(r) => pick({ shirt: r.id })} onSize={change('shirt')} missing={asked && !a} />
        <Part label="Trousers" choices={parts.trousers} chosen={trouser} size={sizes.trouser} onPick={(r) => pick({ trouser: r.id })} onSize={change('trouser')} missing={asked && !b} />
        <p role="status" className="mt-3 min-h-6 font-semibold text-shahi">{note}</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <button type="button" onClick={add} className="button key">{a && b ? `Add both, ${priceOf(a.price! + b.price!)}` : 'Add both to cart'}</button>
          <button type="button" onClick={() => openShop({ page: 'bag' })} className="shop-link">See your cart</button>
          <Share name="My outfit from Shahi Thread" path={`/outfit?shirt=${shirt.id}&trouser=${trouser.id}`} />
        </div>
      </div>
    </div>
  )
}
