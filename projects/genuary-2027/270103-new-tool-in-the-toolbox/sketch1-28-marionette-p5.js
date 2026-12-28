/**
 * 1-28 (p5.js): Digital Marionette with Glowing Strings & Surface Detection
 * Genuary 2027 Day 3: "A New Tool in the Toolbox" — p5.js + MediaPipe Hands
 * Uses Google MediaPipe Hand Landmarker (1 or 2 hands) to control a Verlet
 * physics marionette that truly dangles under gravity from glowing unilateral
 * strings attached to your fingertips. Detects tabletop/horizontal edges from
 * the live webcam feed so the puppet dances and lands on real surfaces.
 * Version: 2026.12.27.20.46.00
 */

// === Parameters (with original suggested defaults) ===
const SEED = 27010328;                  // default: 27010328
const MAX_WIDTH = 800;                  // default: 800
const MAX_HEIGHT = 800;                 // default: 800
const PADDING = 40;                     // default: 40
const INVERT_BG = false;                // default: false
const MAX_FRAMES = 900;                 // default: 900
const SAVE_FRAMES = false;              // default: false
const ANIMATION_SPEED = 30;             // default: 30
const RECORD_VIDEO = false;             // default: false
const SHOW_GRID = false;                // default: false
const AUTO_START_CAM = true;            // default: true
const VIDEO_OPACITY = 175;              // default: 175 (0..255)
const MIN_DETECTION_CONF = 0.68;        // default: 0.68 MediaPipe hand detection confidence
const MIN_TRACKING_CONF = 0.68;         // default: 0.68 MediaPipe hand tracking confidence
const LANDMARK_SMOOTH = 0.46;           // default: 0.46 EMA smoothing (balanced snappy & calm)
const FINGER_JUMP_GUARD = 0.14;         // default: 0.14 dampen single-frame fingertip swap spikes
const SHOW_FINGER_LABELS = true;        // default: true draw I/M/R/P labels on string anchors
const SHOW_STRING_DEBUG = true;         // default: true print actual/maxLen next to foot strings
const PUPPET_SCALE = 1.0;               // default: 1.0 overall puppet scale multiplier
const GRAVITY = 1250;                   // default: 1250 px/s² downward gravity
const HEAD_GRAVITY_MULT = 0.0;          // default: 0.0 zero gravity on head so it stays upright
const NECK_GRAVITY_MULT = 0.05;         // default: 0.05 minimal gravity on neck
const HEAD_UPRIGHT_PULL = 0.3;          // default: 0.3 upright spring pulling head directly above neck
const TORSO_UPRIGHT_PULL = 0.12;        // default: 0.12 gentle spring keeping pelvis straight below neck
const FOOT_GRAVITY_MULT = 1.8;          // default: 2.4 extra gravity multiplier on feet so they dangle heavily
const FOOT_MASS = 2.0;                  // default: 2.2 weighted foot mass for better swing/hang
const VERLET_DAMPING = 0.9;             // default: 0.9 stronger damping to tame fast hand flicks
const MAX_JOINT_SPEED = 24.0;           // default: 24.0 px/frame max joint velocity (anti-chaos clamp)
const FLOOR_FRICTION = 0.72;            // default: 0.72 horizontal damping on tabletop contact
const CONSTRAINT_ITERS = 14;            // default: 14 physics constraint relaxation passes
const HEAD_STRING_LEN = 160;            // default: 160 px base length of head string
const HAND_STRING_LEN = 180;            // default: 200 px base length of hand strings
const FOOT_STRING_LEN = 265;            // default: 265 px (tuned from test.webm; 250=snappy kicks, 285=looser hang)
const STRING_STIFFNESS = 0.72;          // default: 0.72 soft pull stiffness so fast moves feel fluid
const TARGET_HAND_LABEL = 'Right';      // default: 'Right' (set 'Left' if your webcam feed is unmirrored)
const FINGER_TO_LANDMARK = { T: 4, I: 8, M: 12, R: 16, P: 20 }; // Needed by MediaPipe (maps finger letters to 21-point landmark indices)
const FINGER_MAP = { RF: 'I', RH: 'M', LH: 'R', LF: 'P' }; // default: { RF: 'I', RH: 'M', LH: 'R', LF: 'P' } (RF/LF=feet, RH/LH=hands; T/I/M/R/P)
const STRING_SAG_MAX = 26.0;            // default: 26.0 px max sag when a string is slack
const STRING_GLOW_ALPHA = 195;          // default: 195 (0..255)
const BODY_GLOW_ALPHA = 235;            // default: 235 (0..255)
const JOINT_SIZE = 7.5;                 // default: 7.5 px luminous joint diameter
const HEAD_RADIUS = 16.0;               // default: 16.0 px marionette head radius
const SURFACE_CHECK_INTERVAL = 4;       // default: 4 frames between surface scans
const SURFACE_SMOOTH = 0.14;            // default: 0.14 EMA smoothing for detected surface
const DEFAULT_SURFACE_FRAC = 0.86;      // default: 0.86 fallback surface Y (fraction of height)
const SURFACE_MIN_EDGE = 26;            // default: 26 min horizontal edge strength to lock
const SURF_BUF_W = 96;                  // default: 96 offscreen surface detection width
const SURF_BUF_H = 72;                  // default: 72 offscreen surface detection height
const DETECT_SURFACE = false;            // default: true detect horizontal tabletop edge
const SHOW_SURFACE_GUIDE = false;       // default: false draw subtle glowing tabletop plane
const MAX_RIPPLES = 18;                 // default: 18 max landing ripples on surface

