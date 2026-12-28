/**
 * 1-12: Risograph Ghost Plate
 * Genuary 2027 - Day 11: A pattern with a hidden secret.
 * Version: 2026.12.28.14.45.00
 *
 * Constructivist poster geometry inside a structured triptych registration
 * proof sheet. Three angled stochastic halftone dot-screen plates are rendered
 * into offscreen createGraphics() buffers in fluorescent coral, teal, and deep
 * charcoal. A hidden diagonal form is split across the plates so it cancels
 * into noise when misregistered. Drag horizontally to align the ghost plate
 * across the registration crosshairs and snap the secret into focus.
 *
 * Zero Perlin/Simplex noise, zero Voronoi, zero L-systems.
 * Deterministic PRNG via mulberry32 seeded from SEED.
 */

// --- Core Template Parameters ---
const SEED = 11012; // default: 11012
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const RECORD_VIDEO = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
let PALETTE_INDEX = 0; // default: 0
const SHOW_GRID = false; // default: false

// --- Sketch-Specific Parameters ---
const HALFTONE_SPACING = 7.5; // default: 7.5
const PLATE_ANGLE_A = 0.2618; // 15 deg, default: 0.2618
const PLATE_ANGLE_B = 1.3090; // 75 deg, default: 1.3090
const PLATE_ANGLE_C = 0.7854; // 45 deg, default: 0.7854
const MAX_MISREG_X = 72; // default: 72
const AMBIENT_DRIFT_SPEED = 0.018; // default: 0.018
const AMBIENT_DRIFT_AMP = 56; // default: 56
const DOT_MIN_RADIUS = 1.1; // default: 1.1
const DOT_MAX_RADIUS = 4.1; // default: 4.1
const JITTER_AMOUNT = 0.9; // default: 0.9
const CROSSHAIR_SIZE = 14; // default: 14
const PANEL_GAP = 10; // default: 10
const MOBILE_W = 480; // default: 480
const MOBILE_H = 800; // default: 800
const SNAP_THRESHOLD = 4.5; // default: 4.5
const FRAME_RATE_CAPTURE = 30; // default: 30
const PAPER_GRAIN_COUNT = 1600; // default: 1600

// 7 Hex Color Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W
const PALETTES = [
  // 0: Riso Coral & Teal (Kuler-inspired)
  { name: "Riso Coral & Teal", bg: "#F5F1E8", plateA: "#FF4E5B", plateB: "#008B8B", plateC: "#26282B" },
  // 1: Constructivist Ochre (Kuler-inspired)
  { name: "Constructivist Ochre", bg: "#F2E9D6", plateA: "#D93829", plateB: "#2D5F7E", plateC: "#231F1C" },
  // 2: Fluorescent Pop (Kuler-inspired)
  { name: "Fluorescent Pop", bg: "#FAF8F2", plateA: "#FF5E7E", plateB: "#00A896", plateC: "#1D2432" },
  // 3: Studio Proof (Kuler-inspired)
  { name: "Studio Proof", bg: "#F0EDE4", plateA: "#E06D3B", plateB: "#3A5BA0", plateC: "#202124" },
  // 4: Botanical Zine (Kuler-inspired)
  { name: "Botanical Zine", bg: "#EFF1E6", plateA: "#C84B5B", plateB: "#2E6F5E", plateC: "#1F2621" },
  // 5: Grayscale
  { name: "Grayscale", bg: "#EFEFEF", plateA: "#999999", plateB: "#555555", plateC: "#1A1A1A" },
  // 6: Pure Black & White
  { name: "Pure Black & White", bg: "#FFFFFF", plateA: "#000000", plateB: "#000000", plateC: "#000000" }
];

let plateABuf = null;
let plateBBuf = null;
let plateCBuf = null;
let bgGrainBuf = null;
let userOffsetX = 0;
let isDragging = false;
let dragStartX = 0;
let dragStartOffset = 0;
let mediaRecorder = null;
let recordedChunks = [];
let isRecording = false;

