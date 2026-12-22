/**
 * 1-25: Swirling Finger Comet Trail (Particle System, Depth-Occluded)
 * Genuary 2027 Day 3: "A New Tool in the Toolbox" — Three.js + MediaPipe Hands
 * A mini comet built entirely from glowing particles with a long spiraling
 * decaying tail orbits each extended finger (one or both hands) and gets
 * occluded behind the finger via an invisible 3D depth mask.
 * Version: 2026.12.22.12.56.00
 */
import * as THREE from 'three';

// === Inlined Live Video & MediaPipe Hand Mocap Bridge ===
const MOCAP_DEFAULTS = {
  VIDEO_WIDTH: 640,          // default: 640
  VIDEO_HEIGHT: 480,         // default: 480
  MAX_HANDS: 2,              // default: 2
  SYNTHETIC_SPEED: 1.0,      // default: 1.0
  AUTO_START_CAM: true,      // default: true
  MEDIAPIPE_WASM_URL: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm',
  HAND_MODEL_URL: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
};

function createSeededRandom(seed) {
  let a = seed >>> 0;
  return function nextRand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function landmarkToWorld(lm, widthWorld, heightWorld, depthScale = 2.0, mirror = true) {
  const x = (mirror ? (1 - lm.x) : lm.x) - 0.5;
  const y = 0.5 - lm.y;
  const z = -(lm.z || 0) * depthScale;
  return { x: x * widthWorld, y: y * heightWorld, z };
}

function generateSyntheticHand(side, t) {
  const sign = side === 0 ? -1 : 1;
  const phase = side * 1.4;
  const cx = 0.5 + sign * (0.19 + 0.055 * Math.sin(t * 0.7 + phase));
  const cy = 0.56 + 0.06 * Math.cos(t * 0.9 + phase);
  const cz = 0.04 * Math.sin(t * 0.55 + phase);
  const rotZ = sign * (-0.35 + 0.25 * Math.sin(t * 0.6 + phase));
  const pinch = 0.5 + 0.5 * Math.sin(t * 1.1 + phase);
  const spread = 0.85 + 0.28 * Math.sin(t * 0.5 + phase * 0.7);
  const cosR = Math.cos(rotZ);
  const sinR = Math.sin(rotZ);
  const pts = [];
  const toLm = (lx, ly, lz) => ({
    x: cx + lx * cosR - ly * sinR,
    y: cy + lx * sinR + ly * cosR,
    z: cz + lz,
  });

  pts.push(toLm(0, 0.11, 0));
  const thumbCurl = pinch * 0.45;
  pts.push(toLm(-sign * 0.04, 0.065, -0.01));
  pts.push(toLm(-sign * 0.07, 0.025, -0.02));
  pts.push(toLm(-sign * (0.095 - thumbCurl * 0.04), -0.015, -0.025));
  pts.push(toLm(-sign * (0.11 - thumbCurl * 0.065), -0.05 + thumbCurl * 0.02, -0.03));

  const fingerDefs = [
    { xOff: -sign * 0.045 * spread, len: 0.135, curl: thumbCurl * 0.9 },
    { xOff: -sign * 0.012 * spread, len: 0.155, curl: 0.12 + 0.18 * Math.sin(t * 1.3 + phase) },
    { xOff: sign * 0.022 * spread, len: 0.145, curl: 0.15 + 0.2 * Math.cos(t * 1.1 + phase) },
    { xOff: sign * 0.055 * spread, len: 0.118, curl: 0.22 + 0.22 * Math.sin(t * 0.95 + phase) },
  ];
  for (const f of fingerDefs) {
    const mcpX = f.xOff;
    const mcpY = -0.005;
    pts.push(toLm(mcpX, mcpY, 0));
    pts.push(toLm(mcpX * 1.1, mcpY - f.len * 0.42, -f.curl * 0.03));
    pts.push(toLm(mcpX * 1.18, mcpY - f.len * 0.74, -f.curl * 0.06));
    pts.push(toLm(mcpX * 1.24, mcpY - f.len * (1.0 - f.curl * 0.35), -f.curl * 0.09));
  }
  return pts;
}

function createMocapController(options = {}) {
  const {
    enableHands = true,
    syntheticSpeed = MOCAP_DEFAULTS.SYNTHETIC_SPEED,
  } = options;

  const video = document.createElement('video');
  video.playsInline = true;
  video.muted = true;
  video.autoplay = true;
  video.width = MOCAP_DEFAULTS.VIDEO_WIDTH;
  video.height = MOCAP_DEFAULTS.VIDEO_HEIGHT;

  let stream = null;
  let handLandmarker = null;
  let isLive = false;
  let isLoading = false;
  let lastVideoTime = -1;
  let cachedHands = [];
  let cachedHandedness = [];

  async function enableCamera() {
    if (isLive || isLoading) return isLive;
    isLoading = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: MOCAP_DEFAULTS.VIDEO_WIDTH },
          height: { ideal: MOCAP_DEFAULTS.VIDEO_HEIGHT },
          facingMode: 'user',
        },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
      isLive = true;

      try {
        const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14');
        const fileset = await vision.FilesetResolver.forVisionTasks(MOCAP_DEFAULTS.MEDIAPIPE_WASM_URL);
        if (enableHands) {
          handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MOCAP_DEFAULTS.HAND_MODEL_URL, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numHands: MOCAP_DEFAULTS.MAX_HANDS,
          });
        }
      } catch (mpErr) {
        console.warn('MediaPipe load fallback (video active, synthetic landmarks):', mpErr);
      }
    } catch (camErr) {
      console.warn('Camera unavailable, staying in synthetic mode:', camErr);
      isLive = false;
    } finally {
      isLoading = false;
    }
    return isLive;
  }

  function disableCamera() {
    if (stream) {
      stream.getTracks().forEach((tr) => tr.stop());
      stream = null;
    }
    video.srcObject = null;
    isLive = false;
  }

  function update(timeSec) {
    const t = timeSec * syntheticSpeed;
    const nowMs = performance.now();
    if (isLive && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      if (handLandmarker) {
        try {
          const res = handLandmarker.detectForVideo(video, nowMs);
          cachedHands = res.landmarks || [];
          cachedHandedness = (res.handedness || []).map((h) => (h && h[0] && h[0].categoryName) || 'Unknown');
        } catch {
          cachedHands = [];
          cachedHandedness = [];
        }
      }
    }
    const usingLiveHands = isLive && handLandmarker && cachedHands.length > 0;
    return {
      hands: usingLiveHands ? cachedHands : [generateSyntheticHand(0, t), generateSyntheticHand(1, t)],
      handedness: usingLiveHands ? cachedHandedness : ['Left', 'Right'],
      isLive,
      video,
      videoReady: isLive && video.readyState >= 2,
      time: t,
    };
  }

  return { video, enableCamera, disableCamera, update };
}

