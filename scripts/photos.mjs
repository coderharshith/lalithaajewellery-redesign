import sharp from 'sharp'
import { readFile, mkdir, copyFile, readdir } from 'node:fs/promises'
const folder = 'static/lalithaa/'
const dir = 'public/lalithaa/'
await mkdir(folder, { recursive: true })
const products = JSON.parse(await readFile('src/local.json'))
const catalogue = [
  ...new Set([
    ...products,
    1996,
    2003,
    2004,
    2008,
    2010,
    2016,
    2018,
    2048,
    2049,
    2052,
    2053,
    2054,
    2064,
    2067,
    2072,
  ]),
]
const editorial = [
  '2003-1',
  '2003-2',
  '2003-3',
  'palace',
  'held',
  'edits',
  'velvetcase',
  'finalpose',
  'look-polki',
  'look-emerald',
  'look-peacock',
  'look-boxes',
  'nagash',
  'ruby',
  'bangles',
  'rings',
  'chains',
  'necklaces',
  'pendants',
  '2064',
  'idols',
  'ethnic',
  'whisper',
  'store0',
  'store1',
  'store2',
  'bridal',
]
const names = (await readdir(dir)).filter(
  (n) => catalogue.includes(parseInt(n)) || editorial.includes(n.split('.')[0]),
)
await copyFile(dir + 'logo.svg', folder + 'logo.svg')
await Promise.all(
  [1, 2, 3].map(async () => {
    while (names.length) {
      const file = names.pop()
      const key = file.split('.')[0]
      const source = sharp(dir + file)
      const full = editorial.includes(key) || [2003, 2054, 2067, 2072, 2049, 2018].includes(+key)
      if (!full) source.resize({ width: 960, withoutEnlargement: true })
      await source
        .webp({ quality: full ? 95 : 88, alphaQuality: 100, effort: 4 })
        .toFile(folder + key + '.webp')
    }
  }),
)

await sharp(folder + 'logo.svg')
  .resize(512)
  .webp({ lossless: true })
  .toFile(folder + 'emblem.webp')
