/**
 * 1-4: Euclidean Measure & Compass
 * Genuary 2027 Day 3: "A New Tool in the Toolbox" — Three.js + MediaPipe Hands
 * Pairwise fingertip vectors construct live compass arcs and LaTeX-style annotations.
 * Version: 2026.12.22.12.36.00
 */
import * as THREE from 'three';
import {
  createMocapController, createSeededRandom, landmarkToWorld, FINGERTIP_INDICES,
  computeCanvasSize, attachCameraButton, createVideoBackdrop, createLabelCanvasTexture,
} from './mocap-core.js';

// === Parameters (with original suggested defaults) ===
const SEED = 2701034;           // default: 2701034
const MAX_WIDTH = 800;          // default: 800
const MAX_HEIGHT = 800;         // default: 800
const PADDING = 40;             // default: 40
const INVERT_BG = false;        // default: false
const MAX_FRAMES = 900;         // default: 900
const SAVE_FRAMES = false;      // default: false
const ANIMATION_SPEED = 30;     // default: 30
const SHOW_GRID = false;        // default: false
const VIDEO_OPACITY = 0.2;      // default: 0.2
const WORLD_W = 5.4;            // default: 5.4
const WORLD_H = 4.4;            // default: 4.4
const COMPASS_SEGMENTS = 48;    // default: 48

const PALETTES = [
  ['#efe5d2', '#2f241c', '#7a3e2e', '#5a6e6a', '#a38968'], // 0: Da Vinci Vellum
  ['#f4efe6', '#1e1b18', '#994636', '#3d5a6c', '#b59d78'], // 1: Iron-Gall Folio
  ['#1d1a16', '#ede2ce', '#c96f4d', '#6e8c82', '#9e8869'], // 2: Dark Codex
  ['#e8ecea', '#1d2d2a', '#8c3f34', '#4d6b66', '#9da89f'], // 3: Archival Linen
  ['#f0e8da', '#29221d', '#6d4c3d', '#4c5f70', '#a69378'], // 4: Sepia Draft
  ['#ebebeb', '#1c1c1c', '#555555', '#888888', '#333333'], // 5: Grayscale
  ['#ffffff', '#000000', '#000000', '#000000', '#000000'], // 6: Pure Black & White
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
const camera = new THREE.PerspectiveCamera(42, size.width / size.height, 0.1, 100);
camera.position.z = 6.2;

const mocap = createMocapController({ enableHands: true, enableFace: false });
attachCameraButton(mocap);
const backdrop = createVideoBackdrop(THREE, mocap, WORLD_W * 1.4, WORLD_H * 1.4, VIDEO_OPACITY);
scene.add(backdrop.mesh);

const inkMat = new THREE.LineBasicMaterial({ color: 0x2f241c, transparent: true, opacity: 0.85 });
const accentMat = new THREE.LineBasicMaterial({ color: 0x7a3e2e, transparent: true, opacity: 0.72 });

const triGeo = new THREE.BufferGeometry();
const triLine = new THREE.LineLoop(triGeo, inkMat);
scene.add(triLine);

const rulerGeo = new THREE.BufferGeometry();
const rulerLine = new THREE.LineSegments(rulerGeo, accentMat);
scene.add(rulerLine);

const circleGeo = new THREE.BufferGeometry();
const compassCircle = new THREE.LineLoop(circleGeo, accentMat);
scene.add(compassCircle);

// Floating equation sprites updated periodically for performance
const sprites = [];
for (let i = 0; i < 3; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true }));
  sp.scale.set(1.5, 0.45, 1);
  scene.add(sp);
  sprites.push(sp);
}

function applyPalette() {
  const pal = PALETTES[PALETTE_INDEX];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  scene.background = new THREE.Color(bg);
  document.body.style.background = bg;
  inkMat.color.set(fg);
  accentMat.color.set(pal[2]);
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

  const hand = frame.hands[0];
  const tips = FINGERTIP_INDICES.map((idx) => landmarkToWorld(hand[idx], WORLD_W, WORLD_H, 1.8, true));
  const a = tips[0], b = tips[1], c = tips[4]; // thumb, index, pinky

  triGeo.setFromPoints([
    new THREE.Vector3(a.x, a.y, a.z),
    new THREE.Vector3(b.x, b.y, b.z),
    new THREE.Vector3(c.x, c.y, c.z),
  ]);

  // Perpendicular bisectors & compass arc around triangle centroid
  const cx = (a.x + b.x + c.x) / 3;
  const cy = (a.y + b.y + c.y) / 3;
  const cz = (a.z + b.z + c.z) / 3;
  const r = Math.max(
    Math.hypot(a.x - cx, a.y - cy),
    Math.hypot(b.x - cx, b.y - cy),
    Math.hypot(c.x - cx, c.y - cy)
  );
  const cPts = [];
  for (let i = 0; i < COMPASS_SEGMENTS; i++) {
    const ang = (i / COMPASS_SEGMENTS) * Math.PI * 2;
    cPts.push(new THREE.Vector3(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, cz));
  }
  circleGeo.setFromPoints(cPts);

  const rPts = [];
  for (const p of tips) {
    rPts.push(new THREE.Vector3(cx, cy, cz), new THREE.Vector3(p.x, p.y, p.z));
  }
  rulerGeo.setFromPoints(rPts);

  if (frameCount % 6 === 0) {
    const pal = PALETTES[PALETTE_INDEX];
    const fg = INVERT_BG ? pal[0] : pal[1];
    const dAB = Math.hypot(b.x - a.x, b.y - a.y);
    const dBC = Math.hypot(c.x - b.x, c.y - b.y);
    const phi = dBC > 0.001 ? (dAB / dBC).toFixed(2) : '0.00';
    const theta = Math.atan2(b.y - a.y, b.x - a.x) * (180 / Math.PI);
    const labels = [
      `‖u‖ = ${dAB.toFixed(2)}`,
      `θ = ${theta.toFixed(1)}°`,
      `φ ≈ ${phi}`,
    ];
    const offsets = [[a.x, a.y + 0.35], [b.x + 0.45, b.y], [cx + 0.9, cy - 0.55]];
    for (let i = 0; i < 3; i++) {
      if (sprites[i].material.map) sprites[i].material.map.dispose();
      sprites[i].material.map = createLabelCanvasTexture(THREE, labels[i], fg, 'italic 28px Georgia, serif');
      sprites[i].position.set(offsets[i][0], offsets[i][1], cz + 0.15);
    }
  }

  renderer.render(scene, camera);
  frameCount++;
  if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
