# Lalithaa Jewellery · A moment all her own

An independent React redesign for a presentation to Lalithaa Jewellery. The project includes the responsive source, optimized campaign artwork and photography, a deployable build, a standalone HTML preview and browser tests.

## Redesign reel

<a href="https://raw.githubusercontent.com/coderharshith/lalithaajewellery-redesign/main/Lalithaa-Final-Reel.mp4"><img src="previews/43-redesign-reel.jpg" height="370" alt="Play the redesign reel. Two hands lift the Nagash necklace from its velvet case."></a>
<a href="previews/44-full-portrait.jpg"><img src="previews/44-full-portrait.jpg" height="370" alt="Full-face portrait during the mobile necklace reveal"></a>
<a href="previews/45-mobile-magnifier.jpg"><img src="previews/45-mobile-magnifier.jpg" height="370" alt="Mobile magnifier showing the pendant"></a>

[Watch the 39-second reel](https://raw.githubusercontent.com/coderharshith/lalithaajewellery-redesign/main/Lalithaa-Final-Reel.mp4) · [MP4 in this repository](Lalithaa-Final-Reel.mp4) · [Open the interactive site](https://lalithaajewellery-redesign.vercel.app/)

The reel compares the original site with the redesign. It includes audio and a simulated camera demonstration. The two phone screenshots above show the updated mobile view. [See the desktop magnifier](previews/46-desktop-magnifier.jpg).

## Inspect a piece

Scroll through the necklace lift. The camera pulls back from the full face and pendant to the four sets. Reverse the scroll to follow the same shot back in. The chosen set stays in place until the case returns.

Select **Magnify jewellery** on the portrait, a product page or its expanded photo. Move the pointer or drag a finger across the jewellery to inspect the detail inside the gold ring. With the button focused, use the arrow keys to move the lens and hold Shift for larger steps. Press Escape or select the icon again to close it.

## AR try-on

Open the [Gold Stone Bangles](http://127.0.0.1:5173/#/product/595) with the development server running. Choose **Try on in AR** and allow the camera, or choose a local photo. On [the Nagash necklace](http://127.0.0.1:5173/#/product/2003) switch between **Single piece** and **Full set**. The four velvet cases on the campaign portrait also open full sets via the camera button. [AR guide and test results](AR.md) explain compatibility, camera handling and accuracy limits.

## Preview

For the fastest start, serve the production build with `npm run preview` or open the [local development site](http://127.0.0.1:5173/) while the dev server is running. The [quality report](PERFORMANCE.md) covers the browser tests and scroll timings.

For a self-contained preview, open `dist/Lalithaa.html` in a browser. It embeds the application, fonts, campaign artwork, featured showroom, all 1,400 primary catalogue photos, on-device AR models and three additional angles of the Nagash necklace. Additional product photos, branch photos, workshop films, official documents, rates and external services need a connection.

1. Scroll slowly to open the jewellery case, follow both hands as they lift the necklace, and see it fastened. Scroll back to reverse the sequence. Play story, Pause and Replay control automatic playback. The scroll hint jumps to the final pose.
2. Choose the Nagash, Polki, Emerald or Peacock case. Hover over the necklace, haram, earrings or bangles and select a design to see its catalogue photograph. Save the design, choose **See it worn** to revisit the set, or select **Enquire to buy** to contact Lalithaa. See the [product links and artwork](LOOKBOOK.md).
3. Scroll to **Find a showroom** near the footer. Select the T. Nagar building to walk through the entrance. Use **Skip entrance** to jump ahead or the circular arrow to replay the approach. Inside, drag the necklace and use the arrows to see another display. Selecting the featured bust opens the wearing animation.
4. Search by six-digit PIN, choose **Use my location**, or select a region and browse its branches. Select a branch name for hours and phone numbers. The arrow beside the address opens its map. **View all 72 branches** opens the searchable directory. [Showroom notes](SHOWROOM.md) cover the geographic data and distance estimates.
5. **Schemes** compares two purchase plans and totals the selected monthly contributions. **Investor Corner** searches 111 document entries across 21 topic pages. Rates, ring and bangle guides, jewellery filters, engraving previews and saved designs are interactive.

On desktop, hover or click a metal icon on the right edge of the opening scene to preview products. On a phone, open the top-left menu and tap a plus beside a category. Scroll past the story to browse six arched style portraits, then filter the full gallery by style. Use the main menu for plans, stores, disclosures and sizing guides.

[Watch the earlier campaign](Lalithaa-Moment.mp4) or browse the [desktop and mobile screenshots](previews/).

## Run and build

Use a current Node.js release compatible with Vite 8. The development build was tested with Node 24 and Chrome.

```sh
npm ci
npm run dev
```

```sh
npm run build
npm run test:unit
npm test
npm run test:catalogue
npm run test:scroll
npm run preview
```

The browser tests launch installed Chrome through Playwright, run a preview server on port 4173 and expect a fresh production build. Run tests before starting your own preview on that port. For deployment, serve the contents of `dist` using `index.html` as the entry point. The optional standalone `Lalithaa.html` can be omitted from a hosted deployment. Page links use hashes so nested pages work from any static host.

## Code map

| File | Role |
| --- | --- |
| `src/ar`, `static/vision`, `static/ar` | Camera dialog, on-device tracking, image preparation, local models and catalogue references |
| `src/App.jsx` | Routing, saved designs, state selection and the pricing feed |
| `src/Home.jsx`, `src/home.css` | GSAP ScrollTrigger, story playback, editorial category arches and product gallery |
| `src/Lookbook.jsx`, `src/looks.js`, `src/lookbook.css` | Shoppable portraits, jewellery outlines, case selection and product links |
| `src/Magnifier.jsx`, `src/magnifier.css` | Detail lens for the selected portrait, product angle and expanded image |
| `src/story.js`, `src/filmRenderer.js`, `src/atelier.worker.js` | Shot timing, scroll easing, rendering worker and compatibility fallback |
| `src/Atelier.js`, `src/Hands.js`, `src/Goldsmith.js` | Three.js case, hinged lid, precision grip, pendant and light movement |
| `src/Visit.jsx`, `src/locations.js`, `src/pin-centres.json` | Region browser and local distance search |
| `src/Facade.js`, `src/Showroom.jsx` | Three.js architecture, necklace geometry, physical materials, camera and picking |
| `src/Shared.jsx`, `src/Catalog.jsx` | Menus, search, shortlist, filters, design pages and gallery |
| `src/Pages.jsx` | Store finder, schemes, investor directory, guides, contacts and company information |
| `src/collection.js`, `src/*.json` | Catalogue records, asset selection, links and collection rules |
| `static/lalithaa` | Production images and official SVG logo |
| `scripts/thumbnails.mjs`, `static/cards` | Build and store small previews for the high-resolution gallery images |
| `src/Images.jsx`, `src/images.css` | Keep previews and skeletons visible until photos decode, recover from failed requests and retry on reconnect |
| `scripts/story-images.mjs`, `src/scene-previews.json` | Generate responsive AVIF files and tiny embedded previews from the campaign WebPs |
| `scripts/standalone.mjs` | Portable preview generator |

The optional `scripts/photos.mjs` prepares WebP files from the original photography in the workspace's `public/lalithaa` directory. Those raw captures are omitted from the ZIP. All files for a normal build are checked in. After replacing campaign WebPs, run `node scripts/thumbnails.mjs` followed by `node scripts/story-images.mjs` to refresh the smaller sizes and previews before building.

## Sources and scope

The [official jewellery catalogue](https://www.lalithaajewellery.com/) supplied the logo, product imagery, product codes and available specifications. The local snapshot contains 1,400 designs. Gift, bridal, ruby and emerald edits are curated from the catalogue metadata. The [store directory](https://www.lalithaajewellery.com/stores) supplied 72 locations across five states. [Company information](https://www.lalithaajewellery.com/about-us), [craftsmanship](https://www.lalithaajewellery.com/craftmanship) and [investor disclosures](https://www.lalithaajewellery.com/investor-corner) appear in redesigned sections. The site links to the [Golden Gain brochure](https://www.lalithaaschemes.com/lalithaa/pdf/Lalithaa_Golden_Gain_Handbill_English.pdf), [pre-booking terms](https://www.lalithaaschemes.com/lalithaa/pdf/lalithaa-prebooking-brochure.pdf) and [official scheme portal](https://www.lalithaaschemes.com/#/).

The catalogue, store listings and document directory are point-in-time data. The preview displays a dated rate sheet. The live request runs only on the jeweller’s domain because the public endpoint rejected local browser requests. Confirm rates, product availability, plan terms, store hours and document currency with Lalithaa before launch. Enquiries, careers submissions, enrolment and payment continue on official sites. This front end has no customer account, stock management or payment backend. Favourites stay in browser storage.

The case, hands and necklace lift are rendered in real time in WebGL. The shot of the woman reaching for the case and the two closing shots use generated campaign photographs of the same fictional adult model. The final fastening is a camera transition. The model's face and torso have no 3D rig. The hand rig uses the [WebXR generic hand](https://github.com/immersive-web/webxr-input-profiles/tree/main/packages/assets) under the [MIT licence](HAND-LICENSE.md). The pickup sequence features the Nagash necklace. Four coordinated sets are available at the final pose. The 3D showroom is an artistic interpretation of the T. Nagar store with one modelled necklace and photographic displays for other designs. Reduced-motion mode switches between poses. Browsers without WebGL use the open-case photograph and a photo view in the showroom. [Artwork and generation notes](ARTWORK.md) list the saved files and prompts.

This is a private pitch concept. Confirm brand approval and rights to reuse photography, identity, data and media before publishing.

[Watch the T. Nagar entrance](Lalithaa-Showroom.mp4) or [preview the showroom finder](previews/18-showroom-finder.jpg).
