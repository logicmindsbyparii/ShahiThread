/** DOM labels positioned by the 3D scene every frame. */
export const calloutElements = new Map<string, HTMLElement>()

/** The dye of each shirt, chosen separately. Written by the swatches, read by the garment shader. null = photographed colour. */
export const shirtColour: { woman: string | null; man: string | null } = { woman: null, man: null }

export function setShirtColour(look: keyof typeof shirtColour, hex: string | null): void {
  shirtColour[look] = hex
}
