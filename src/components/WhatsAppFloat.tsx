import { enquiryLink } from '../data/site'
import { WhatsAppMark } from './WhatsAppMark'

/** The round WhatsApp button that stays in the corner. On a product it asks about that product. */
export const WhatsAppFloat = ({ product }: { product?: string }) => (
  <a href={enquiryLink(product)} target="_blank" rel="noreferrer" aria-label={product ? `Ask about ${product} on WhatsApp` : 'Chat with us on WhatsApp'} className="wa-float"><WhatsAppMark /></a>
)
