import {readFileSync as read, readdirSync, existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {unzipSync} from 'three/addons/libs/fflate.module.js'

const game = read('index.html', 'utf8')
const zip = unzipSync(read('CostaLuz.zip'))
assert.deepEqual(Object.keys(zip).sort(), ['CostaLuz.html', 'Старт.txt'])
assert.equal(Buffer.from(zip['CostaLuz.html']).toString(), game)
assert.equal(Buffer.from(zip['Старт.txt']).toString(), '\ufeff' + read('src/guide.txt', 'utf8').replace(/\r?\n/g, '\r\n'))
assert.ok(existsSync('.nojekyll'))
assert.ok(!existsSync('CNAME'))
assert.match(game, /id="launch"/)
assert.match(game, /href="\.\/CostaLuz\.zip"/)
assert.ok(!game.includes('window.run=') && !game.includes('window.step='))
assert.doesNotMatch(game, /<(?:script|img|link)\b[^>]*\s(?:src|href)=["'](?:\/|https?:)/i)
assert.equal((game.split('</style>')[0].match(/data:font\/woff2;base64,/g) || []).length, 4)
const textures = readdirSync('assets').filter(f => f.endsWith('.jpg'))
assert.ok(textures.length > 0)
for (const name of textures) {
  assert.ok(game.includes(read('assets/' + name).toString('base64')), name)
}
console.log('Verified portable page, ZIP, relative links, fonts and', textures.length, 'textures')
assert.match(game,/id="credentials"/)
assert.match(game,/id="touch"/)
assert.ok(!game.includes('window.regression') && !game.includes('name="costa-api"'))
assert.ok(!game.includes('OWNER_TOTP_SECRET') && !game.includes('DATABASE_URL'))
assert.equal(JSON.parse(read('package.json')).version, '1.3.0')
