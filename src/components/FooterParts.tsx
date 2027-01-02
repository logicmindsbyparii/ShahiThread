import { useEffect, useRef } from 'react'
import { enquiryLink, site } from '../data/site'

/** Adds `in` to the footer while it is on screen, so its name and links play in each time it is reached. */
export function useArrival() {
  const el = useRef<HTMLElement>(null)
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => el.current?.classList.toggle('in', e!.isIntersecting), { rootMargin: '0px 0px -18% 0px' })
    watch.observe(el.current!)
    return () => watch.disconnect()
  }, [])
  return el
}

/** The brand name, whose letters rise one after another. */
export function FooterName({ className = '' }: { className?: string }) {
  let n = 0
  return (
    <p className={`foot-name font-display uppercase leading-none ${className}`}>
      <span className="sr-only">{site.name}</span>
      {site.name.split(' ').map((word) => (
        <span key={word} aria-hidden="true" className="foot-word">{[...word].map((c, i) => <span key={i} style={{ ['--n' as string]: n++ }}>{c}</span>)}</span>
      ))}
    </p>
  )
}

export const FooterWhatsApp = () => <a href={enquiryLink()} target="_blank" rel="noreferrer" className="button key key-light mt-4 sm:hidden">WhatsApp us</a>
