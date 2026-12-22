/**
 * 1-1: Verlet Cat's Cradle Loom
 * Genuary 2027 Day 3: "A New Tool in the Toolbox" — Three.js + MediaPipe Hands
 * Ten fingertips pin a single unbroken Verlet tensioned string lattice.
 * Version: 2026.12.22.12.36.00
 */
import * as THREE from 'three';
import {
  createMocapController, createSeededRandom, landmarkToWorld,
  FINGERTIP_INDICES, computeCanvasSize, attachCameraButton, createVideoBackdrop,
} from './mocap-core.js';

// === Parameters (with original suggested defaults) ===
const SEED = 2701031;           // default: 2701031
const MAX_WIDTH = 800;          // default: 800
const MAX_HEIGHT = 800;         // default: 800
const PADDING = 40;             // default: 40
const INVERT_BG = false;        // default: false
const MAX_FRAMES = 900;         // default: 900
const SAVE_FRAMES = false;      // default: false
const ANIMATION_SPEED = 30;     // default: 30
const SHOW_GRID = false;        // default: false
const VIDEO_OPACITY = 0.22;     // default: 0.22
const SUB_SEGMENTS = 10;        // default: 10
const VERLET_DAMPING = 0.96;    // default: 0.96
const VERLET_ITERS = 5;         // default: 5
const WORLD_W = 5.4;            // default: 5.4
const WORLD_H = 4.6;            // default: 4.6
const PINCH_THRESHOLD = 0.055;  // default: 0.055
const JITTER_AMP = 0.008;       // default: 0.008

// 7 Hex Color Palettes (5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W)
const PALETTES = [
  ['#141312', '#f2eadf', '#c94a38', '#4f6d7a', '#d8a657'], // 0: Parchment & Iron Oxide
  ['#0f1923', '#e8edf2', '#d97254', '#5c8aa6', '#c2b280'], // 1: Observatory Slate
  ['#1a1714', '#efe6d8', '#8c3b2b', '#7b8c6b', '#d4b483'], // 2: Renaissance Ink
  ['#161b22', '#e6e1d6', '#3d7068', '#b85c38', '#9db4c0'], // 3: Maritime Blueprint
  ['#221f1c', '#f4efe6', '#9e6b43', '#52616b', '#c9b79c'], // 4: Architectural Vellum
  ['#141414', '#e6e6e6', '#a8a8a8', '#6e6e6e', '#3a3a3a'], // 5: Grayscale
  ['#000000', '#ffffff', '#ffffff', '#000000', '#ffffff'], // 6: Pure Black & White
];
let PALETTE_INDEX = 0;          // default: 0

const rng = createSeededRandom(SEED);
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

const gridHelper = new THREE.GridHelper(6, 12, 0x555555, 0x2a2a2a);
gridHelper.rotation.x = Math.PI / 2;
gridHelper.visible = SHOW_GRID;
scene.add(gridHelper);

// Build single unbroken path across 10 fingertips with Verlet sub-nodes
const ANCHOR_COUNT = 10;
const NODE_COUNT = ANCHOR_COUNT * SUB_SEGMENTS + 1;
const nodes = [];
for (let i = 0; i < NODE_COUNT; i++) {
  const a = (i / (NODE_COUNT - 1)) * Math.PI * 2;
  const x = Math.cos(a) * 1.2;
  const y = Math.sin(a) * 0.9;
  nodes.push({ x, y, z: 0, ox: x, oy: y, oz: 0, restNoise: (rng() - 0.5) * JITTER_AMP });
}

// Single continuous line (Constraint wildcard: unbroken path through all 10 fingertips)
const lineGeo = new THREE.BufferGeometry();
const linePos = new Float32Array(NODE_COUNT * 3);
lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
const lineMat = new THREE.LineBasicMaterial({ color: 0xf2eadf, transparent: true, opacity: 0.95 });
const cradleLine = new THREE.Line(lineGeo, lineMat);
scene.add(cradleLine);

// Harmonic echo strands for visual depth from the same single-path tension
const echoMat = new THREE.LineBasicMaterial({ color: 0xc94a38, transparent: true, opacity: 0.42 });
const echoGeo = new THREE.BufferGeometry();
const echoPos = new Float32Array(ANCHOR_COUNT * 2 * 3);
echoGeo.setAttribute('position', new THREE.BufferAttribute(echoPos, 3));
const echoSegs = new THREE.LineSegments(echoGeo, echoMat);
scene.add(echoSegs);

