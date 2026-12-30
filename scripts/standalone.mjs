import { build } from 'vite'
import { readdir, readFile, writeFile } from 'node:fs/promises'

// Embed local photography so Three.js can load it from file:// as well.
const photos = {}
for (const filename of await readdir('static/lalithaa')) {
  // Exclude online variants and the retired close-up from the offline file.
  if (filename.endsWith('.avif') || filename === 'held.webp') continue
  const image = await readFile('static/lalithaa/' + filename)
  const mime = filename.endsWith('.svg') ? 'image/svg+xml' : 'image/webp'
  photos[filename] = 'data:' + mime + ';base64,' + image.toString('base64')
}
const camera = {}
for (const dir of ['ar', 'vision']) {
  for (const filename of await readdir('static/' + dir)) {
    if (!/\.(webp|m?js|wasm|task)$/.test(filename)) continue
    const key = dir + '/' + filename
    camera[key] = (await readFile('static/' + key)).toString('base64')
  }
}
const { output } = await build({
  mode: 'standalone',
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    rolldownOptions: { output: { codeSplitting: false } },
    chunkSizeWarningLimit: 2600,
  },
})
const code = output.find((file) => file.type === 'chunk' && file.isEntry).code
const css = output.find((file) => file.fileName.endsWith('.css')).source
const page = (await readFile('index.html', 'utf8'))
  .replace('./lalithaa/logo.svg', photos['logo.svg'])
  .replace(
    '</head>',
    () =>
      '<style>' +
      css +
      '</style><script>globalThis.lalithaaPhotos=' +
      JSON.stringify(photos) +
      ';globalThis.lalithaaAR=' +
      JSON.stringify(camera) +
      '</script></head>',
  )
  .replace(
    '<script type="module" src="/src/main.jsx"></script>',
    () => '<script type="module">' + code.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
await writeFile('dist/Lalithaa.html', page)
