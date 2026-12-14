import { build } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
const { outputFiles } = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2020',
  minify: true,
  legalComments: 'inline',
  charset: 'utf8',
  loader: { '.glb': 'dataurl', '.mp3': 'dataurl', '.jpg': 'dataurl' },
})
const [shell, css, license, notices] = await Promise.all(
  ['src/shell.html', 'src/game.css', 'LICENSE', 'THIRD_PARTY.txt'].map((p) => readFile(p, 'utf8')),
)
const html = shell
  .replace('/* CSS */', () => css)
  .replace('<!-- NOTICES -->', () => '<!--\n' + license + '\n' + notices + '\n-->')
  .replace('/* SCRIPT */', () => outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
await mkdir('docs', { recursive: true })
await writeFile('docs/.nojekyll', '')
await writeFile('docs/index.html', html)
console.log('docs/index.html · ' + (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB')
