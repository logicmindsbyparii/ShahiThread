import * as THREE from 'three'

export const FLOOR_Y = -2
export const WALL_Z = -5.46
export const LOOK_Z = -1.6
/** Where the photo's camera stood, in scene units. */
export const CAMERA = { x: 0, y: -0.08, z: 5.2 } as const
/** Photo pixels: the point straight ahead of the camera, and the focal length. */
export const PHOTO = { cx: 211, cy: 640, focal: 2244, heroZoom: 1.3, heroShift: [-150, 60] as readonly [number, number], heroShiftTall: -40 } as const
/** Photo pixels to scene position, at the depth where the outfits stand. */
export const photoToScene = (px: number, py: number): [number, number] => {
  const unit = (CAMERA.z - LOOK_Z) / PHOTO.focal
  return [CAMERA.x + (px - PHOTO.cx) * unit, CAMERA.y - (py - PHOTO.cy) * unit]
}
/** Hero stage: the centre of the turning stage and the size of its outfits. */
export const STAGE = { wide: 2.75, tall: 1.75, scale: 1.1 } as const
export const stageX = (aspect: number) => (aspect < 0.95 ? STAGE.tall : STAGE.wide)
export const SUN = new THREE.Vector3(-5, 7, 7.5)

/** Uniforms shared by every material. Updated once per frame in Director. */
export const shared = {
  uTime: { value: 0 },
}