// 7 Hex Color Palettes (5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W)
const PALETTES = [
  ['#0f1219', '#eef8ff', '#5ec8f2', '#f2a65a', '#2d4558'], // 0: Electric Marionette
  ['#141118', '#fff0f5', '#e07a9a', '#8ecae6', '#3d2c42'], // 1: Velvet Theatre
  ['#111714', '#e9f7ef', '#64dfab', '#f4d35e', '#264238'], // 2: Phosphor Stage
  ['#181310', '#fff3dc', '#f0a25a', '#d95d39', '#4a3529'], // 3: Amber Candlelight
  ['#121620', '#edf2f4', '#8d99ae', '#ef476f', '#2b2d42'], // 4: Blueprint Stage
  ['#141414', '#f2f2f2', '#b8b8b8', '#787878', '#333333'], // 5: Grayscale
  ['#000000', '#ffffff', '#ffffff', '#000000', '#ffffff'], // 6: Pure Black & White
];
let PALETTE_INDEX = 0;                  // default: 0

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
let smoothHands = [null, null];
let videoCrop = { x0: 0, y0: 0, w: 1, h: 1 };
let camBtn = null;

// Surface detector state (tabletop / horizontal plane)
let surfCanvas = null;
let surfCtx = null;
let surfaceYLeft = 0;
let surfaceYRight = 0;
let targetYLeft = 0;
let targetYRight = 0;
let surfaceConfidence = 0;
let ripples = [];
let lastMillis = 0;
let puppet = null;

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

function surfaceYAt(x) {
  const u = constrain(x / Math.max(1, width), 0, 1);
  return lerp(surfaceYLeft, surfaceYRight, u);
}

function mkNode(x, y, mass = 1.0) {
  return { x, y, ox: x, oy: y, mass, grounded: false };
}

function createPuppet(cx, topY, sc) {
  return {
    head: mkNode(cx, topY, 0.8),
    neck: mkNode(cx, topY + 28 * sc, 1.0),
    pelvis: mkNode(cx, topY + 94 * sc, 1.7),
    lShoulder: mkNode(cx - 26 * sc, topY + 32 * sc, 0.9),
    rShoulder: mkNode(cx + 26 * sc, topY + 32 * sc, 0.9),
    lElbow: mkNode(cx - 44 * sc, topY + 64 * sc, 0.6),
    rElbow: mkNode(cx + 44 * sc, topY + 64 * sc, 0.6),
    lHand: mkNode(cx - 56 * sc, topY + 96 * sc, 0.5),
    rHand: mkNode(cx + 56 * sc, topY + 96 * sc, 0.5),
    lHip: mkNode(cx - 15 * sc, topY + 96 * sc, 1.0),
    rHip: mkNode(cx + 15 * sc, topY + 96 * sc, 1.0),
    lKnee: mkNode(cx - 18 * sc, topY + 138 * sc, 0.8),
    rKnee: mkNode(cx + 18 * sc, topY + 138 * sc, 0.8),
    lFoot: mkNode(cx - 20 * sc, topY + 182 * sc, FOOT_MASS),
    rFoot: mkNode(cx + 20 * sc, topY + 182 * sc, FOOT_MASS),
    strings: [],
  };
}

function allJoints(p) {
  return [
    p.head, p.neck, p.pelvis,
    p.lShoulder, p.rShoulder,
    p.lElbow, p.rElbow, p.lHand, p.rHand,
    p.lHip, p.rHip, p.lKnee, p.rKnee, p.lFoot, p.rFoot,
  ];
}

// Rigid / elastic distance constraint between two Verlet joints
function solveBone(a, b, restLen, stiffness = 1.0) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 0.0001;
  const diff = (d - restLen) / d;
  const invA = 1 / a.mass;
  const invB = 1 / b.mass;
  const sum = invA + invB;
  const k = diff * stiffness;
  a.x += dx * k * (invA / sum);
  a.y += dy * k * (invA / sum);
  b.x -= dx * k * (invB / sum);
  b.y -= dy * k * (invB / sum);
}