function computeCanvasSize(maxWidth, maxHeight, padding) {
  const vw = (window.visualViewport && window.visualViewport.width) || window.innerWidth;
  const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
  const isMobile = vw < 600 || vh < 600;
  const pad = isMobile ? Math.min(padding, 8) : padding;
  const availW = Math.max(200, vw - pad * 2);
  const availH = Math.max(200, vh - pad * 2);
  return { width: Math.min(maxWidth, availW), height: Math.min(maxHeight, availH) };
}

function attachCameraButton(mocap, parent = document.body, autoStart = MOCAP_DEFAULTS.AUTO_START_CAM) {
  const btn = document.createElement('button');
  btn.textContent = autoStart ? 'Starting Cam...' : 'Enable Live Cam';
  const toolbar = document.getElementById('toolbar');
  if (toolbar) {
    btn.style.cssText = 'padding:4px 10px;font:12px/1.2 monospace;background:#262626;color:#f0f0f0;border:1px solid rgba(255,255,255,0.32);cursor:pointer;white-space:nowrap;';
    toolbar.appendChild(btn);
  } else {
    btn.style.cssText = 'position:fixed;top:max(12px,env(safe-area-inset-top,12px));right:12px;z-index:999;padding:6px 12px;font:12px/1.2 monospace;background:rgba(20,20,20,0.88);color:#f0f0f0;border:1px solid rgba(255,255,255,0.32);cursor:pointer;white-space:nowrap;';
    parent.appendChild(btn);
  }

  const triggerResize = () => window.dispatchEvent(new Event('resize'));
  window.addEventListener('orientationchange', () => setTimeout(triggerResize, 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', triggerResize);
  setTimeout(triggerResize, 60);

  btn.addEventListener('click', async (ev) => {
    ev.stopPropagation();
    if (!mocap.video.srcObject) {
      btn.textContent = 'Loading...';
      const ok = await mocap.enableCamera();
      btn.textContent = ok ? 'Disable Live Cam' : 'Retry Live Cam';
    } else {
      mocap.disableCamera();
      btn.textContent = 'Enable Live Cam';
    }
  });

  if (autoStart) {
    mocap.enableCamera().then((ok) => {
      btn.textContent = ok ? 'Disable Live Cam' : 'Retry Live Cam';
    });
  }
  return btn;
}

function createVideoBackdrop(THREE_NS, mocap, width = 8, height = 6, opacity = 0.22) {
  const tex = new THREE_NS.VideoTexture(mocap.video);
  tex.colorSpace = THREE_NS.SRGBColorSpace;
  tex.wrapS = THREE_NS.RepeatWrapping;
  tex.repeat.x = -1;
  tex.offset.x = 1;
  const mat = new THREE_NS.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
    depthTest: false,
  });
  const mesh = new THREE_NS.Mesh(new THREE_NS.PlaneGeometry(width, height), mat);
  mesh.position.z = -2.2;
  mesh.renderOrder = -10;
  mesh.visible = false;
  return {
    mesh,
    sync(frame) { mesh.visible = Boolean(frame.videoReady); },
    setOpacity(val) { mat.opacity = val; },
  };
}

