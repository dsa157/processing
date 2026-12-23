/**
 * 1-25 (p5.js): Swirling Finger Comet Trail (Particle System, Occluded)
 * Genuary 2027 Day 3: "A New Tool in the Toolbox" — p5.js + MediaPipe Hands
 * Self-contained p5.js port of sketch1-25-comet-finger-trail.js.
 * Version: 2026.12.22.13.15.00
 */

// === Parameters (with original suggested defaults) ===
const SEED = 27010325;              // default: 27010325
const MAX_WIDTH = 480;              // default: 800
const MAX_HEIGHT = 800;             // default: 800
const PADDING = 40;                 // default: 40
const INVERT_BG = false;            // default: false
const MAX_FRAMES = 900;             // default: 900
const SAVE_FRAMES = false;          // default: false
const ANIMATION_SPEED = 30;         // default: 30
const SHOW_GRID = false;            // default: false
const AUTO_START_CAM = true;        // default: true
const VIDEO_OPACITY = 225;          // default: 225 (0..255)
const ORBIT_RADIUS = 0.175;         // default: 0.175 (tight hug around finger)
const ORBIT_SPEED = 11.5;           // default: 11.5 rad/s
const SPIRAL_TIGHTNESS = 2.0;       // default: 2.0 (higher = tighter coils / more turns)
const MAX_ORBIT_TURNS = 10.0;       // default: 16.0 upper cap so tightness stays visible
const MIN_ORBIT_TURNS = 1.5;        // default: 1.5 min revolutions on short thumbs/pinkies
const MIN_COIL_PITCH = 0.32;        // default: 0.22 base spacing (smaller = tighter coils)
const MAX_TRAVEL_DOWN = 0.5;       // default: 0.75 (reverses 75% down from fingertip)
const FINGER_RADIUS_BASE = 0.145;   // default: 0.145 occluder capsule base radius
const FINGER_RADIUS_TIP = 0.105;    // default: 0.105 occluder capsule tip radius
const EXTEND_RATIO = 1.12;          // default: 1.12 tip/pip ratio to detect extension
const THUMB_EXTEND_RATIO = 1.24;    // default: 1.24 thumb tip vs MCP from pinky MCP
const PARTICLE_COUNT = 1200;        // default: 1200 particles per hand
const EMIT_PER_FRAME = 14;          // default: 14 particles emitted per frame per hand
const PARTICLE_MAX_LIFE = 2.65;     // default: 2.65 seconds
const HEAD_SIZE = 7.0;              // default: 7.0 px
const TAIL_SIZE_MIN = 1.6;          // default: 1.6 px min tail particle diameter
const TAIL_SIZE_MAX = 3.8;          // default: 3.8 px max tail particle diameter
const TAIL_SPREAD = 0.022;          // default: 0.022 initial radial burst spread
const SPIRAL_SWIRL = 0.08;          // default: 0.08 tangential outward swirl
const SWITCH_FADE_RATE = 5.5;       // default: 5.5x faster fade when finger/hand changes
const HAND_JUMP_THRESHOLD = 0.22;   // default: 0.22 normalized wrist jump = hand switch
const SNAP_PINCH_DIST = 0.06;       // default: 0.06 thumb-to-middle pinch distance to arm snap
const SNAP_RELEASE_DIST = 0.095;    // default: 0.095 separation distance to fire snap
const SNAP_WINDOW_SEC = 0.32;       // default: 0.32 max seconds between pinch & release
const SNAP_COOLDOWN_SEC = 0.45;     // default: 0.45 cooldown between snap color changes
const COMET_CYCLE_COLORS = ['#e51616ff', '#14dc57ff', '#f1cc17ff', '#1381efff', '#ffffff']; // default: red, green, yellow, blue, white
const COLOR_MORPH_RATE = 4.0;       // default: 4.0 smooth color morph speed per second
const WORLD_W = 5.6;                // default: 5.6
const WORLD_H = 4.6;                // default: 4.6
const DEPTH_SCALE = 2.6;            // default: 2.6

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

const FINGER_CHAINS = [
  [1, 2, 3, 4],     // thumb (CMC, MCP, IP, TIP)
  [5, 6, 7, 8],     // index
  [9, 10, 11, 12],  // middle
  [13, 14, 15, 16], // ring
  [17, 18, 19, 20], // pinky
];

