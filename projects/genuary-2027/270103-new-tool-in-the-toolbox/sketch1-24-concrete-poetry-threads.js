/**
 * 1-24: Concrete Poetry Threads
 * Genuary 2027 Day 3: "A New Tool in the Toolbox" — Three.js + MediaPipe Hands
 * Unicode math operators & alchemical glyphs march along fingertip Bézier threads.
 * Version: 2026.12.22.12.36.00
 */
import * as THREE from 'three';
import {
  createMocapController, createSeededRandom, landmarkToWorld, FINGERTIP_INDICES,
  computeCanvasSize, attachCameraButton, createVideoBackdrop, createLabelCanvasTexture,
} from './mocap-core.js';

// === Parameters (with original suggested defaults) ===
const SEED = 27010324;          // default: 27010324
const MAX_WIDTH = 800;          // default: 800
const MAX_HEIGHT = 800;         // default: 800
const PADDING = 40;             // default: 40
const INVERT_BG = false;        // default: false
const MAX_FRAMES = 900;         // default: 900
const SAVE_FRAMES = false;      // default: false
const ANIMATION_SPEED = 30;     // default: 30
const SHOW_GRID = false;        // default: false
const VIDEO_OPACITY = 0.16;     // default: 0.16
const GLYPHS_PER_THREAD = 9;    // default: 9

const PALETTES = [
  ['#141312', '#f2eadf', '#c94a38', '#7b8c6b', '#b8a993'], // 0: Typewriter Ink
  ['#f2ede4', '#181818', '#b83b3b', '#3d5a80', '#8d99ae'], // 1: Concrete Folio
  ['#0f1821', '#e8edf2', '#d4a373', '#6b8e8c', '#9db4c0'], // 2: Glyph Navy
  ['#1a1715', '#efe6d8', '#a85a3a', '#6d7b68', '#b5a38e'], // 3: Lead Type
  ['#131918', '#e8f0ed', '#d97254', '#5c8aa6', '#a9b8b4'], // 4: Poetry Press
  ['#141414', '#ededed', '#9e9e9e', '#666666', '#333333'], // 5: Grayscale
  ['#000000', '#ffffff', '#ffffff', '#000000', '#ffffff'], // 6: Pure Black & White
];
let PALETTE_INDEX = 0;          // default: 0

const SYMBOLS = ['∑', '∫', '∞', '△', '⊕', 'ψ', '∇', 'λ', 'Ω', '∂', '☿', '☉'];
createSeededRandom(SEED);
const size = computeCanvasSize(MAX_WIDTH, MAX_HEIGHT, PADDING);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SAVE_FRAMES });
renderer.setSize(size.width, size.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.domElement.style.cssText = 'display:block;margin:auto;position:absolute;inset:0;';
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, size.width / size.height, 0.1, 100);
camera.position.z = 6.2;

const mocap = createMocapController({ enableHands: true, enableFace: false });
attachCameraButton(mocap);
const backdrop = createVideoBackdrop(THREE, mocap, 7.2, 5.4, VIDEO_OPACITY);
scene.add(backdrop.mesh);

const glyphTextures = SYMBOLS.map((s) => createLabelCanvasTexture(THREE, s, '#f2eadf', 'bold 64px Georgia, serif'));
const threads = [];
for (let f = 0; f < 5; f++) {
  const line = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0xf2eadf, transparent: true, opacity: 0.25 })
  );
  scene.add(line);
  const sprites = [];
  for (let g = 0; g < GLYPHS_PER_THREAD; g++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glyphTextures[(f * 3 + g) % glyphTextures.length],
      transparent: true,
    }));
    sp.scale.set(0.32, 0.32, 1);
    scene.add(sp);
    sprites.push(sp);
  }
  threads.push({ line, sprites });
}

function applyPalette() {
  const pal = PALETTES[PALETTE_INDEX];
  const bg = INVERT_BG ? pal[1] : pal[0];
  scene.background = new THREE.Color(bg);
  document.body.style.background = bg;
  threads.forEach((th) => th.line.material.color.set(INVERT_BG ? pal[0] : pal[1]));
}
applyPalette();

window.addEventListener('pointerdown', (e) => {
  if (e.target.tagName === 'BUTTON' || e.target.tagName === 'SELECT') return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  applyPalette();
});

window.addEventListener('resize', () => {
  const s = computeCanvasSize(MAX_WIDTH, MAX_HEIGHT, PADDING);
  camera.aspect = s.width / s.height;
  camera.updateProjectionMatrix();
  renderer.setSize(s.width, s.height);
});

let frameCount = 0;
function animate(nowMs) {
  const t = nowMs * 0.001;
  const frame = mocap.update(t);
  backdrop.sync(frame);

  const h0 = frame.hands[0];
  const h1 = frame.hands[1] || h0;
  for (let f = 0; f < 5; f++) {
    const a = landmarkToWorld(h0[FINGERTIP_INDICES[f]], 5.4, 4.4, 1.8, true);
    const b = landmarkToWorld(h1[FINGERTIP_INDICES[f]], 5.4, 4.4, 1.8, true);
    const p0 = new THREE.Vector3(a.x, a.y, a.z);
    const p3 = new THREE.Vector3(b.x, b.y, b.z);
    const p1 = p0.clone().lerp(p3, 0.33).add(new THREE.Vector3(0, 0.45 * Math.sin(t + f), 0.3));
    const p2 = p0.clone().lerp(p3, 0.66).add(new THREE.Vector3(0, -0.45 * Math.cos(t + f), -0.2));
    const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
    threads[f].line.geometry.setFromPoints(curve.getPoints(28));
    for (let g = 0; g < GLYPHS_PER_THREAD; g++) {
      const u = ((g / GLYPHS_PER_THREAD) + t * 0.08 * (f % 2 === 0 ? 1 : -1) + 10) % 1;
      const pt = curve.getPoint(u);
      threads[f].sprites[g].position.copy(pt);
    }
  }

  renderer.render(scene, camera);
  frameCount++;
  if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
