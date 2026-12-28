/**
 * 1-13: Guilloché Banknote Cipher
 * Genuary 2027 - Day 11: A pattern with a hidden secret.
 * Version: 2026.12.28.14.45.00
 *
 * Victorian banknote guilloché security engraving in a macro, tightly cropped
 * frame. Dozens of ultra-fine parametric hypotrochoid and epitrochoid ribbons
 * glaze cotton-rag paper texture. An invisible geometric seal applies localized
 * radial frequency modulation whenever the curve crosses inside the mask,
 * hiding the secret proportion beneath the engine-turned shimmer.
 *
 * Zero Perlin/Simplex noise, zero Voronoi, zero L-systems.
 * Deterministic PRNG via mulberry32 seeded from SEED.
 */

// --- Core Template Parameters ---
const SEED = 11013; // default: 11013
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
const RIBBON_COUNT = 26; // default: 26
const CURVE_STEPS = 420; // default: 420
const BASE_R_MAJOR = 195; // default: 195
const BASE_R_MINOR = 65; // default: 65
const BASE_PEN_DIST = 112; // default: 112
const FM_FREQ = 24; // default: 24
const FM_AMP = 7.5; // default: 7.5
const PHASE_DRIFT_SPEED = 0.0042; // default: 0.0042
const STROKE_ALPHA = 54; // default: 54
const STROKE_WEIGHT = 0.72; // default: 0.72
const PAPER_FIBER_COUNT = 190; // default: 190
const PAPER_SPECK_COUNT = 1800; // default: 1800
const MOBILE_W = 480; // default: 480
const MOBILE_H = 800; // default: 800
const FRAME_RATE_CAPTURE = 30; // default: 30
const BORDER_TICK_COUNT = 32; // default: 32

// 7 Hex Color Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W
const PALETTES = [
  // 0: Mint Reserve (Kuler-inspired)
  { name: "Mint Reserve", bg: "#F2EFE6", inkA: "#1B4332", inkB: "#40916C", border: "#2D3A34" },
  // 1: Imperial Sterling (Kuler-inspired)
  { name: "Imperial Sterling", bg: "#F3EFE8", inkA: "#1D3557", inkB: "#457B9D", border: "#222938" },
  // 2: Sovereign Umber (Kuler-inspired)
  { name: "Sovereign Umber", bg: "#F5ECE0", inkA: "#4A2C2A", inkB: "#9A6B4A", border: "#2B1E1B" },
  // 3: Cobalt Treasury (Kuler-inspired)
  { name: "Cobalt Treasury", bg: "#EEF1F4", inkA: "#23395B", inkB: "#7E52A0", border: "#1B2432" },
  // 4: Gilded Seal (Kuler-inspired)
  { name: "Gilded Seal", bg: "#F4F0E3", inkA: "#3D405B", inkB: "#B08946", border: "#2B2D42" },
  // 5: Grayscale
  { name: "Grayscale", bg: "#EAEAEA", inkA: "#222222", inkB: "#686868", border: "#111111" },
  // 6: Pure Black & White
  { name: "Pure Black & White", bg: "#FFFFFF", inkA: "#000000", inkB: "#000000", border: "#000000" }
];

let paperBuf = null;
let mediaRecorder = null;
let recordedChunks = [];
let isRecording = false;
let ribbonConfigs = [];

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
      bg: pal.border,
      inkA: pal.bg,
      inkB: pal.inkB,
      border: pal.bg
    };
  }
  return pal;
}