// Unilateral hanging string constraint: only pulls taut when dist > maxLen
function solveString(anchor, node, maxLen, stiffness = 0.96) {
  const dx = node.x - anchor.x;
  const dy = node.y - anchor.y;
  const d = Math.hypot(dx, dy) || 0.0001;
  if (d > maxLen) {
    const excess = (d - maxLen) / d;
    node.x -= dx * excess * stiffness;
    node.y -= dy * excess * stiffness;
    return 0; // taut, zero sag
  }
  // Slack amount proportional to how much shorter than maxLen the string is
  return Math.min(STRING_SAG_MAX, (maxLen - d) * 0.28);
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
        minHandDetectionConfidence: MIN_DETECTION_CONF,
        minHandPresenceConfidence: MIN_DETECTION_CONF,
        minTrackingConfidence: MIN_TRACKING_CONF,
      });
    } catch (mpErr) {
      console.warn('MediaPipe load fallback (video active, synthetic hands):', mpErr);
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
  const header = document.getElementById('ccHeader');
  if (header) {
    camBtn.style.cssText = 'padding:4px 10px;font:12px/1.2 monospace;background:rgba(24,24,24,0.88);color:#f0ebe1;border:1px solid rgba(255,255,255,0.28);cursor:pointer;white-space:nowrap;';
    header.appendChild(camBtn);
  } else {
    camBtn.style.cssText = 'position:fixed;top:max(12px,env(safe-area-inset-top,12px));right:12px;z-index:999;padding:6px 12px;font:12px/1.2 monospace;background:rgba(20,20,20,0.88);color:#f0f0f0;border:1px solid rgba(255,255,255,0.32);cursor:pointer;white-space:nowrap;';
    document.body.appendChild(camBtn);
  }
  camBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (!isLive) enableCamera();
    else disableCamera();
  });
}

function generateSyntheticHand(side, t) {
  const sign = side === 0 ? -1 : 1;
  const phase = side * 1.65;
  const cx = 0.5 + sign * (0.14 + 0.08 * Math.sin(t * 0.75 + phase));
  const cy = 0.23 + 0.065 * Math.cos(t * 1.25 + phase);
  const tilt = 0.24 * Math.sin(t * 1.05 + phase);
  const cR = Math.cos(tilt);
  const sR = Math.sin(tilt);
  const pts = [];
  const toLm = (lx, ly, lz) => ({ x: cx + lx * cR - ly * sR, y: cy + lx * sR + ly * cR, z: lz });

  pts.push(toLm(0, 0.07, 0));
  pts.push(toLm(-0.04, 0.04, 0), toLm(-0.07, 0.02, 0), toLm(-0.095, 0.01, 0), toLm(-0.115, 0.02 + 0.045 * Math.sin(t * 2.2), 0));
  pts.push(toLm(-0.04, 0.01, 0), toLm(-0.05, 0.06, 0), toLm(-0.055, 0.1, 0), toLm(-0.06, 0.12 + 0.045 * Math.sin(t * 2.7 + 0.4), 0));
  pts.push(toLm(-0.01, 0.0, 0), toLm(-0.01, 0.06, 0), toLm(-0.01, 0.11, 0), toLm(-0.01, 0.13 + 0.035 * Math.cos(t * 2.1), 0));
  pts.push(toLm(0.025, 0.01, 0), toLm(0.03, 0.06, 0), toLm(0.035, 0.1, 0), toLm(0.04, 0.12 + 0.045 * Math.cos(t * 2.9 + 1.0), 0));
  pts.push(toLm(0.055, 0.025, 0), toLm(0.075, 0.04, 0), toLm(0.095, 0.045, 0), toLm(0.115, 0.04 + 0.05 * Math.sin(t * 2.4 + 2.0), 0));
  return pts;
}

function lmToCanvas(lm) {
  const cx = (lm.x - videoCrop.x0) / videoCrop.w;
  const cy = (lm.y - videoCrop.y0) / videoCrop.h;
  return { x: (1 - cx) * width, y: cy * height };
}

function smoothLandmarks(slot, rawHand) {
  if (!rawHand) {
    smoothHands[slot] = null;
    return null;
  }
  if (!smoothHands[slot] || smoothHands[slot].length !== rawHand.length) {
    smoothHands[slot] = rawHand.map((p) => ({ x: p.x, y: p.y, z: p.z || 0 }));
    return smoothHands[slot];
  }
  const prev = smoothHands[slot];
  const wristShift = Math.hypot(rawHand[0].x - prev[0].x, rawHand[0].y - prev[0].y);
  for (let i = 0; i < rawHand.length; i++) {
    const jump = Math.hypot(rawHand[i].x - prev[i].x, rawHand[i].y - prev[i].y);
    // Heavily damp sudden single-frame fingertip swaps while the wrist barely moved
    const alpha = (i > 0 && jump > FINGER_JUMP_GUARD && wristShift < 0.05) ? 0.12 : LANDMARK_SMOOTH;
    prev[i].x = lerp(prev[i].x, rawHand[i].x, alpha);
    prev[i].y = lerp(prev[i].y, rawHand[i].y, alpha);
    prev[i].z = lerp(prev[i].z, rawHand[i].z || 0, alpha);
  }
  return prev;
}

