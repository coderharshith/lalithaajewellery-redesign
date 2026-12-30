import { atelier } from './Atelier'

let model
self.onmessage = async ({ data }) => {
  try {
    if (data.canvas) model = await atelier(data.canvas, data.urls)
    // One request in flight. The page coalesces newer targets while the GPU draws.
    const stats = model.seek(data.time, data.size)
    self.postMessage(stats)
  } catch (error) {
    self.postMessage({ error: String(error) })
  }
}