function hexToRgbArray(hexStr) {
  const clean = hexStr.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

// Hidden geometric cipher mask (0..1 smooth mask)
function evalCipherMask(dx, dy, scaleRef) {
  const nx = dx / scaleRef;
  const ny = dy / scaleRef;

  // Secret motif: ornate diamond-framed hourglass / eye glyph
  const diamond = Math.abs(nx) * 1.15 + Math.abs(ny) * 0.95;
  const inOuter = Math.max(0, 1 - Math.abs(diamond - 0.62) / 0.14);

  // Inner rotated hourglass triangles
  const inHourglass = Math.abs(nx) < Math.abs(ny) * 0.72 + 0.05 && Math.abs(ny) < 0.42;
  const coreVal = inHourglass ? 0.92 : 0.0;

  return Math.max(inOuter, coreVal);
}

function buildPaperBuffer() {
  const rng = mulberry32(SEED + 77);
  const active = getActiveColors();
  const borderRgb = hexToRgbArray(active.border);

  paperBuf = createGraphics(width, height);
  paperBuf.pixelDensity(1);
  paperBuf.background(active.bg);

  // Cotton fibers
  paperBuf.strokeWeight(0.65);
  for (let i = 0; i < PAPER_FIBER_COUNT; i++) {
    const x = rng() * width;
    const y = rng() * height;
    const len = 6 + rng() * 18;
    const ang = rng() * TWO_PI;
    paperBuf.stroke(borderRgb[0], borderRgb[1], borderRgb[2], 14 + rng() * 18);
    paperBuf.line(x, y, x + cos(ang) * len, y + sin(ang) * len);
  }

  // Subtle rag speckles
  paperBuf.noStroke();
  for (let i = 0; i < PAPER_SPECK_COUNT; i++) {
    const x = rng() * width;
    const y = rng() * height;
    const sz = 0.6 + rng() * 1.2;
    paperBuf.fill(borderRgb[0], borderRgb[1], borderRgb[2], 8 + rng() * 14);
    paperBuf.rect(x, y, sz, sz);
  }
}

function initRibbons() {
  const rng = mulberry32(SEED);
  ribbonConfigs = [];
  for (let i = 0; i < RIBBON_COUNT; i++) {
    const frac = i / (RIBBON_COUNT - 1);
    const isEpi = i % 3 === 0;
    ribbonConfigs.push({
      frac: frac,
      isEpi: isEpi,
      lobeShift: (i - RIBBON_COUNT * 0.5) * 0.09,
      phaseBase: frac * PI * 0.8 + (rng() - 0.5) * 0.04,
      rOffset: (frac - 0.5) * 18,
      useSecondary: i % 2 === 1
    });
  }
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
      a.download = "sketch1-13-guilloche-cipher.webm";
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

  initRibbons();
  buildPaperBuffer();
  startVideoRecordingIfEnabled();

  window.addEventListener("mobileviewchange", () => {
    const next = getCanvasSize();
    resizeCanvas(next.w, next.h);
    buildPaperBuffer();
  });
}

function draw() {
  const active = getActiveColors();
  const rgbA = hexToRgbArray(active.inkA);
  const rgbB = hexToRgbArray(active.inkB);
  const borderRgb = hexToRgbArray(active.border);

  image(paperBuf, 0, 0);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const scaleFactor = Math.min(innerW, innerH) / 560;
  const drift = frameCount * PHASE_DRIFT_SPEED;

  // Clip tightly to padded banknote window (macro claustrophobic crop)
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(PADDING, PADDING, innerW, innerH);
  drawingContext.clip();

  if (SHOW_GRID) {
    stroke(borderRgb[0], borderRgb[1], borderRgb[2], 45);
    strokeWeight(0.5);
    line(cx, PADDING, cx, height - PADDING);
    line(PADDING, cy, width - PADDING, cy);
    noFill();
    ellipse(cx, cy, innerW * 0.65, innerW * 0.65);
  }

  noFill();
  strokeWeight(STROKE_WEIGHT);

  for (let i = 0; i < ribbonConfigs.length; i++) {
    const rc = ribbonConfigs[i];
    const colRgb = rc.useSecondary ? rgbB : rgbA;
    stroke(colRgb[0], colRgb[1], colRgb[2], STROKE_ALPHA);

    const R = (BASE_R_MAJOR + rc.rOffset) * scaleFactor * 1.15;
    const r = (BASE_R_MINOR + rc.frac * 14) * scaleFactor * 1.15;
    const d = (BASE_PEN_DIST + rc.frac * 32) * scaleFactor * 1.15;
    const phase = rc.phaseBase + drift * (rc.useSecondary ? -1.0 : 1.0);
    const ratio = rc.isEpi ? (R + r) / r : (R - r) / r;

    beginShape();
    for (let s = 0; s <= CURVE_STEPS; s++) {
      const t = (TWO_PI * s) / CURVE_STEPS;
      let px = 0;
      let py = 0;
      if (rc.isEpi) {
        px = (R + r) * cos(t) - d * cos(ratio * t + phase);
        py = (R + r) * sin(t) - d * sin(ratio * t + phase);
      } else {
        px = (R - r) * cos(t) + d * cos(ratio * t + phase);
        py = (R - r) * sin(t) - d * sin(ratio * t + phase);
      }

      // Localized frequency modulation inside the hidden cipher mask
      const maskVal = evalCipherMask(px, py, Math.min(innerW, innerH) * 0.42);
      if (maskVal > 0.01) {
        const ang = Math.atan2(py, px);
        const ripple = Math.sin(t * FM_FREQ + drift * 6.0 + rc.frac * PI) * FM_AMP * scaleFactor * maskVal;
        px += cos(ang) * ripple;
        py += sin(ang) * ripple;
      }

      vertex(cx + px, cy + py);
    }
    endShape();
  }

  drawingContext.restore();

  // Crisp double-rule security border with fine engraving ticks
  noFill();
  stroke(borderRgb[0], borderRgb[1], borderRgb[2], 190);
  strokeWeight(1.4);
  rect(PADDING, PADDING, innerW, innerH);
  strokeWeight(0.6);
  rect(PADDING + 4, PADDING + 4, innerW - 8, innerH - 8);

  strokeWeight(0.75);
  for (let i = 0; i <= BORDER_TICK_COUNT; i++) {
    const tx = PADDING + (innerW * i) / BORDER_TICK_COUNT;
    line(tx, PADDING - 4, tx, PADDING);
    line(tx, height - PADDING, tx, height - PADDING + 4);
  }

  noStroke();
  fill(borderRgb[0], borderRgb[1], borderRgb[2], 150);
  textFont("monospace");
  textSize(9);
  textAlign(RIGHT, TOP);
  text("SERIES XIII  •  " + active.name.toUpperCase(), width - PADDING, height - PADDING + 12);

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-13-" + nf(frameCount, 4), "png");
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
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  buildPaperBuffer();
}

function windowResized() {
  const next = getCanvasSize();
  resizeCanvas(next.w, next.h);
  buildPaperBuffer();
}