// === Parameters (with original suggested defaults) ===
const SEED = 27010325;              // default: 27010325
const MAX_WIDTH = 800;              // default: 800
const MAX_HEIGHT = 800;             // default: 800
const PADDING = 40;                 // default: 40
const INVERT_BG = false;            // default: false
const MAX_FRAMES = 900;             // default: 900
const SAVE_FRAMES = false;          // default: false
const ANIMATION_SPEED = 30;         // default: 30
const SHOW_GRID = false;            // default: false
const VIDEO_OPACITY = 0.88;         // default: 0.88 (high so real finger shows clearly)
const WORLD_W = 5.6;                // default: 5.6
const WORLD_H = 4.6;                // default: 4.6
const DEPTH_SCALE = 2.6;            // default: 2.6
const ORBIT_RADIUS = 0.175;         // default: 0.175 (tight hug around finger)
const ORBIT_SPEED = 11.5;           // default: 11.5 rad/s
const SPIRAL_TIGHTNESS = 1.65;      // default: 1.65 (higher = tighter vertical coils)
const MAX_ORBIT_TURNS = 5.0;        // default: 5.0 max revolutions per pass
const MIN_ORBIT_TURNS = 1.5;        // default: 1.5 min revolutions on short thumbs/pinkies
const MIN_COIL_PITCH = 0.14;        // default: 0.14 base vertical spacing per revolution
const FINGER_RADIUS_BASE = 0.145;   // default: 0.145 occluder capsule base radius
const FINGER_RADIUS_TIP = 0.105;    // default: 0.105 occluder capsule tip radius
const EXTEND_RATIO = 1.12;          // default: 1.12 tip/pip ratio to detect extension
const PARTICLE_COUNT = 1200;        // default: 680 particles per hand
const EMIT_PER_FRAME = 14;          // default: 10 particles emitted per frame per hand
const PARTICLE_MAX_LIFE = 2.65;     // default: 1.65 seconds
const HEAD_SIZE = 7.0;             // default: 28.0 px (scaled by pixelRatio / depth)
const TAIL_SPREAD = 0.04;           // default: 0.09 initial radial burst spread
const SPIRAL_SWIRL = 0.14;          // default: 0.42 tangential outward swirl
const SWITCH_FADE_RATE = 5.5;       // default: 5.5x faster fade when finger changes
const HAND_JUMP_THRESHOLD = 0.22;   // default: 0.22 normalized wrist jump = hand switch
const THUMB_EXTEND_RATIO = 1.24;    // default: 1.24 thumb tip vs MCP from pinky MCP
const SHOW_SYNTHETIC_FINGER = false;// default: false (keep occluders invisible)

