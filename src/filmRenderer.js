import { photo } from './collection'
import { bufferSize } from './story.js'

export function startRenderer(host, portrait, ready) {
  let canvas, worker, view, watchdog
  let closed = false,
    busy = true,
    mounted = false,
    recovering = false
  let time = 0,
    size = measure(),
    queued = false
  const asset = (name) => new URL(photo(name), document.baseURI).href
  const urls = { relief: asset('nagash-preview.webp'), stamp: asset('emblem.webp') }
  function measure() {
    // Measure the near end of the camera path on layout changes only. Restore
    // the current scroll position before paint, including during rotation.
    const near = portrait.style.getPropertyValue('--near')
    portrait.style.setProperty('--near', 1)
    const frame = portrait.getBoundingClientRect()
    const stage = host.getBoundingClientRect()
    portrait.style.setProperty('--near', near)
    const pendant = {
      x: frame.left - stage.left + frame.width * (1186 / 1774),
      y: frame.top - stage.top + frame.height * (643 / 887),
      width: frame.width * (188 / 1774),
    }
    host.parentElement.style.setProperty('--pendant-x', pendant.x + 'px')
    host.parentElement.style.setProperty('--pendant-y', pendant.y + 'px')
    return { ...bufferSize(host.clientWidth, host.clientHeight, devicePixelRatio), pendant }
  }
  const resize = new ResizeObserver(() => {
    const next = measure()
    if (next.width === size.width && next.height === size.height && next.ratio === size.ratio) return
    size = next
    send()
  })
  resize.observe(host)

  function stop() {
    closed = true
    clearTimeout(watchdog)
    resize.disconnect()
    worker?.terminate()
    view?.dispose()
    canvas?.remove()
  }
  function unavailable() {
    stop()
    host.dataset.mode = 'still'
    ready(null)
  }
  function present(stats) {
    if (closed) return
    busy = false
    if (stats.error) {
      if (mounted) unavailable()
      else fallback()
      return
    }
    host.dataset.lid = stats.lid
    host.dataset.lift = stats.lift
    if (!mounted) {
      clearTimeout(watchdog)
      mounted = true
      host.dataset.mode = worker ? 'worker' : 'canvas'
      host.append(canvas)
      ready(seek)
    }
    if (queued && !busy) send()
  }
  function send() {
    if (closed) return
    if (busy) {
      queued = true
      return
    }
    queued = false
    busy = true
    if (worker) worker.postMessage({ time, size })
    else present(view.seek(time, size))
  }
  function seek(t) {
    if (t === time) return
    time = t
    send()
  }
  async function fallback() {
    if (closed || recovering) return
    recovering = true
    clearTimeout(watchdog)
    worker?.terminate()
    worker = null
    if (mounted) return unavailable()
    try {
      const { atelier } = await import('./Atelier')
      if (closed) return
      canvas = document.createElement('canvas')
      const model = await atelier(canvas, urls)
      if (closed) {
        model.dispose()
        return
      }
      view = model
      present(view.seek(time, size))
    } catch {
      if (!closed) unavailable()
    }
  }
  async function start() {
    canvas = document.createElement('canvas')
    if (!canvas.transferControlToOffscreen || !window.Worker) return fallback()
    try {
      // Only the portable HTML needs an encoded worker. Let the browser
      // stream and cache the worker script directly on the hosted site.
      if (import.meta.env.MODE === 'standalone') {
        const { default: StudioWorker } = await import('./atelier.worker.js?worker&inline')
        if (closed) return
        worker = new StudioWorker()
      } else {
        worker = new Worker(new URL('./atelier.worker.js', import.meta.url), { type: 'module' })
      }
      worker.onmessage = ({ data }) => present(data)
      worker.onerror = (e) => {
        e.preventDefault()
        fallback()
      }
      const surface = canvas.transferControlToOffscreen()
      watchdog = setTimeout(fallback, 12000)
      worker.postMessage({ canvas: surface, time, size, urls }, [surface])
    } catch {
      fallback()
    }
  }
  start()
  return stop
}
