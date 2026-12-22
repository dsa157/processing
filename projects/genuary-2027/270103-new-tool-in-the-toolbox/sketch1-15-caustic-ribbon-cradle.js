/**
 * 1-15: Caustic Ribbon Cradle
 * Genuary 2027 Day 3: "A New Tool in the Toolbox" — Three.js + MediaPipe Hands
 * Smooth Catmull-Rom ribbons loop through fingertips with Fresnel glass caustics.
 * Version: 2026.12.22.12.36.00
 */
import * as THREE from 'three';
import {
  createMocapController, createSeededRandom, landmarkToWorld, FINGERTIP_INDICES,
  computeCanvasSize, attachCameraButton, createVideoBackdrop,
} from './mocap-core.js';

// === Parameters (with original suggested defaults) ===
const SEED = 27010315;          // default: 27010315
const MAX_WIDTH = 800;          // default: 800
const MAX_HEIGHT = 800;         // default: 800
const PADDING = 40;             // default: 40
const INVERT_BG = false;        // default: false
const MAX_FRAMES = 900;         // default: 900
const SAVE_FRAMES = false;      // default: false
const ANIMATION_SPEED = 30;     // default: 30
const SHOW_GRID = false;        // default: false
const VIDEO_OPACITY = 0.14;     // default: 0.14
const RIBBON_TUBE_RAD = 0.045;  // default: 0.045

const PALETTES = [
  ['#090a0c', '#d8f3dc', '#74c69d', '#4ea8de', '#e9c46a'], // 0: Prism Glass
  ['#0c0f14', '#e0fbfc', '#98c1d9', '#ee6c4d', '#f2e9e4'], // 1: Refracted Ice
  ['#110f14', '#f2e9e4', '#c9ada7', '#7b9ea8', '#e0b15e'], // 2: Opal Smoke
  ['#0a1214', '#e8f1f2', '#52b788', '#48bfe3', '#f4d35e'], // 3: Caustic Pool
  ['#0f0d0c', '#f5ebe0', '#d5bdaf', '#83c5be', '#e29578'], // 4: Amber Lens
  ['#101010', '#f0f0f0', '#b8b8b8', '#787878', '#404040'], // 5: Grayscale
  ['#000000', '#ffffff', '#ffffff', '#000000', '#ffffff'], // 6: Pure Black & White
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
const backdrop = createVideoBackdrop(THREE, mocap, 7.2, 5.4, VIDEO_OPACITY);
scene.add(backdrop.mesh);

const uniforms = {
  uTime: { value: 0 },
  uColA: { value: new THREE.Color('#74c69d') },
  uColB: { value: new THREE.Color('#4ea8de') },
  uColC: { value: new THREE.Color('#e9c46a') },
};

const causticMat = new THREE.ShaderMaterial({
  uniforms,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vViewDir;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vViewDir = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform vec3 uColA;
    uniform vec3 uColB;
    uniform vec3 uColC;
    varying vec3 vNormal;
    varying vec3 vViewDir;
    varying vec2 vUv;
    void main() {
      float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
      float ripple = 0.5 + 0.5 * sin(vUv.x * 28.0 - uTime * 3.2);
      vec3 col = mix(uColA, uColB, ripple);
      col = mix(col, uColC, fresnel);
      gl_FragColor = vec4(col, 0.25 + fresnel * 0.72);
    }
  `,
});

const ribbonMesh = new THREE.Mesh(new THREE.BufferGeometry(), causticMat);
scene.add(ribbonMesh);

function applyPalette() {
  const pal = PALETTES[PALETTE_INDEX];
  const bg = INVERT_BG ? pal[1] : pal[0];
  scene.background = new THREE.Color(bg);
  document.body.style.background = bg;
  uniforms.uColA.value.set(pal[2]);
  uniforms.uColB.value.set(pal[3]);
  uniforms.uColC.value.set(pal[4]);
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
  uniforms.uTime.value = t;

  const ctrl = [];
  for (let h = 0; h < 2; h++) {
    const hand = frame.hands[h] || frame.hands[0];
    for (let f = 0; f < 5; f++) {
      const w = landmarkToWorld(hand[FINGERTIP_INDICES[f]], 5.4, 4.4, 2.0, true);
      ctrl.push(new THREE.Vector3(w.x, w.y, w.z));
    }
  }
  const curve = new THREE.CatmullRomCurve3(ctrl, true, 'catmullrom', 0.65);
  ribbonMesh.geometry.dispose();
  ribbonMesh.geometry = new THREE.TubeGeometry(curve, 120, RIBBON_TUBE_RAD, 10, true);

  renderer.render(scene, camera);
  frameCount++;
  if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
