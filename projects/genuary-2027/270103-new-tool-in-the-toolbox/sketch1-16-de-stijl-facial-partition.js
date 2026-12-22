/**
 * 1-16: De Stijl Facial Partition
 * Genuary 2027 Day 3: "A New Tool in the Toolbox" — Three.js + MediaPipe Face
 * Constraint wildcard: strictly 90-degree axis-aligned rectangles & structural bars.
 * Version: 2026.12.22.12.36.00
 */
import * as THREE from 'three';
import {
  createMocapController, createSeededRandom, computeCanvasSize,
  attachCameraButton, createVideoBackdrop,
} from './mocap-core.js';

// === Parameters (with original suggested defaults) ===
const SEED = 27010316;          // default: 27010316
const MAX_WIDTH = 800;          // default: 800
const MAX_HEIGHT = 800;         // default: 800
const PADDING = 40;             // default: 40
const INVERT_BG = false;        // default: false
const MAX_FRAMES = 900;         // default: 900
const SAVE_FRAMES = false;      // default: false
const ANIMATION_SPEED = 30;     // default: 30
const SHOW_GRID = true;         // default: true
const VIDEO_OPACITY = 0.28;     // default: 0.28
const BAR_WIDTH = 0.1;          // default: 0.1

const PALETTES = [
  ['#f4f2ec', '#111111', '#d62828', '#003049', '#f7b801'], // 0: Mondrian Primary
  ['#efece4', '#161616', '#c83e37', '#264653', '#e9c46a'], // 1: De Stijl Ochre
  ['#141414', '#f2efe9', '#d62828', '#457b9d', '#f4d35e'], // 2: Dark Neo-Plastic
  ['#f0eee9', '#1c1c1c', '#b53f45', '#1d3557', '#d9a441'], // 3: Archive Primary
  ['#f5f3ef', '#1a1a1a', '#e04f3e', '#2a6f97', '#e09f3e'], // 4: Bauhaus Block
  ['#ececec', '#1a1a1a', '#666666', '#999999', '#cccccc'], // 5: Grayscale
  ['#ffffff', '#000000', '#000000', '#ffffff', '#000000'], // 6: Pure Black & White
];
let PALETTE_INDEX = 0;          // default: 0

createSeededRandom(SEED);
const size = computeCanvasSize(MAX_WIDTH, MAX_HEIGHT, PADDING);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SAVE_FRAMES });
renderer.setSize(size.width, size.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.domElement.style.cssText = 'display:block;margin:auto;position:absolute;inset:0;';
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-3, 3, 3, -3, 0.1, 100);
camera.position.z = 5;

const mocap = createMocapController({ enableHands: false, enableFace: true });
attachCameraButton(mocap);
const backdrop = createVideoBackdrop(THREE, mocap, 6, 6, VIDEO_OPACITY);
scene.add(backdrop.mesh);

const vBars = [0, 1, 2].map(() => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(BAR_WIDTH, 6.2), new THREE.MeshBasicMaterial({ color: 0x111111 }));
  scene.add(m); return m;
});
const hBars = [0, 1, 2].map(() => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6.2, BAR_WIDTH), new THREE.MeshBasicMaterial({ color: 0x111111 }));
  scene.add(m); return m;
});

const blocks = [0, 1, 2].map(() => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xd62828 }));
  m.position.z = -0.1;
  scene.add(m);
  return m;
});

function applyPalette() {
  const pal = PALETTES[PALETTE_INDEX];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const barCol = INVERT_BG ? pal[0] : pal[1];
  scene.background = new THREE.Color(bg);
  document.body.style.background = bg;
  [...vBars, ...hBars].forEach((b) => b.material.color.set(barCol));
  blocks[0].material.color.set(pal[2]);
  blocks[1].material.color.set(pal[3]);
  blocks[2].material.color.set(pal[4]);
}
applyPalette();

window.addEventListener('pointerdown', (e) => {
  if (e.target.tagName === 'BUTTON' || e.target.tagName === 'SELECT') return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  applyPalette();
});

window.addEventListener('resize', () => {
  const s = computeCanvasSize(MAX_WIDTH, MAX_HEIGHT, PADDING);
  const asp = s.width / s.height;
  camera.left = -3 * asp; camera.right = 3 * asp;
  camera.updateProjectionMatrix();
  renderer.setSize(s.width, s.height);
});

let frameCount = 0;
function animate(nowMs) {
  const t = nowMs * 0.001;
  const frame = mocap.update(t);
  backdrop.sync(frame);

  const f = frame.face;
  const toX = (lx) => ((1 - lx) - 0.5) * 6;
  const toY = (ly) => (0.5 - ly) * 6;

  const xs = [toX(f.leftEye.x), toX(f.noseTip.x), toX(f.rightEye.x)].sort((a, b) => a - b);
  const ys = [toY(f.mouthCenter.y), toY(f.noseTip.y), toY(f.browCenter.y)].sort((a, b) => a - b);

  vBars.forEach((b, i) => b.position.x = xs[i]);
  hBars.forEach((b, i) => b.position.y = ys[i]);

  // Fill primary blocks inside orthogonal cells
  const w0 = Math.max(0.2, xs[0] - (-3));
  const h0 = Math.max(0.2, 3 - ys[2]);
  blocks[0].scale.set(w0, h0, 1);
  blocks[0].position.set(-3 + w0 / 2, 3 - h0 / 2, -0.1);

  const w1 = Math.max(0.2, 3 - xs[2]);
  const h1 = Math.max(0.2, ys[0] - (-3));
  blocks[1].scale.set(w1, h1, 1);
  blocks[1].position.set(3 - w1 / 2, -3 + h1 / 2, -0.1);

  const w2 = Math.max(0.2, xs[2] - xs[1]);
  const h2 = Math.max(0.2, (ys[1] - ys[0]) + f.pose.jawOpen * 0.35);
  blocks[2].scale.set(w2, h2, 1);
  blocks[2].position.set((xs[1] + xs[2]) / 2, ys[0] + h2 / 2, -0.1);

  renderer.render(scene, camera);
  frameCount++;
  if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
