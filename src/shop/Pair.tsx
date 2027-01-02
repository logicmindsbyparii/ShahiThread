import { useState } from 'react'
import { priceOf, range, type RangeItem } from '../data/site'
import { Menu } from './Menu'
import { SizeRow } from './SizeRow'
import { addBoth, openShop } from './store'

/** A matching piece that goes into the bag together with this one. `size` is the one chosen for `item`. */
export function Pair({ item, size, needSize, say }: { item: RangeItem; size: RangeItem['sizes'][number] | null; needSize: () => void; say: (note: string) => void }) {
  const choices = range.filter((r) => item.goesWith.includes(r.id) && r.price !== null && r.sizes.some((s) => !s.gone))
  const [id, setId] = useState(choices[0]?.id)
  const [other, setOther] = useState('')
  const [missing, setMissing] = useState(false)
  const match = choices.find((r) => r.id === id)
  if (!match) return null
  const second = match.sizes.find((s) => s.name === other && !s.gone)
  const add = () => {
    if (!size) return needSize()
    if (!second) return setMissing(true)
    say(addBoth([item.id, size.name], [match.id, second.name]) ? 'Both pieces are in your cart.' : 'Your cart is full. Please order these pieces first.')
  }
  return (
    <section aria-label="Complete the look" className="pair">
      <h3 className="font-semibold text-shahi">Complete the look</h3>
      <div className="pair-body">
        <button type="button" aria-label={`See ${match.name}`} onClick={() => openShop({ page: 'products', item: match })} className="pair-photo"><img src={match.photos[0]!.src} alt="" width={800} height={1000} /></button>
        <div className="min-w-0">
          {choices.length > 1 ? (
            <Menu label="Matching piece" value={match.id} options={choices.map((c) => [c.id, c.name])} onPick={(v) => { setId(v); setOther(''); setMissing(false) }} />
          ) : <p className="font-semibold">{match.name}</p>}
        </div>
        <SizeRow item={match} size={other} onSize={(s) => { setOther(s); setMissing(false) }} missing={missing} />
      </div>
      {missing && <p role="alert" className="mt-2 font-semibold text-shahi">{match.kind === 'Trousers' ? 'Choose a size for the trousers too.' : 'Choose a size for the shirt too.'}</p>}
      <button type="button" onClick={add} className="button key key-light pair-add">{size && second ? `Add both, ${priceOf(size.price! + second.price!)}` : 'Add both to cart'}</button>
    </section>
  )
}
