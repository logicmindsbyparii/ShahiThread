import { priceOf, range, type RangeItem } from '../data/site'
import { Heart } from './Heart'
import { Menu } from './Menu'
import { setFilter, useShop, type Filter } from './store'

const who = ['All', 'Women', 'Men', 'Saved'] as const
const kinds = [...new Set(range.map((r) => r.kind))]
const colours = [...new Set(range.map((r) => r.colour))]
/** Every starting price is a possible limit, so this stays right when prices change. */
const limits = [...new Set(range.flatMap((r) => (r.price === null ? [] : [r.price])))].sort((a, b) => a - b).slice(0, -1)

export const filterNothing: Filter = { who: 'All', kind: '', colour: '', upTo: 0 }

export const matches = (f: Filter, saved: readonly string[]) => (r: RangeItem) =>
  (f.who === 'All' || (f.who === 'Saved' ? saved.includes(r.id) : r.for === f.who)) &&
  (!f.kind || r.kind === f.kind) && (!f.colour || r.colour === f.colour) && (!f.upTo || (r.price !== null && r.price <= f.upTo))

function Pick({ label, value, all, options, onPick }: { label: string; value: string; all: string; options: [string, string][]; onPick: (v: string) => void }) {
  return (
    <Menu label={label} value={value} marked={value !== ''} options={[['', all], ...options]} onPick={onPick} />
  )
}

export function Filters({ found }: { found: number }) {
  const { filter: f, saved } = useShop()
  const set = (part: Partial<Filter>) => setFilter({ ...f, ...part })
  const on = f.who !== 'All' || f.kind !== '' || f.colour !== '' || f.upTo > 0
  return (
    <div className="filters">
      <div role="group" aria-label="Show" className="filter-who">
        {who.map((w) => (
          <button key={w} type="button" aria-pressed={f.who === w} onClick={() => set({ who: w })}>
            {w === 'Saved' ? <><Heart full={saved.length > 0} /> Saved{saved.length > 0 && ` ${saved.length}`}</> : w}
          </button>
        ))}
      </div>
      <div className="filter-picks">
        <Pick label="Type" value={f.kind} all="Any type" options={kinds.map((k) => [k, k])} onPick={(kind) => set({ kind })} />
        <Pick label="Colour" value={f.colour} all="Any colour" options={colours.map((c) => [c, c])} onPick={(colour) => set({ colour })} />
        <Pick label="Price" value={f.upTo ? String(f.upTo) : ''} all="Any price" options={limits.map((n) => [String(n), `Up to ${priceOf(n)}`])} onPick={(v) => set({ upTo: Number(v) })} />
      </div>
      <p role="status" className="filter-found">
        {found === 1 ? `${found} product` : `${found} products`}
        {on && <button type="button" onClick={() => setFilter(filterNothing)} className="shop-link ml-4">Clear filters</button>}
      </p>
    </div>
  )
}
