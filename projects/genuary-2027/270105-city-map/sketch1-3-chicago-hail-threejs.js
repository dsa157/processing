/*
 * Sketch 1-3: Chicago 3D City (Three.js + GLB) & Micro-Hail Shower
 * Version: 2026.12.22.15.49.58
 *
 * Three.js sketch that loads chicago.glb, centers and normalizes it inside
 * the viewport, continuously rotates it around the Y axis (turntable speed),
 * lets you drag to tilt/shift X and Z axes, and rains down a dense shower of
 * tiny hail stones that bounce realistically off the skyline heightmap built
 * directly from the loaded GLB geometry.
 *
 * Controls:
 *   - Drag: Shift/rotate X and Z axes
 *   - Scroll wheel: Zoom in/out
 *   - Click (no drag): Cycle 7 color palettes
 *   - R: Reset rotation & zoom
 */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// --- Global Parameters (original suggested defaults in comments) ---
const SEED = 20270105; // default: 20270105
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const SHOW_GRID = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
let PALETTE_INDEX = 0; // default: 0

// Model & rotation parameters
const MODEL_PATH = "chicago.glb"; // default: "chicago.glb"
const MODEL_TARGET_SIZE = 10.0; // default: 10.0 (normalized max XZ span)
const ROT_Y_SPEED = 0.004; // default: 0.004 (radians per frame around Y axis)
const INITIAL_ROT_X = 0.52; // default: 0.52 (initial X tilt)
const INITIAL_ROT_Z = 0.0; // default: 0.0 (initial Z tilt)
const INITIAL_CAMERA_Z = 15.5; // default: 15.5
const DRAG_SENSITIVITY = 0.0075; // default: 0.0075

// Micro-hail particle shower parameters (much smaller than 1-2)
const HAIL_COUNT = 1200; // default: 1200
const HAIL_RADIUS_MIN = 0.031; // default: 0.022
const HAIL_RADIUS_MAX = 0.039; // default: 0.062
const HAIL_GRAVITY = 0.0075; // default: 0.0075
const HAIL_RESTITUTION = 0.52; // default: 0.52 (bounciness)
const HAIL_FRICTION = 0.85; // default: 0.85
const HAIL_AIR_DRAG = 0.996; // default: 0.996
const HAIL_WIND_X = 0.0005; // default: 0.0005
const HAIL_WIND_Z = 0.0003; // default: 0.0003
const HAIL_MAX_BOUNCES = 5; // default: 5
const HEIGHTMAP_RES = 96; // default: 96 (fast rooftop collision grid)

// 7 Color Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [0]=bg, [1]=cityTint, [2]=keyLight, [3]=rimLight, [4]=hail, [5]=grid
// 0: Lakefront Storm
// 1: Terracotta Sunset
// 2: Nordic Frost
// 3: Midnight Glass
// 4: Sunlit Concrete
// 5: Archival Grayscale
// 6: Pure Black & White
const PALETTES = [
  ["#11161F", "#7A8FA6", "#DCEEFF", "#D97A54", "#F0F8FF", "#2D3B4F"],
  ["#F0E6DA", "#8C7062", "#FFE6CC", "#3A5A6E", "#FFFFFF", "#CBB8A6"],
  ["#E6EEF2", "#557285", "#FFFFFF", "#8DB4CC", "#F8FDFF", "#B9CDD9"],
  ["#0B0E14", "#3B4A6B", "#9AD1FF", "#FF5C8A", "#E0F2FE", "#1E293B"],
  ["#EBE7DF", "#847D72", "#FFF8EE", "#D96B43", "#FFFFFF", "#C9C2B6"],
  ["#EAEAEA", "#6B6B6B", "#FFFFFF", "#9E9E9E", "#FFFFFF", "#C4C4C4"],
  ["#FFFFFF", "#111111", "#FFFFFF", "#888888", "#000000", "#CCCCCC"]
];

