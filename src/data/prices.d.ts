export type Line = { id: string; size: string; qty: number }
type Item = { id: string; product: string; colour?: string }
export const PRODUCTS: Readonly<Record<string, { name: string; price: number | null; sizes: Readonly<Record<string, number>> }>>
export const ITEMS: readonly Item[]
export const SOLD_OUT: Readonly<Record<string, readonly string[] | 'all'>>
export function isSoldOut(id: string, size: string): boolean
export const DELIVERY: number
export const MAX_QTY: number
export const MAX_LINES: number
export function nameOf(item: Item): string
export function unitPrice(id: string, size: string): number | null
export type Coupon = { code: string; percent: number; min: number; max: number | null }
export function discountOf(rule: Coupon | null, pieces: number): number
export function totalOf(lines: readonly Line[]): number
