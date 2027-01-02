import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

/** A small drop-down list that opens inside the page, so it is never larger than the field it belongs to. */
export function Menu({ label, value, options, onPick, marked }: { label: string; value: string; options: [value: string, name: string][]; onPick: (v: string) => void; marked?: boolean }) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)
  const chosen = Math.max(0, options.findIndex(([v]) => v === value))
  const [at, setAt] = useState(chosen)

  const show = () => { setAt(chosen); setOpen(true) }
  const pick = (i: number) => { setOpen(false); onPick(options[i]![0]) }

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])
  useEffect(() => { if (open) list.current?.children[at]?.scrollIntoView({ block: 'nearest' }) }, [open, at])

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Tab') return setOpen(false)
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (!open) {
      if (step) { e.preventDefault(); show() }
      return
    }
    if (step) setAt(Math.min(options.length - 1, Math.max(0, at + step)))
    else if (e.key === 'Home') setAt(0)
    else if (e.key === 'End') setAt(options.length - 1)
    else if (e.key === 'Enter' || e.key === ' ') pick(at)
    else if (e.key === 'Escape') setOpen(false)
    else return
    // Escape closes this list only, not the whole shop.
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <div ref={root} className="menu" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <button type="button" role="combobox" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`} aria-activedescendant={open ? `${id}-${at}` : undefined} onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKey} className="pick" data-set={marked ? '' : undefined}>
        {options[chosen]?.[1]}
      </button>
      {open && (
        <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} className="menu-list" onPointerDown={(e) => { if (e.pointerType === 'mouse') e.preventDefault() }}>
          {options.map(([v, name], i) => <li key={v} id={`${id}-${i}`} role="option" aria-selected={i === chosen} data-at={i === at ? '' : undefined} onClick={() => pick(i)}>{name}</li>)}
        </ul>
      )}
    </div>
  )
}