// Deterministic PRNG (Mulberry32)
function makeRng(seedVal) {
  let a = seedVal >>> 0;
  return function nextRand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = makeRng(SEED);
function randRange(lo, hi) {
  return lo + (hi - lo) * rng();
}

// --- Viewport & DOM setup ---
function getCanvasSize() {
  return {
    w: Math.max(240, Math.min(window.innerWidth, MAX_WIDTH) - (window.innerWidth > MAX_WIDTH ? 0 : PADDING * 0.5)),
    h: Math.max(240, Math.min(window.innerHeight - 64, MAX_HEIGHT))
  };
}

const host = document.getElementById("canvas-host") || document.body;
const statusEl = document.createElement("div");
statusEl.style.cssText =
  "position:fixed;top:64px;left:50%;transform:translateX(-50%);padding:6px 14px;" +
  "background:rgba(20,24,32,0.86);color:#f0eee9;border:1px solid #3c424f;" +
  "border-radius:6px;font:12px/1.4 -apple-system,sans-serif;z-index:10;pointer-events:none;";
statusEl.textContent = "Loading chicago.glb ...";
document.body.appendChild(statusEl);

const size = getCanvasSize();
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SAVE_FRAMES });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(size.w, size.h);
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, size.w / size.h, 0.05, 200);
camera.position.set(0, 0, INITIAL_CAMERA_Z);

const ambLight = new THREE.AmbientLight(0xffffff, 0.72);
scene.add(ambLight);

const keyLight = new THREE.DirectionalLight(0xdceeff, 1.45);
keyLight.position.set(12, 18, 10);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xd97a54, 0.8);
rimLight.position.set(-14, 10, -12);
scene.add(rimLight);

// Root group rotated around Y continuously and tilted X/Z by dragging
const cityGroup = new THREE.Group();
cityGroup.rotation.x = INITIAL_ROT_X;
cityGroup.rotation.z = INITIAL_ROT_Z;
scene.add(cityGroup);

let gridHelper = null;
let loadedMeshes = [];
let bounds = {
  minX: -5,
  maxX: 5,
  minY: -2,
  maxY: 3,
  minZ: -5,
  maxZ: 5,
  baseY: -0.5
};

// Fast vertex-projected heightmap for rooftop collisions
const heightGrid = new Float32Array(HEIGHTMAP_RES * HEIGHTMAP_RES);
heightGrid.fill(-9999);

function sampleHeightAndNormal(x, z) {
  const u = (x - bounds.minX) / Math.max(0.0001, bounds.maxX - bounds.minX);
  const v = (z - bounds.minZ) / Math.max(0.0001, bounds.maxZ - bounds.minZ);
  if (u < 0 || u > 1 || v < 0 || v > 1) return null;

  const ix = Math.min(HEIGHTMAP_RES - 1, Math.max(0, Math.floor(u * HEIGHTMAP_RES)));
  const iz = Math.min(HEIGHTMAP_RES - 1, Math.max(0, Math.floor(v * HEIGHTMAP_RES)));
  const h = heightGrid[iz * HEIGHTMAP_RES + ix];
  const cellW = (bounds.maxX - bounds.minX) / HEIGHTMAP_RES;
  const cellD = (bounds.maxZ - bounds.minZ) / HEIGHTMAP_RES;

  const ixL = Math.max(0, ix - 1);
  const ixR = Math.min(HEIGHTMAP_RES - 1, ix + 1);
  const izD = Math.max(0, iz - 1);
  const izU = Math.min(HEIGHTMAP_RES - 1, iz + 1);

  const hL = heightGrid[iz * HEIGHTMAP_RES + ixL];
  const hR = heightGrid[iz * HEIGHTMAP_RES + ixR];
  const hD = heightGrid[izD * HEIGHTMAP_RES + ix];
  const hU = heightGrid[izU * HEIGHTMAP_RES + ix];

  const dx = (hR - hL) / Math.max(0.0001, cellW * 2);
  const dz = (hU - hD) / Math.max(0.0001, cellD * 2);
  const invLen = 1 / Math.hypot(-dx, 1, -dz);

  return {
    y: h > -9000 ? h : bounds.baseY,
    nx: -dx * invLen,
    ny: invLen,
    nz: -dz * invLen
  };
}

