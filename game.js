import * as THREE from 'three'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { buySkin, cardOf, inviteTo, newTrail, openStream, readInvite, toggleRadio, verifyRun } from './kineto.js'

const $ = (id) => document.getElementById(id)
const LANE = 1.3, ROW = 13, ROWS = 8, TILE = 5, TILES = 21, POINTS = 10 // metres, and what a light is worth

// ------------------------------------------------------------------ the scene
const renderer = new THREE.WebGLRenderer({ canvas: $('view') })
renderer.shadowMap.enabled = true
renderer.toneMapping = THREE.ACESFilmicToneMapping
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.1, 144)
scene.fog = new THREE.Fog(0x39465a, 34, 89)
const sun = new THREE.DirectionalLight(0xffd2a1, 2.618)
sun.position.set(-13, 21, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 21, bottom: -21, far: 55 })
scene.add(sun)
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }))
composer.addPass(new RenderPass(scene, camera))
composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.382, 0.618, 1))
composer.addPass(new OutputPass())
function resize() {
  const w = innerWidth, h = innerHeight, ratio = Math.min(devicePixelRatio, 2)
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h)
  camera.aspect = w / h; camera.position.set(0, 3.4, w < h ? 8 : 5.5); camera.lookAt(0, 1.3, -8); camera.updateProjectionMatrix()
}
addEventListener('resize', resize); resize()

const models = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/libs/draco/gltf/'))
const load = async (file) => { const gltf = await models.loadAsync(`assets/${file}.glb`); gltf.scene.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true }); return gltf }
const [sky, hero, road, street, ...houses] = await Promise.all([
  new HDRLoader().loadAsync('assets/sky.hdr'), load('character/character'), load('city/road-straight-lightposts'), load('street'), ...['a', 'b', 'c', 'd'].map((x) => load('city/building-small-' + x)),
])
sky.mapping = THREE.EquirectangularReflectionMapping
Object.assign(scene, { environment: sky, background: sky, environmentIntensity: 0.618, backgroundIntensity: 0.618, backgroundBlurriness: 0.05 })
scene.backgroundRotation.y = scene.environmentRotation.y = 5.5 // the sky's own sun is out of the runner's way

// the runner, 1.6 m tall. The street moves; the runner stays
const runner = hero.scene
runner.scale.setScalar(1.6 / new THREE.Box3().setFromObject(runner).getSize(new THREE.Vector3()).y)
runner.rotation.y = Math.PI
scene.add(runner)
const mixer = new THREE.AnimationMixer(runner), action = Object.fromEntries(hero.animations.map((a) => [a.name, mixer.clipAction(a)]))
let playing
const animate = (name) => { if (playing === action[name]) return; playing?.fadeOut(0.2); playing = action[name].reset().fadeIn(0.2).play() }

const tiles = Array.from({ length: TILES }, (_, i) => {
  const tile = new THREE.Group(), r = road.scene.clone()
  r.scale.setScalar(TILE); tile.add(r)
  for (const side of [-1, 1]) {
    const h = houses[(i * 3 + (side > 0 ? 1 : 0)) % houses.length].scene.clone()
    h.scale.setScalar(TILE); h.position.x = side * TILE; h.rotation.y = -side * Math.PI / 2; tile.add(h)
  }
  tile.position.z = TILE * (2 - i); scene.add(tile); return tile
})

// ------------------------------------------------------------------ the run
const signs = street.scene, glow = new THREE.MeshStandardMaterial({ color: 0xf2b632, emissive: 0xf2b632, emissiveIntensity: 2.618 }), ball = new THREE.IcosahedronGeometry(0.26, 2)
const sign = () => { const s = signs.getObjectByName('Sign_Stop').clone(); s.position.set(0, 0, 0); s.rotation.y = -Math.PI / 2; s.scale.setScalar(0.8); return s }
const rows = Array.from({ length: ROWS }, () => {
  const row = new THREE.Group(); row.signs = [sign(), sign()]; row.light = new THREE.Mesh(ball, glow); row.light.position.y = 0.8
  row.add(...row.signs, row.light); row.visible = false; scene.add(row); return row
})
/** the same name always makes the same street, so a friend with your invite runs the one you ran */
function dice(name) {
  let h = 2166136261
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => { h = Math.imul(h ^ (h >>> 15), h | 1); h ^= h + Math.imul(h ^ (h >>> 7), h | 61); return ((h ^ (h >>> 14)) >>> 0) / 4294967296 }
}
let room = 'street-' + Math.floor(Math.random() * 1e6), roll, running = false, lane = 0, score = 0, speed = 0, run, receipt
function lay(row, z) {
  const lanes = [-1, 0, 1], free = lanes.splice(Math.floor(roll() * 3), 1)[0], two = roll() < 0.5, first = Math.floor(roll() * 2)
  row.position.z = z; row.visible = row.light.visible = true; row.free = free
  row.signs[0].position.x = lanes[first] * LANE; row.signs[1].position.x = lanes[1 - first] * LANE; row.signs[1].visible = two
  row.light.position.x = free * LANE; row.passed = false
}
const steer = (way) => { if (running) lane = Math.max(-1, Math.min(1, lane + way)) }
function start() {
  roll = dice(room); lane = score = 0; speed = 8; runner.position.x = 0; receipt = null
  rows.forEach((row, i) => lay(row, -21 - i * ROW))
  $('score').textContent = 0; $('panel').hidden = true; run = newTrail(); running = true; animate('walk')
}
async function finish() {
  running = false; animate('idle')
  $('title').textContent = `${score} points`; $('text').textContent = ''; $('play').textContent = 'Run again'; $('after').hidden = true; $('receipt').textContent = 'Checking the run'; $('panel').hidden = false; $('play').focus()
  run.add(score); const mine = run
  try {
    const r = await verifyRun(score, mine.trail)
    if (run !== mine) return // another run has begun
    receipt = r
    const link = Object.assign(document.createElement('a'), { href: r.verify_url, target: '_blank', rel: 'noopener', textContent: 'See the signed receipt' })
    $('receipt').replaceChildren(r.payload.mode === 'test' ? 'Checked, as a test. ' : 'Checked. ', link); $('after').hidden = false
  } catch (e) { if (run === mine) $('receipt').textContent = `This run has no receipt: ${e.message}` }
}
const timer = new THREE.Timer()
timer.connect(document)
renderer.setAnimationLoop((time) => {
  const dt = Math.min(timer.update(time).getDelta(), 0.1)
  mixer.update(dt * (running ? 1 + speed / 13 : 1))
  if (running) {
    speed = Math.min(21, speed + dt * 0.21)
    runner.position.x += (lane * LANE - runner.position.x) * Math.min(1, dt * 13)
    for (const tile of tiles) { tile.position.z += speed * dt; if (tile.position.z > TILE * 3) tile.position.z -= TILE * TILES }
    for (const row of rows) {
      row.position.z += speed * dt; row.light.rotation.y += dt * 3
      if (!row.passed && row.position.z > -0.4) {
        row.passed = true
        const near = (o) => o.visible && Math.abs(o.position.x - runner.position.x) < 0.7
        if (near(row.light)) { row.light.visible = false; score += POINTS; run.add(score); $('score').textContent = score }
        if (row.signs.some(near)) { finish(); break }
      }
      if (row.position.z > 8) lay(row, row.position.z - ROWS * ROW)
    }
  }
  composer.render()
})

