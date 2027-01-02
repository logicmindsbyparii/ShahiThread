/** The closing scene's hanging prints, shared between the 3D rings and the page around them. */
export const rings = {
  /** The print under the mouse, or -1. */
  hot: -1,
  /** The front-facing print under a screen point, or -1. Set while the rings exist. */
  pick: (_x: number, _y: number): number => -1,
}

/** Which photo of the sheet hangs at a place: the lower ring starts three photos later. */
export const tileAt = (index: number) => (index < 8 ? index : (index + 3) % 8)
