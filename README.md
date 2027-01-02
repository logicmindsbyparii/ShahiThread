# Shahi Thread

3D scroll website. React, Vite, TypeScript, Three.js, GSAP, Lenis, Tailwind.

    npm install
    npm run dev       # local site
    npm run build     # type-check + production build in /dist

## What to change before going live
- `src/data/prices.js`: product names, prices, what each size adds, delivery charge. All amounts are samples. The order server charges from this same file.
- `src/data/prices.js`, `SOLD_OUT`: list a size here when it runs out. Stock is not counted automatically.
- `api/_coupons.js`: coupon codes. One sample code, SHAHI10, is listed.
- `src/data/reviews.ts`: reviews shown on product pages. Buyers' reviews arrive by email, already matched to an order, with a line to paste here.
- "Make your own outfit" colours: the last group in `ITEMS` in `prices.js` (samples), and `TROUSER_DYES` in `site.ts`. Each colour needs one photo, `public/images/range/<id>-1.webp`, for the bag.
- `src/data/site.ts`, `url`: the live address, used in share links. Share pictures are in `public/images/share`, named by product id.
- `src/data/sizes.ts`: the size guide. All measurements are samples.
- `src/data/policies.ts`: delivery, returns, privacy, terms and contact pages. Sample wording: check every line. The pages live at /delivery, /returns, /privacy, /terms and /contact.
- `src/data/site.ts`: business details and delivery/return days (`business`), WhatsApp number, product details, all copy.
- `public/images`: `woman.webp` and `man.webp` are cut from the concept photos. The matching `-depth.webp` files hold depth (red) and the shirt area for the colour swatches (green).
- `public/images/set-*.webp`: the courtyard from the concept photos, widened, with the full olive tree added. `-small` versions are for phones.
- `index.html`: use a full https:// address for the share image.
- Real 360° garment: put a `.glb` in `public/models` and set `garmentModel` in `site.ts`.

## Orders and payment (Razorpay, test mode)
1. Razorpay Dashboard > Test mode > Account & Settings > Websites & API keys > Generate Key.
2. Put both values in `.env.local` (see `.env.example`) and restart `npm run dev`.
3. On Vercel, add the same two names under Settings > Environment Variables, then redeploy.

Every order, paid online or cash on delivery, appears in the Razorpay dashboard under Orders. Its notes hold the buyer's name, phone, address and pieces; `payment` says Online or CASH ON DELIVERY. An online order counts only when its status is paid. `api/_razorpay.js` refuses live keys until you remove that check.

## Order emails (Resend)
1. Make an account on resend.com with the address that should receive orders, then API Keys > Create.
2. Fill in `RESEND_API_KEY` and `ORDER_EMAIL_TO` in `.env.local`, and on Vercel. You are now emailed every order.
3. To email buyers too, verify your own domain in Resend and set `ORDER_EMAIL_FROM` to an address on it.

An online order is announced when its payment is checked. If a buyer loses connection right after paying, no email is sent, so look through the Razorpay dashboard too.

## Where things are
- `src/shop/*`, `src/styles/range.css`: product pages, bag, checkout
- `api/*`: orders, payments, coupons and reviews (Vercel functions)
- `share-pages.ts`: at build time, gives each product its own page at /p/<id> with its picture and price for WhatsApp and Google, plus the sitemap
- `src/animations/story.ts`: scroll position to story time
- `src/three/Director.tsx`: camera path, light
- `src/three/*`: garments, courtyard, showroom, rings
- `src/components/Collection.tsx`, `src/styles/collection.css`: the 3D runway in the collection
- `src/three/PhotoRings.tsx`: the closing scene, campaign prints on linen in two turning rings (pictures in `public/images/posters.webp`)
- `src/three/wind.ts`: the gusts and the pointer's breeze that move clothes, leaves, dust and the heading
- `src/three/Showroom.tsx`, `turntable.ts`: the turning ring of outfits on the home screen
- `src/components/HeroBuy.tsx`: adds the shirt in front to the cart; small cut-outs are in `public/images/pop`
- `src/shop/Outfit.tsx`, `src/three/OutfitScene.ts`: the outfit maker. `*-dye.webp` holds the shirt area (left) and trouser area (right)
- `src/three/FooterScene.tsx`: 3D cloth and logo in the footer
- `src/components/*`: page text and sections

Add `?static` to the address to see the version shown when WebGL is unavailable.
