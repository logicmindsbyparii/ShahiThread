import { photoToScene } from './shared'

/** Where each cut-out sits in its photo: left, top, width, height in pixels. */
export const CUTOUT = { woman: [378, 171, 362, 1112], man: [373, 152, 388, 1092] } as const

export function garmentSize(which: keyof typeof CUTOUT): [number, number] {
  const [x, y, w, h] = CUTOUT[which]
  const [left, top] = photoToScene(x, y)
  const [right, bottom] = photoToScene(x + w, y + h)
  return [right - left, top - bottom]
}
