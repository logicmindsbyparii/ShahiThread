# Shahi Thread

3D scroll website. React, Vite, TypeScript, Three.js, GSAP, Lenis, Tailwind.

    npm install
    npm run dev       # local site
    npm run build     # type-check + production build in /dist

## What to change before going live
- `src/data/site.ts`: WhatsApp number, product names, prices, all copy.
- `public/images`: `woman.webp` and `man.webp` are cut from the concept photos. The matching `-depth.webp` files hold depth (red) and the shirt area for the colour swatches (green).
- `public/images/set-*.webp`: the courtyard from the concept photos, widened, with the full olive tree added. `-small` versions are for phones.
- `index.html`: use a full https:// address for the share image.
- Real 360° garment: put a `.glb` in `public/models` and set `garmentModel` in `site.ts`.

## Where things are
- `src/animations/story.ts`: scroll position to story time
- `src/three/Director.tsx`: camera path, light
- `src/three/*`: cloth, weave, garments, flax, courtyard
- `src/components/Collection.tsx`, `src/styles/collection.css`: the 3D runway in the collection
- `src/three/PhotoRings.tsx`: the closing scene, campaign prints on linen in two turning rings (pictures in `public/images/posters.webp`)
- `src/three/Showroom.tsx`, `turntable.ts`: the turning stage of outfits on the home screen
- `src/three/FooterScene.tsx`: 3D cloth and logo in the footer
- `src/components/*`: page text and sections

Add `?static` to the address to see the version shown when WebGL is unavailable.
