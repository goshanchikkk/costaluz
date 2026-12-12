const fs = require('node:fs')
const esbuild = require('esbuild')
const read = path => fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n')
const base64 = path => fs.readFileSync(path).toString('base64')
const source = name => read('src/' + name)

// Build a portable page. The share button can recreate it without copying any saved data.
const assets = {}
for (const name of fs.readdirSync('assets').filter(f => f.endsWith('.jpg')).sort()) {
  assets[name.slice(0, -4)] = 'data:image/jpeg;base64,' + base64('assets/' + name)
}
const scripts = ['base','faces', 'models', 'city', 'districts', 'room', 'doors', 'play', 'climate','citizens','mobility','events', 'film', 'photo','phone','controls','locale','ui']
const code = [
  source('share.js'),source('accounts.js'),
  'import * as T from "three";',
  'async function start(){',
  ...scripts.map(name => source(name + '.js')),
  '}',
  'start().catch(e=>{document.getElementById("loadtext").textContent="Не удалось запустить 3D. Включите аппаратное ускорение в Chrome или Edge и обновите страницу."; console.error(e)})'
].join('\n')
const compiled = esbuild.buildSync({
  stdin: { contents: code, resolveDir: __dirname },
  bundle: true, format: 'iife', minify: true, write: false, target: 'es2020'
}).outputFiles[0].text
let fonts = ''
const alphabets = {cyrillic: 'U+0400-052F,U+2116', latin: 'U+0000-024F,U+2000-206F'}
for (const font of ['oswald', 'manrope']) {
  for (const [language, range] of Object.entries(alphabets)) {
    const file = 'node_modules/@fontsource/' + font + '/files/' + font + '-' + language + '-700-normal.woff2'
    fonts += '@font-face{font-family:' + font + ';font-weight:100 900;unicode-range:' + range + ';src:url(data:font/woff2;base64,' + base64(file) + ') format("woff2")}\n'
  }
}
const licenses = [source('fflate-license.txt'), ...['three','hash-wasm', '@fontsource/oswald', '@fontsource/manrope'].map(p => read('node_modules/' + p + '/LICENSE'))].join('\n')
const template = source('shell.html.in')
  .replace('/*styles*/', () => source('style.css'))
  .replace('/*fonts*/', () => fonts)
  .replace('/*license*/', () => licenses)
const parts = template.split('/*game*/')
if (parts.length !== 2) throw Error('Expected one script placeholder')
const guide = '\ufeff' + source('guide.txt').replace(/\n/g, '\r\n')
const payload = 'const RELEASE_PARTS=' + JSON.stringify([...parts, guide]) + ';\nconst ASSETS=' + JSON.stringify(assets) + ';\n' + compiled
const html = parts[0] + payload.replace(/<\/script/gi, '<\\/script') + parts[1]

async function build() {
  const {zipSync, strToU8} = await import('three/addons/libs/fflate.module.js')
  const archive = zipSync({'CostaLuz.html': strToU8(html), 'Старт.txt': strToU8(guide)}, {
    level: 8, mtime: new Date(2026, 11, 12, 12, 0)
  })
  fs.writeFileSync('index.html', html)
  fs.writeFileSync('CostaLuz.zip', archive)
  console.log('index.html', Buffer.byteLength(html), 'CostaLuz.zip', archive.length)
}
build().catch(err => { console.error(err); process.exitCode = 1 })