let order = [0, 5, 1, 6, 2, 7, 3, 8, 4, 9];
let lastSwapTime = -1;

function applyPalette() {
  const pal = PALETTES[PALETTE_INDEX];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  scene.background = new THREE.Color(bg);
  document.body.style.background = bg;
  lineMat.color.set(fg);
  echoMat.color.set(pal[2]);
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

  // Extract up to 10 fingertip anchors from both hands
  const anchors = [];
  for (let h = 0; h < 2; h++) {
    const hand = frame.hands[h] || frame.hands[0];
    if (!hand) continue;
    for (let f = 0; f < 5; f++) {
      const lm = hand[FINGERTIP_INDICES[f]];
      anchors.push(landmarkToWorld(lm, WORLD_W, WORLD_H, 2.2, true));
    }
  }
  while (anchors.length < ANCHOR_COUNT) anchors.push({ x: 0, y: 0, z: 0 });

  // Pinch detection triggers discrete crossing topology swap
  const h0 = frame.hands[0];
  if (h0 && Math.hypot(h0[4].x - h0[8].x, h0[4].y - h0[8].y) < PINCH_THRESHOLD && t - lastSwapTime > 1.2) {
    lastSwapTime = t;
    const shift = 1 + Math.floor(rng() * 3);
    order = order.map((_, i) => order[(i + shift) % order.length]);
  }

  // Verlet integration
  for (let i = 0; i < NODE_COUNT; i++) {
    const n = nodes[i];
    const isPin = i % SUB_SEGMENTS === 0;
    if (isPin) {
      const aIdx = order[Math.floor(i / SUB_SEGMENTS) % ANCHOR_COUNT];
      const target = anchors[aIdx];
      n.x = target.x;
      n.y = target.y;
      n.z = target.z;
      n.ox = target.x;
      n.oy = target.y;
      n.oz = target.z;
    } else {
      const vx = (n.x - n.ox) * VERLET_DAMPING;
      const vy = (n.y - n.oy) * VERLET_DAMPING;
      const vz = (n.z - n.oz) * VERLET_DAMPING;
      n.ox = n.x;
      n.oy = n.y;
      n.oz = n.z;
      n.x += vx + Math.sin(t * 2.1 + i * 0.4) * n.restNoise;
      n.y += vy - 0.0012;
      n.z += vz;
    }
  }

  // Tension constraint relaxation
  for (let iter = 0; iter < VERLET_ITERS; iter++) {
    for (let i = 0; i < NODE_COUNT - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dy, dz) || 0.0001;
      const rest = 0.06;
      const diff = (dist - rest) / dist;
      const pinA = i % SUB_SEGMENTS === 0;
      const pinB = (i + 1) % SUB_SEGMENTS === 0;
      if (!pinA && !pinB) {
        a.x += dx * diff * 0.5;
        a.y += dy * diff * 0.5;
        a.z += dz * diff * 0.5;
        b.x -= dx * diff * 0.5;
        b.y -= dy * diff * 0.5;
        b.z -= dz * diff * 0.5;
      } else if (!pinA) {
        a.x += dx * diff;
        a.y += dy * diff;
        a.z += dz * diff;
      } else if (!pinB) {
        b.x -= dx * diff;
        b.y -= dy * diff;
        b.z -= dz * diff;
      }
    }
  }

  for (let i = 0; i < NODE_COUNT; i++) {
    linePos[i * 3] = nodes[i].x;
    linePos[i * 3 + 1] = nodes[i].y;
    linePos[i * 3 + 2] = nodes[i].z;
  }
  lineGeo.attributes.position.needsUpdate = true;

  for (let i = 0; i < ANCHOR_COUNT; i++) {
    const a = anchors[i];
    const b = anchors[(i + 5) % ANCHOR_COUNT];
    echoPos[i * 6] = a.x;
    echoPos[i * 6 + 1] = a.y;
    echoPos[i * 6 + 2] = a.z;
    echoPos[i * 6 + 3] = b.x;
    echoPos[i * 6 + 4] = b.y;
    echoPos[i * 6 + 5] = b.z;
  }
  echoGeo.attributes.position.needsUpdate = true;

  renderer.render(scene, camera);
  frameCount++;
  if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