const MEDIAPIPE_WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const HAND_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

let videoEl = null;
let mediaStream = null;
let handLandmarker = null;
let isLive = false;
let isLoading = false;
let lastVideoTime = -1;
let cachedHands = [];
let cachedHandedness = [];
let camBtn = null;

let lastMillis = 0;
let rigs = [];
let handStates = [];
let videoCrop = { x0: 0, y0: 0, w: 1, h: 1 };

function computeSize() {
  if (localStorage.getItem('cc_mobile_view') === 'true') {
    return { w: 480, h: 800 };
  }
  const vw = (window.visualViewport && window.visualViewport.width) || window.innerWidth;
  const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
  const pad = (vw < 600 || vh < 600) ? Math.min(PADDING, 8) : PADDING;
  return {
    w: Math.min(MAX_WIDTH, Math.max(200, vw - pad * 2)),
    h: Math.min(MAX_HEIGHT, Math.max(200, vh - pad * 2)),
  };
}

function createRig(phaseOffset, initialColorIdx = 0) {
  const pool = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    pool.push({
      x: 0, y: 0, z: 0,
      vx: 0, vy: 0, vz: 0,
      age: PARTICLE_MAX_LIFE + 1,
      life: PARTICLE_MAX_LIFE,
      baseSize: 6,
      seed: random(TWO_PI),
      isHead: false,
      dying: false,
    });
  }
  const cIdx = initialColorIdx % COMET_CYCLE_COLORS.length;
  return {
    pool,
    cursor: 0,
    prevCometPos: null,
    active: false,
    spawnTime: 0,
    colorIndex: cIdx,
    fromColor: COMET_CYCLE_COLORS[cIdx],
    toColor: COMET_CYCLE_COLORS[cIdx],
    morphT: 1.0,
    prevHeightFrac: 1.0,
    prevDir: -1,
    phaseOffset,
    segments: [],
  };
}

function createHandState() {
  return { prevWrist: null, snapArmedAt: -10, lastSnapAt: -10, handLabel: 'Unknown' };
}

async function enableCamera() {
  if (isLive || isLoading) return isLive;
  isLoading = true;
  if (camBtn) camBtn.textContent = 'Loading...';
  try {
    if (!videoEl) {
      videoEl = document.createElement('video');
      videoEl.playsInline = true;
      videoEl.muted = true;
      videoEl.autoplay = true;
      videoEl.width = 640;
      videoEl.height = 480;
    }
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      audio: false,
    });
    videoEl.srcObject = mediaStream;
    await videoEl.play();
    isLive = true;

    try {
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14');
      const fileset = await vision.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
      handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numHands: 2,
      });
    } catch (mpErr) {
      console.warn('MediaPipe load fallback (video active, synthetic landmarks):', mpErr);
    }
  } catch (err) {
    console.warn('Camera unavailable, staying in synthetic mode:', err);
    isLive = false;
  } finally {
    isLoading = false;
    if (camBtn) camBtn.textContent = isLive ? 'Disable Live Cam' : 'Retry Live Cam';
  }
  return isLive;
}

function disableCamera() {
  if (mediaStream) {
    mediaStream.getTracks().forEach((tr) => tr.stop());
    mediaStream = null;
  }
  if (videoEl) videoEl.srcObject = null;
  isLive = false;
  if (camBtn) camBtn.textContent = 'Enable Live Cam';
}

