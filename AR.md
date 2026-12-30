# Lalithaa AR try-on

## Try a design

Start the site with `npm run dev` and follow the local links below. For a phone, use the hosted website over HTTPS. Camera availability depends on browser permissions and a [secure context](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia). The portable `dist/Lalithaa.html` also includes the tracking models and primary photographs. If a browser restricts the camera on local files, use **Choose a photo** or open the served site.

1. Open [Gold Stone Bangles GBA0030008](http://127.0.0.1:5173/#/product/595) and select **Try on in AR**. Allow video access or choose a JPEG, PNG or WebP file from your device. Hold an open hand in frame with the wrist visible and evenly lit.
2. For [earrings](http://127.0.0.1:5173/#/product/2013), face the camera with your ears visible. For the [Nagash necklace](http://127.0.0.1:5173/#/product/2003), show your chin and upper chest. For a [ring](http://127.0.0.1:5173/#/product/558), choose a finger in the panel.
3. On [Shop the look](http://127.0.0.1:5173/#/try-on?look=nagash), choose Nagash, Polki, Emerald or Peacock and press **AR**. Keep your face and wrists in frame together to see the necklace or haram, earrings and bangles. Each of the 12 featured product pages also offers **Try full set in AR**. Switch between **Single piece** and **Full set** in the panel.
4. Select a piece to change its size or angle. Drag to correct placement. **Place manually** allows you to move the two sides of a pair separately. **Reset** clears the adjustments. **Use tracking** resumes automatic placement.
5. The icons above the camera preview switch cameras, open a local photo, or stop video. Close the dialog to return to the selected design. **View in showroom** remains available for the five main displays.

[Product page](previews/36-AR-bangles.jpg) · [Combined fitting with a simulated camera](previews/37-AR-set.jpg) · [Local photo preview](previews/38-AR-photo.jpg) · [Mobile layout](previews/39-mobile-AR.jpg)

## Coverage and limits

| Mode | What the preview uses |
| --- | --- |
| Hand | Wrist for bangles, bracelets and kadas. A selected finger for rings. |
| Face | Face width, chin and head angle to estimate earlobes, neckline, nose and forehead positions. |
| Body | Visible joints to estimate placement on the upper arm, waist, ankle or toes. Step back for a full-body view. |
| Free placement | Drag, scale and rotate objects such as coins, silverware and idols. Also available if tracking fails. |

The overlay uses cutouts from [Lalithaa’s product photography](https://www.lalithaajewellery.com/). This is a 2D visual guide. It cannot measure your ring size, wrist circumference or chain length. It cannot simulate the back of a bangle, how a chain hangs in depth or how hair covers an earring. Detailed edges may lose definition. Some designs photographed together remain grouped. The four featured combinations have separate controls for each of the three types of jewellery.

Tracking works best with visible features in even light. A hand that is small in the frame, bent sharply or mostly hidden can drift or disappear. Bring the hand closer, hold it steady or use manual placement. Check physical fit with the jeweller before buying.

## Privacy and code

Camera access starts only after a try-on action. The app requests video without audio. It stops the current stream when the dialog closes, the page is hidden, the camera switches or a photo replaces video. A late permission grant is discarded if the preview has closed. The application processes frames and local photos on the device without recording them or uploading them to a store server. [MediaPipe usage metrics](https://goo.gle/mediapipe-privacy) may be sent to Google.

- [Camera lifecycle](src/ar/camera.js) and [React dialog](src/ar/TryOn.jsx) handle camera permission, switching, photo input, per-piece controls and cleanup.
- [Tracker](src/ar/tracking.js) starts a [local worker](static/vision/fit-worker.js) for each required model. A worker processes one frame at a time, with a maximum input edge of 800 pixels. Face and hand inference can run independently for combined looks.
- [Placement rules](src/ar/fit.js) choose landmarks, suppress jitter and compute transformations. [Image masks](src/ar/mask.js) and [product cutouts](src/ar/sprites.js) prepare individual designs. Product assets are in `static/lalithaa` and `static/ar`.
- [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision) supplies the browser runtime. [Face](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js), [hand](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js) and [pose](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js) models are bundled in [static/vision](static/vision/) alongside the runtime licence and notice.

## Verification

With Node 24, installed Chrome and the project dependencies, run these commands from the project root. Leave ports 4173 and 5197 free.

```sh
npm ci
npm run build
npm run test:unit
npm test
npm run test:catalogue
```

| Check | Result | Scope |
| --- | --- | --- |
| Production build | Passed | Hosted site and standalone HTML |
| [Unit tests](tests/ar.unit.js) | 10 AR tests passed | Classification, asset presence, landmark placement, masking, smoothing, adjustment and camera lifecycle |
| [Browser tests](tests/) | 33 passed | Four story and loading scenarios, seven [AR scenarios](tests/ar.spec.js), one [virtual camera test](tests/camera.spec.js) and 21 existing shopping, campaign, responsive layout and showroom tests |
| [Catalogue rendering](scripts/check-ar.mjs) | 1,400 designs rendered | 1,695 components drawn, 265 designs with multiple components, zero empty or near-opaque rectangular cutouts |

Of the 1,400 designs, 1,064 use a tracker and 336 use free placement only. The catalogue check loads each local photograph, prepares the pieces and checks visible pixels in a canvas. It also flags component images with at least 99% opaque coverage. It cannot determine whether a design fits an individual correctly.

The AR scenarios use a moving video stream from a canvas. A separate test uses Chrome’s virtual camera with the browser’s native getUserMedia API. It verifies one live video track, no audio tracks, camera shutdown on choosing a photo, combined placement on the photo, camera resumption and shutdown on closing. Chrome runs the actual WebAssembly models, overlay rendering and React UI. Checks include moving the wrist, losing and regaining tracking, all four coordinated sets, independent size and angle controls, switching cameras, blocked permissions, local photo fallback, worker failure and recovery, closing the dialog, hiding the page and portable offline use. Mobile layouts were checked using emulated viewports. A physical webcam, iPhone and Android phone were not tested.

### Wrist movement check before the tracking update

The original test run below used the earlier first-frame estimate. The updated tracker refines the hand region before it draws the first bangle. See the [new tracking and scroll checks](PERFORMANCE.md) for the current results.

A separate motion check moved a simulated 1280 × 640 video source horizontally through six positions relative to the first frame (+90, 0, −90, 0, +90, 0 pixels). For each sample the check measured how far the centre of the visible bangle pixels moved from its initial position. The error is the absolute difference between the measured shift and the input shift.

| Input | Sampling delay | Mean error | Largest error |
| --- | --- | --- | --- |
| [Close-up hand](https://storage.googleapis.com/mediapipe-assets/pointing_up.jpg) | 1.5 s | 0.1 px | 0.3 px |
| [Smaller angled hand](static/lalithaa/palace.webp) in an isolated run | 1.1 s | 4.5 px | 7.8 px |
| Smaller angled hand during concurrent browser work | 1.1 s | 28.9 px | 55.0 px |

Another run on the angled hand missed one of the six samples entirely. These short checks measure horizontal movement on fixed images after a delay. They do not measure tracking latency, absolute alignment, real-world sizing or reliability across people and devices. Before public release, check both cameras on target phones under varying light, face angles and wrist positions, and compare representative pieces with the jewellery worn in person.
