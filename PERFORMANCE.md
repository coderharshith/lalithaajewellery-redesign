# A moment all her own

[Desktop opening](previews/01-campaign.jpg) · [Mobile opening](previews/08-mobile.jpg) · [3D reveal](previews/15-case.jpg) · [Film preview](Lalithaa-Moment.mp4)

## What changed

The home page prioritises the opening photograph. Scrolling loads the necklace close-up and first portrait, followed by the three alternative looks. The style portraits load as their section approaches. Compact card images and local primary photographs remove the dependency on external image hosts while browsing. Extra angles and certain high-resolution zoom views can still use the official image service.

The page uses native scrolling. The [story timing](src/story.js) eases small wheel steps over time and settles immediately on large jumps and endpoints. New shots fade in over an opaque scene. The reduced-motion setting switches between four still compositions. A gold lotus introduces the collection, and the modelled velvet case has a gold border and a foil logo on the outside.

On supported browsers [the renderer](src/filmRenderer.js) prepares the scene in a [worker](src/atelier.worker.js), keeps a single frame request in flight and drops superseded requests. The necklace uses instanced geometry for repeated pieces. The finger joint solver skips unchanged grips. The drawing buffer stays within 1.8 million pixels. A regular canvas handles browsers without worker rendering. A still image covers unavailable WebGL. The branch preview waits until scrolling settles. The showroom combines simultaneous draw requests into a single animation frame.

## Verification

| Check | Result |
| --- | --- |
| Production build | Passed for the served app and portable HTML |
| [AR unit tests](tests/ar.unit.js) and [story unit tests](tests/story.unit.js) | 16 of 16 passed |
| [Browser suite](tests/) | 33 of 33 passed |
| [Catalogue rendering](scripts/check-ar.mjs) | 1,400 designs and 1,695 components rendered, no empty or near-opaque components flagged |
| [Scroll benchmark](scripts/scroll-check.mjs) | Both layouts reached all three target positions without page errors |

The original browser run failed one wrist-motion check. The first hand estimate on a small angled wrist in the campaign image was about 59 pixels from its settled position. The [tracking worker](static/vision/fit-worker.js) now refines the hand crop on acquisition before presenting a result. The same sample started within 6 pixels of its settled position. The revised test checks the initial position as well as the shift after a 90-pixel move. It passed three consecutive standalone runs and the full suite. This is a synthetic input check. AR uses visual overlays and cannot determine physical jewellery size. The tests used virtual video and photo fixtures.

## Local scroll measurements

The comparison uses the archived AR build and the current Vite production build in local headless Chrome. Desktop was 1440 × 900 at pixel ratio 1. Mobile was a 390 × 844 emulated viewport at pixel ratio 2. No physical phone was tested. The benchmark starts after the opening image decodes and a 1.8 second wait. It scrolls the story in six seconds, the gallery in 2.6 seconds and the return journey in 3.4 seconds. These results describe individual runs. Device speed, GPU, network, browser caching and other activity affect results.

| Measurement | Before | Updated |
| --- | ---: | ---: |
| Initial local asset sizes, including worker and textures | 6.48 MB | 2.61 MB |
| Unique local URLs at initial sample | 24 | 15 |
| Desktop largest contentful paint | 1,188 ms | 1,028 ms |
| Mobile largest contentful paint | 388 ms | 260 ms |
| Desktop story 95th percentile frame interval | 33 ms | 17 ms |
| Mobile story 95th percentile frame interval | 17 ms | 17 ms |
| Desktop longest story frame interval | 1,334 ms | 167 ms |
| Mobile longest story frame interval | 183 ms | 67 ms |
| Desktop longest gallery frame interval | 117 ms | 84 ms |
| Mobile longest gallery frame interval | 67 ms | 17 ms |
| Desktop longest return frame interval | 34 ms | 17 ms |
| Mobile longest return frame interval | 67 ms | 66 ms |

The initial asset comparison sums the original file sizes of unique local URLs observed by the browser before scrolling. Compression reduces the bytes transferred over a network. The portable HTML embeds all primary assets and models, so it starts with a much larger file. Use the served version for the fastest start. Vite flags the approximately 783 kB worker bundle. It loads separately from the initial application script.

The frame intervals measure browser animation callbacks. The worker can render fewer 3D frames on a slower GPU. Both story runs had a median interval of 17 ms in the updated build. Four desktop story intervals and one mobile interval exceeded 50.5 ms. A 93 ms main-thread task occurred during the desktop gallery test window, which includes a short settling period. Occasional hitches remain possible. The video is a frame-by-frame demonstration with the playback controls hidden, independent of these live measurements.

## Repeat the checks

Install the locked dependencies with Node 24 and ensure Chrome is installed. Leave ports 4173, 5192 and 5197 free. Run the timing check separately from other heavy workloads.

```sh
npm ci
npm run build
npm run test:unit
npm test
npm run test:catalogue
npm run test:scroll
```

Pass an optional path to an earlier production directory to `node scripts/scroll-check.mjs` to benchmark that version. Run `node scripts/thumbnails.mjs` to regenerate the compact card and scene previews after changing the local photography.