function createCamButton() {
  camBtn = document.createElement('button');
  camBtn.textContent = AUTO_START_CAM ? 'Starting Cam...' : 'Enable Live Cam';
  camBtn.style.cssText = 'position:fixed;top:max(12px,env(safe-area-inset-top,12px));right:12px;z-index:999;padding:6px 12px;font:12px/1.2 monospace;background:rgba(20,20,20,0.88);color:#f0f0f0;border:1px solid rgba(255,255,255,0.32);cursor:pointer;white-space:nowrap;';
  camBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (!isLive) enableCamera();
    else disableCamera();
  });
  document.body.appendChild(camBtn);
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

  const defs = [
    { xOff: -sign * 0.045 * spread, len: 0.135, curl: thumbCurl * 0.9 },
    { xOff: -sign * 0.012 * spread, len: 0.155, curl: 0.12 + 0.18 * Math.sin(t * 1.3 + phase) },
    { xOff: sign * 0.022 * spread, len: 0.145, curl: 0.15 + 0.2 * Math.cos(t * 1.1 + phase) },
    { xOff: sign * 0.055 * spread, len: 0.118, curl: 0.22 + 0.22 * Math.sin(t * 0.95 + phase) },
  ];
  for (const f of defs) {
    pts.push(toLm(f.xOff, -0.005, 0));
    pts.push(toLm(f.xOff * 1.1, -0.005 - f.len * 0.42, -f.curl * 0.03));
    pts.push(toLm(f.xOff * 1.18, -0.005 - f.len * 0.74, -f.curl * 0.06));
    pts.push(toLm(f.xOff * 1.24, -0.005 - f.len * (1.0 - f.curl * 0.35), -f.curl * 0.09));
  }
  return pts;
}

function lmToWorld(lm) {
  const cx = (lm.x - videoCrop.x0) / videoCrop.w;
  const cy = (lm.y - videoCrop.y0) / videoCrop.h;
  const viewW = WORLD_H * (width / Math.max(1, height));
  return {
    x: ((1 - cx) - 0.5) * viewW,
    y: (0.5 - cy) * WORLD_H,
    z: -(lm.z || 0) * DEPTH_SCALE,
  };
}

function mapWorldToCanvas(wx, wy) {
  const viewW = WORLD_H * (width / Math.max(1, height));
  return {
    x: width * 0.5 + (wx / viewW) * width,
    y: height * 0.5 - (wy / WORLD_H) * height,
  };
}

function findExtendedFingerSlots(hand) {
  const w = hand[0];
  const pinkyMcp = hand[17];
  const extended = new Map();

  for (let slot = 0; slot < FINGER_CHAINS.length; slot++) {
    const chain = FINGER_CHAINS[slot];
    const isThumb = slot === 0;
    if (isThumb) {
      const mcp = hand[chain[1]];
      const tip = hand[chain[3]];
      const dMcp = Math.hypot(mcp.x - pinkyMcp.x, mcp.y - pinkyMcp.y, (mcp.z || 0) - (pinkyMcp.z || 0));
      const dTip = Math.hypot(tip.x - pinkyMcp.x, tip.y - pinkyMcp.y, (tip.z || 0) - (pinkyMcp.z || 0));
      if (dTip / Math.max(0.001, dMcp) > THUMB_EXTEND_RATIO) extended.set(slot, chain);
    } else {
      const pip = hand[chain[1]];
      const tip = hand[chain[3]];
      const dPip = Math.hypot(pip.x - w.x, pip.y - w.y, (pip.z || 0) - (w.z || 0));
      const dTip = Math.hypot(tip.x - w.x, tip.y - w.y, (tip.z || 0) - (w.z || 0));
      if (dTip / Math.max(0.001, dPip) > EXTEND_RATIO) extended.set(slot, chain);
    }
  }
  return extended;
}

function vSub(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
function vCross(a, b) { return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }; }
function vNorm(a) {
  const m = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / m, y: a.y / m, z: a.z / m };
}
function vDist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }
function vLerp(a, b, u) { return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z, b.z, u) }; }

function spawnParticle(rig, pos, vel, isHead) {
  const p = rig.pool[rig.cursor];
  rig.cursor = (rig.cursor + 1) % PARTICLE_COUNT;
  const jitter = isHead ? 0.032 : TAIL_SPREAD * 0.55;
  p.x = pos.x + (random() - 0.5) * jitter;
  p.y = pos.y + (random() - 0.5) * jitter;
  p.z = pos.z + (random() - 0.5) * jitter;
  p.vx = vel.x * (isHead ? 0.06 : 0.1) + (random() - 0.5) * (isHead ? 0.06 : SPIRAL_SWIRL);
  p.vy = vel.y * (isHead ? 0.06 : 0.1) + (random() - 0.5) * (isHead ? 0.06 : SPIRAL_SWIRL) - 0.01;
  p.vz = vel.z * (isHead ? 0.06 : 0.1) + (random() - 0.5) * (isHead ? 0.05 : SPIRAL_SWIRL * 0.7);
  p.age = 0;
  p.life = isHead ? 0.22 + random() * 0.14 : PARTICLE_MAX_LIFE * (0.55 + random() * 0.55);
  p.baseSize = isHead
    ? HEAD_SIZE * (0.75 + random() * 0.65)
    : random(TAIL_SIZE_MIN, TAIL_SIZE_MAX);
  p.isHead = isHead;
  p.dying = false;
  p.seed = random(TWO_PI);
}

