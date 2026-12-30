# A moment all her own

[Desktop opening](previews/01-campaign.jpg) · [Mobile opening](previews/08-mobile.jpg) · [3D reveal](previews/15-case.jpg) · [Redesign reel](Lalithaa-Final-Reel.mp4)

## What changed

The home page requests the opening photograph first. When it arrives, a low-priority preload starts the final portrait. The full-height portrait extension loads after the opening decodes, or as soon as the visitor scrolls. The other three looks wait for the second half of the story and the first portrait, unless the visitor selects a look directly. Embedded previews preserve the crop during loading. WebP originals back up the AVIF images and remain available in the portable HTML.

| Campaign photo | Original WebP | Desktop AVIF | Phone AVIF |
| --- | ---: | ---: | ---: |
| Opening | 321 KB | 87 KB | 45 KB |
| Portrait extension | 256 KB | 127 KB | 62 KB |
| Final Nagash portrait | 383 KB | 110 KB | 56 KB |

These are individual file sizes rounded to decimal KB. The three images together went from 959,690 bytes to 324,278 on desktop and 163,003 on phones. The portrait extension replaces the earlier close-up, saving about 58 KB on desktop and 37 KB on phones.

The gallery uses fixed-size placeholders while photos decode. A failed thumbnail can use the local large photo and vice versa. Extra angles and some zoom views still use the official service. A stalled request advances to the next source after 15 seconds. Lazy images start this timer only when visible. Exhausted requests stop the animation and retry when the browser comes back online. The [loading tests](tests/loading.spec.js) exercise delayed responses, interrupted requests, missing files, reduced motion, reconnects and rapid selections.

The page uses native scrolling. The [story timing](src/story.js) eases small wheel steps over time and settles immediately on large jumps and endpoints. From the end of the lift, one camera transform moves the portrait and the links together. Reverse scrolling keeps the same face and jewellery in view. The reduced-motion setting switches between four still compositions. A gold lotus introduces the collection, and the modelled velvet case has a gold border and a foil logo on the outside.

On supported browsers [the renderer](src/filmRenderer.js) prepares the scene in a [worker](src/atelier.worker.js), keeps a single frame request in flight and drops superseded requests. The necklace uses instanced geometry for repeated pieces. The finger joint solver skips unchanged grips. The drawing buffer stays within 1.8 million pixels. A regular canvas handles browsers without worker rendering. A still image covers unavailable WebGL. The branch preview waits until scrolling settles. The showroom combines simultaneous draw requests into a single animation frame.

## Verification

| Check | Result |
| --- | --- |
| Production build | Passed for the served app and portable HTML |
| [AR unit tests](tests/ar.unit.js) and [story unit tests](tests/story.unit.js) | 18 of 18 passed |
| [Browser suite](tests/) | 44 of 44 passed |
| Production product photos | All 1,400 primary photos and 144 smaller card images decoded successfully |
| [Catalogue rendering](scripts/check-ar.mjs) | 1,400 designs and 1,695 components rendered, no empty or near-opaque components flagged |
| [Scroll benchmark](scripts/scroll-check.mjs) | Both layouts reached all three target positions without page errors |

The original browser run failed one wrist-motion check. The first hand estimate on a small angled wrist in the campaign image was about 59 pixels from its settled position. The [tracking worker](static/vision/fit-worker.js) now refines the hand crop on acquisition before presenting a result. The same sample started within 6 pixels of its settled position. The revised test checks the initial position as well as the shift after a 90-pixel move. It passed three consecutive standalone runs and the full suite. This is a synthetic input check. AR uses visual overlays and cannot determine physical jewellery size. The tests used virtual video and photo fixtures.

## Portrait and magnifier checks

The [browser checks](tests/detail.spec.js) cover the pendant position at the cut from the 3D lift, the crop and zoom path in both directions, alternate sets, pointer and keyboard input, touch dragging, and switching product angles. The [timing tests](tests/story.unit.js) check that the lift and portrait never appear in the same frame.

In one local Chrome run, all six scroll targets matched their expected positions. The median interval between animation callbacks was 17 ms in every segment. The table gives the 95th percentile and the longest observed interval, in milliseconds. These are browser callback timings. The 3D worker can render at a different rate.

| Viewport | Story p95 / max | Gallery p95 / max | Reverse p95 / max |
| --- | ---: | ---: | ---: |
| Desktop 1440 × 900 | 67 / 383 | 17 / 117 | 33 / 50 |
| Emulated phone 390 × 844 | 17 / 167 | 17 / 17 | 17 / 250 |

The test used the local production build. Occasional long frames remain, especially during desktop 3D playback. Physical phone and Safari performance may differ.

## Earlier responsive image checks

The served production build ran under `/lalithaajewellery-redesign/` on a local preview server with Chrome emulating a 4 Mbps connection and 120 ms latency. The opening photo finished downloading at 727 ms on the 390 px viewport and 1,088 ms on the 1,440 px viewport. The final portrait finished at 1,160 ms and 1,493 ms respectively. These are network completion times from navigation start. They exclude decoding and painting. Both runs showed the portrait after jumping to the last shot and loaded the first eight gallery cards with no HTTP errors. These checks did not use the live hosting service.

The local scroll benchmark also ran against commit `e621f16` and the responsive build back to back in headless Chrome. All six scroll targets were reached on both builds. The table shows the 95th percentile interval between animation callbacks in milliseconds. Smaller values mean fewer long gaps.

| Viewport | Build | Story | Gallery | Return |
| --- | --- | ---: | ---: | ---: |
| 1440 × 900 | Previous | 117 | 33 | 50 |
| 1440 × 900 | Responsive | 117 | 17 | 34 |
| 390 × 844 | Previous | 50 | 17 | 50 |
| 390 × 844 | Responsive | 33 | 17 | 17 |

Desktop 3D rendering still showed occasional pauses. The longest story interval was 550 ms in the responsive build and 600 ms in the previous build. The mobile largest contentful paint sample changed from 660 ms to 380 ms. The desktop baseline had no paint sample at the measurement cutoff, so the comparison cannot establish a desktop paint improvement. Timings vary with system load.

## Historical scroll measurements

The original comparison below uses the archived AR build and the production build before the responsive image update. Desktop was 1440 × 900 at pixel ratio 1. Mobile was a 390 × 844 emulated viewport at pixel ratio 2. No physical phone was tested. The benchmark starts after the opening image decodes and a 1.8 second wait. It scrolls the story in six seconds, the gallery in 2.6 seconds and the return journey in 3.4 seconds. These results describe individual runs. Device speed, GPU, network, browser caching and other activity affect results.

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

The initial asset comparison sums the original file sizes of unique local URLs observed by the browser before scrolling. Compression reduces the bytes transferred over a network. The portable HTML embeds all primary assets and models, so it starts with a much larger file. Use the served version for the fastest start. The hosted build now loads a separately cacheable 3D worker. The portable build embeds the worker.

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