// ------------------------------------------------------------------ the page
addEventListener('keydown', (e) => { const way = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 }[e.key]; if (way && running && !e.repeat) { e.preventDefault(); steer(way) } })
$('view').addEventListener('pointerdown', (e) => steer(e.clientX < innerWidth / 2 ? -1 : 1))
$('play').onclick = start
/** a button that asks Kineto for something: off while it waits, and the reason beside it when it fails */
const ask = (id, say, work) => { const b = $(id); b.addEventListener('click', async () => { b.disabled = true; try { const words = await work(); if (words) $(say).textContent = words } catch (e) { $(say).textContent = `That did not work: ${e.message}` } finally { b.disabled = false } }) }
const shared = { shared: 'Shared.', copied: 'The link is copied.', failed: 'This browser did not share it.' }
let card
ask('card', 'receipt', async () => { // the picture first, then a second click to share it: browsers want a click for that
  if (card?.id === receipt.payload.id) return shared[await card.share({ text: `${score} points on Street Run` })]
  card = await cardOf(receipt)
  const img = Object.assign(new Image(), { src: URL.createObjectURL(card.image), alt: `Run card: ${card.score} points`, width: 335 }); img.style.maxWidth = '100%'; img.style.height = 'auto'
  $('receipt').replaceChildren(img, 'Press Share this run again to send it.')
})
ask('invite', 'receipt', async () => { const i = await inviteTo(room); return i.shared === 'failed' ? `Send this link: ${i.url}` : shared[i.shared] })
ask('skin', 'note', async () => {
  if (!(await buySkin())) return 'The purchase is not settled, so the skin stays locked.'
  runner.traverse((o) => { if (o.isMesh) o.material = Object.assign(o.material.clone(), { map: null, color: new THREE.Color(0xf2b632), metalness: 1, roughness: 0.382 }) })
  return 'The gold skin is on.'
})
ask('radio', 'note', async () => ((await toggleRadio()) ? 'The radio is on the page. Press play on it.' : 'The radio is gone.'))
let stream
$('chat').onsubmit = async (e) => {
  e.preventDefault(); $('open').disabled = true
  try {
    if (stream) { stream.close(); stream = null; $('open').textContent = 'Open a stream'; $('key').hidden = true; $('note').textContent = 'The stream is closed.'; return }
    stream = await openStream($('channel').value.trim(), (command) => steer(command === 'left' ? -1 : 1), (state, from) => { if (stream || from === 'twitch') $('note').textContent = `${from === 'twitch' ? 'Twitch chat' : 'Stream'}: ${state}` })
    $('open').textContent = 'Close the stream'; $('key').hidden = false; $('note').textContent = `Listening until ${new Date(stream.expiresAt).toLocaleString()}.`
  } catch (err) { $('note').textContent = `That did not work: ${err.message}` } finally { $('open').disabled = false }
}
$('key').onclick = async () => { try { await navigator.clipboard.writeText(stream.key); $('note').textContent = 'Copied. Give it to the streamer\'s relay and nobody else.' } catch { $('note').textContent = 'This browser did not allow copying.' } }

animate('idle')
try { const i = await readInvite(); if (i) { room = i.room; $('text').textContent = 'A friend sent you to this street. Collect the lights and miss the signs, with the arrow keys or by tapping a side.' } } catch { /* an old invite: a street of your own */ }
$('play').textContent = 'Run'; $('play').disabled = false
