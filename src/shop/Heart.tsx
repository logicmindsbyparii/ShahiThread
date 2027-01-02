import { toggleSaved, useShop } from './store'

export const Heart = ({ full }: { full: boolean }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill={full ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M12 20.5S3.5 15.4 3.5 9.3A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 8.5 2.7c0 6.1-8.5 11.2-8.5 11.2Z" /></svg>
)

/** Saves a product for later, on this device. */
export function SaveKey({ id, name, label = false }: { id: string; name: string; label?: boolean }) {
  const on = useShop().saved.includes(id)
  return (
    <button type="button" aria-pressed={on} aria-label={label ? undefined : `Save ${name}`} onClick={() => toggleSaved(id)} className={label ? 'shop-link gap-2' : 'save-key'}>
      <span key={String(on)} className="save-heart"><Heart full={on} /></span>{label && (on ? 'Saved' : 'Save for later')}
    </button>
  )
}
