import { FooterName, FooterWhatsApp, useArrival } from '../components/FooterParts'
import { navLinks, SolidMark } from '../components/Header'
import { enquiryLink, site } from '../data/site'
import { PolicyLinks } from './Policy'
import { openShop } from './store'

/** The site's footer, at the end of every shop page. `leave` closes the sheet and goes to a section of the home page. */
export function ShopFooter({ leave, toTop }: { leave: (id: string) => void; toTop: () => void }) {
  const footer = useArrival()
  return (
    <footer ref={footer} className="shop-footer on-dark">
      <div className="relative mx-auto max-w-[84rem] px-5 pb-5 pt-12 md:px-12 md:pt-16">
        <div className="grid items-center gap-7 md:grid-cols-[1fr_auto]">
          <div className="justify-self-center md:order-2 md:pr-8"><SolidMark turns={0} /></div>
          <div>
            <div className="foot-brand">
              <FooterName className="text-[clamp(2.3rem,4vw,3.25rem)]" />
              <p className="mt-3 text-lg text-sand md:text-xl">Every thread tells a Shahi story</p>
              <FooterWhatsApp />
            </div>
            <div className="foot-links">
              <nav aria-label="Shop footer">
                {navLinks.map((l) => <button key={l.id} type="button" onClick={() => leave(l.id)} className="foot-link">{l.label}</button>)}
                <button type="button" onClick={() => openShop({ page: 'products', item: null })} className="foot-link">All products</button>
              </nav>
              <PolicyLinks className="text-sand" />
            </div>
          </div>
        </div>
        <div className="foot-end text-sand">
          <p>© {new Date().getFullYear()} {site.name}</p>
          <a href={enquiryLink()} target="_blank" rel="noreferrer" className="foot-link font-semibold text-linen max-sm:hidden!">WhatsApp us</a>
          <button type="button" onClick={toTop} className="foot-link font-semibold text-linen">Back to top</button>
        </div>
      </div>
    </footer>
  )
}
