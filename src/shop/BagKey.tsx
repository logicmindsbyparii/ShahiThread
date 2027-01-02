import { openShop, useShop } from './store'

/** Opens the bag, and shows how many pieces are in it. */
export function BagKey({ className = '' }: { className?: string }) {
  const count = useShop().lines.reduce((n, l) => n + l.qty, 0)
  return (
    <button type="button" onClick={() => openShop({ page: 'bag' })} aria-label={count ? `Your cart, pieces: ${count}` : 'Your cart, empty'} className={`key key-light bag-key ${className}`}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M5 8h14l1 12H4L5 8Z" /><path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5" /></svg>
      {count > 0 && <b key={count}>{count}</b>}
    </button>
  )
}
