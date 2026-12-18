/**
 * 1-7. Boid-Flock Typographic Drift
 * Hundreds of crisp micro-glyphs steer toward target masks spelling the current
 * time in words, pulsing with subtle per-second shimmer while remaining legible.
 * Version: 2026.12.17.19.52.00
 */

const SEED = 707; // default: 707
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
const SHOW_GRID = false; // default: false
const SHOW_SECONDS = true; // default: true
const USE_24H = false; // default: true

const BOID_COUNT = 1500; // default: 820
const FONT_FAMILY = "Arial Black"; // default: "sans-serif" (e.g. "monospace", "Georgia", "Helvetica")
const GLYPH_POOL = "0123456789.:+-/*"; // default: "0123456789.:+-/*"
const MASK_W = 260; // default: 260
const MASK_H = 140; // default: 140
const ATTRACT_GAIN = 0.14; // default: 0.14
const DAMPING = 0.74; // default: 0.74
const PULSE_ENABLE = true; // default: true
const PULSE_IMPULSE = 0.35; // default: 0.35 (gentle per-second nudge; 0 = none)
const PULSE_SCALE = 0.025; // default: 0.025 (subtle radial breath on second tick)
const SEC_BOID_RATIO = 0.22; // default: 0.22 (fraction of boids dedicated to seconds band)

// Palettes: 0: Bauhaus Warm, 1: Nordic Slate, 2: Terracotta Ink, 3: Deep Abyss, 4: Sage Brass, 5: Grayscale, 6: Pure B&W
const PALETTES = [
  ["#F4F1EA", "#1E1E24", "#D95D39", "#2B59C3", "#E6AF2E"], // Bauhaus Warm
  ["#141821", "#E5E9F0", "#88C0D0", "#5E81AC", "#EBCB8B"], // Nordic Slate
  ["#FBF7F0", "#2A1F1D", "#C84B31", "#346751", "#ECDBBA"], // Terracotta Ink
  ["#0B101B", "#DCE4F2", "#38BDF8", "#818CF8", "#F472B6"], // Deep Abyss
  ["#EFECE6", "#252A26", "#4A6B53", "#B5835A", "#8FA998"], // Sage Brass
  ["#F2F2F2", "#1A1A1A", "#555555", "#888888", "#CCCCCC"], // Grayscale
  ["#FFFFFF", "#000000", "#000000", "#000000", "#FFFFFF"]  // Pure B&W
];
let PALETTE_INDEX = 0; // default: 0

const ONES = [
  "ZERO", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE",
  "TEN", "ELEVEN", "TWELVE", "THIRTEEN", "FOURTEEN", "FIFTEEN", "SIXTEEN",
  "SEVENTEEN", "EIGHTEEN", "NINETEEN"
];
const TENS = ["", "", "TWENTY", "THIRTY", "FORTY", "FIFTY"];

let boids = [];
let hmTargets = [];
let secTargets = [];
let lastMinKey = "";
let lastSecKey = "";
let lastSec = -1;
let pulseAmt = 0;
let maskGfx;
let canvasW = 800;
let canvasH = 800;

function numToWords(n) {
  if (n < 20) return ONES[n];
  const t = floor(n / 10);
  const o = n % 10;
  return o === 0 ? TENS[t] : TENS[t] + "-" + ONES[o];
}

function fitTextSize(gfx, str, maxW, startSize) {
  let sz = startSize;
  gfx.textSize(sz);
  while (gfx.textWidth(str) > maxW && sz > 12) {
    sz -= 1;
    gfx.textSize(sz);
  }
  return sz;
}

function sampleMaskPts(yStartFrac, yEndFrac, seedOffset) {
  const pts = [];
  for (let y = 2; y < MASK_H - 2; y += 2) {
    for (let x = 2; x < MASK_W - 2; x += 2) {
      const idx = (y * MASK_W + x) * 4;
      if (maskGfx.pixels[idx] > 128) {
        pts.push({
          x: map(x, 0, MASK_W, PADDING, canvasW - PADDING),
          y: map(y, 0, MASK_H, yStartFrac, yEndFrac)
        });
      }
    }
  }
  randomSeed(SEED + seedOffset);
  for (let i = pts.length - 1; i > 0; i--) {
    const j = floor(random(i + 1));
    const tmp = pts[i];
    pts[i] = pts[j];
    pts[j] = tmp;
  }
  return pts;
}

