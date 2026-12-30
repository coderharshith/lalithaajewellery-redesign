// Local module worker. Process at most one camera frame at a time, without blocking the React UI.
const engines = {}
let acquiring = true
let timestamp = -1

// The first palm detection can start far up a bent forearm. Refine the crop
// on the first frame, including a single uploaded photo, before drawing it.
// Once locked, run just one pass per new video frame.
function wrists(engine, frame, time) {
  timestamp = Math.max(time, timestamp + 1)
  let hands = engine.detectForVideo(frame, timestamp).landmarks || []
  if (acquiring && hands.length) {
    let stable = 0
    for (let pass = 0; pass < 12 && stable < 2; pass++) {
      const next = engine.detectForVideo(frame, ++timestamp).landmarks
      if (!next?.length) break
      const settled =
        next.length === hands.length &&
        next.every(([wrist]) =>
          hands.some(([prev]) => Math.hypot(wrist.x - prev.x, wrist.y - prev.y) < 0.004),
        )
      stable = settled ? stable + 1 : 0
      hands = next
    }
  }
  acquiring = !hands.length
  return hands
}
self.onmessage = async ({ data }) => {
  if (data.init) {
    try {
      const { assets, kinds } = data.init
      const vision = await import(assets.bundle)
      const runtime = { wasmLoaderPath: assets.loader, wasmBinaryPath: assets.wasm }
      const constructors = {
        face: vision.FaceLandmarker,
        hand: vision.HandLandmarker,
        pose: vision.PoseLandmarker,
      }
      for (const kind of kinds) {
        const options = { baseOptions: { modelAssetPath: assets[kind] }, runningMode: 'VIDEO' }
        if (kind === 'hand') options.numHands = 2
        engines[kind] = await constructors[kind].createFromOptions(runtime, options)
      }
      self.postMessage({ ready: true })
    } catch (e) {
      self.postMessage({ error: String(e) })
    }
    return
  }
  const { frame, time } = data
  try {
    const points = {}
    for (const [kind, engine] of Object.entries(engines)) {
      if (kind === 'hand') {
        points.hand = wrists(engine, frame, time)
        continue
      }
      const result = engine.detectForVideo(frame, time)
      points[kind] = result.faceLandmarks || result.landmarks || []
    }
    self.postMessage({ points })
  } catch (e) {
    self.postMessage({ error: String(e) })
  } finally {
    frame.close()
  }
}