// Detect tabletop / dominant horizontal edge across lower ~55% of the live webcam frame
function detectTableSurface(sx, sy, sw, sh) {
  if (!DETECT_SURFACE || !surfCtx) return;
  surfCtx.save();
  surfCtx.translate(SURF_BUF_W, 0);
  surfCtx.scale(-1, 1);
  surfCtx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, SURF_BUF_W, SURF_BUF_H);
  surfCtx.restore();

  const img = surfCtx.getImageData(0, 0, SURF_BUF_W, SURF_BUF_H).data;
  const luma = (x, y) => {
    const idx = (y * SURF_BUF_W + x) * 4;
    return 0.299 * img[idx] + 0.587 * img[idx + 1] + 0.114 * img[idx + 2];
  };

  const yStart = Math.floor(SURF_BUF_H * 0.44);
  const yEnd = Math.floor(SURF_BUF_H * 0.94);
  const midX = Math.floor(SURF_BUF_W * 0.5);

  let bestL = yEnd - 2, scoreL = 0;
  let bestR = yEnd - 2, scoreR = 0;

  for (let y = yStart; y < yEnd; y++) {
    let sumL = 0;
    let sumR = 0;
    for (let x = 2; x < midX; x++) sumL += Math.abs(luma(x, y + 1) - luma(x, y - 1));
    for (let x = midX; x < SURF_BUF_W - 2; x++) sumR += Math.abs(luma(x, y + 1) - luma(x, y - 1));
    const avgL = sumL / Math.max(1, midX - 2);
    const avgR = sumR / Math.max(1, SURF_BUF_W - 2 - midX);
    const weight = 0.8 + 0.35 * ((y - yStart) / Math.max(1, yEnd - yStart));
    if (avgL * weight > scoreL) { scoreL = avgL * weight; bestL = y; }
    if (avgR * weight > scoreR) { scoreR = avgR * weight; bestR = y; }
  }

  const conf = Math.min(1, ((scoreL + scoreR) * 0.5) / (SURFACE_MIN_EDGE * 1.4));
  surfaceConfidence = lerp(surfaceConfidence, conf, 0.15);

  if (scoreL > SURFACE_MIN_EDGE || scoreR > SURFACE_MIN_EDGE) {
    const avgBest = (bestL + bestR) * 0.5;
    targetYLeft = (constrain(bestL, avgBest - 7, avgBest + 7) / SURF_BUF_H) * height;
    targetYRight = (constrain(bestR, avgBest - 7, avgBest + 7) / SURF_BUF_H) * height;
  } else {
    targetYLeft = height * DEFAULT_SURFACE_FRAC;
    targetYRight = height * DEFAULT_SURFACE_FRAC;
  }
}

function spawnRipple(x, y, colHex) {
  ripples.push({ x, y, r: 6, alpha: 210, col: colHex });
  if (ripples.length > MAX_RIPPLES) ripples.shift();
}

function drawGlowingString(a, b, sag, strCol, glowCol) {
  const midX = (a.x + b.x) * 0.5;
  const midY = (a.y + b.y) * 0.5 + sag;
  noFill();
  stroke(red(glowCol), green(glowCol), blue(glowCol), STRING_GLOW_ALPHA * 0.28);
  strokeWeight(4.5);
  beginShape();
  vertex(a.x, a.y);
  quadraticVertex(midX, midY, b.x, b.y);
  endShape();

  stroke(red(strCol), green(strCol), blue(strCol), STRING_GLOW_ALPHA * 0.92);
  strokeWeight(1.25);
  beginShape();
  vertex(a.x, a.y);
  quadraticVertex(midX, midY, b.x, b.y);
  endShape();
}

function drawGlowBone(a, b, weight, bodyCol, glowCol) {
  stroke(red(glowCol), green(glowCol), blue(glowCol), BODY_GLOW_ALPHA * 0.28);
  strokeWeight(weight * 3.1);
  line(a.x, a.y, b.x, b.y);
  stroke(red(bodyCol), green(bodyCol), blue(bodyCol), BODY_GLOW_ALPHA);
  strokeWeight(weight);
  line(a.x, a.y, b.x, b.y);
}

