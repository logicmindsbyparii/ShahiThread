import { DELIVERY } from './prices'
import { priceOf, site } from './site'

/**
 * The shop's rules. SAMPLE wording and SAMPLE days: read every line, change what is not true for
 * your shop, and have someone who knows Indian consumer law check it before taking orders.
 * The days and contact details come from `business` in site.ts.
 */
const b = site.business
export const policyIds = ['delivery', 'returns', 'privacy', 'terms', 'contact'] as const
export type PolicyId = (typeof policyIds)[number]
/** Link names. */
export const names: Record<PolicyId, string> = { delivery: 'Delivery', returns: 'Returns', privacy: 'Privacy', terms: 'Terms', contact: 'Contact' }
export type Policy = { title: string; parts: { heading: string; text: string[] }[] }

const reach = b.email ? `Write to ${b.email}` : 'Message us on WhatsApp'

const policies: Record<PolicyId, Policy> = {
  delivery: {
    title: 'Delivery',
    parts: [
      { heading: 'Where we deliver', text: ['We deliver across India, to any address with a working PIN code that our courier serves.'] },
      { heading: 'How long it takes', text: [`We pack your order within ${b.packDays} working days. It usually reaches you ${b.deliveryDays} working days after that.`, 'Remote areas, festivals and bad weather can add a few days.'] },
      { heading: 'What it costs', text: [DELIVERY ? `Delivery is ${priceOf(DELIVERY)} per order.` : 'Delivery is free on every order.', 'There is no extra charge for cash on delivery.'] },
      { heading: 'If something goes wrong', text: [`If your parcel is late, or arrives open or damaged, tell us within 2 days of delivery with a photo. We will replace it or return your money.`] },
    ],
  },
  returns: {
    title: 'Returns and exchanges',
    parts: [
      { heading: `You have ${b.returnDays} days`, text: [`You can return or exchange a piece within ${b.returnDays} days of receiving it. It should be unworn and unwashed, with its tags on.`] },
      { heading: 'How to do it', text: [`${reach} with your order number, and say whether you want another size or your money back. We will tell you how the piece will be collected.`] },
      { heading: 'Your money', text: [`Once the piece reaches us and is checked, we send the refund within ${b.refundDays} working days.`, 'Online payments go back to the card, bank or UPI account you paid from. For cash on delivery, we send it to a bank or UPI account you give us.'] },
      { heading: 'Wrong or faulty piece', text: ['If we sent the wrong piece, or it has a fault, the return costs you nothing and you can choose a replacement or a full refund.'] },
      { heading: 'Cancelling', text: ['You can cancel any time before the order is sent, and get all your money back.'] },
    ],
  },
  privacy: {
    title: 'Privacy',
    parts: [
      { heading: 'What we ask for', text: ['When you order, we ask for your name, mobile number and address, and your email if you want to give it. We use these to deliver your order and to talk to you about it.'] },
      { heading: 'Who else sees it', text: ['Orders and payments are handled by Razorpay. Your card, UPI and bank details go straight to Razorpay, and we never see them.', 'Our courier gets your name, number and address. Our email and website providers process details for us so the shop can run. We do not sell your details to anyone.'] },
      { heading: 'On your device', text: ['Your cart is saved in your own browser, so it is still there when you come back. This site has no advertising trackers. Razorpay may use cookies in its payment window.'] },
      { heading: 'Your choice', text: [`${reach} to see, correct or delete what we hold about you. We may have to keep some order records for tax.`] },
    ],
  },
  terms: {
    title: 'Terms',
    parts: [
      { heading: 'Who you are buying from', text: [`This shop is run by ${b.legalName || site.name}. By placing an order you agree to these terms and to our returns policy.`] },
      { heading: 'Prices', text: ['Prices are in Indian rupees and include taxes. The price you see at checkout is the price you pay.'] },
      { heading: 'Your order', text: ['If a piece turns out to be unavailable, or a price was clearly a mistake, we will tell you and return anything you have paid.'] },
      { heading: 'The cloth', text: ['Linen has small knots and uneven threads. They come from the flax and are not faults. Colours can look a little different from screen to screen.'] },
      { heading: 'The law', text: ['These terms follow the laws of India. Nothing here takes away the rights you have as a consumer.'] },
    ],
  },
  contact: {
    title: 'Contact us',
    parts: [{ heading: 'For help with an order', text: ['Please have your order number ready. It starts with ST.'] }],
  },
}

export const policyOf = (id: PolicyId) => policies[id]

/** Only what has been filled in is shown. */
export const contactLines: [string, string, string?][] = [
  ...(b.legalName ? [['Business', b.legalName] as [string, string]] : []),
  ...(b.email ? [['Email', b.email, `mailto:${b.email}`] as [string, string, string]] : []),
  ...(b.phone ? [['Phone', b.phone, `tel:${b.phone.replace(/[^\d+]/g, '')}`] as [string, string, string]] : []),
  ...(b.address ? [['Address', b.address] as [string, string]] : []),
  ...(b.hours ? [['Hours', b.hours] as [string, string]] : []),
  ...(b.grievanceOfficer ? [['Complaints', b.grievanceOfficer] as [string, string]] : []),
]
