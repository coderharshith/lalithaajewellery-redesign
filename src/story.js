const fraction = (p, from, to) => Math.min(1, Math.max(0, (p - from) / (to - from)))
const fade = (p, a, b) => {
  const t = fraction(p, a, b)
  return t * t * (3 - 2 * t)
}

// Crossfade each new shot over an opaque previous one to avoid a dark seam.
export function sceneAt(progress, reduced = false) {
  const p = reduced ? (progress < 0.22 ? 0 : progress < 0.53 ? 0.45 : progress < 0.76 ? 0.747 : 1) : progress
  const intro = fade(p, 0, 0.175)
  const lift = fade(p, 0.65, 0.823)
  const finish = fade(p, 0.79, 0.992)
  const box = fade(p, 0.072, 0.164)
  const closeup = fade(p, 0.659, 0.728)
  const portrait = fade(p, 0.774, 0.848)
  return {
    title: 1 - fade(p, 0.016, 0.103),
    intro,
    opening: box === 1 ? 0 : 1,
    box: closeup === 1 ? 0 : box,
    time: fraction(p, 0.143, 0.699),
    lift,
    held: portrait === 1 ? 0 : closeup,
    portrait,
    finish,
    end: fade(p, 0.84, 0.952),
    worn: p > 0.84,
    chapter: p < 0.075 ? 0 : p < 0.425 ? 1 : p < 0.78 ? 2 : 3,
    started: p > 0.048,
    finished: p > 0.93,
    glint: reduced
      ? 0
      : Math.max(...[0.122, 0.692, 0.811].map((t) => 0.29 * (1 - fade(Math.abs(p - t), 0, 0.057)))),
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