// Check whether a particle falls behind & inside any finger bone capsule (occluded cleanly)
function isOccludedByFinger(p, segments) {
  for (let s = 0; s < segments.length; s++) {
    const seg = segments[s];
    const abx = seg.b.x - seg.a.x;
    const aby = seg.b.y - seg.a.y;
    const lenSq = abx * abx + aby * aby || 0.0001;
    const proj = constrain(((p.x - seg.a.x) * abx + (p.y - seg.a.y) * aby) / lenSq, 0, 1);
    const cx = seg.a.x + abx * proj;
    const cy = seg.a.y + aby * proj;
    const cz = seg.a.z + (seg.b.z - seg.a.z) * proj;
    if (p.z < cz) {
      const rad = lerp(seg.r0, seg.r1, proj);
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d < rad) return true;
    }
  }
  return false;
}

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  const s = computeSize();
  const cnv = createCanvas(s.w, s.h);
  cnv.style('display', 'block');
  cnv.style('margin', 'auto');
  cnv.style('position', 'absolute');
  cnv.style('inset', '0');

  frameRate(ANIMATION_SPEED);
  rigs = [0, 1].map((h) =>
    FINGER_CHAINS.map((_, slot) => createRig(slot * (TWO_PI / 5) + h * PI, slot + h * 2))
  );
  handStates = [createHandState(), createHandState()];
  createCamButton();
  if (AUTO_START_CAM) enableCamera();
  lastMillis = millis();

  window.addEventListener('orientationchange', () => setTimeout(windowResized, 120));
  window.addEventListener('mobileviewchange', windowResized);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', windowResized);
}

function windowResized() {
  const s = computeSize();
  resizeCanvas(s.w, s.h);
}

function mousePressed(ev) {
  if (ev && ev.target && ev.target.tagName !== 'CANVAS') return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}

