// Runtime matte for the different satin, black and grey catalogue backdrops.
// Contrast finds the metal's fine edges, colour separates gold from warm ivory.
export function matte(data, w, h) {
  const luma = new Uint8Array(w * h)
  const edge = []
  for (let i = 0; i < w * h; i++) {
    const k = i * 4
    luma[i] = (data[k] + data[k + 1] * 2 + data[k + 2]) / 4
    if ((i % w < 4 || i % w > w - 5) && i % 3 === 0) edge.push(luma[i])
  }
  const bg = edge.sort((a, b) => a - b)[edge.length >> 1]
  const alpha = new Uint8ClampedArray(w * h)
  const cream = bg > 175
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        k = i * 4
      const l = luma[i],
        r = data[k],
        g = data[k + 1],
        b = data[k + 2]
      const contrast = Math.max(
        Math.abs(l - luma[x > 3 ? i - 4 : i]),
        Math.abs(l - luma[x < w - 4 ? i + 4 : i]),
        Math.abs(l - luma[y > 3 ? i - 4 * w : i]),
        Math.abs(l - luma[y < h - 4 ? i + 4 * w : i]),
      )
      const chroma = Math.max(r, g, b) - Math.min(r, g, b)
      let strength
      if (cream) strength = Math.max((chroma - 54) * 0.9, (195 - l) * 0.62, contrast - 29)
      else if (bg < 66)
        strength = Math.max(l - Math.max(24, bg + 42), Math.min(contrast - 32, l - 52), chroma - 65)
      else strength = Math.max(Math.abs(l - bg) - 43, contrast - 30, chroma - 20)
      alpha[i] = strength * 11
    }
  }
  // Restore white stones inside detailed gold and silver borders.
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const i = y * w + x
      if (alpha[i] >= 190) continue
      const near = (alpha[i - 2] + alpha[i + 2] + alpha[i - 2 * w] + alpha[i + 2 * w]) * 0.25
      if (near > 122) alpha[i] = Math.max(alpha[i], near * 1.45)
    }
  }
  return alpha
}

// On studio set shots, isolate the two drops in the open centre of the necklace.
// Flood only the distinct components, preserving the sides and bottom of the chain.
export function splitDrops(alpha, w, h) {
  const marks = new Uint8Array(alpha.length)
  const queue = new Int32Array(alpha.length)
  const box = { left: w, right: 0, top: h, bottom: 0 }
  let count = 0
  for (let y = 0; y < h * 0.42; y++)
    for (let x = Math.floor(w * 0.31); x < w * 0.69; x++) {
      const seed = y * w + x
      if (marks[seed] || alpha[seed] < 85) continue
      marks[seed] = 1
      let start = 0,
        end = 1,
        l = x,
        r = x,
        t = y,
        b = y
      queue[0] = seed
      while (start < end) {
        const i = queue[start++],
          cx = i % w,
          cy = Math.floor(i / w)
        l = Math.min(l, cx)
        r = Math.max(r, cx)
        t = Math.min(t, cy)
        b = Math.max(b, cy)
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            if (cx + dx < 0 || cx + dx >= w) continue
            const j = i + dy * w + dx
            if (!marks[j] && alpha[j] > 28) {
              queue[end++] = j
              marks[j] = 1
            }
          }
      }
      if (l < w * 0.225 || r > w * 0.775 || b > h * 0.54 || end < 7 || r - l > w * 0.31) continue
      for (let i = 0; i < end; i++) marks[queue[i]] = 2
      count += end
      box.top = Math.min(t, box.top)
      box.bottom = Math.max(b, box.bottom)
      box.left = Math.min(l, box.left)
      box.right = Math.max(r, box.right)
    }
  if (count < w * h * 0.001 || box.left > w * 0.49 || box.right < w * 0.51) return null
  return marks
}

export function bounds(mask, w, h) {
  const xs = new Uint32Array(w),
    ys = new Uint32Array(h)
  for (let i = 0; i < mask.length; i++)
    if (mask[i] > 125) {
      xs[i % w]++
      ys[Math.floor(i / w)]++
    }
  const range = (hist) => {
    const threshold = Math.max(1, Math.min(5, Math.max(...hist) * 0.045))
    const first = hist.findIndex((n) => n >= threshold)
    const last = hist.findLastIndex((n) => n >= threshold)
    return [Math.max(0, first - 1), Math.min(hist.length, last + 2)]
  }
  const [x, r] = range(xs),
    [y, b] = range(ys)
  return r - x > 4 && b - y > 4 ? [x, y, r - x, b - y] : null
}
