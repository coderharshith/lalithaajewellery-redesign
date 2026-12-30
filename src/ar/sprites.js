import { localItems, photo } from '../collection.js'
import { category, trackerFor, clamp } from './fit.js'
import { bounds, matte, splitDrops } from './mask.js'

const create = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
const ctx = (c) => c.getContext('2d', { willReadFrequently: true })
function cut(input, x, y, w, h) {
  const c = create(Math.round(w), Math.round(h))
  ctx(c).drawImage(input, x, y, w, h, 0, 0, c.width, c.height)
  return c
}
function masked(image, alpha) {
  const { width: w, height: h } = image
  const box = bounds(alpha, w, h)
  if (!box) return null
  const canvas = create(w, h)
  const pixels = new ImageData(image.data.slice(), w, h)
  for (let i = 0; i < alpha.length; i++) pixels.data[i * 4 + 3] = alpha[i]
  ctx(canvas).putImageData(pixels, 0, 0)
  return cut(canvas, ...box)
}
function rotate(c, deg) {
  const a = (deg * Math.PI) / 180,
    s = Math.abs(Math.sin(a)),
    t = Math.abs(Math.cos(a))
  const result = create(Math.ceil(c.width * t + c.height * s), Math.ceil(c.height * t + c.width * s))
  const g = ctx(result)
  g.translate(result.width / 2, result.height / 2)
  g.rotate(a)
  g.drawImage(c, -c.width / 2, -c.height / 2)
  return result
}
// Flatten the camera-facing arc of an upright bangle into a curved wrist band.
function band(c) {
  const h = c.height,
    w = c.width
  const strip = cut(c, 0, 0.12 * h, w * 0.48, 0.76 * h)
  const rotated = rotate(strip, -90)
  return rotated
}
function single(c) {
  const w = c.width,
    h = c.height
  const image = ctx(c).getImageData(0, 0, w, h)
  const alpha = new Uint8Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w * 0.5; x++) {
      const i = y * w + x
      alpha[i] = image.data[i * 4 + 3]
    }
  return masked(image, alpha) || c
}

