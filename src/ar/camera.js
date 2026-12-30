export function cameraMessage(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera permission is off. Allow access in your browser settings or choose a photo.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera was found. Connect one or choose a photo.'
    case 'NotReadableError':
    case 'AbortError':
      return 'The camera is busy. Close other camera apps and try again.'
    default:
      return 'The camera could not start. Try again or choose a photo.'
  }
}

export function startCamera(video, facing, onReady, onError, devices = navigator.mediaDevices) {
  let closed = false,
    stream
  const stop = () => {
    closed = true
    stream?.getTracks().forEach((track) => track.stop())
    if (stream && video.srcObject === stream) video.srcObject = null
  }
  const fail = (error) => {
    if (closed) return
    stop()
    onError(cameraMessage(error))
  }
  if (!devices?.getUserMedia) {
    onError('Use HTTPS or localhost in a camera-enabled browser, or choose a photo.')
    return stop
  }
  async function open() {
    try {
      stream = await devices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 960 } },
      })
      if (closed) {
        stop()
        return
      }
      const track = stream.getVideoTracks()[0]
      if (!track) {
        fail({ name: 'NotFoundError' })
        return
      }
      track.addEventListener('ended', () => fail({ name: 'AbortError' }), { once: true })
      video.srcObject = stream
      await video.play()
      if (!closed) onReady(track.getSettings?.().facingMode || facing)
    } catch (e) {
      fail(e)
    }
  }
  open()
  return stop
}
