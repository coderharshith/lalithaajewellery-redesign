import sharp from 'sharp'
import { writeFile } from 'node:fs/promises'

// Run when campaign photos change. Keep the original WebPs for fallback and
// the standalone file. These tiny previews travel in the first JS bundle.
const root = 'static/lalithaa/'
const previews = {}
const portraits = ['palace', 'atelier', 'finalpose', 'look-polki', 'look-emerald', 'look-peacock']
for (const name of [...portraits, 'velvetcase-preview', 'look-boxes-preview', 'edits', 'tnagar']) {
  const image = sharp(root + name + '.webp')
  const tiny = await image
    .clone()
    .resize(name === 'finalpose' ? 256 : 128)
    .webp({ quality: 42 })
    .toBuffer()
  previews[name] = 'data:image/webp;base64,' + tiny.toString('base64')
  const sizes =
    name === 'atelier'
      ? [
          ['', 1122],
          ['-mobile', 792],
        ]
      : portraits.includes(name)
        ? [
            ['', 1774],
            ['-mobile', 1280],
          ]
        : [['', 1536]]
  for (const [suffix, width] of sizes) {
    const { size } = await image
      .clone()
      .resize({ width, withoutEnlargement: true })
      .avif({ quality: suffix ? 62 : 64, effort: 6, chromaSubsampling: '4:2:0' })
      .toFile(root + name + suffix + '.avif')
    console.log(name + suffix, size)
  }
}
await writeFile('src/scene-previews.json', JSON.stringify(previews, null, 2) + '\n')