// The few editorial spreads have deliberately asymmetrical layouts.
// Each crop is [left, top, width, height, rotation in degrees], in fractions of the product shot.
const spreads = {
  2054: [
    [0.05, 0.36, 0.65, 0.51, -32],
    [0.69, 0.49, 0.12, 0.21, 0],
  ],
  2053: [
    [0.14, 0.15, 0.83, 0.58, 6],
    [0.04, 0.49, 0.17, 0.22, -15],
  ],
  2052: [
    [0.14, 0.14, 0.73, 0.69, 31],
    [0.42, 0.18, 0.135, 0.17, 31],
  ],
  2051: [
    [0.02, 0.13, 0.59, 0.73, -29],
    [0.59, 0.28, 0.17, 0.23, 0],
  ],
  2050: [
    [0.06, 0.35, 0.72, 0.53, 7],
    [0.26, 0.18, 0.11, 0.2, 6],
  ],
  2049: [
    [0.05, 0.04, 0.81, 0.91, -38],
    [0.36, 0.11, 0.14, 0.21, -30],
  ],
  2069: [
    [0.06, 0.1, 0.69, 0.78, -31],
    [0.08, 0.65, 0.12, 0.25, 0],
    [0.69, 0.32, 0.27, 0.25, 0],
  ],
  2068: [
    [0.21, 0.12, 0.54, 0.63, 22],
    [0.14, 0.78, 0.1, 0.18, 0],
    [0.55, 0.6, 0.28, 0.25, 0],
  ],
  2067: [
    [0.03, 0.11, 0.68, 0.74, -25],
    [0.04, 0.65, 0.12, 0.22, 0],
    [0.66, 0.7, 0.32, 0.23, 0],
  ],
  2064: [
    [0.23, 0.06, 0.55, 0.69, -23],
    [0.08, 0.47, 0.11, 0.18, 0],
    [0.13, 0.72, 0.3, 0.24, 0],
  ],
  2063: [
    [0.18, 0.07, 0.58, 0.9, -5],
    [0.72, 0.17, 0.15, 0.18, 0],
    [0.02, 0.58, 0.23, 0.32, 0],
  ],
  2062: [
    [0.12, 0.16, 0.63, 0.64, -22],
    [0.67, 0.76, 0.14, 0.18, 0],
    [0.07, 0.67, 0.28, 0.26, 0],
  ],
  2048: [
    [0.13, 0.05, 0.64, 0.76, -25],
    [0.28, 0.69, 0.12, 0.23, -17],
  ],
  1908: [
    [0.24, 0.04, 0.76, 0.66, 37],
    [0.06, 0.5, 0.106, 0.24, 0],
    [0.6, 0.7, 0.29, 0.21, 12],
  ],
  1907: [
    [0, 0, 0.7, 0.98, -44],
    [0.7, 0.14, 0.12, 0.18, 0],
  ],
  1906: [
    [0.08, 0, 0.65, 0.89, -19],
    [0.67, 0.18, 0.16, 0.27, 0],
  ],
  1895: [
    [0.1, 0.12, 0.69, 0.84, -24],
    [0.03, 0.47, 0.1, 0.21, 0],
  ],
  2072: [
    [0.01, 0.15, 0.74, 0.79, -27],
    [0.73, 0.12, 0.1, 0.17, 0],
    [0.76, 0.41, 0.2, 0.25, 0],
  ],
  2071: [
    [0.02, 0.1, 0.74, 0.89, -34],
    [0.72, 0.1, 0.13, 0.2, 0],
    [0.55, 0.72, 0.3, 0.19, 0],
  ],
  2070: [
    [0.1, 0.15, 0.65, 0.7, -23],
    [0.69, 0.02, 0.14, 0.16, 0],
    [0.12, 0.73, 0.28, 0.21, 0],
  ],
}
export function partsFor(p, c) {
  const type = category(p),
    result = []
  const w = c.width,
    h = c.height
  const img = ctx(c).getImageData(0, 0, w, h)
  const alpha = matte(img.data, w, h)
  const add = (type, canvas) => {
    if (canvas) result.push({ type, canvas, p, tracker: trackerFor(type) })
  }
  // This engraved bowl reflects the brown surroundings, so chroma alone
  // cannot separate its rim and feet from the display plinth.
  if (p.id === 2126) {
    const bowl = create(w, h)
    const g = ctx(bowl)
    g.scale(w / 484, h / 484)
    g.clip(
      new Path2D(
        'M62 189 Q88 161 99 199 L111 201 L122 195 Q139 199 149 210 Q164 186 177 208 Q193 188 209 208 Q226 187 240 209 Q255 189 270 209 Q287 191 300 209 Q318 188 331 204 Q352 197 367 193 Q396 220 385 179 L418 174 L399 191 L399 251 L389 243 L386 201 L378 204 Q378 279 295 304 L286 329 L268 327 L264 308 L221 308 L215 329 L199 329 L195 304 Q117 285 108 204 L101 201 L99 261 L87 244 L82 192 Z',
      ),
    )
    g.drawImage(c, 0, 0, 484, 484)
    add('object', cut(bowl, w * 0.12, h * 0.35, w * 0.75, h * 0.34))
    return result
  }
  // Silver articles photographed against warm decor instead of neutral cloth.
  if (type === 'object' && p.id >= 2055) {
    const grey = alpha.map((_, i) => {
      const r = img.data[i * 4],
        g = img.data[i * 4 + 1],
        b = img.data[i * 4 + 2]
      const saturation = Math.max(r, g, b) - Math.min(r, g, b)
      return Math.max(0, Math.min(255, (36 - saturation) * 16))
    })
    const count = grey.reduce((n, v) => n + Number(v > 125), 0)
    if (count > w * h * 0.018 && count < w * h * 0.65) {
      add('object', masked(img, grey) || c)
      return result
    }
  }
  if ([1730, 1607, 1594].includes(p.id)) {
    const top = p.id === 1730 ? 0.36 : 0.16,
      bottom = p.id === 1730 ? 0.74 : 0.63
    const dropMask = alpha.map((a, i) => {
      const x = (i % w) / w,
        y = Math.floor(i / w) / h
      return x > 0.32 && x < 0.68 && y > top && y < bottom ? a : 0
    })
    const pair = masked(img, dropMask)
    if (pair) add('ear', single(pair))
    for (let i = 0; i < alpha.length; i++) if (dropMask[i]) alpha[i] = 0
    if (p.id === 1730) {
      const bracelet = alpha.map((v, i) => (i < w * h * 0.18 ? v : 0))
      alpha.fill(0, 0, Math.floor(w * h * 0.18))
      add('wrist', masked(img, bracelet))
    }
    add('neck', masked(img, alpha) || c)
    return result
  }
  if (p.kind === 'gift-sets') {
    const separated = masked(img, alpha) || c
    const section = (x, y, r, b) =>
      cut(separated, x * separated.width, y * separated.height, r * separated.width, b * separated.height)
    const necklace = section(0.2, 0, 0.58, 1)
    ctx(necklace).clearRect(0.16 * necklace.width, 0, 0.66 * necklace.width, 0.31 * necklace.height)
    add('neck', necklace)
    add('ear', section(0.28, 0.08, 0.175, 0.19))
    add('wrist', band(section(0.79, 0.39, 0.205, 0.6)))
    add('finger', section(0.005, 0.835, 0.275, 0.14))
    return result
  }
  let spread = spreads[p.id]
  if (p.kind === 'bridal-sets' && !spread) {
    if (p.id >= 1916)
      spread = [
        [0, 0.15, 0.76, 0.83, -33],
        [0.34, 0.13, 0.09, 0.16, 0],
        [0.24, 0.8, 0.12, 0.13, 0],
      ]
    else if (p.id >= 1910)
      spread = [
        [0.15, 0.075, 0.78, 0.87, 38],
        [0.52, 0, 0.1, 0.17, 0],
        [0.72, 0.67, 0.13, 0.19, 0],
      ]
    else if (p.id >= 1901) spread = [[0.025, 0, 0.97, 0.98, 38]]
    else if (p.id >= 1898) spread = [[0, 0, 0.93, 0.95, -32]]
    else spread = [[0, 0, 0.96, 0.86, -18]]
  }
  if (spread) {
    spread.forEach(([x, y, r, b, angle], i) => {
      const sub = cut(c, x * w, y * h, r * w, b * h)
      const shot = ctx(sub).getImageData(0, 0, sub.width, sub.height)
      const mask = matte(shot.data, shot.width, shot.height)
      for (let j = 0; j < mask.length; j++) {
        const [r, g, b] = shot.data.subarray(j * 4, j * 4 + 3)
        const silver = p.id >= 1910 && p.id <= 1918
        const warm = r > 94 && r - b > 48 && g > b && r >= g && g > r * 0.45
        // Remove low-detail cloth areas, even on gold-toned satin.
        const value = r + g + b
        const at = (k) => shot.data[4 * k] + shot.data[4 * k + 1] + shot.data[4 * k + 2]
        const d = Math.max(
          ...[j - 4, j + 4, j + 4 * shot.width, j - 4 * shot.width].map((k) => Math.abs(value - at(k)) || 0),
        )
        if (silver) mask[j] = b > 78 && Math.abs(r - b) < 64 && d > 50 ? 255 : 0
        else mask[j] = warm && d > 38 ? Math.min(255, (d - 38) * 5) : 0
      }
      const canvas = masked(shot, mask)
      if (canvas)
        add(['neck', 'ear', p.id >= 1910 && p.id <= 1918 ? 'finger' : 'wrist'][i], rotate(canvas, angle))
    })
    if (result.length) return result
  }
  if (type === 'set') {
    const drops = splitDrops(alpha, w, h)
    if (drops) {
      const ear = masked(
        img,
        alpha.map((a, i) => (drops[i] === 2 ? a : 0)),
      )
      if (ear) add('ear', single(ear))
      for (let i = 0; i < alpha.length; i++) if (drops[i] === 2) alpha[i] = 0
    }
    add('neck', masked(img, alpha) || c)
    return result
  }
  let piece = masked(img, alpha) || c
  const ratio = piece.width / piece.height
  if (type === 'ear' && (ratio > 0.85 || p.kind === 'drops')) piece = single(piece)
  if (type === 'toe') piece = single(piece)
  if (['wrist', 'arm', 'ankle'].includes(type)) {
    if (
      (p.kind === 'bangles' && ![450, 449, 447, 446].includes(p.id)) ||
      [939, 937, 935, 933, 931, 885, 883, 877, 875, 873, 869].includes(p.id)
    )
      piece = band(single(piece))
    else if (p.kind === 'kolusus') piece = rotate(single(piece), -90)
    else if (p.kind === 'leg-chains') piece = cut(piece, 0, 0, piece.width, piece.height * 0.48)
    else if (ratio < 0.68) piece = rotate(piece, -90)
    else if (p.kind === 'bracelets' && ratio < 2 && p.id <= 229) piece = rotate(piece, 33)
  }
  if (type === 'finger' && ratio > 1.35)
    piece = cut(piece, 0, piece.height * 0.29, piece.width, piece.height * 0.71)
  add(type, piece)
  return result
}
export async function prepare(p) {
  const img = new Image()
  const key = 'ar/' + p.id + '.webp'
  const cached = globalThis.lalithaaAR?.[key]
  img.src = localItems.has(p.id)
    ? photo(p.id + '.webp')
    : cached
      ? 'data:image/webp;base64,' + cached
      : './' + key
  await img.decode()
  const scale = Math.min(1, 560 / Math.max(img.width, img.height))
  const c = create(Math.round(img.width * scale), Math.round(img.height * scale))
  ctx(c).drawImage(img, 0, 0, c.width, c.height)
  return partsFor(p, c)
}