// 7 Hex Color Palettes (5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W)
const PALETTES = [
  ['#111318', '#fff4d6', '#f2a65a', '#c94a38', '#4f6d7a'], // 0: Ember Comet
  ['#0f1923', '#eef8ff', '#7ec8e3', '#3b7ea1', '#d97254'], // 1: Ice & Ion Tail
  ['#161217', '#f7ebe1', '#e09f7d', '#9e4770', '#5c6b73'], // 2: Copper Dust
  ['#101a16', '#e9f5db', '#95d5b2', '#40916c', '#e9c46a'], // 3: Phosphor Trail
  ['#1c1814', '#faf3e0', '#d4a373', '#b85c38', '#6b705c'], // 4: Vellum Spark
  ['#121212', '#f2f2f2', '#bdbdbd', '#757575', '#3d3d3d'], // 5: Grayscale
  ['#000000', '#ffffff', '#ffffff', '#000000', '#ffffff'], // 6: Pure Black & White
];
let PALETTE_INDEX = 0;              // default: 0

// MediaPipe finger bone landmark chains [BASE, MID1, MID2, TIP]
const FINGER_CHAINS = [
  [1, 2, 3, 4],     // thumb (CMC, MCP, IP, TIP)
  [5, 6, 7, 8],     // index
  [9, 10, 11, 12],  // middle
  [13, 14, 15, 16], // ring
  [17, 18, 19, 20], // pinky
];

const rng = createSeededRandom(SEED);
const size = computeCanvasSize(MAX_WIDTH, MAX_HEIGHT, PADDING);
const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SAVE_FRAMES });
renderer.setSize(size.width, size.height);
renderer.setPixelRatio(pixelRatio);
renderer.domElement.style.cssText = 'display:block;margin:auto;position:absolute;inset:0;';
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, size.width / size.height, 0.1, 100);
camera.position.z = 6.2;

const mocap = createMocapController({ enableHands: true, enableFace: false });
attachCameraButton(mocap);

const backdrop = createVideoBackdrop(THREE, mocap, WORLD_W * 1.4, WORLD_H * 1.4, VIDEO_OPACITY);
backdrop.mesh.position.z = -3.2;
backdrop.mesh.renderOrder = -10;
scene.add(backdrop.mesh);

const gridHelper = new THREE.GridHelper(6, 12, 0x555555, 0x2a2a2a);
gridHelper.rotation.x = Math.PI / 2;
gridHelper.visible = SHOW_GRID;
scene.add(gridHelper);

// Depth-only invisible occluder material (hides particles behind real webcam finger)
const depthOccluderMat = new THREE.MeshBasicMaterial({
  colorWrite: false,
  depthWrite: true,
  depthTest: true,
});

const synthFingerMat = new THREE.MeshBasicMaterial({
  color: 0x2c303a,
  transparent: true,
  opacity: 0.55,
  depthWrite: true,
  depthTest: true,
});

const segGeo = new THREE.CylinderGeometry(1, 1, 1, 14, 1);
const tipGeo = new THREE.SphereGeometry(1, 14, 10);

// Per-particle shader supporting soft glow, variable size, color ramp, & decaying alpha
const particleVert = `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  varying float vAlpha;
  varying vec3 vColor;
  uniform float uPixelRatio;
  void main() {
    vAlpha = aAlpha;
    vColor = aColor;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (5.2 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const particleFrag = `
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    if (vAlpha <= 0.005) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float glow = pow(1.0 - d * 2.0, 2.1);
    float core = smoothstep(0.22, 0.0, d);
    vec3 col = mix(vColor, vec3(1.0), core * 0.55);
    gl_FragColor = vec4(col, vAlpha * glow);
  }