function buildHeightmapFromModel(rootObj) {
  rootObj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rootObj);
  bounds = {
    minX: box.min.x,
    maxX: box.max.x,
    minY: box.min.y,
    maxY: box.max.y,
    minZ: box.min.z,
    maxZ: box.max.z,
    baseY: box.min.y
  };

  heightGrid.fill(bounds.baseY);
  const tempV = new THREE.Vector3();
  const invGroup = new THREE.Matrix4().copy(cityGroup.matrixWorld).invert();
  const localMat = new THREE.Matrix4();
  const spanX = Math.max(0.0001, bounds.maxX - bounds.minX);
  const spanZ = Math.max(0.0001, bounds.maxZ - bounds.minZ);

  rootObj.traverse((child) => {
    if (!child.isMesh || !child.geometry || !child.geometry.attributes.position) return;
    const pos = child.geometry.attributes.position;
    localMat.multiplyMatrices(invGroup, child.matrixWorld);
    const step = pos.count > 120000 ? 4 : (pos.count > 40000 ? 2 : 1);
    for (let i = 0; i < pos.count; i += step) {
      tempV.fromBufferAttribute(pos, i).applyMatrix4(localMat);
      const u = (tempV.x - bounds.minX) / spanX;
      const v = (tempV.z - bounds.minZ) / spanZ;
      if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      const ix = Math.min(HEIGHTMAP_RES - 1, Math.floor(u * HEIGHTMAP_RES));
      const iz = Math.min(HEIGHTMAP_RES - 1, Math.floor(v * HEIGHTMAP_RES));
      const idx = iz * HEIGHTMAP_RES + ix;
      if (tempV.y > heightGrid[idx]) {
        heightGrid[idx] = tempV.y;
      }
    }
  });
}

// --- Instanced micro-hail particle system ---
const hailGeo = new THREE.IcosahedronGeometry(1, 0);
const hailMat = new THREE.MeshStandardMaterial({
  color: 0xf0f8ff,
  roughness: 0.25,
  metalness: 0.08
});
const hailMesh = new THREE.InstancedMesh(hailGeo, hailMat, HAIL_COUNT);
hailMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
cityGroup.add(hailMesh);

const dummy = new THREE.Object3D();
const hailData = [];

function resetStone(h, spreadVertically) {
  const spawnTop = bounds.maxY + 3.6;
  h.x = randRange(bounds.minX * 0.96, bounds.maxX * 0.96);
  h.z = randRange(bounds.minZ * 0.96, bounds.maxZ * 0.96);
  h.y = spreadVertically ? randRange(bounds.baseY + 0.5, spawnTop) : spawnTop + randRange(0, 2.5);
  h.vx = randRange(-0.008, 0.008);
  h.vy = randRange(-0.08, -0.03);
  h.vz = randRange(-0.008, 0.008);
  h.r = randRange(HAIL_RADIUS_MIN, HAIL_RADIUS_MAX);
  h.bounces = 0;
}

function initHail() {
  hailData.length = 0;
  for (let i = 0; i < HAIL_COUNT; i++) {
    const stone = {};
    resetStone(stone, true);
    hailData.push(stone);
  }
}

function updateHail() {
  for (let i = 0; i < HAIL_COUNT; i++) {
    const h = hailData[i];
    h.vx = (h.vx + HAIL_WIND_X) * HAIL_AIR_DRAG;
    h.vz = (h.vz + HAIL_WIND_Z) * HAIL_AIR_DRAG;
    h.vy = (h.vy - HAIL_GRAVITY) * HAIL_AIR_DRAG;

    h.x += h.vx;
    h.y += h.vy;
    h.z += h.vz;

    const hit = sampleHeightAndNormal(h.x, h.z);
    if (hit && h.y - h.r <= hit.y && h.vy < 0) {
      h.y = hit.y + h.r;
      const dot = h.vx * hit.nx + h.vy * hit.ny + h.vz * hit.nz;
      if (dot < 0) {
        const vnx = hit.nx * dot;
        const vny = hit.ny * dot;
        const vnz = hit.nz * dot;
        const vtx = h.vx - vnx;
        const vty = h.vy - vny;
        const vtz = h.vz - vnz;
        h.vx = vtx * HAIL_FRICTION - vnx * HAIL_RESTITUTION;
        h.vy = vty * HAIL_FRICTION - vny * HAIL_RESTITUTION;
        h.vz = vtz * HAIL_FRICTION - vnz * HAIL_RESTITUTION;
        h.bounces++;
      }
    }

    if (h.bounces >= HAIL_MAX_BOUNCES || h.y < bounds.baseY - 2.2) {
      resetStone(h, false);
    }

    dummy.position.set(h.x, h.y, h.z);
    dummy.scale.setScalar(h.r);
    dummy.updateMatrix();
    hailMesh.setMatrixAt(i, dummy.matrix);
  }
  hailMesh.instanceMatrix.needsUpdate = true;
}