function mulberry32(a) {
  let state = a >>> 0;
  return function () {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getCanvasSize() {
  const isMobile = localStorage.getItem("cc_mobile_view") === "true";
  if (isMobile) return { w: MOBILE_W, h: MOBILE_H };
  return {
    w: Math.max(260, Math.min(windowWidth, MAX_WIDTH)),
    h: Math.max(260, Math.min(windowHeight, MAX_HEIGHT))
  };
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX];
  if (INVERT_BG) {
    return {
      bg: "#161618",
      plateA: pal.plateA,
      plateB: pal.plateB,
      plateC: pal.bg
    };
  }
  return pal;
}

function hexToRgbArray(hexStr) {
  const clean = hexStr.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

// Hidden diagonal Constructivist emblem split across plates A, B, C
function evalSecretDensity(nx, ny, plateId) {
  // Normalized coordinates inside inner print box [0..1]
  // Rotate -35 degrees to align with diagonal secret glyph
  const cx = nx - 0.5;
  const cy = ny - 0.5;
  const ca = Math.cos(-0.62);
  const sa = Math.sin(-0.62);
  const rx = cx * ca - cy * sa;
  const ry = cx * sa + cy * ca;

  // Background Constructivist triptych noise rhythm
  const panelIdx = Math.floor(nx * 3);
  const bgStripe = Math.sin((ny * 10 + panelIdx * 1.4) * PI) * 0.5 + 0.5;

  // Secret shape: stylized bold diagonal eye / chevron key
  const inBar1 = Math.abs(rx) < 0.095 && Math.abs(ry) < 0.34;
  const inBar2 = Math.abs(ry + 0.14) < 0.075 && rx > -0.22 && rx < 0.22;
  const inDiamond = Math.abs(rx) + Math.abs(ry - 0.18) < 0.16;
  const inCut = Math.abs(rx) + Math.abs(ry - 0.18) < 0.075;
  const inRing = Math.hypot(rx, ry + 0.14) > 0.20 && Math.hypot(rx, ry + 0.14) < 0.27;
  const secretHit = (inBar1 || inBar2 || (inDiamond && !inCut) || inRing);

  if (plateId === 0) {
    // Coral plate carries upper chevron & left bar halves
    if (secretHit && (ry < 0.08 || rx < 0.02)) return 0.92;
    return 0.18 + bgStripe * 0.28;
  }
  if (plateId === 1) {
    // Teal plate carries lower diamond & right bar halves
    if (secretHit && (ry > -0.06 || rx > -0.02)) return 0.92;
    return 0.16 + (1 - bgStripe) * 0.26;
  }
  // Charcoal key plate carries crisp frame ticks + central cutout contrast
  if (inCut) return 0.95;
  const isCornerBracket = (Math.abs(cx) > 0.38 && Math.abs(cy) > 0.36);
  if (isCornerBracket) return 0.62;
  return secretHit ? 0.12 : 0.28 + (panelIdx === 1 ? 0.1 : 0.0);
}

function buildHalftonePlate(angle, hexStr, plateId, seedOffset) {
  const rng = mulberry32(SEED + seedOffset);
  const g = createGraphics(width, height);
  g.pixelDensity(1);
  g.clear();

  const rgb = hexToRgbArray(hexStr);
  const innerX = PADDING;
  const innerY = PADDING;
  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const cx = innerX + innerW * 0.5;
  const cy = innerY + innerH * 0.5;
  const diag = Math.hypot(innerW, innerH) * 0.65;

  g.noStroke();
  g.fill(rgb[0], rgb[1], rgb[2], INVERT_BG ? 200 : 215);

  const ca = Math.cos(angle);
  const sa = Math.sin(angle);

  for (let u = -diag; u <= diag; u += HALFTONE_SPACING) {
    for (let v = -diag; v <= diag; v += HALFTONE_SPACING) {
      const px = cx + u * ca - v * sa + (rng() - 0.5) * JITTER_AMOUNT;
      const py = cy + u * sa + v * ca + (rng() - 0.5) * JITTER_AMOUNT;

      if (px < innerX || px > innerX + innerW || py < innerY || py > innerY + innerH) continue;

      // Respect triptych panel gaps
      const relX = (px - innerX) / innerW;
      const panelEdge1 = Math.abs(relX - 1 / 3) * innerW;
      const panelEdge2 = Math.abs(relX - 2 / 3) * innerW;
      if (panelEdge1 < PANEL_GAP * 0.5 || panelEdge2 < PANEL_GAP * 0.5) continue;

      const relY = (py - innerY) / innerH;
      const density = evalSecretDensity(relX, relY, plateId);
      const rad = DOT_MIN_RADIUS + density * (DOT_MAX_RADIUS - DOT_MIN_RADIUS);

      // Slight ink wobble polygon dot for riso character
      if (rng() > 0.04) {
        g.ellipse(px, py, rad * 2, rad * 2);
      }
    }
  }
  return g;
}

function buildPaperGrain() {
  const rng = mulberry32(SEED + 505);
  const active = getActiveColors();
  bgGrainBuf = createGraphics(width, height);
  bgGrainBuf.pixelDensity(1);
  bgGrainBuf.background(active.bg);
  bgGrainBuf.noStroke();

  for (let i = 0; i < PAPER_GRAIN_COUNT; i++) {
    const x = rng() * width;
    const y = rng() * height;
    const s = 0.8 + rng() * 1.4;
    if (INVERT_BG) {
      bgGrainBuf.fill(255, 255, 255, 10 + rng() * 12);
    } else {
      bgGrainBuf.fill(40, 35, 30, 8 + rng() * 12);
    }
    bgGrainBuf.rect(x, y, s, s);
  }
}

function rebuildPlates() {
  const active = getActiveColors();
  buildPaperGrain();
  plateABuf = buildHalftonePlate(PLATE_ANGLE_A, active.plateA, 0, 101);
  plateBBuf = buildHalftonePlate(PLATE_ANGLE_B, active.plateB, 1, 202);
  plateCBuf = buildHalftonePlate(PLATE_ANGLE_C, active.plateC, 2, 303);
}

function startVideoRecordingIfEnabled() {
  if (!RECORD_VIDEO || isRecording) return;
  try {
    const canvasEl = document.querySelector("canvas");
    if (!canvasEl || typeof canvasEl.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      return;
    }
    const stream = canvasEl.captureStream(FRAME_RATE_CAPTURE);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    mediaRecorder = new MediaRecorder(stream, { mimeType: mime });
    recordedChunks = [];
    mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sketch1-12-risograph-ghost-plate.webm";
      a.click();
      URL.revokeObjectURL(url);
    };
    mediaRecorder.start();
    isRecording = true;
  } catch (err) {
    // Skip gracefully
  }
}

function setup() {
  const size = getCanvasSize();
  createCanvas(size.w, size.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);
  randomSeed(SEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  rebuildPlates();
  startVideoRecordingIfEnabled();

  window.addEventListener("mobileviewchange", () => {
    const next = getCanvasSize();
    resizeCanvas(next.w, next.h);
    rebuildPlates();
  });
}

function drawCrosshair(cx, cy, strokeHex, weightVal) {
  stroke(strokeHex);
  strokeWeight(weightVal);
  noFill();
  ellipse(cx, cy, CROSSHAIR_SIZE, CROSSHAIR_SIZE);
  line(cx - CROSSHAIR_SIZE * 0.9, cy, cx + CROSSHAIR_SIZE * 0.9, cy);
  line(cx, cy - CROSSHAIR_SIZE * 0.9, cx, cy + CROSSHAIR_SIZE * 0.9);
}

function draw() {
  const active = getActiveColors();
  image(bgGrainBuf, 0, 0);

  let offsetX = userOffsetX;
  if (!isDragging) {
    offsetX = userOffsetX + Math.sin(frameCount * AMBIENT_DRIFT_SPEED) * AMBIENT_DRIFT_AMP * 0.5;
  }
  const offsetY = Math.sin(frameCount * AMBIENT_DRIFT_SPEED * 0.5) * 3.5;

  const isSnapped = Math.abs(offsetX) < SNAP_THRESHOLD;

  // Composite plates with risograph ink interaction
  push();
  blendMode(INVERT_BG ? SCREEN : MULTIPLY);
  image(plateABuf, offsetX, offsetY);
  image(plateBBuf, -offsetX * 0.85, -offsetY * 0.6);
  image(plateCBuf, 0, 0);
  pop();

  // Registration crosshairs at proof sheet corners
  const cxLeft = PADDING * 0.52;
  const cxRight = width - PADDING * 0.52;
  const cyTop = PADDING * 0.52;
  const cyBot = height - PADDING * 0.52;
  const regColor = isSnapped ? active.plateA : active.plateC;

  drawCrosshair(cxLeft, cyTop, regColor, 1.0);
  drawCrosshair(cxRight, cyTop, regColor, 1.0);
  drawCrosshair(cxLeft, cyBot, regColor, 1.0);
  drawCrosshair(cxRight, cyBot, regColor, 1.0);

  // Moving ghost crosshair bar along bottom margin
  const trackY = height - PADDING * 0.5;
  stroke(active.plateC);
  strokeWeight(0.6);
  line(width * 0.35, trackY, width * 0.65, trackY);
  const markerX = width * 0.5 + (offsetX / MAX_MISREG_X) * (width * 0.14);
  noStroke();
  fill(active.plateA);
  ellipse(markerX, trackY, 7, 7);
  fill(active.plateB);
  ellipse(width * 0.5 - (offsetX / MAX_MISREG_X) * (width * 0.14), trackY, 6, 6);

  if (SHOW_GRID) {
    stroke(active.plateC);
    strokeWeight(0.4);
    const step = (width - PADDING * 2) / 3;
    line(PADDING + step, PADDING, PADDING + step, height - PADDING);
    line(PADDING + step * 2, PADDING, PADDING + step * 2, height - PADDING);
  }

  // Subtle registration label
  noStroke();
  fill(active.plateC);
  textFont("monospace");
  textSize(9);
  textAlign(LEFT, TOP);
  text(isSnapped ? "REG: LOCKED [DRAG X]" : "DRAG X TO REGISTER", PADDING, height - PADDING + 14);
  textAlign(RIGHT, TOP);
  text("ΔX " + nf(offsetX, 1, 1) + "px  •  " + active.name.toUpperCase(), width - PADDING, height - PADDING + 14);

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-12-" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      if (isRecording && mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.stop();
      }
      noLoop();
    }
  }
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  isDragging = true;
  dragStartX = mouseX;
  dragStartOffset = userOffsetX;
}

function mouseDragged() {
  if (!isDragging) return;
  const delta = mouseX - dragStartX;
  userOffsetX = Math.max(-MAX_MISREG_X, Math.min(MAX_MISREG_X, dragStartOffset + delta * 0.7));
}

function mouseReleased() {
  if (!isDragging) return;
  const moved = Math.abs(mouseX - dragStartX);
  isDragging = false;
  // Treat short click (not a drag) as palette cycle
  if (moved < 5) {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    rebuildPlates();
  }
}

function windowResized() {
  const next = getCanvasSize();
  resizeCanvas(next.w, next.h);
  rebuildPlates();
}