function buildHMTargets(h, m) {
  const displayHr = USE_24H ? h : (h % 12 === 0 ? 12 : h % 12);
  const hWord = numToWords(displayHr);
  const mWord = m === 0 ? "O'CLOCK" : m < 10 ? "OH " + numToWords(m) : numToWords(m);

  maskGfx.background(0);
  maskGfx.fill(255);
  maskGfx.noStroke();
  maskGfx.textAlign(CENTER, CENTER);
  maskGfx.textFont(FONT_FAMILY);
  maskGfx.textStyle(BOLD);

  const maxLineW = MASK_W - 20;
  const hSz = fitTextSize(maskGfx, hWord, maxLineW, 34);
  maskGfx.textSize(hSz);
  maskGfx.text(hWord, MASK_W * 0.5, SHOW_SECONDS ? MASK_H * 0.25 : MASK_H * 0.34);

  const mSz = fitTextSize(maskGfx, mWord, maxLineW, 28);
  maskGfx.textSize(mSz);
  maskGfx.text(mWord, MASK_W * 0.5, SHOW_SECONDS ? MASK_H * 0.55 : MASK_H * 0.68);

  maskGfx.loadPixels();
  return sampleMaskPts(PADDING + 70, canvasH - PADDING - 70, h * 60 + m);
}

function buildSecTargets(s) {
  const sWord = ": " + nf(s, 2) + " SEC";
  maskGfx.background(0);
  maskGfx.fill(255);
  maskGfx.noStroke();
  maskGfx.textAlign(CENTER, CENTER);
  maskGfx.textFont(FONT_FAMILY);
  maskGfx.textStyle(BOLD);
  const sSz = fitTextSize(maskGfx, sWord, MASK_W - 20, 22);
  maskGfx.textSize(sSz);
  maskGfx.text(sWord, MASK_W * 0.5, MASK_H * 0.82);
  maskGfx.loadPixels();
  return sampleMaskPts(PADDING + 70, canvasH - PADDING - 70, s);
}

function initBoids() {
  randomSeed(SEED);
  boids = [];
  for (let i = 0; i < BOID_COUNT; i++) {
    boids.push({
      x: random(PADDING, canvasW - PADDING),
      y: random(PADDING, canvasH - PADDING),
      vx: random(-1, 1),
      vy: random(-1, 1),
      ch: GLYPH_POOL.charAt(floor(random(GLYPH_POOL.length))),
      size: random(7.5, 11)
    });
  }
}

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  const cnv = createCanvas(canvasW, canvasH);
  cnv.parent("canvas-host");
  frameRate(ANIMATION_SPEED);
  maskGfx = createGraphics(MASK_W, MASK_H);
  maskGfx.pixelDensity(1);
  initBoids();
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  const bgHex = INVERT_BG ? pal[1] : pal[0];
  const fgHex = INVERT_BG ? pal[0] : pal[1];
  const accentA = pal[2];
  const accentB = pal[3];

  background(bgHex);

  const now = new Date();
  const hr = now.getHours();
  const mn = now.getMinutes();
  const sc = now.getSeconds();
  const minKey = hr + ":" + mn;
  const secKey = minKey + ":" + sc;

  if (minKey !== lastMinKey) {
    lastMinKey = minKey;
    hmTargets = buildHMTargets(hr, mn);
  }
  if (SHOW_SECONDS && secKey !== lastSecKey) {
    lastSecKey = secKey;
    secTargets = buildSecTargets(sc);
  }

  // Gentle parameterized per-second pulse
  if (SHOW_SECONDS && PULSE_ENABLE && sc !== lastSec) {
    lastSec = sc;
    pulseAmt = 1.0;
    for (let i = 0; i < boids.length; i++) {
      boids[i].vx += random(-PULSE_IMPULSE, PULSE_IMPULSE);
      boids[i].vy += random(-PULSE_IMPULSE, PULSE_IMPULSE);
    }
  }
  pulseAmt *= 0.86;

  textAlign(CENTER, CENTER);
  textFont(FONT_FAMILY);
  textStyle(BOLD);
  noStroke();

  const hmCount = SHOW_SECONDS ? floor(boids.length * (1.0 - SEC_BOID_RATIO)) : boids.length;
  const cx = canvasW * 0.5;
  const cy = canvasH * 0.5;
  const scaleMod = 1.0 + pulseAmt * PULSE_SCALE;

  for (let i = 0; i < boids.length; i++) {
    const b = boids[i];
    const isSecGlyph = SHOW_SECONDS && i >= hmCount;
    const activePool = isSecGlyph ? secTargets : hmTargets;
    const poolIdx = isSecGlyph ? i - hmCount : i;

    if (activePool.length > 0) {
      const tgt = activePool[poolIdx % activePool.length];
      const tx = cx + (tgt.x - cx) * scaleMod;
      const ty = cy + (tgt.y - cy) * scaleMod;
      const dx = tx - b.x;
      const dy = ty - b.y;
      b.vx += dx * ATTRACT_GAIN;
      b.vy += dy * ATTRACT_GAIN;
    }
    b.vx *= DAMPING;
    b.vy *= DAMPING;
    b.x += b.vx;
    b.y += b.vy;

    const speed = sqrt(b.vx * b.vx + b.vy * b.vy);
    fill(isSecGlyph ? accentA : speed > 0.85 ? accentB : fgHex);
    textSize(b.size);
    text(b.ch, b.x, b.y);
  }

  if (SAVE_FRAMES) {
    saveCanvas("boid-flock-typography-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}

function windowResized() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
  lastMinKey = "";
  lastSecKey = "";
}
