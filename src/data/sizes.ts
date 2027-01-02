/**
 * The size guide. ALL MEASUREMENTS ARE SAMPLES, in inches: put the real ones here before taking orders.
 * Centimetres are worked out from these. Sizes must match the ones in prices.js.
 */
export type Chart = { title: string; columns: string[]; rows: Record<string, number[]> }

const shirt = (title: string, rows: Chart['rows']): Chart => ({ title, columns: ['Chest', 'Shoulder', 'Length'], rows })
const trouser = (title: string, rows: Chart['rows']): Chart => ({ title, columns: ['Waist', 'Hip', 'Length'], rows })

const wShirt = shirt('Shirt', { S: [38, 15, 26], M: [40, 15.5, 26.5], L: [42, 16, 27], XL: [44, 16.5, 27.5], XXL: [46, 17, 28] })
const wTrouser = trouser('Trousers', { S: [27, 39, 41], M: [29, 41, 41], L: [31, 43, 41.5], XL: [33, 45, 41.5], XXL: [35, 47, 42] })
const mShirt = shirt('Shirt', { S: [40, 17.5, 27.5], M: [42, 18, 28], L: [44, 18.5, 28.5], XL: [46, 19, 29], XXL: [48, 19.5, 29.5] })
const mTrouser = trouser('Trousers', { 28: [28, 38, 40], 30: [30, 40, 40.5], 32: [32, 42, 41], 34: [34, 44, 41], 36: [36, 46, 41.5], 38: [38, 48, 41.5] })
/** The men's set is sold in letter sizes, so its trousers are too. */
const mSetTrouser = trouser('Trousers', { S: [30, 40, 40.5], M: [32, 42, 41], L: [34, 44, 41], XL: [36, 46, 41.5], XXL: [38, 48, 41.5] })

/** By product, as named in prices.js. */
export const charts: Record<string, Chart[]> = {
  'w-look': [wShirt, wTrouser],
  'w-shirt': [wShirt],
  'w-trouser': [wTrouser],
  'm-shirt': [mShirt],
  'm-trouser': [mTrouser],
  'm-look': [mShirt, mSetTrouser],
}
