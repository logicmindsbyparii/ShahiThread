/** DOM labels positioned by the 3D scene every frame. */
export const calloutElements = new Map<string, HTMLElement>()

/** Current shirt dye. Written by the swatches, read by the garment shader. null = photographed colour. */
export const shirtColour: { hex: string | null } = { hex: null }

export function setShirtColour(hex: string | null): void {
  shirtColour.hex = hex
}
