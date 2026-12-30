// Lazily resolve the same on-device models for the hosted app and portable file.
function assetsFor(kinds) {
  const urls = []
  function asset(name, mime) {
    const key = 'vision/' + name
    const encoded = globalThis.lalithaaAR?.[key]
    if (!encoded) return new URL('./' + key, document.baseURI).href
    const binary = atob(encoded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }))
    urls.push(url)
    return url
  }
  const assets = {
    worker: asset('fit-worker.js', 'text/javascript'),
    bundle: asset('vision_bundle.mjs', 'text/javascript'),
    loader: asset('vision_wasm_module_internal.js', 'text/javascript'),
    wasm: asset('vision_wasm_module_internal.wasm', 'application/wasm'),
  }
  for (const kind of kinds) assets[kind] = asset(kind + '.task', 'application/octet-stream')
  return { assets, release: () => urls.forEach((url) => URL.revokeObjectURL(url)) }
}

export function startTracking(source, kinds, onResult, onFailure, still = false) {
  // Each MediaPipe module owns its loader and frame clock. A slower hand
  // inference must not block face tracking in a combined try-on.
  if (kinds.length > 1) {
    const stops = kinds.map((kind) => startTracking(source, [kind], onResult, onFailure, still))
    return () => stops.forEach((stop) => stop())
  }
  let worker,
    release,
    closed = false,
    next,
    timer
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { alpha: false })
  let time = 0,
    lastFrame = -1
  function stop() {
    closed = true
    clearTimeout(timer)
    cancelAnimationFrame(next)
    worker?.terminate()
    release?.()
  }
  function fail(e) {
    if (closed) return
    stop()
    console.warn('Camera tracking unavailable', e)
    onFailure()
  }
  function send() {
    if (closed) return
    if (
      !still &&
      (source.readyState < 2 || source.currentTime === lastFrame || performance.now() - time < 55)
    ) {
      next = requestAnimationFrame(send)
      return
    }
    lastFrame = source.currentTime
    time = performance.now()
    try {
      const width = source.videoWidth || source.naturalWidth,
        height = source.videoHeight || source.naturalHeight
      const scale = Math.min(1, 800 / Math.max(width, height))
      const w = Math.round(width * scale),
        h = Math.round(height * scale)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      ctx.drawImage(source, 0, 0, w, h)
      createImageBitmap(canvas)
        .then((frame) => {
          if (closed) {
            frame.close()
            return
          }
          timer = setTimeout(() => fail('Frame timed out'), 10000)
          worker.postMessage({ frame, time: Math.round(time) }, [frame])
        })
        .catch(fail)
    } catch (e) {
      fail(e)
    }
  }
  try {
    const files = assetsFor(kinds)
    release = files.release
    worker = new Worker(files.assets.worker, { type: 'module' })
    worker.onerror = (event) => fail(event.message)
    timer = setTimeout(() => fail('Loading timed out'), 30000)
    worker.onmessage = ({ data }) => {
      if (closed) return
      clearTimeout(timer)
      if (data.error) {
        fail(data.error)
        return
      }
      if (data.points) {
        onResult(data.points)
        if (still) {
          stop()
          return
        }
      }
      next = requestAnimationFrame(send)
    }
    worker.postMessage({ init: { kinds, assets: files.assets } })
  } catch (e) {
    fail(e)
  }
  return stop
}
