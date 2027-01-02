/**
 * Reviews from real buyers only. Each one arrives by email, already matched to an order, with a line
 * ready to paste here. Photos go in public/images/reviews. Never write one yourself: fake reviews
 * are against Indian consumer law.
 */
export type Review = { item: string; name: string; stars: number; /** YYYY-MM-DD */ date: string; text: string; photo?: string }

export const reviews: readonly Review[] = []

/** Shirts of one cut share their reviews, whatever the colour. */
export const reviewsOf = (ids: readonly string[]) => reviews.filter((r) => ids.includes(r.item))
export const average = (list: readonly Review[]) => Math.round((list.reduce((n, r) => n + r.stars, 0) / list.length) * 10) / 10
