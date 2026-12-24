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
 *   - Click (no drag): Cycle 5 color palettes
 *   - R: Reset rotation & zoom
 *   - V: Start / stop video recording (.webm)
 *   - H: Toggle shortcuts panel
 */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

// --- Global Parameters (original suggested defaults in comments) ---
const SEED = 20270105; // default: 20270105
const MAX_WIDTH = 450; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 0; // default: 40
const INVERT_BG = false; // default: false
const SHOW_GRID = false; // default: false
const SHOW_SHORTCUTS = false; // default: false (press H to toggle panel)
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 60; // default: 30
let PALETTE_INDEX = 0; // default: 0

// Model & rotation parameters
const MODEL_PATH = "chicago.glb"; // default: "chicago.glb"
const MODEL_TARGET_SIZE = 10.0; // default: 10.0 (normalized max XZ span)
const COLORIZE_MODEL = true; // default: true (height & facet color mapping)
const CITY_BRIGHTNESS = 1.25; // default: 1.25 (lighting & vertex brightness boost)
const ROT_Y_SPEED = 0.008; // default: 0.004 (radians per frame around Y axis)
const INITIAL_ROT_X = 0.2; // default: 0.52 (initial X tilt)
const INITIAL_ROT_Z = 0.0; // default: 0.0 (initial Z tilt)
const INITIAL_CAMERA_Z = 22.5; // default: 15.5
const ZOOM = 0.9; // default: 1.0 (>1 zooms in, <1 zooms out)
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

// 5 Color Palettes (Adobe Kuler-inspired)
// [0]=bg, [1]=cityMid, [2]=keyLight/crown, [3]=rimLight/highrise, [4]=hail, [5]=lowrise, [6]=base/ground
// 0: Lakefront Storm
// 1: Terracotta Sunset
// 2: Nordic Frost
// 3: Midnight Glass
// 4: Sunlit Concrete
const PALETTES = [
  ["#11161F", "#4A7C9B", "#F4A261", "#E76F51", "#F0F8FF", "#2A9D8F", "#1B3A4B"],
  ["#F0E6DA", "#B5654D", "#E9C46A", "#D95D39", "#FFFFFF", "#588157", "#3A5A6E"],
  ["#E6EEF2", "#457B9D", "#F4A261", "#E63946", "#F8FDFF", "#7FA8B8", "#2B4C5E"],
  ["#0B0E14", "#2E4A7D", "#38BDF8", "#F472B6", "#E0F2FE", "#1D4ED8", "#16213E"],
  ["#EBE7DF", "#8D6E63", "#F4A261", "#C84B31", "#FFFFFF", "#5E8C61", "#4A5568"]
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
  if (window.__mobileView) {
    return { w: 480, h: 800 };
  }
  return {
    w: Math.max(240, Math.min(window.innerWidth, MAX_WIDTH) - (window.innerWidth > MAX_WIDTH ? 0 : PADDING * 0.5)),
    h: Math.max(240, Math.min(window.innerHeight - 64, MAX_HEIGHT))
  };
}

const host = document.getElementById("canvas-host") || document.body;

// Log uncaught runtime and promise errors to the console
window.addEventListener("error", (e) => {
  console.error("[sketch1-3 error]", e.message, e.error || e);
});
window.addEventListener("unhandledrejection", (e) => {
  console.error("[sketch1-3 unhandledrejection]", e.reason);
});

const statusEl = document.createElement("div");
statusEl.style.cssText =
  "position:fixed;top:64px;left:50%;transform:translateX(-50%);padding:6px 14px;" +
  "background:rgba(20,24,32,0.86);color:#f0eee9;border:1px solid #3c424f;" +
  "border-radius:6px;font:12px/1.4 -apple-system,sans-serif;z-index:10;pointer-events:none;";
statusEl.textContent = "Loading chicago.glb ...";
document.body.appendChild(statusEl);