function applyPalette() {
  const pal = PALETTES[PALETTE_INDEX];
  const bgCol = new THREE.Color(INVERT_BG ? pal[4] : pal[0]);
  scene.background = bgCol;
  scene.fog = new THREE.FogExp2(bgCol.getHex(), 0.018);

  keyLight.color.set(pal[2]);
  rimLight.color.set(pal[3]);
  hailMat.color.set(INVERT_BG ? pal[0] : pal[4]);

  const tint = new THREE.Color(pal[1]);
  for (let i = 0; i < loadedMeshes.length; i++) {
    const mat = loadedMeshes[i].material;
    if (mat && mat.color && !mat.map) {
      mat.color.copy(tint);
    }
  }
  if (gridHelper) {
    gridHelper.material.color.set(pal[5]);
  }
}

// --- Load chicago.glb ---
const loader = new GLTFLoader();
loader.load(
  MODEL_PATH,
  (gltf) => {
    const model = gltf.scene;
    const rawBox = new THREE.Box3().setFromObject(model);
    const rawSize = new THREE.Vector3();
    const rawCenter = new THREE.Vector3();
    rawBox.getSize(rawSize);
    rawBox.getCenter(rawCenter);

    const maxSpan = Math.max(rawSize.x, rawSize.z, rawSize.y, 0.001);
    const normScale = MODEL_TARGET_SIZE / maxSpan;
    model.scale.setScalar(normScale);
    model.position.set(
      -rawCenter.x * normScale,
      -rawCenter.y * normScale,
      -rawCenter.z * normScale
    );

    model.traverse((child) => {
      if (child.isMesh) {
        loadedMeshes.push(child);
      }
    });

    cityGroup.add(model);

    // Temporarily reset rotation to sample heightmap in clean city-local coords
    const savedRot = cityGroup.rotation.clone();
    cityGroup.rotation.set(0, 0, 0);
    cityGroup.updateMatrixWorld(true);
    buildHeightmapFromModel(model);
    cityGroup.rotation.copy(savedRot);

    if (SHOW_GRID) {
      gridHelper = new THREE.GridHelper(MODEL_TARGET_SIZE * 1.1, 20, 0x445566, 0x223344);
      gridHelper.position.y = bounds.baseY;
      cityGroup.add(gridHelper);
    }

    initHail();
    applyPalette();
    statusEl.style.display = "none";
  },
  (evt) => {
    if (evt.total > 0) {
      const pct = Math.round((evt.loaded / evt.total) * 100);
      statusEl.textContent = "Loading chicago.glb ... " + pct + "%";
    }
  },
  (err) => {
    console.error("Failed to load chicago.glb:", err);
    statusEl.textContent = "Error loading chicago.glb (check console)";
  }
);

// --- Interactive controls: drag X/Y axes, scroll zoom, click palette, R reset ---
let dragging = false;
let dragMoved = 0;
let lastX = 0;
let lastY = 0;

const dom = renderer.domElement;
dom.style.cursor = "grab";

dom.addEventListener("pointerdown", (e) => {
  dragging = true;
  dragMoved = 0;
  lastX = e.clientX;
  lastY = e.clientY;
  dom.style.cursor = "grabbing";
});

window.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  dragMoved += Math.hypot(dx, dy);
  cityGroup.rotation.z += dx * DRAG_SENSITIVITY;
  cityGroup.rotation.x += dy * DRAG_SENSITIVITY;
  lastX = e.clientX;
  lastY = e.clientY;
});

window.addEventListener("pointerup", () => {
  if (dragging && dragMoved < 5) {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  }
  dragging = false;
  dom.style.cursor = "grab";
});

dom.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    camera.position.z = THREE.MathUtils.clamp(camera.position.z + e.deltaY * 0.015, 5, 42);
  },
  { passive: false }
);

window.addEventListener("keydown", (e) => {
  if (e.key === "r" || e.key === "R") {
    cityGroup.rotation.x = INITIAL_ROT_X;
    cityGroup.rotation.y = 0;
    cityGroup.rotation.z = INITIAL_ROT_Z;
    camera.position.z = INITIAL_CAMERA_Z;
  }
});

window.addEventListener("resize", () => {
  const s = getCanvasSize();
  camera.aspect = s.w / s.h;
  camera.updateProjectionMatrix();
  renderer.setSize(s.w, s.h);
});

// Initialize default hail & palette immediately while GLB downloads
initHail();
applyPalette();

let frameCounter = 0;
function animate() {
  if (SAVE_FRAMES && frameCounter >= MAX_FRAMES) return;
  requestAnimationFrame(animate);
  frameCounter++;

  cityGroup.rotation.y += ROT_Y_SPEED;
  updateHail();
  renderer.render(scene, camera);

  // Respect ANIMATION_SPEED softly only if needed; default runs full display refresh
  void ANIMATION_SPEED;
}

animate();