export function drawPart(g, part, fit) {
  const { canvas: c, type, p } = part
  const s = fit.size,
    ratio = c.height / c.width
  let w = s,
    h = s * ratio,
    top = 0.5
  if (type === 'neck') {
    top = 0
    h = s * clamp(ratio * 0.77, 0.34, /ha+ram|chain|mala/i.test(p.name + ' ' + p.kind) ? 1.26 : 0.83)
  } else if (type === 'ear') {
    top = 0.11
    w = s * (/stud/i.test(p.name) ? 0.67 : 1)
    h = w * clamp(ratio, 0.72, 2.18)
  } else if (['wrist', 'arm', 'ankle'].includes(type)) h = s * clamp(ratio, 0.1, 0.36)
  else if (type === 'finger') h = s * clamp(ratio, 0.25, 0.95)
  else if (type === 'object' && h > w) {
    w = s / ratio
    h = s
  } else if (type === 'brow') {
    h = s * clamp(ratio, 1, 2.25)
    top = 0.1
  }
  g.save()
  g.translate(fit.x, fit.y)
  g.rotate(fit.rotation)
  if (fit.flip) g.scale(-1, 1)
  g.shadowColor = '#230e0570'
  g.shadowBlur = clamp(s * 0.026, 1, 6)
  g.shadowOffsetY = clamp(s * 0.012, 1, 4)
  g.drawImage(c, -w / 2, -top * h, w, h)
  g.restore()
  return { x: fit.x, y: fit.y + h * (0.5 - top), w, h }
}
