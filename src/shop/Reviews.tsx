import { useState, type FormEvent } from 'react'
import { average, reviewsOf } from '../data/reviews'
import { enquiryLink, range, type RangeItem } from '../data/site'

const listFor = (item: RangeItem) => reviewsOf(range.filter((r) => r.product === item.product).map((r) => r.id))
const Stars = ({ n }: { n: number }) => <span role="img" aria-label={`${n} out of 5 stars`} className="stars">{'★'.repeat(Math.floor(n))}<i>{'★'.repeat(5 - Math.floor(n))}</i></span>

export function Rating({ item }: { item: RangeItem }) {
  const list = listFor(item)
  return list.length ? <p className="mt-2"><Stars n={average(list)} /> {list.length === 1 ? `${average(list)} from ${list.length} review` : `${average(list)} from ${list.length} reviews`}</p> : null
}

/** A smaller JPEG, without the place and date a phone writes into its photos. */
async function shrink(file: File): Promise<string> {
  const pic = await createImageBitmap(file)
  const k = Math.min(1, 1100 / Math.max(pic.width, pic.height))
  const c = document.createElement('canvas')
  c.width = Math.round(pic.width * k)
  c.height = Math.round(pic.height * k)
  c.getContext('2d')!.drawImage(pic, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.8).split(',')[1]!
}

function Write({ item }: { item: RangeItem }) {
  const [state, setState] = useState<'' | 'busy' | 'sent'>('')
  const [error, setError] = useState('')
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (state) return
    const form = new FormData(e.currentTarget)
    const file = form.get('photo') as File
    setState('busy')
    setError('')
    try {
      const photo = file.size ? await shrink(file).catch(() => { throw new Error('That photo could not be read. Please try another one.') }) : ''
      const body = { item: item.id, stars: Number(form.get('stars')), name: form.get('name'), number: form.get('number'), phone: form.get('phone'), text: form.get('text'), photo }
      const res = await fetch('/api/review', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
      if (!res?.ok) throw new Error((await res?.json().catch(() => null))?.error ?? 'We could not reach the shop. Please check your connection and try again.')
      setState('sent')
    } catch (x) {
      setError((x as Error).message)
      setState('')
    }
  }
  if (state === 'sent') return <p role="status" className="notice mt-4">Thank you. Your review has reached us and will appear here once we have read it.</p>
  return (
    <form onSubmit={submit} className="mt-4 max-w-[40rem]">
      <fieldset className="star-pick">
        <legend className="font-medium">Your rating</legend>
        {/* Highest first, so the stars before the chosen one can be filled with CSS alone. */}
        {[5, 4, 3, 2, 1].map((n) => <label key={n}><input type="radio" name="stars" value={n} required className="sr-only" /><span aria-hidden="true">★</span><span className="sr-only">{`${n} out of 5 stars`}</span></label>)}
      </fieldset>
      <div className="fields">
        <label className="field field-wide"><span>Your review</span><textarea name="text" required minLength={10} maxLength={600} rows={4} /></label>
        <label className="field field-wide"><span>Your name, as it should appear</span><input name="name" autoComplete="given-name" required minLength={2} maxLength={40} /></label>
        <label className="field"><span>Order number</span><input name="number" placeholder="ST-" required maxLength={20} autoCapitalize="characters" /></label>
        <label className="field"><span>Mobile number on the order</span><input name="phone" type="tel" autoComplete="tel" required maxLength={18} /></label>
        <label className="field field-wide"><span>Photo (optional)</span><input name="photo" type="file" accept="image/*" /></label>
      </div>
      <p className="mt-3">Your order and mobile number are only used to check that you bought this piece. They are not shown.</p>
      <p role="alert" className="mt-2 font-semibold text-shahi">{error}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-5">
        <button type="submit" disabled={state === 'busy'} className="button key disabled:opacity-60">{state === 'busy' ? 'Sending…' : 'Send review'}</button>
        <a href={enquiryLink(item.name)} target="_blank" rel="noreferrer" className="shop-link">Send on WhatsApp instead</a>
      </div>
    </form>
  )
}

export function Reviews({ item }: { item: RangeItem }) {
  const list = listFor(item)
  const [writing, setWriting] = useState(false)
  return (
    <section className="mt-14 md:mt-20">
      <h3 className="display text-[1.75rem] md:text-[2.25rem]">Reviews</h3>
      {list.length ? <Rating item={item} /> : <p className="mt-2">No reviews yet. If you have bought this, yours can be the first.</p>}
      {list.length > 0 && (
        <ul className="review-list">
          {[...list].sort((a, b) => b.date.localeCompare(a.date)).map((r) => (
            <li key={r.name + r.date + r.text}>
              <Stars n={r.stars} />
              <p className="mt-1">{r.text}</p>
              {r.photo && <img src={r.photo} alt={`Photo from ${r.name}`} loading="lazy" />}
              <p className="mt-2 font-semibold text-shahi">{r.name}</p>
              <p className="text-[.9375rem]">Bought this · {new Date(`${r.date}T00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </li>
          ))}
        </ul>
      )}
      {writing ? <Write item={item} /> : <button type="button" onClick={() => setWriting(true)} className="button key key-light mt-4">Write a review</button>}
    </section>
  )
}