function drawGlowJoint(p, sz, bodyCol, glowCol) {
  noStroke();
  fill(red(glowCol), green(glowCol), blue(glowCol), BODY_GLOW_ALPHA * 0.3);
  circle(p.x, p.y, sz * 2.5);
  fill(red(bodyCol), green(bodyCol), blue(bodyCol), BODY_GLOW_ALPHA);
  circle(p.x, p.y, sz);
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
  surfCanvas = document.createElement('canvas');
  surfCanvas.width = SURF_BUF_W;
  surfCanvas.height = SURF_BUF_H;
  surfCtx = surfCanvas.getContext('2d', { willReadFrequently: true });

  surfaceYLeft = height * DEFAULT_SURFACE_FRAC;
  surfaceYRight = height * DEFAULT_SURFACE_FRAC;
  targetYLeft = surfaceYLeft;
  targetYRight = surfaceYRight;
  const sc = (Math.min(width, height) / 620) * PUPPET_SCALE;
  puppet = createPuppet(width * 0.5, height * 0.42, sc);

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
  surfaceYLeft = height * DEFAULT_SURFACE_FRAC;
  surfaceYRight = height * DEFAULT_SURFACE_FRAC;
  targetYLeft = surfaceYLeft;
  targetYRight = surfaceYRight;
}

function mousePressed(ev) {
  if (ev && ev.target && ev.target.tagName !== 'CANVAS') return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}