// Toggleable shortcuts overlay panel (press H)
let shortcutsVisible = SHOW_SHORTCUTS;
const shortcutsEl = document.createElement("div");
shortcutsEl.style.cssText =
  "position:fixed;bottom:18px;right:18px;padding:12px 16px;" +
  "background:rgba(16,20,28,0.88);color:#f0eee9;border:1px solid #3c424f;" +
  "border-radius:8px;font:12px/1.65 -apple-system,BlinkMacSystemFont,sans-serif;" +
  "z-index:12;backdrop-filter:blur(6px);min-width:210px;box-shadow:0 8px 24px rgba(0,0,0,0.4);";
shortcutsEl.style.display = shortcutsVisible ? "block" : "none";
shortcutsEl.innerHTML =
  "<div style='font-weight:600;margin-bottom:6px;letter-spacing:0.03em;color:#dceeff;'>Shortcuts</div>" +
  "<div><kbd style='background:#282e3b;padding:1px 5px;border-radius:3px;border:1px solid #444d61;'>Drag</kbd> &nbsp;Tilt X / Z axes</div>" +
  "<div><kbd style='background:#282e3b;padding:1px 5px;border-radius:3px;border:1px solid #444d61;'>Scroll</kbd> &nbsp;Zoom in / out</div>" +
  "<div><kbd style='background:#282e3b;padding:1px 5px;border-radius:3px;border:1px solid #444d61;'>Click</kbd> &nbsp;Cycle 5 palettes</div>" +
  "<div><kbd style='background:#282e3b;padding:1px 5px;border-radius:3px;border:1px solid #444d61;'>R</kbd> &nbsp;Reset rotation &amp; zoom</div>" +
  "<div><kbd style='background:#282e3b;padding:1px 5px;border-radius:3px;border:1px solid #444d61;'>V</kbd> &nbsp;Record video (.webm)</div>" +
  "<div><kbd style='background:#282e3b;padding:1px 5px;border-radius:3px;border:1px solid #444d61;'>H</kbd> &nbsp;Toggle this panel</div>";
document.body.appendChild(shortcutsEl);

const size = getCanvasSize();
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SAVE_FRAMES });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(size.w, size.h);
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, size.w / size.h, 0.05, 200);
camera.position.set(0, 0, INITIAL_CAMERA_Z / ZOOM);

const ambLight = new THREE.AmbientLight(0xffffff, 1.35 * CITY_BRIGHTNESS);
scene.add(ambLight);

const hemiLight = new THREE.HemisphereLight(0xf4f8ff, 0x6b7b8e, 0.9 * CITY_BRIGHTNESS);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xdceeff, 2.2 * CITY_BRIGHTNESS);
keyLight.position.set(12, 18, 10);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xd97a54, 1.25 * CITY_BRIGHTNESS);
rimLight.position.set(-14, 10, -12);
scene.add(rimLight);

// Root group rotated around Y continuously and tilted X/Z by dragging
const cityGroup = new THREE.Group();
cityGroup.rotation.x = INITIAL_ROT_X;
cityGroup.rotation.z = INITIAL_ROT_Z;
scene.add(cityGroup);

let gridHelper = null;
let loadedMeshes = [];
let modelLoaded = false;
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

