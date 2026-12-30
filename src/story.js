const fraction = (p, from, to) => Math.min(1, Math.max(0, (p - from) / (to - from)))
const fade = (p, a, b) => {
  const t = fraction(p, a, b)
  return t * t * (3 - 2 * t)
}

// The lift ends in one portrait. Only the camera moves while she fastens
// the clasp, so reversing the scroll cannot bring a second face into view.
export function sceneAt(progress, reduced = false) {
  const p = reduced ? (progress < 0.22 ? 0 : progress < 0.53 ? 0.45 : progress < 0.76 ? 0.747 : 1) : progress
  const intro = fade(p, 0, 0.175)
  const finish = fade(p, 0.697, 0.985)
  const box = fade(p, 0.072, 0.164)
  const portrait = p >= 0.699 ? 1 : 0
  return {
    title: 1 - fade(p, 0.016, 0.103),
    intro,
    opening: box === 1 ? 0 : 1,
    box: portrait === 1 ? 0 : box,
    time: fraction(p, 0.143, 0.699),
    portrait,
    finish,
    end: fade(p, 0.862, 0.96),
    worn: p > 0.905,
    chapter: p < 0.075 ? 0 : p < 0.425 ? 1 : p < 0.78 ? 2 : 3,
    started: p > 0.048,
    finished: p > 0.93,
    glint: reduced
      ? 0
      : Math.max(
          0.29 * (1 - fade(Math.abs(p - 0.122), 0, 0.057)),
          0.92 * (1 - fade(Math.abs(p - 0.699), 0, 0.035)),
        ),
  }
}

// A small amount of damping softens discrete wheel ticks. Direct jumps,
// the two endpoints, and reduced-motion navigation stay immediate.
export function follow(current, target, elapsed) {
  const gap = target - current
  if (target <= 0 || target >= 1 || Math.abs(gap) > 0.24 || Math.abs(gap) < 0.00035) return target
  return current + gap * (1 - Math.exp(-Math.max(0, elapsed) / 44))
}

export function bufferSize(width, height, dpr) {
  width = Math.max(1, width)
  height = Math.max(1, height)
  return { width, height, ratio: Math.min(dpr, 1.6, Math.sqrt(1800000 / (width * height))) }
}