function draw() {
  const nowMs = millis();
  const dt = constrain((nowMs - lastMillis) * 0.001, 0.001, 0.05);
  lastMillis = nowMs;
  const t = nowMs * 0.001;

  const pal = PALETTES[PALETTE_INDEX];
  const bgHex = INVERT_BG ? pal[1] : pal[0];
  document.body.style.background = bgHex;
  background(bgHex);

  // Update live MediaPipe hands if ready
  const videoReady = isLive && videoEl && videoEl.readyState >= 2;
  if (videoReady && videoEl.currentTime !== lastVideoTime) {
    lastVideoTime = videoEl.currentTime;
    if (handLandmarker) {
      try {
        const res = handLandmarker.detectForVideo(videoEl, performance.now());
        cachedHands = res.landmarks || [];
        cachedHandedness = (res.handedness || []).map((h) => (h && h[0] && h[0].categoryName) || 'Unknown');
      } catch {
        cachedHands = [];
        cachedHandedness = [];
      }
    }
  }

  // Draw mirrored webcam backdrop center-cropped (object-fit: cover, no squishing)
  if (videoReady) {
    const vW = videoEl.videoWidth || 640;
    const vH = videoEl.videoHeight || 480;
    const vAspect = vW / vH;
    const cAspect = width / Math.max(1, height);
    let sx = 0, sy = 0, sw = vW, sh = vH;
    if (vAspect > cAspect) {
      sw = vH * cAspect;
      sx = (vW - sw) * 0.5;
    } else {
      sh = vW / cAspect;
      sy = (vH - sh) * 0.5;
    }
    videoCrop.x0 = sx / vW;
    videoCrop.y0 = sy / vH;
    videoCrop.w = sw / vW;
    videoCrop.h = sh / vH;

    push();
    translate(width, 0);
    scale(-1, 1);
    tint(255, VIDEO_OPACITY);
    drawingContext.drawImage(videoEl, sx, sy, sw, sh, 0, 0, width, height);
    noTint();
    pop();
  } else {
    videoCrop.x0 = 0;
    videoCrop.y0 = 0;
    videoCrop.w = 1;
    videoCrop.h = 1;
  }

  if (SHOW_GRID) {
    stroke(120, 45);
    strokeWeight(1);
    for (let x = 0; x <= width; x += width / 8) line(x, 0, x, height);
    for (let y = 0; y <= height; y += height / 8) line(0, y, width, y);
  }

  const usingLiveHands = isLive && handLandmarker && cachedHands.length > 0;
  const hands = usingLiveHands ? cachedHands : [generateSyntheticHand(0, t), generateSyntheticHand(1, t)];
  const handedness = usingLiveHands ? cachedHandedness : ['Left', 'Right'];

  const cHead = color(pal[1]);
  const cMid = color(pal[2]);
  const cTail = color(pal[3]);
  const useAdd = !INVERT_BG && PALETTE_INDEX !== 6;
  if (useAdd) blendMode(ADD);
  else blendMode(BLEND);

  noStroke();

  for (let h = 0; h < rigs.length; h++) {
    const hs = handStates[h];
    const fingerRigs = rigs[h];
    const hand = hands[h];

    let extended = new Map();
    let handSwitched = false;
    if (hand) {
      // Detect finger snap per hand: thumb tip (4) pinches middle tip (12), then snaps open quickly
      const thumbTip = hand[4];
      const middleTip = hand[12];
      const snapDist = Math.hypot(thumbTip.x - middleTip.x, thumbTip.y - middleTip.y);
      if (snapDist < SNAP_PINCH_DIST) {
        hs.snapArmedAt = t;
      } else if (
        snapDist > SNAP_RELEASE_DIST &&
        t - hs.snapArmedAt < SNAP_WINDOW_SEC &&
        t - hs.lastSnapAt > SNAP_COOLDOWN_SEC
      ) {
        hs.snapArmedAt = -10;
        hs.lastSnapAt = t;
        PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
        for (const r of fingerRigs) {
          r.fromColor = lerpColor(color(r.fromColor), color(r.toColor), r.morphT).toString('#rrggbb');
          r.colorIndex = (r.colorIndex + 1) % COMET_CYCLE_COLORS.length;
          r.toColor = COMET_CYCLE_COLORS[r.colorIndex];
          r.morphT = 0.0;
        }
      }

      const wrist = hand[0];
      const handLabel = handedness[h] || 'Unknown';
      const wristJump = hs.prevWrist ? Math.hypot(wrist.x - hs.prevWrist.x, wrist.y - hs.prevWrist.y) : 0;
      handSwitched = handLabel !== hs.handLabel || wristJump > HAND_JUMP_THRESHOLD;
      hs.handLabel = handLabel;
      hs.prevWrist = { x: wrist.x, y: wrist.y };
      extended = findExtendedFingerSlots(hand);
    } else {
      hs.prevWrist = null;
      hs.handLabel = 'Unknown';
    }

    const activeCount = extended.size;
    const emitCount = activeCount > 1 ? Math.max(5, Math.round(EMIT_PER_FRAME * 0.65)) : EMIT_PER_FRAME;

    for (let slot = 0; slot < fingerRigs.length; slot++) {
      const rig = fingerRigs[slot];
      const chain = extended.get(slot);

      if (!chain) {
        if (rig.active) {
          for (let i = 0; i < PARTICLE_COUNT; i++) {
            if (rig.pool[i].age < rig.pool[i].life) rig.pool[i].dying = true;
          }
          rig.active = false;
          rig.prevCometPos = null;
        }
        // Keep drawing rapidly fading old particles
        rig.morphT = Math.min(1.0, rig.morphT + dt * COLOR_MORPH_RATE);
        const fMid = lerpColor(color(rig.fromColor), color(rig.toColor), rig.morphT);
        const fHead = lerpColor(fMid, color(255), 0.22);
        const fTail = lerpColor(fMid, color(0), 0.35);
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const p = rig.pool[i];
          if (p.age >= p.life) continue;
          p.age += dt * SWITCH_FADE_RATE;
          if (p.age >= p.life) continue;
          const u = Math.min(1, p.age / p.life);
          const drag = 1 - dt * 1.85;
          p.vx *= drag; p.vy *= drag; p.vz *= drag;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          const sc = mapWorldToCanvas(p.x, p.y);
          const col = u < 0.25 ? lerpColor(fHead, fMid, u / 0.25) : lerpColor(fMid, fTail, (u - 0.25) / 0.75);
          const alpha = Math.pow(1 - u, p.isHead ? 1.3 : 1.75) * (p.isHead ? 245 : 195);
          const sz = p.baseSize * (p.isHead ? (1 - u * 0.4) : (1 - u * 0.65));
          fill(red(col), green(col), blue(col), alpha * 0.35);
          circle(sc.x, sc.y, sz * 2.1);
          fill(red(col), green(col), blue(col), alpha);
          circle(sc.x, sc.y, sz);
        }
        continue;
      }

      const justSwitched = !rig.active || handSwitched;
      if (justSwitched) {
        if (handSwitched) {
          for (let i = 0; i < PARTICLE_COUNT; i++) {
            if (rig.pool[i].age < rig.pool[i].life) rig.pool[i].dying = true;
          }
        }
        rig.prevCometPos = null;
        rig.spawnTime = t;
        rig.prevHeightFrac = 1.0;
        rig.prevDir = -1;
        // Distinct starting color per finger slot (red, green, yellow, blue, white)
        const startIdx = (slot + h * 2) % COMET_CYCLE_COLORS.length;
        rig.colorIndex = startIdx;
        rig.fromColor = COMET_CYCLE_COLORS[startIdx];
        rig.toColor = COMET_CYCLE_COLORS[startIdx];
        rig.morphT = 1.0;
      }
      rig.active = true;

      const pts = chain.map((idx) => lmToWorld(hand[idx]));
      rig.segments = [0, 1, 2].map((s) => ({
        a: pts[s],
        b: pts[s + 1],
        r0: lerp(FINGER_RADIUS_BASE, FINGER_RADIUS_TIP, s / 3),
        r1: lerp(FINGER_RADIUS_BASE, FINGER_RADIUS_TIP, (s + 1) / 3),
      }));

      // Adaptive revolution count based on actual finger length
      const fingerLen = vDist(pts[0], pts[1]) + vDist(pts[1], pts[2]) + vDist(pts[2], pts[3]);
      const isThumb = slot === 0;
      const travelFrac = isThumb ? Math.min(MAX_TRAVEL_DOWN, 0.72) : MAX_TRAVEL_DOWN;
      const usableSpan = fingerLen * travelFrac;
      const effectivePitch = MIN_COIL_PITCH / Math.max(0.25, SPIRAL_TIGHTNESS);
      const targetTurns = constrain(usableSpan / effectivePitch, MIN_ORBIT_TURNS, MAX_ORBIT_TURNS);
      const localHeightFreq = ORBIT_SPEED / (2.0 * targetTurns);
      const radiusScale = constrain(fingerLen / 1.15, 0.72, 1.05);

      const axis = vNorm(vSub(pts[3], pts[0]));
      let right = vCross({ x: 0, y: 0, z: 1 }, axis);
      if (Math.hypot(right.x, right.y, right.z) < 0.001) right = vCross({ x: 1, y: 0, z: 0 }, axis);
      right = vNorm(right);
      const fwd = vNorm(vCross(axis, right));

      // Helical orbit starting strictly at tip (1.0) and reversing 75% down
      const cometAge = t - rig.spawnTime;
      const theta = cometAge * ORBIT_SPEED + rig.phaseOffset;
      const minFrac = 1.0 - travelFrac;
      const midFrac = (1.0 + minFrac) * 0.5;
      const ampFrac = (1.0 - minFrac) * 0.5;
      const heightFrac = midFrac + ampFrac * Math.cos(cometAge * localHeightFreq);

      // Morph comet color every time vertical travel reverses direction
      const deltaH = heightFrac - rig.prevHeightFrac;
      if (Math.abs(deltaH) > 0.0002) {
        const dir = Math.sign(deltaH);
        if (rig.prevDir !== 0 && dir !== rig.prevDir && !justSwitched) {
          rig.fromColor = lerpColor(color(rig.fromColor), color(rig.toColor), rig.morphT).toString('#rrggbb');
          rig.colorIndex = (rig.colorIndex + 1) % COMET_CYCLE_COLORS.length;
          rig.toColor = COMET_CYCLE_COLORS[rig.colorIndex];
          rig.morphT = 0.0;
        }
        rig.prevDir = dir;
      }
      rig.prevHeightFrac = heightFrac;
      rig.morphT = Math.min(1.0, rig.morphT + dt * COLOR_MORPH_RATE);
      const activeMid = lerpColor(color(rig.fromColor), color(rig.toColor), rig.morphT);
      const activeHead = lerpColor(activeMid, color(255), 0.22);
      const activeTail = lerpColor(activeMid, color(0), 0.35);

      const tipExpand = justSwitched ? 0.0 : constrain(cometAge * 3.5, 0.0, 1.0);
      const radiusPulse = ORBIT_RADIUS * radiusScale * tipExpand * (0.94 + 0.08 * Math.sin(cometAge * 2.5));
      const anchor = vLerp(pts[0], pts[3], heightFrac);
      const cometPos = {
        x: anchor.x + right.x * Math.cos(theta) * radiusPulse + fwd.x * Math.sin(theta) * radiusPulse * 1.25,
        y: anchor.y + right.y * Math.cos(theta) * radiusPulse + fwd.y * Math.sin(theta) * radiusPulse * 1.25,
        z: anchor.z + right.z * Math.cos(theta) * radiusPulse + fwd.z * Math.sin(theta) * radiusPulse * 1.25,
      };

      const vel = rig.prevCometPos
        ? {
          x: (cometPos.x - rig.prevCometPos.x) / dt,
          y: (cometPos.y - rig.prevCometPos.y) / dt,
          z: (cometPos.z - rig.prevCometPos.z) / dt,
        }
        : { x: 0, y: 0, z: 0 };

      if (justSwitched) {
        for (let b = 0; b < 14; b++) spawnParticle(rig, pts[3], vel, true);
      }

      for (let e = 0; e < emitCount; e++) {
        const f = e / emitCount;
        const emitPos = rig.prevCometPos ? vLerp(rig.prevCometPos, cometPos, f) : cometPos;
        spawnParticle(rig, emitPos, vel, e < 3);
      }
      rig.prevCometPos = { ...cometPos };

      // Integrate & draw non-occluded particles
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = rig.pool[i];
        if (p.age >= p.life) continue;
        p.age += p.dying ? dt * SWITCH_FADE_RATE : dt;
        if (p.age >= p.life) continue;

        const u = Math.min(1, p.age / p.life);
        const drag = 1 - dt * 1.85;
        p.vx *= drag;
        p.vy *= drag;
        p.vz *= drag;
        p.vx += Math.sin(t * 2.6 + p.seed + p.age * 4.0) * 0.055 * dt * u;
        p.vz += Math.cos(t * 2.2 + p.seed + p.age * 3.5) * 0.045 * dt * u;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;

        if (isOccludedByFinger(p, rig.segments)) continue;

        const sc = mapWorldToCanvas(p.x, p.y);
        const col = u < 0.25 ? lerpColor(activeHead, activeMid, u / 0.25) : lerpColor(activeMid, activeTail, (u - 0.25) / 0.75);
        const alpha = Math.pow(1 - u, p.isHead ? 1.3 : 1.75) * (p.isHead ? 245 : 195);
        const sz = p.baseSize * (p.isHead ? (1 - u * 0.4) : (1 - u * 0.65));

        fill(red(col), green(col), blue(col), alpha * 0.35);
        circle(sc.x, sc.y, sz * 2.1);
        fill(red(col), green(col), blue(col), alpha);
        circle(sc.x, sc.y, sz);
      }
    }
  }

  blendMode(BLEND);

  if (SAVE_FRAMES) {
    saveCanvas(`frame-${nf(frameCount, 4)}`, 'png');
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}