function colorizeCityMeshes() {
  if (!COLORIZE_MODEL || loadedMeshes.length === 0) return;
  const pal = PALETTES[PALETTE_INDEX];
  const cBase = new THREE.Color(pal[6]);
  const cLow = new THREE.Color(pal[5]);
  const cMid = new THREE.Color(pal[1]);
  const cHigh = new THREE.Color(pal[3]);
  const cCrown = new THREE.Color(pal[2]);
  const tmpCol = new THREE.Color();
  const tempV = new THREE.Vector3();

  const savedRot = cityGroup.rotation.clone();
  cityGroup.rotation.set(0, 0, 0);
  cityGroup.updateMatrixWorld(true);
  const invGroup = new THREE.Matrix4().copy(cityGroup.matrixWorld).invert();
  const localMat = new THREE.Matrix4();
  const heightSpan = Math.max(0.001, bounds.maxY - bounds.minY);
  const xzSpan = Math.max(0.001, bounds.maxX - bounds.minX);

  for (let m = 0; m < loadedMeshes.length; m++) {
    const mesh = loadedMeshes[m];
    const geo = mesh.geometry;
    if (!geo || !geo.attributes.position) continue;
    const pos = geo.attributes.position;
    let colAttr = geo.attributes.color;
    if (!colAttr || colAttr.count !== pos.count) {
      colAttr = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
      geo.setAttribute("color", colAttr);
    }

    localMat.multiplyMatrices(invGroup, mesh.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      tempV.fromBufferAttribute(pos, i).applyMatrix4(localMat);
      const t = THREE.MathUtils.clamp((tempV.y - bounds.minY) / heightSpan, 0, 1);
      // Subtle neighborhood hue shift across X/Z so adjacent blocks read distinctly
      const band = Math.sin(tempV.x * 1.35 + tempV.z * 0.9) * 0.04;
      const hNorm = THREE.MathUtils.clamp(Math.pow(t, 0.72) + band, 0, 1);

      if (hNorm < 0.14) {
        tmpCol.copy(cBase).lerp(cLow, hNorm / 0.14);
      } else if (hNorm < 0.42) {
        tmpCol.copy(cLow).lerp(cMid, (hNorm - 0.14) / 0.28);
      } else if (hNorm < 0.74) {
        tmpCol.copy(cMid).lerp(cHigh, (hNorm - 0.42) / 0.32);
      } else {
        tmpCol.copy(cHigh).lerp(cCrown, (hNorm - 0.74) / 0.26);
      }

      colAttr.setXYZ(
        i,
        Math.min(1, tmpCol.r * CITY_BRIGHTNESS),
        Math.min(1, tmpCol.g * CITY_BRIGHTNESS),
        Math.min(1, tmpCol.b * CITY_BRIGHTNESS)
      );
    }
    colAttr.needsUpdate = true;

    if (!mesh.userData.colorizedMat) {
      mesh.userData.colorizedMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.52,
        metalness: 0.06
      });
      mesh.material = mesh.userData.colorizedMat;
    }
  }

  cityGroup.rotation.copy(savedRot);
  cityGroup.updateMatrixWorld(true);
}

function applyPalette() {
  const pal = PALETTES[PALETTE_INDEX];
  const bgCol = new THREE.Color(INVERT_BG ? pal[4] : pal[0]);
  scene.background = bgCol;
  scene.fog = new THREE.FogExp2(bgCol.getHex(), 0.008);

  keyLight.color.set(pal[2]);
  rimLight.color.set(pal[3]);
  hailMat.color.set(INVERT_BG ? pal[0] : pal[4]);

  if (COLORIZE_MODEL) {
    colorizeCityMeshes();
  } else {
    const tint = new THREE.Color(pal[1]);
    for (let i = 0; i < loadedMeshes.length; i++) {
      const mat = loadedMeshes[i].material;
      if (mat && mat.color && !mat.map) {
        mat.color.copy(tint);
      }
    }
  }
  if (gridHelper) {
    gridHelper.material.color.set(pal[5]);
  }
}

// --- Load chicago.glb ---
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
loader.load(
  MODEL_PATH,
  (gltf) => {
    try {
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
      modelLoaded = true;
      statusEl.style.display = "none";
    } catch (err) {
      console.error("[sketch1-3] Error processing loaded GLB:", err);
      statusEl.textContent = "Error processing " + MODEL_PATH + " (check console)";
    }
  },
  (evt) => {
    if (evt.total > 0) {
      const pct = Math.round((evt.loaded / evt.total) * 100);
      statusEl.textContent = "Loading " + MODEL_PATH + " ... " + pct + "%";
    }
  },
  (err) => {
    console.error("[sketch1-3] Failed to load " + MODEL_PATH + ":", err);
    statusEl.textContent = "Error loading " + MODEL_PATH + " (check console)";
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
    camera.position.z = INITIAL_CAMERA_Z / ZOOM;
  } else if (e.key === "v" || e.key === "V") {
    toggleVideoRecording();
  } else if (e.key === "h" || e.key === "H") {
    shortcutsVisible = !shortcutsVisible;
    shortcutsEl.style.display = shortcutsVisible ? "block" : "none";
  }
});

