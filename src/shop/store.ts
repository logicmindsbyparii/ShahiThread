import { useSyncExternalStore } from 'react'
import { MAX_LINES, MAX_QTY, unitPrice, type Coupon, type Line } from '../data/prices'
import { policyIds, type PolicyId } from '../data/policies'
import { pieceOf, range, type RangeItem } from '../data/site'

export type Done = { number: string; total: number; method: 'online' | 'cod'; name: string; place: string; pieces: string[]; /** Where the order was emailed, if it was. */ mailed?: string; /** Set when the payment went through but could not be checked. */ unsure?: string }
export type View = { page: 'products'; item: RangeItem | null } | { page: 'bag' } | { page: 'checkout' } | { page: 'done'; order: Done } | { page: 'policy'; id: PolicyId } | { page: 'outfit' }

export type Filter = { who: 'All' | 'Women' | 'Men' | 'Saved'; kind: string; colour: string; /** Rupees, 0 for any. */ upTo: number }

const KEY = 'shahi-bag'
const SAVED = 'shahi-saved'

function saved(): Line[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Line[]
    // Drop anything that has sold out or left the range since the last visit.
    return list.filter((l) => unitPrice(l.id, l.size) !== null && Number.isInteger(l.qty) && l.qty > 0 && l.qty <= MAX_QTY).slice(0, MAX_LINES)
  } catch {
    return []
  }
}

function savedPieces(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(SAVED) ?? '[]')
    return Array.isArray(list) ? range.filter((r) => list.includes(r.id)).map((r) => r.id) : []
  } catch {
    return []
  }
}

/** /returns, /terms and the rest open on their own page. */
const path = location.pathname.replace(/\/$/, '')
const policy = policyIds.find((id) => path === `/${id}`)
const product = range.find((r) => path === `/p/${r.id}`)
const asked: View | null = policy ? { page: 'policy', id: policy } : product ? { page: 'products', item: product } : path.startsWith('/p/') ? { page: 'products', item: null } : path === '/outfit' ? { page: 'outfit' } : null

export type OutfitChoice = { shirt: string; trouser: string }
/** The outfit in a shared link, if it names a shirt and trousers that go together. */
function sharedOutfit(): OutfitChoice {
  const ask = new URLSearchParams(location.search)
  const shirt = pieceOf(ask.get('shirt') ?? '')
  const trouser = pieceOf(ask.get('trouser') ?? '')
  return path === '/outfit' && shirt?.kind === 'Shirts' && trouser?.kind === 'Trousers' && shirt.for === trouser.for ? { shirt: shirt.id, trouser: trouser.id } : { shirt: 'w-shirt-terracotta', trouser: 'w-trouser-olive' }
}

/** The address of a page on the sheet, when it has one of its own. */
export const pathOf = (view: View) => (view.page === 'policy' ? `/${view.id}` : view.page === 'products' && view.item ? `/p/${view.item.id}` : view.page === 'outfit' ? `/outfit?shirt=${state.outfit.shirt}&trouser=${state.outfit.trouser}` : null)

let state: { view: View | null; lines: Line[]; saved: string[]; coupon: Coupon | null; filter: Filter; outfit: OutfitChoice } = { view: asked, lines: saved(), saved: savedPieces(), coupon: null, filter: { who: 'All', kind: '', colour: '', upTo: 0 }, outfit: sharedOutfit() }
const listeners = new Set<() => void>()
const set = (next: Partial<typeof state>) => {
  state = { ...state, ...next }
  if (next.lines || next.saved) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state.lines))
      localStorage.setItem(SAVED, JSON.stringify(state.saved))
    } catch {
      // Private windows may refuse: the bag then lasts until the page closes.
    }
  }
  listeners.forEach((f) => f())
}

export const useShop = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f) }, () => state)

export const openShop = (view: View) => set({ view })
export const closeShop = () => set({ view: null })
export const emptyBag = () => set({ lines: [], coupon: null })
export const setFilter = (filter: Filter) => set({ filter })
export function setOutfit(outfit: OutfitChoice): void {
  set({ outfit })
  // The address keeps up, so it can be copied at any moment.
  if (state.view?.page === 'outfit') history.replaceState(history.state, '', pathOf(state.view))
}
export const setCoupon = (coupon: Coupon | null) => set({ coupon })
export const toggleSaved = (id: string) => set({ saved: state.saved.includes(id) ? state.saved.filter((x) => x !== id) : [...state.saved, id] })

export function setQty(id: string, size: string, qty: number): void {
  set({ lines: qty < 1 ? state.lines.filter((l) => l.id !== id || l.size !== size) : state.lines.map((l) => (l.id === id && l.size === size ? { ...l, qty: Math.min(qty, MAX_QTY) } : l)) })
}

/** False when the bag cannot hold another kind of piece. With `once`, a piece already in the bag is left as it is. */
export function addToBag(id: string, size: string, once = false): boolean {
  const there = state.lines.find((l) => l.id === id && l.size === size)
  if (there) {
    if (!once) setQty(id, size, there.qty + 1)
  }
  else if (state.lines.length >= MAX_LINES) return false
  else set({ lines: [...state.lines, { id, size, qty: 1 }] })
  return true
}

/** Two pieces at once, or neither when the bag cannot hold both. */
export function addBoth(...pair: [string, string][]): boolean {
  const fresh = pair.filter(([id, size]) => !state.lines.some((l) => l.id === id && l.size === size))
  if (state.lines.length + fresh.length > MAX_LINES) return false
  for (const [id, size] of pair) addToBag(id, size)
  return true
}