`;

function createHandCometRig(phaseOffset) {
  const group = new THREE.Group();
  scene.add(group);

  const occluders = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(segGeo, depthOccluderMat);
    m.renderOrder = 1;
    group.add(m);
    occluders.push(m);
  }
  const tipCap = new THREE.Mesh(tipGeo, depthOccluderMat);
  tipCap.renderOrder = 1;
  group.add(tipCap);

  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const colors = new Float32Array(PARTICLE_COUNT * 3);
  const sizes = new Float32Array(PARTICLE_COUNT);
  const alphas = new Float32Array(PARTICLE_COUNT);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: { uPixelRatio: { value: pixelRatio } },
    vertexShader: particleVert,
    fragmentShader: particleFrag,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.renderOrder = 2;
  points.frustumCulled = false;
  group.add(points);

  // Particle simulation pool
  const pool = Array.from({ length: PARTICLE_COUNT }, () => ({
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    age: PARTICLE_MAX_LIFE + 1,
    life: PARTICLE_MAX_LIFE,
    baseSize: 10,
    seed: rng() * Math.PI * 2,
    isHead: false,
    dying: false,
  }));

  return {
    group,
    occluders,
    tipCap,
    points,
    geo,
    mat,
    positions,
    colors,
    sizes,
    alphas,
    pool,
    cursor: 0,
    prevCometPos: null,
    prevWrist: null,
    activeFingerKey: null,
    spawnTime: 0,
    phaseOffset,
  };
}

const rigs = [createHandCometRig(0), createHandCometRig(Math.PI)];

function findExtendedFingerChain(hand) {
  const w = hand[0];
  const pinkyMcp = hand[17];
  let bestChain = null;
  let bestScore = 0;

  for (const chain of FINGER_CHAINS) {
    const isThumb = chain[0] === 1;
    let ratio = 0;
    if (isThumb) {
      // Compare thumb tip vs thumb MCP distance from the pinky MCP (works across thumbs-up / pointing)
      const mcp = hand[chain[1]];
      const tip = hand[chain[3]];
      const dMcp = Math.hypot(mcp.x - pinkyMcp.x, mcp.y - pinkyMcp.y, (mcp.z || 0) - (pinkyMcp.z || 0));
      const dTip = Math.hypot(tip.x - pinkyMcp.x, tip.y - pinkyMcp.y, (tip.z || 0) - (pinkyMcp.z || 0));
      const raw = dTip / Math.max(0.001, dMcp);
      if (raw > THUMB_EXTEND_RATIO) ratio = raw;
    } else {
      const pip = hand[chain[1]];
      const tip = hand[chain[3]];
      const dPip = Math.hypot(pip.x - w.x, pip.y - w.y, (pip.z || 0) - (w.z || 0));
      const dTip = Math.hypot(tip.x - w.x, tip.y - w.y, (tip.z || 0) - (w.z || 0));
      const raw = dTip / Math.max(0.001, dPip);
      if (raw > EXTEND_RATIO) ratio = raw;
    }
    if (ratio > bestScore) {
      bestScore = ratio;
      bestChain = chain;
    }
  }
  return bestChain;
}

const tmpUp = new THREE.Vector3(0, 1, 0);
const tmpDir = new THREE.Vector3();
const tmpMid = new THREE.Vector3();
const tmpRight = new THREE.Vector3();
const tmpFwd = new THREE.Vector3();
const tmpVel = new THREE.Vector3();
const cHead = new THREE.Color();
const cMid = new THREE.Color();
const cTail = new THREE.Color();
const cTmp = new THREE.Color();

function applyPalette() {
  const pal = PALETTES[PALETTE_INDEX];
  const bg = INVERT_BG ? pal[1] : pal[0];
  scene.background = new THREE.Color(bg);
  document.body.style.background = bg;
  cHead.set(pal[1]);
  cMid.set(pal[2]);
  cTail.set(pal[3]);

  const useAdditive = !INVERT_BG && PALETTE_INDEX !== 6;
  const blend = useAdditive ? THREE.AdditiveBlending : THREE.NormalBlending;
  for (const rig of rigs) rig.mat.blending = blend;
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

function positionCylinder(mesh, a, b, radA, radB) {
  tmpMid.addVectors(a, b).multiplyScalar(0.5);
  tmpDir.subVectors(b, a);
  const len = Math.max(0.001, tmpDir.length());
  mesh.position.copy(tmpMid);
  mesh.quaternion.setFromUnitVectors(tmpUp, tmpDir.normalize());
  mesh.scale.set((radA + radB) * 0.5, len, (radA + radB) * 0.5);
}

function spawnParticle(rig, pos, vel, isHead) {
  const p = rig.pool[rig.cursor];
  rig.cursor = (rig.cursor + 1) % PARTICLE_COUNT;
  const jitter = isHead ? 0.032 : TAIL_SPREAD * 0.55;
  p.x = pos.x + (rng() - 0.5) * jitter;
  p.y = pos.y + (rng() - 0.5) * jitter;
  p.z = pos.z + (rng() - 0.5) * jitter;

  p.vx = vel.x * (isHead ? 0.06 : 0.1) + (rng() - 0.5) * (isHead ? 0.06 : SPIRAL_SWIRL);
  p.vy = vel.y * (isHead ? 0.06 : 0.1) + (rng() - 0.5) * (isHead ? 0.06 : SPIRAL_SWIRL) - 0.01;
  p.vz = vel.z * (isHead ? 0.06 : 0.1) + (rng() - 0.5) * (isHead ? 0.05 : SPIRAL_SWIRL * 0.7);
  p.age = 0;
  p.life = isHead ? 0.22 + rng() * 0.14 : PARTICLE_MAX_LIFE * (0.55 + rng() * 0.55);
  p.baseSize = isHead ? HEAD_SIZE * (0.75 + rng() * 0.65) : 7.0 + rng() * 11.0;
  p.isHead = isHead;
  p.dying = false;
  p.seed = rng() * Math.PI * 2;
}

let frameCount = 0;
let lastMs = performance.now();

function animate(nowMs) {
  const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) * 0.001));
  lastMs = nowMs;
  const t = nowMs * 0.001;
  const frame = mocap.update(t);
  backdrop.sync(frame);

  const useSynthMat = !frame.videoReady && SHOW_SYNTHETIC_FINGER;
  const activeOccMat = useSynthMat ? synthFingerMat : depthOccluderMat;

  for (let h = 0; h < rigs.length; h++) {
    const rig = rigs[h];
    const hand = frame.hands[h];
    if (!hand) {
      rig.group.visible = false;
      rig.prevCometPos = null;
      rig.prevWrist = null;
      rig.activeFingerKey = null;
      continue;
    }

    const chain = findExtendedFingerChain(hand);
    if (!chain) {
      rig.group.visible = false;
      rig.prevCometPos = null;
      rig.prevWrist = null;
      rig.activeFingerKey = null;
      rig.spawnTime = t;
      continue;
    }
    rig.group.visible = true;

    // Detect BOTH finger switch and hand switch (handedness label OR wrist jump)
    const wrist = hand[0];
    const handLabel = (frame.handedness && frame.handedness[h]) || 'Unknown';
    const wristJump = rig.prevWrist
      ? Math.hypot(wrist.x - rig.prevWrist.x, wrist.y - rig.prevWrist.y)
      : 0;
    const handSwitched = wristJump > HAND_JUMP_THRESHOLD;
    rig.prevWrist = { x: wrist.x, y: wrist.y };

    const fingerKey = `${handLabel}:${chain.join(',')}`;
    const justSwitched = fingerKey !== rig.activeFingerKey || handSwitched;
    if (rig.activeFingerKey !== null && justSwitched) {
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        if (rig.pool[i].age < rig.pool[i].life) rig.pool[i].dying = true;
      }
      rig.prevCometPos = null;
    }
    if (justSwitched) rig.spawnTime = t;
    rig.activeFingerKey = fingerKey;

    const pts = chain.map((idx) => {
      const w = landmarkToWorld(hand[idx], WORLD_W, WORLD_H, DEPTH_SCALE, true);
      return new THREE.Vector3(w.x, w.y, w.z);
    });

    // Update 3D invisible depth occluders along the finger bones
    for (let s = 0; s < 3; s++) {
      const r0 = THREE.MathUtils.lerp(FINGER_RADIUS_BASE, FINGER_RADIUS_TIP, s / 3);
      const r1 = THREE.MathUtils.lerp(FINGER_RADIUS_BASE, FINGER_RADIUS_TIP, (s + 1) / 3);
      rig.occluders[s].material = activeOccMat;
      positionCylinder(rig.occluders[s], pts[s], pts[s + 1], r0, r1);
    }
    rig.tipCap.material = activeOccMat;
    rig.tipCap.position.copy(pts[3]);
    rig.tipCap.scale.setScalar(FINGER_RADIUS_TIP);

    // Orthonormal frame along the extended finger axis
    const axis = tmpDir.subVectors(pts[3], pts[0]).normalize();
    tmpRight.set(0, 0, 1).cross(axis);
    if (tmpRight.lengthSq() < 0.001) tmpRight.set(1, 0, 0).cross(axis);
    tmpRight.normalize();
    tmpFwd.crossVectors(axis, tmpRight).normalize();

    // Measure actual world-space finger length to adapt revolution count
    const fingerLen =
      pts[0].distanceTo(pts[1]) +
      pts[1].distanceTo(pts[2]) +
      pts[2].distanceTo(pts[3]);
    const isThumb = chain[0] === 1;
    const usableSpan = fingerLen * (isThumb ? 0.78 : 0.84);
    const effectivePitch = MIN_COIL_PITCH / Math.max(0.25, SPIRAL_TIGHTNESS);
    const targetTurns = THREE.MathUtils.clamp(
      usableSpan / effectivePitch,
      MIN_ORBIT_TURNS,
      MAX_ORBIT_TURNS
    );
    // Half-cycle (π / localHeightFreq) matches time for targetTurns revolutions
    const localHeightFreq = ORBIT_SPEED / (2.0 * targetTurns);
    const radiusScale = THREE.MathUtils.clamp(fingerLen / 1.15, 0.72, 1.05);

    // Helical orbit position starting at the fingertip (age = 0 -> heightFrac = 0.96)
    const cometAge = t - rig.spawnTime;
    const theta = cometAge * ORBIT_SPEED + rig.phaseOffset;
    const heightFrac = 0.54 + 0.42 * Math.cos(cometAge * localHeightFreq);
    const radiusPulse = ORBIT_RADIUS * radiusScale * (0.94 + 0.08 * Math.sin(cometAge * 2.5));
    const anchor = new THREE.Vector3().lerpVectors(pts[0], pts[3], heightFrac);
    const cometPos = anchor
      .addScaledVector(tmpRight, Math.cos(theta) * radiusPulse)
      .addScaledVector(tmpFwd, Math.sin(theta) * radiusPulse * 1.25);

    if (rig.prevCometPos) {
      tmpVel.subVectors(cometPos, rig.prevCometPos).multiplyScalar(1 / dt);
    } else {
      tmpVel.set(0, 0, 0);
    }

    // Small ignition burst right at the fingertip when a new comet spawns
    if (justSwitched) {
      for (let b = 0; b < 18; b++) {
        spawnParticle(rig, pts[3], tmpVel, true);
      }
    }

    // Emit dense glowing core cluster + spiraling tail sparks interpolated across the step
    for (let e = 0; e < EMIT_PER_FRAME; e++) {
      const f = e / EMIT_PER_FRAME;
      const emitPos = rig.prevCometPos
        ? new THREE.Vector3().lerpVectors(rig.prevCometPos, cometPos, f)
        : cometPos;
      spawnParticle(rig, emitPos, tmpVel, e < 3);
    }
    rig.prevCometPos = cometPos.clone();

    // Integrate particles & pack attributes
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = rig.pool[i];
      if (p.age < p.life) {
        p.age += p.dying ? dt * SWITCH_FADE_RATE : dt;
        const u = Math.min(1, p.age / p.life);
        const drag = 1 - dt * 1.85;
        p.vx *= drag;
        p.vy *= drag;
        p.vz *= drag;
        // Subtle helical curl as tail particles drift outward & decay
        p.vx += Math.sin(t * 2.6 + p.seed + p.age * 4.0) * 0.055 * dt * u;
        p.vz += Math.cos(t * 2.2 + p.seed + p.age * 3.5) * 0.045 * dt * u;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;

        rig.positions[i * 3] = p.x;
        rig.positions[i * 3 + 1] = p.y;
        rig.positions[i * 3 + 2] = p.z;

        if (u < 0.32) cTmp.copy(cHead).lerp(cMid, u / 0.32);
        else cTmp.copy(cMid).lerp(cTail, (u - 0.32) / 0.68);
        rig.colors[i * 3] = cTmp.r;
        rig.colors[i * 3 + 1] = cTmp.g;
        rig.colors[i * 3 + 2] = cTmp.b;

        rig.sizes[i] = p.baseSize * (p.isHead ? (1 - u * 0.4) : (1 - u * 0.65));
        rig.alphas[i] = Math.pow(1 - u, p.isHead ? 1.3 : 1.75) * (p.isHead ? 0.98 : 0.78);
      } else {
        rig.alphas[i] = 0;
        rig.sizes[i] = 0;
      }
    }

    rig.geo.attributes.position.needsUpdate = true;
    rig.geo.attributes.aColor.needsUpdate = true;
    rig.geo.attributes.aSize.needsUpdate = true;
    rig.geo.attributes.aAlpha.needsUpdate = true;
  }

  renderer.render(scene, camera);
  frameCount++;
  if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
