import type { Ref } from 'react'
import { contactLines, names, policyIds, policyOf, type PolicyId } from '../data/policies'
import { enquiryLink } from '../data/site'
import { openShop } from './store'

/** A link with a real address, so it can be shared and opened in a new tab. In this tab it opens on the sheet. */
export function PolicyLink({ id, className }: { id: PolicyId; className?: string }) {
  return (
    <a href={`/${id}`} className={className} onClick={(e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      openShop({ page: 'policy', id })
    }}>{names[id]}</a>
  )
}

export const PolicyLinks = ({ className }: { className?: string }) => (
  <nav aria-label="Shop rules" className={className}>
    {policyIds.map((id) => <PolicyLink key={id} id={id} className="foot-link" />)}
  </nav>
)

export function Policy({ id, title }: { id: PolicyId; title: Ref<HTMLHeadingElement> }) {
  const p = policyOf(id)
  return (
    <article className="policy">
      <h2 ref={title} id="range-title" tabIndex={-1} className="display raised look-title">{p.title}</h2>
      {id === 'contact' && (
        <>
          {contactLines.length > 0 && (
            <dl className="range-facts">
              {contactLines.map(([k, v, href]) => <div key={k}><dt>{k}</dt><dd>{href ? <a href={href} className="underline underline-offset-4">{v}</a> : v}</dd></div>)}
            </dl>
          )}
          <a href={enquiryLink()} target="_blank" rel="noreferrer" className="button key mt-6">WhatsApp us</a>
        </>
      )}
      {p.parts.map((s) => (
        <section key={s.heading}>
          <h3>{s.heading}</h3>
          {s.text.map((line) => <p key={line}>{line}</p>)}
        </section>
      ))}
    </article>
  )
}
