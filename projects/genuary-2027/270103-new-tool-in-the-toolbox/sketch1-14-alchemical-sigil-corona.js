/**
 * 1-14: Alchemical Sigil Corona
 * Genuary 2027 Day 3: "A New Tool in the Toolbox" — Three.js + MediaPipe Face
 * Nested etched geometry rings and vector-calculus fragments orbit the tracked skull.
 * Version: 2026.12.22.12.36.00
 */
import * as THREE from 'three';
import {
  createMocapController, createSeededRandom, computeCanvasSize,
  attachCameraButton, createVideoBackdrop, createLabelCanvasTexture,
} from './mocap-core.js';

// === Parameters (with original suggested defaults) ===
const SEED = 27010314;          // default: 27010314
const MAX_WIDTH = 800;          // default: 800
const MAX_HEIGHT = 800;         // default: 800
const PADDING = 40;             // default: 40
const INVERT_BG = false;        // default: false
const MAX_FRAMES = 900;         // default: 900
const SAVE_FRAMES = false;      // default: false
const ANIMATION_SPEED = 30;     // default: 30
const SHOW_GRID = false;        // default: false
const VIDEO_OPACITY = 0.2;      // default: 0.2

const PALETTES = [
  ['#0e0e0f', '#f0ebe1', '#c2b29f', '#8a3d33', '#4e5861'], // 0: Chalk & Slate
  ['#141115', '#f2e9e4', '#c9ada7', '#9a8c98', '#4a4e69'], // 1: Grimoire Ink
  ['#111417', '#e8e4da', '#bfa88a', '#7c5342', '#3d4f5f'], // 2: Monas Hieroglyphica
  ['#181512', '#f4efe6', '#d6c1a3', '#a84a3b', '#525e5c'], // 3: Paracelsus Parchment
  ['#0d1317', '#e6ecee', '#9db4bd', '#c86b4a', '#354954'], // 4: Night Observatory
  ['#121212', '#ebebeb', '#a5a5a5', '#666666', '#333333'], // 5: Grayscale
  ['#000000', '#ffffff', '#ffffff', '#000000', '#ffffff'], // 6: Pure Black & White
];
let PALETTE_INDEX = 0;          // default: 0

const FRAGMENTS = ['∇·E = ρ/ε₀', '∮ B·dl = μ₀I', '♂  ♀  ☿  ☉', 'ΔS ≥ 0', 'e^(iπ) + 1 = 0', '♄  ♃  ☽'];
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

const mocap = createMocapController({ enableHands: false, enableFace: true });
attachCameraButton(mocap);
const backdrop = createVideoBackdrop(THREE, mocap, 7.2, 5.4, VIDEO_OPACITY);
scene.add(backdrop.mesh);

const corona = new THREE.Group();
scene.add(corona);

const lineMats = [];
// Nested circles, hexagram triangles, and crosshairs
[1.35, 1.75, 2.25].forEach((rad, i) => {
  const mat = new THREE.LineBasicMaterial({ color: 0xf0ebe1, transparent: true, opacity: 0.78 - i * 0.15 });
  lineMats.push(mat);
  const pts = [];
  for (let k = 0; k <= 72; k++) {
    const a = (k / 72) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, -i * 0.25));
  }
  corona.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
});

for (let tri = 0; tri < 2; tri++) {
  const mat = new THREE.LineBasicMaterial({ color: 0xc2b29f, transparent: true, opacity: 0.65 });
  lineMats.push(mat);
  const pts = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + (tri * Math.PI) / 3 + Math.PI / 2;
    pts.push(new THREE.Vector3(Math.cos(a) * 1.75, Math.sin(a) * 1.75, -0.1));
  }
  corona.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat));
}

const sprites = FRAGMENTS.map((txt, idx) => {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: createLabelCanvasTexture(THREE, txt, '#f0ebe1', '22px Georgia, serif'),
    transparent: true,
  }));
  sp.scale.set(1.5, 0.45, 1);
  const a = (idx / FRAGMENTS.length) * Math.PI * 2;
  sp.position.set(Math.cos(a) * 2.05, Math.sin(a) * 2.05, 0.1);
  corona.add(sp);
  return sp;
});

function applyPalette() {
  const pal = PALETTES[PALETTE_INDEX];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  scene.background = new THREE.Color(bg);
  document.body.style.background = bg;
  lineMats.forEach((m, i) => m.color.set(i < 3 ? fg : pal[2]));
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

  const p = frame.face.pose;
  corona.rotation.set(p.pitch * 0.65, p.yaw * 0.75, p.roll * 0.9 + t * 0.06);
  corona.scale.setScalar(0.92 + p.jawOpen * 0.24);
  corona.position.set((0.5 - frame.face.headCenter.x) * 2.0, (0.48 - frame.face.headCenter.y) * 1.6, -0.4);

  sprites.forEach((sp, i) => {
    const a = (i / sprites.length) * Math.PI * 2 - t * 0.12;
    sp.position.set(Math.cos(a) * (2.05 + Math.sin(t + i) * 0.08), Math.sin(a) * 2.05, 0.12);
  });

  renderer.render(scene, camera);
  frameCount++;
  if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
