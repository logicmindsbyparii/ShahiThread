import { useState } from 'react'

/** The phone's own share menu where there is one, otherwise the link is copied. */
export function Share({ name, path }: { name: string; path: string }) {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const url = location.origin + path
    try {
      if (navigator.share) await navigator.share({ title: name, url })
      else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
        setTimeout(() => setCopied(false), 2500)
      }
    } catch {
      // The buyer closed the share menu.
    }
  }
  return <button type="button" onClick={() => void share()} className="shop-link"><span aria-live="polite">{copied ? 'Link copied' : 'Share'}</span></button>
}