function draw() {
  const nowMs = millis();
  const dt = constrain((nowMs - lastMillis) * 0.001, 0.001, 0.035);
  lastMillis = nowMs;
  const t = nowMs * 0.001;

  const pal = PALETTES[PALETTE_INDEX];
  const bgHex = INVERT_BG ? pal[1] : pal[0];
  const bodyCol = color(INVERT_BG ? pal[0] : pal[1]);
  const glowCol = color(pal[2]);
  const accentCol = color(pal[3]);
  const shadowCol = color(pal[4]);

  document.body.style.background = bgHex;
  background(bgHex);

  const videoReady = isLive && videoEl && videoEl.readyState >= 2;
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

    if (videoEl.currentTime !== lastVideoTime) {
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
      if (frameCount % SURFACE_CHECK_INTERVAL === 0) {
        detectTableSurface(sx, sy, sw, sh);
      }
    }

    push();
    translate(width, 0);
    scale(-1, 1);
    tint(255, VIDEO_OPACITY);
    drawingContext.drawImage(videoEl, sx, sy, sw, sh, 0, 0, width, height);
    noTint();
    pop();
  } else {
    videoCrop.x0 = 0; videoCrop.y0 = 0; videoCrop.w = 1; videoCrop.h = 1;
    targetYLeft = height * DEFAULT_SURFACE_FRAC;
    targetYRight = height * DEFAULT_SURFACE_FRAC;
    surfaceConfidence = 0.65;
  }

  surfaceYLeft = lerp(surfaceYLeft, targetYLeft, SURFACE_SMOOTH);
  surfaceYRight = lerp(surfaceYRight, targetYRight, SURFACE_SMOOTH);

  if (SHOW_GRID) {
    stroke(120, 45);
    strokeWeight(1);
    for (let x = 0; x <= width; x += width / 8) line(x, 0, x, height);
    for (let y = 0; y <= height; y += height / 8) line(0, y, width, y);
  }

  const sc = (Math.min(width, height) / 620) * PUPPET_SCALE;
  const headLen = 28 * sc;
  const torsoLen = 68 * sc;
  const shoulderHalf = 26 * sc;
  const shoulderSpan = shoulderHalf * 2;
  const hipHalf = 15 * sc;
  const hipSpan = hipHalf * 2;
  const upperArm = 36 * sc;
  const foreArm = 36 * sc;
  const thighLen = 44 * sc;
  const shinLen = 44 * sc;

  // Strictly track the RIGHT hand only (never switch to the left hand)
  const usingLive = isLive && handLandmarker && cachedHands.length > 0;
  let rawRightHand = null;
  if (usingLive) {
    const targetLower = TARGET_HAND_LABEL.toLowerCase();
    const rIdx = cachedHandedness.findIndex((lbl) => lbl.toLowerCase() === targetLower);
    if (rIdx >= 0) rawRightHand = cachedHands[rIdx];
  } else if (!isLive) {
    rawRightHand = generateSyntheticHand(1, t);
  }
  const rightHand = smoothLandmarks(0, rawRightHand);

  // 4 strings mapped via FINGER_MAP ({ RF, LF, RH, LH } -> 'T'|'I'|'M'|'R'|'P').
  // Physics anchors hang vertically from a virtual crossbar centered under all 4 fingertips
  // so the puppet stands straight & untangled at rest, while glowing strings visually
  // connect directly from each real fingertip to its limb.
  puppet.strings = [];
  if (rightHand) {
    const tipRF = lmToCanvas(rightHand[FINGER_TO_LANDMARK[FINGER_MAP.RF]]);
    const tipLF = lmToCanvas(rightHand[FINGER_TO_LANDMARK[FINGER_MAP.LF]]);
    const tipRH = lmToCanvas(rightHand[FINGER_TO_LANDMARK[FINGER_MAP.RH]]);
    const tipLH = lmToCanvas(rightHand[FINGER_TO_LANDMARK[FINGER_MAP.LH]]);
    const barX = (tipRF.x + tipLF.x + tipRH.x + tipLH.x) * 0.25;

    puppet.strings = [
      { label: FINGER_MAP.RF, from: tipRF, physFrom: { x: barX - hipHalf * 1.1, y: tipRF.y }, to: puppet.lFoot, maxLen: FOOT_STRING_LEN, col: accentCol, sag: 0 },
      { label: FINGER_MAP.LF, from: tipLF, physFrom: { x: barX + hipHalf * 1.1, y: tipLF.y }, to: puppet.rFoot, maxLen: FOOT_STRING_LEN, col: accentCol, sag: 0 },
      { label: FINGER_MAP.RH, from: tipRH, physFrom: { x: barX - shoulderHalf * 1.5, y: tipRH.y }, to: puppet.lHand, maxLen: HAND_STRING_LEN, col: glowCol, sag: 0 },
      { label: FINGER_MAP.LH, from: tipLH, physFrom: { x: barX + shoulderHalf * 1.5, y: tipLH.y }, to: puppet.rHand, maxLen: HAND_STRING_LEN, col: glowCol, sag: 0 },
    ];
  }

  // === 1. Verlet Gravity Integration ===
  const joints = allJoints(puppet);
  const gStep = GRAVITY * dt * dt;
  for (const j of joints) {
    const vx = constrain((j.x - j.ox) * (j.grounded ? FLOOR_FRICTION : VERLET_DAMPING), -MAX_JOINT_SPEED, MAX_JOINT_SPEED);
    const vy = constrain((j.y - j.oy) * VERLET_DAMPING, -MAX_JOINT_SPEED, MAX_JOINT_SPEED);
    let gMult = 1.0;
    if (j === puppet.lFoot || j === puppet.rFoot) gMult = FOOT_GRAVITY_MULT;
    else if (j === puppet.head) gMult = HEAD_GRAVITY_MULT;
    else if (j === puppet.neck) gMult = NECK_GRAVITY_MULT;
    j.ox = j.x;
    j.oy = j.y;
    j.x += vx;
    j.y += vy + gStep * gMult;
  }

  // === 2. Constraint Relaxation (Bones + Hanging Strings + Tabletop Surface) ===
  const prevLFootG = puppet.lFoot.grounded;
  const prevRFootG = puppet.rFoot.grounded;

  for (let iter = 0; iter < CONSTRAINT_ITERS; iter++) {
    // Unilateral hanging strings (pull from vertical crossbar anchor centered under hand)
    for (const s of puppet.strings) {
      s.sag = solveString(s.physFrom || s.from, s.to, s.maxLen, STRING_STIFFNESS);
    }

    // Rigid skeletal bone constraints
    solveBone(puppet.head, puppet.neck, headLen, 1.0);
    solveBone(puppet.neck, puppet.pelvis, torsoLen, 1.0);
    // Keep head & torso reliably upright so puppet hangs vertically at rest
    puppet.head.x = lerp(puppet.head.x, puppet.neck.x, HEAD_UPRIGHT_PULL);
    puppet.head.y = lerp(puppet.head.y, puppet.neck.y - headLen, HEAD_UPRIGHT_PULL);
    puppet.pelvis.x = lerp(puppet.pelvis.x, puppet.neck.x, TORSO_UPRIGHT_PULL);
    puppet.lFoot.x = lerp(puppet.lFoot.x, puppet.lHip.x, TORSO_UPRIGHT_PULL * 0.5);
    puppet.rFoot.x = lerp(puppet.rFoot.x, puppet.rHip.x, TORSO_UPRIGHT_PULL * 0.5);

    // Shoulders locked rigidly across neck
    solveBone(puppet.lShoulder, puppet.neck, shoulderHalf, 1.0);
    solveBone(puppet.rShoulder, puppet.neck, shoulderHalf, 1.0);
    solveBone(puppet.lShoulder, puppet.rShoulder, shoulderSpan, 1.0);
    // Cross-braces prevent torso from collapsing inside-out
    solveBone(puppet.lShoulder, puppet.pelvis, Math.hypot(shoulderHalf, torsoLen), 0.72);
    solveBone(puppet.rShoulder, puppet.pelvis, Math.hypot(shoulderHalf, torsoLen), 0.72);

    // Hips locked rigidly across pelvis
    solveBone(puppet.lHip, puppet.pelvis, hipHalf, 1.0);
    solveBone(puppet.rHip, puppet.pelvis, hipHalf, 1.0);
    solveBone(puppet.lHip, puppet.rHip, hipSpan, 1.0);
    solveBone(puppet.lHip, puppet.neck, Math.hypot(hipHalf, torsoLen), 0.65);
    solveBone(puppet.rHip, puppet.neck, Math.hypot(hipHalf, torsoLen), 0.65);

    // Arms
    solveBone(puppet.lShoulder, puppet.lElbow, upperArm, 1.0);
    solveBone(puppet.lElbow, puppet.lHand, foreArm, 1.0);
    solveBone(puppet.rShoulder, puppet.rElbow, upperArm, 1.0);
    solveBone(puppet.rElbow, puppet.rHand, foreArm, 1.0);

    // Legs
    solveBone(puppet.lHip, puppet.lKnee, thighLen, 1.0);
    solveBone(puppet.lKnee, puppet.lFoot, shinLen, 1.0);
    solveBone(puppet.rHip, puppet.rKnee, thighLen, 1.0);
    solveBone(puppet.rKnee, puppet.rFoot, shinLen, 1.0);

    // Tabletop surface collision & soft frame bounds
    for (const j of joints) {
      const floorY = surfaceYAt(j.x);
      if (j.y > floorY) {
        j.y = floorY;
        j.grounded = true;
      } else if (iter === CONSTRAINT_ITERS - 1) {
        j.grounded = j.y >= floorY - 2.0;
      }
      j.x = constrain(j.x, 12, width - 12);
      j.y = Math.max(12, j.y);
    }
  }

  // Emit glowing footstep ripples when feet land on the tabletop
  if (puppet.lFoot.grounded && !prevLFootG && puppet.lFoot.y - puppet.lFoot.oy > 1.2) {
    spawnRipple(puppet.lFoot.x, surfaceYAt(puppet.lFoot.x), pal[2]);
  }
  if (puppet.rFoot.grounded && !prevRFootG && puppet.rFoot.y - puppet.rFoot.oy > 1.2) {
    spawnRipple(puppet.rFoot.x, surfaceYAt(puppet.rFoot.x), pal[3]);
  }

  // === Render Detected Tabletop Surface & Perspective Grid ===
  const useAdd = !INVERT_BG && PALETTE_INDEX !== 6;
  blendMode(useAdd ? ADD : BLEND);

  if (SHOW_SURFACE_GUIDE) {
    const sAlpha = 70 + surfaceConfidence * 130;
    stroke(red(glowCol), green(glowCol), blue(glowCol), sAlpha * 0.25);
    strokeWeight(8);
    line(0, surfaceYLeft, width, surfaceYRight);

    stroke(red(glowCol), green(glowCol), blue(glowCol), sAlpha * 0.85);
    strokeWeight(1.5);
    line(0, surfaceYLeft, width, surfaceYRight);

    stroke(red(glowCol), green(glowCol), blue(glowCol), sAlpha * 0.22);
    strokeWeight(1);
    for (let i = 1; i < 8; i++) {
      const f = i / 8;
      const sx = width * f;
      const sy = lerp(surfaceYLeft, surfaceYRight, f);
      line(sx, sy, width * 0.5 + (sx - width * 0.5) * 1.45, height);
    }
  }

  // Contact shadow ellipse under the dancing marionette
  const floorAtCenter = surfaceYAt(puppet.pelvis.x);
  const footAvgY = Math.max(puppet.lFoot.y, puppet.rFoot.y);
  const heightAboveFloor = Math.max(0, floorAtCenter - footAvgY);
  const shScale = constrain(1 - heightAboveFloor / 180, 0.28, 1.0);
  noStroke();
  fill(red(shadowCol), green(shadowCol), blue(shadowCol), 125 * shScale);
  ellipse(puppet.pelvis.x, floorAtCenter + 3, 78 * sc * shScale, 12 * sc * shScale);

  // Footstep landing ripples on surface
  noFill();
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i];
    rp.r += 95 * dt;
    rp.alpha -= 280 * dt;
    if (rp.alpha <= 0) { ripples.splice(i, 1); continue; }
    const rc = color(rp.col);
    stroke(red(rc), green(rc), blue(rc), rp.alpha);
    strokeWeight(1.5);
    ellipse(rp.x, rp.y + 2, rp.r * 2.1, rp.r * 0.42);
  }

  // === Render Glowing Marionette Strings (true slack sag) ===
  for (const s of puppet.strings) {
    drawGlowingString(s.from, s.to, s.sag, bodyCol, s.col);
    drawGlowJoint(s.from, 5.5, bodyCol, s.col);
    if (SHOW_FINGER_LABELS && s.label) {
      noStroke();
      fill(red(bodyCol), green(bodyCol), blue(bodyCol), 220);
      textSize(11);
      textAlign(CENTER, BOTTOM);
      text(s.label, s.from.x, s.from.y - 8);
    }
    if (SHOW_STRING_DEBUG && s.label) {
      const pFrom = s.physFrom || s.from;
      const actualLen = Math.hypot(s.to.x - pFrom.x, s.to.y - pFrom.y);
      const midX = (s.from.x + s.to.x) * 0.5;
      const midY = (s.from.y + s.to.y) * 0.5;
      noStroke();
      fill(red(bodyCol), green(bodyCol), blue(bodyCol), 230);
      textSize(11);
      const isLeft = s.to === puppet.lFoot || s.to === puppet.lHand;
      textAlign(isLeft ? RIGHT : LEFT, CENTER);
      const padX = isLeft ? -8 : 8;
      text(`${s.label} ${Math.round(actualLen)}/${Math.round(s.maxLen)}`, midX + padX, midY);
    }
  }

  // === Render Luminous Articulated Marionette Body ===
  stroke(red(glowCol), green(glowCol), blue(glowCol), BODY_GLOW_ALPHA * 0.3);
  strokeWeight(5);
  noFill();
  beginShape();
  vertex(puppet.lShoulder.x, puppet.lShoulder.y);
  vertex(puppet.rShoulder.x, puppet.rShoulder.y);
  vertex(puppet.rHip.x, puppet.rHip.y);
  vertex(puppet.lHip.x, puppet.lHip.y);
  endShape(CLOSE);

  stroke(red(bodyCol), green(bodyCol), blue(bodyCol), BODY_GLOW_ALPHA * 0.9);
  strokeWeight(1.4);
  beginShape();
  vertex(puppet.lShoulder.x, puppet.lShoulder.y);
  vertex(puppet.rShoulder.x, puppet.rShoulder.y);
  vertex(puppet.rHip.x, puppet.rHip.y);
  vertex(puppet.lHip.x, puppet.lHip.y);
  endShape(CLOSE);

  const bw = 3.2 * sc;
  drawGlowBone(puppet.pelvis, puppet.neck, bw, bodyCol, glowCol);
  drawGlowBone(puppet.lShoulder, puppet.rShoulder, bw * 0.85, bodyCol, glowCol);
  drawGlowBone(puppet.lHip, puppet.rHip, bw * 0.8, bodyCol, glowCol);
  drawGlowBone(puppet.lShoulder, puppet.lElbow, bw * 0.78, bodyCol, glowCol);
  drawGlowBone(puppet.lElbow, puppet.lHand, bw * 0.68, bodyCol, accentCol);
  drawGlowBone(puppet.rShoulder, puppet.rElbow, bw * 0.78, bodyCol, glowCol);
  drawGlowBone(puppet.rElbow, puppet.rHand, bw * 0.68, bodyCol, accentCol);
  drawGlowBone(puppet.lHip, puppet.lKnee, bw * 0.85, bodyCol, glowCol);
  drawGlowBone(puppet.lKnee, puppet.lFoot, bw * 0.75, bodyCol, accentCol);
  drawGlowBone(puppet.rHip, puppet.rKnee, bw * 0.85, bodyCol, glowCol);
  drawGlowBone(puppet.rKnee, puppet.rFoot, bw * 0.75, bodyCol, accentCol);

  // Glowing head orb & eyes aligned to neck→head angle
  const hr = HEAD_RADIUS * sc;
  const headAngle = Math.atan2(puppet.head.y - puppet.neck.y, puppet.head.x - puppet.neck.x) + HALF_PI;
  const cH = Math.cos(headAngle);
  const sH = Math.sin(headAngle);
  noStroke();
  fill(red(glowCol), green(glowCol), blue(glowCol), BODY_GLOW_ALPHA * 0.25);
  circle(puppet.head.x, puppet.head.y, hr * 3.1);
  stroke(red(bodyCol), green(bodyCol), blue(bodyCol), BODY_GLOW_ALPHA);
  strokeWeight(1.8);
  fill(red(glowCol), green(glowCol), blue(glowCol), BODY_GLOW_ALPHA * 0.28);
  circle(puppet.head.x, puppet.head.y, hr * 2);

  noStroke();
  fill(red(bodyCol), green(bodyCol), blue(bodyCol), 235);
  const eyeOffX = hr * 0.34;
  const eyeOffY = -hr * 0.08;
  circle(puppet.head.x - cH * eyeOffX + sH * eyeOffY, puppet.head.y - sH * eyeOffX - cH * eyeOffY, 3.2 * sc);
  circle(puppet.head.x + cH * eyeOffX + sH * eyeOffY, puppet.head.y + sH * eyeOffX - cH * eyeOffY, 3.2 * sc);

  // Glowing joints
  const jsz = JOINT_SIZE * sc;
  [puppet.neck, puppet.pelvis, puppet.lShoulder, puppet.rShoulder, puppet.lElbow, puppet.rElbow, puppet.lHip, puppet.rHip, puppet.lKnee, puppet.rKnee]
    .forEach((j) => drawGlowJoint(j, jsz, bodyCol, glowCol));
  [puppet.lHand, puppet.rHand, puppet.lFoot, puppet.rFoot]
    .forEach((j) => drawGlowJoint(j, jsz * 1.15, bodyCol, accentCol));

  blendMode(BLEND);

  if (SAVE_FRAMES) {
    saveCanvas(`frame-${nf(frameCount, 4)}`, 'png');
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}