function resizeViewport() {
  const s = getCanvasSize();
  camera.aspect = s.w / s.h;
  camera.updateProjectionMatrix();
  renderer.setSize(s.w, s.h);
}

window.addEventListener("resize", resizeViewport);
window.addEventListener("mobileviewchange", resizeViewport);

// Initialize default hail & palette immediately while GLB downloads
initHail();
applyPalette();

let frameCounter = 0;
let savedFrameCounter = 0;
let mediaRecorder = null;
let recordedChunks = [];
let recordedFrames = 0;
let isRecording = false;

function getSupportedWebmMime() {
  const candidates = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  for (let i = 0; i < candidates.length; i++) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(candidates[i])) {
      return candidates[i];
    }
  }
  return "";
}

function toggleVideoRecording() {
  if (isRecording && mediaRecorder) {
    mediaRecorder.stop();
    return;
  }
  if (typeof MediaRecorder === "undefined" || !renderer.domElement.captureStream) {
    console.error("[sketch1-3] MediaRecorder / captureStream is not supported in this browser.");
    statusEl.style.display = "block";
    statusEl.textContent = "Video recording not supported in this browser.";
    return;
  }

  recordedChunks = [];
  recordedFrames = 0;
  const stream = renderer.domElement.captureStream(ANIMATION_SPEED);
  const mimeType = getSupportedWebmMime();
  mediaRecorder = mimeType
    ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6000000 })
    : new MediaRecorder(stream);

  mediaRecorder.ondataavailable = (evt) => {
    if (evt.data && evt.data.size > 0) {
      recordedChunks.push(evt.data);
    }
  };

  mediaRecorder.onstop = () => {
    isRecording = false;
    const blob = new Blob(recordedChunks, { type: mimeType || "video/webm" });
    const url = URL.createObjectURL(blob);
    const filename = "chicago-city-" + Date.now() + ".webm";
    const link = document.createElement("a");
    link.download = filename;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    statusEl.style.display = "block";
    statusEl.textContent = "Saved video (" + recordedFrames + " frames).";
    window.dispatchEvent(new CustomEvent("ccrecordstate", { detail: { recording: false, filename, status: "Saved " + filename } }));
    setTimeout(() => {
      if (!isRecording && !SAVE_FRAMES) statusEl.style.display = "none";
    }, 3500);
  };

  mediaRecorder.start();
  isRecording = true;
  statusEl.style.display = "block";
  statusEl.textContent = "Recording video 0 / " + MAX_FRAMES + " (press V to stop)";
  window.dispatchEvent(new CustomEvent("ccrecordstate", { detail: { recording: true, status: "Recording WebM..." } }));
}

window.__toggleRecording = toggleVideoRecording;

function saveCurrentFrame(num) {
  const link = document.createElement("a");
  link.download = "frame-" + String(num).padStart(4, "0") + ".png";
  link.href = renderer.domElement.toDataURL("image/png");
  link.click();
}

function animate() {
  if (SAVE_FRAMES && savedFrameCounter >= MAX_FRAMES) return;
  requestAnimationFrame(animate);
  frameCounter++;

  cityGroup.rotation.y += ROT_Y_SPEED;
  updateHail();
  renderer.render(scene, camera);

  if (isRecording) {
    recordedFrames++;
    statusEl.textContent = "Recording video " + recordedFrames + " / " + MAX_FRAMES + " (press V to stop)";
    if (recordedFrames >= MAX_FRAMES && mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
    }
  }

  if (SAVE_FRAMES && modelLoaded) {
    savedFrameCounter++;
    saveCurrentFrame(savedFrameCounter);
    statusEl.style.display = "block";
    statusEl.textContent = "Saving frame " + savedFrameCounter + " / " + MAX_FRAMES;
    if (savedFrameCounter >= MAX_FRAMES) {
      statusEl.textContent = "Saved " + MAX_FRAMES + " frames.";
    }
  }

  // Respect ANIMATION_SPEED softly only if needed; default runs full display refresh
  void ANIMATION_SPEED;
}

animate();
