/*
 * Clifford Attractor Silk — A Million of Something
 * Iterates a Clifford strange attractor 1,000,000 times, accumulating hit counts
 * and local velocity energy in 2D histogram buffers mapped through a logarithmic
 * tone curve to reveal luminous silk filaments and rhythmic movement.
 *
 * Version: 2026.12.16.18.09.59
 */

// ============================================================================
// PARAMETERS (with original suggested default values in comments)
// ============================================================================

const SEED = 250108;                    // default: 250108 (global PRNG seed)

// Canvas & Layout
const USE_MOBILE_SIZE = false;          // default: false (false = 800x800, true = 480x800)
const DESKTOP_WIDTH = 800;              // default: 800
const DESKTOP_HEIGHT = 800;             // default: 800
const MOBILE_WIDTH = 480;               // default: 480
const MOBILE_HEIGHT = 800;              // default: 800
const PADDING = 40;                     // default: 40 (outer margin around sketch)
const INVERT_BG = false;                // default: false (inverts background & tone polarity)
const BORDER_WEIGHT = 1;                // default: 1 (subtle frame line weight, 0 to disable)
const BORDER_ALPHA = 36;                // default: 36 (0-255 frame line opacity)

// Animation & Export
const MAX_FRAMES = 900;                 // default: 900
const SAVE_FRAMES = false;              // default: false
const ANIMATION_SPEED = 30;             // default: 30 (frames per base cycle)
const FRAME_RATE_TARGET = 60;           // default: 60

// Clifford Attractor & 1,000,000 Histogram Parameters
const TOTAL_ITERATIONS = 1000000;       // default: 1000000 (target 1M active points)
const ITERATIONS_PER_FRAME = 50000;     // default: 50000 (points deposited per frame)
const HISTOGRAM_DECAY = 0.95;           // default: 0.95 (retains 1M steady-state: 50000 / (1 - 0.95))
const WARMUP_ITERATIONS = 256;          // default: 256 (initial transient steps discarded)
const ENABLE_SILK_DRIFT = true;         // default: true (continuous subtle parameter oscillation)
const DRIFT_AMPLITUDE = 0.045;          // default: 0.045 (max parameter drift)
const DRIFT_CYCLE_SCALE = 0.08;         // default: 0.08 (scales ANIMATION_SPEED for silk flow)

// Base Clifford Constants (folded silk ribbon regime)
const BASE_PARAM_A = -1.4;              // default: -1.4
const BASE_PARAM_B = 1.6;               // default: 1.6
const BASE_PARAM_C = 1.0;               // default: 1.0
const BASE_PARAM_D = 0.7;               // default: 0.7
const PARAM_JITTER = 0.14;              // default: 0.14 (seed-driven variation around base)

// Projection & Tone Mapping
const ATTRACTOR_BOUND = 2.65;           // default: 2.65 (world-space half-extent for centering)
const TONE_EXPOSURE = 1.18;             // default: 1.18 (logarithmic brightness multiplier)
const TONE_GAMMA = 0.75;                // default: 0.75 (gamma shaping for fine filaments)
const LOG_BASE_BIAS = 1.0;              // default: 1.0 (offset inside log(1 + hits))
const VELOCITY_COLOR_WEIGHT = 0.35;     // default: 0.35 (blends velocity energy into gradient lookup)
const VELOCITY_NORM_SCALE = 3.2;        // default: 3.2 (normalizes step displacement for color shift)
const SOFT_HALO_MIX = 0.16;             // default: 0.16 (neighbor-bleed silk glow weight)
const MAX_HIT_SMOOTHING = 0.15;         // default: 0.15 (EMA smoothing for stable exposure)

// Color Palettes
// 0: Nocturne Silk (Adobe Kuler-inspired)
// 1: Terracotta Dusk (Adobe Kuler-inspired)
// 2: Bioluminescent Abyss (Adobe Kuler-inspired)
// 3: Sakura Ink (Adobe Kuler-inspired)
// 4: Nordic Copper (Adobe Kuler-inspired)
// 5: Studio Grayscale
// 6: Pure Black & White
const PALETTE_INDEX = 0;                // default: 0 (0-6)
const BG_COLOR_INDEX = 0;               // default: 0 (index within active palette for background)

const PALETTES = [
  // 0: Nocturne Silk
  ["#0B0D17", "#232B47", "#4E6E8E", "#9BC1BC", "#F4F1DE"],
  // 1: Terracotta Dusk
  ["#1A1417", "#4A252B", "#8C3F38", "#D97A54", "#F2D5B3"],
  // 2: Bioluminescent Abyss
  ["#061214", "#0C353D", "#176B73", "#4ECDC4", "#E6FFFA"],
  // 3: Sakura Ink
  ["#161014", "#472836", "#8F4A62", "#D98FA3", "#FCEEF2"],
  // 4: Nordic Copper
  ["#121619", "#2D3B42", "#5C6F73", "#C47D56", "#F0DEC8"],
  // 5: Studio Grayscale
  ["#121212", "#3A3A3A", "#737373", "#B5B5B5", "#F2F2F2"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// ============================================================================
// GLOBAL STATE
// ============================================================================

let canvasW = DESKTOP_WIDTH;
let canvasH = DESKTOP_HEIGHT;
let innerX = 0;
let innerY = 0;
let innerW = 0;
let innerH = 0;

let seedParamA = BASE_PARAM_A;
let seedParamB = BASE_PARAM_B;
let seedParamC = BASE_PARAM_C;
let seedParamD = BASE_PARAM_D;

let paramA = BASE_PARAM_A;
let paramB = BASE_PARAM_B;
let paramC = BASE_PARAM_C;
let paramD = BASE_PARAM_D;

let curX = 0.1;
let curY = 0.1;

let histogram = null;
let velocityAccum = null;
let silkBuffer = null;
let totalDeposited = 0;
let smoothedMaxHit = 1.0;

let activePalette = [];
let bgHex = "#000000";
let bgRgb = [0, 0, 0];
let fgStopsRgb = [];

// ============================================================================
// LIFECYCLE
// ============================================================================

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);

  canvasW = USE_MOBILE_SIZE ? MOBILE_WIDTH : DESKTOP_WIDTH;
  canvasH = USE_MOBILE_SIZE ? MOBILE_HEIGHT : DESKTOP_HEIGHT;

  createCanvas(canvasW, canvasH);
  pixelDensity(1);
  frameRate(FRAME_RATE_TARGET);

  innerX = PADDING;
  innerY = PADDING;
  innerW = max(1, canvasW - PADDING * 2);
  innerH = max(1, canvasH - PADDING * 2);

  initPalette();
  initAttractorParams();

  histogram = new Float32Array(innerW * innerH);
  velocityAccum = new Float32Array(innerW * innerH);
  silkBuffer = createImage(innerW, innerH);

  warmupAttractor();
  background(bgHex);
}

function draw() {
  updateAttractorParams();
  stepAttractor();
  renderHistogramToBuffer();

  background(bgHex);
  image(silkBuffer, innerX, innerY);

  if (BORDER_WEIGHT > 0) {
    drawFrameBorder();
  }

  if (SAVE_FRAMES) {
    saveCanvas("clifford_silk_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

// ============================================================================
// INITIALIZATION HELPERS
// ============================================================================

function initPalette() {
  const safeIndex = ((PALETTE_INDEX % PALETTES.length) + PALETTES.length) % PALETTES.length;
  activePalette = PALETTES[safeIndex];

  const safeBgIndex = ((BG_COLOR_INDEX % activePalette.length) + activePalette.length) % activePalette.length;
  let rawBg = hexToRgbArray(activePalette[safeBgIndex]);
  if (INVERT_BG) {
    rawBg = [255 - rawBg[0], 255 - rawBg[1], 255 - rawBg[2]];
  }
  bgRgb = rawBg;
  bgHex = rgbArrayToHex(bgRgb);

  fgStopsRgb = [];
  for (let i = 0; i < activePalette.length; i++) {
    if (i === safeBgIndex && activePalette.length > 2) {
      continue;
    }
    let stopRgb = hexToRgbArray(activePalette[i]);
    if (INVERT_BG) {
      stopRgb = [255 - stopRgb[0], 255 - stopRgb[1], 255 - stopRgb[2]];
    }
    fgStopsRgb.push(stopRgb);
  }

  if (fgStopsRgb.length === 0) {
    fgStopsRgb.push([255 - bgRgb[0], 255 - bgRgb[1], 255 - bgRgb[2]]);
  }
}

function initAttractorParams() {
  seedParamA = BASE_PARAM_A + random(-PARAM_JITTER, PARAM_JITTER);
  seedParamB = BASE_PARAM_B + random(-PARAM_JITTER, PARAM_JITTER);
  seedParamC = BASE_PARAM_C + random(-PARAM_JITTER, PARAM_JITTER);
  seedParamD = BASE_PARAM_D + random(-PARAM_JITTER, PARAM_JITTER);

  paramA = seedParamA;
  paramB = seedParamB;
  paramC = seedParamC;
  paramD = seedParamD;

  curX = random(-0.5, 0.5);
  curY = random(-0.5, 0.5);
}

function warmupAttractor() {
  for (let i = 0; i < WARMUP_ITERATIONS; i++) {
    const nextX = Math.sin(paramA * curY) + paramC * Math.cos(paramA * curX);
    const nextY = Math.sin(paramB * curX) + paramD * Math.cos(paramB * curY);
    curX = nextX;
    curY = nextY;
  }
}

// ============================================================================
// ATTRACTOR SIMULATION & TONE MAPPING
// ============================================================================

function updateAttractorParams() {
  if (!ENABLE_SILK_DRIFT || totalDeposited < TOTAL_ITERATIONS) {
    return;
  }

  const phase = (frameCount / ANIMATION_SPEED) * TWO_PI * DRIFT_CYCLE_SCALE;
  paramA = seedParamA + Math.sin(phase) * DRIFT_AMPLITUDE;
  paramB = seedParamB + Math.cos(phase * 0.73) * DRIFT_AMPLITUDE;
  paramC = seedParamC + Math.sin(phase * 0.51 + 1.1) * (DRIFT_AMPLITUDE * 0.8);
  paramD = seedParamD + Math.cos(phase * 0.67 + 2.3) * (DRIFT_AMPLITUDE * 0.8);
}

function stepAttractor() {
  const reachedMillion = totalDeposited >= TOTAL_ITERATIONS;

  if (reachedMillion) {
    if (!ENABLE_SILK_DRIFT) {
      return;
    }
    for (let i = 0; i < histogram.length; i++) {
      histogram[i] *= HISTOGRAM_DECAY;
      velocityAccum[i] *= HISTOGRAM_DECAY;
    }
  }

  const minSide = Math.min(innerW, innerH);
  const scaleFactor = (minSide * 0.5) / ATTRACTOR_BOUND;
  const centerX = innerW * 0.5;
  const centerY = innerH * 0.5;

  const batchCount = reachedMillion
    ? ITERATIONS_PER_FRAME
    : Math.min(ITERATIONS_PER_FRAME, TOTAL_ITERATIONS - totalDeposited);

  let x = curX;
  let y = curY;

  for (let i = 0; i < batchCount; i++) {
    const nextX = Math.sin(paramA * y) + paramC * Math.cos(paramA * x);
    const nextY = Math.sin(paramB * x) + paramD * Math.cos(paramB * y);
    const dx = nextX - x;
    const dy = nextY - y;
    const stepSpeed = Math.min(1.0, Math.sqrt(dx * dx + dy * dy) / VELOCITY_NORM_SCALE);

    x = nextX;
    y = nextY;

    const px = Math.floor(centerX + x * scaleFactor);
    const py = Math.floor(centerY + y * scaleFactor);

    if (px >= 0 && px < innerW && py >= 0 && py < innerH) {
      const idx = py * innerW + px;
      histogram[idx] += 1.0;
      velocityAccum[idx] += stepSpeed;
    }
  }

  curX = x;
  curY = y;
  if (!reachedMillion) {
    totalDeposited += batchCount;
  }
}

function renderHistogramToBuffer() {
  let frameMaxHit = 1.0;
  const len = histogram.length;
  for (let i = 0; i < len; i++) {
    if (histogram[i] > frameMaxHit) {
      frameMaxHit = histogram[i];
    }
  }

  smoothedMaxHit = lerp(smoothedMaxHit, frameMaxHit, MAX_HIT_SMOOTHING);
  const logDenom = Math.log(LOG_BASE_BIAS + Math.max(1.0, smoothedMaxHit));

  silkBuffer.loadPixels();
  const pix = silkBuffer.pixels;

  for (let y = 0; y < innerH; y++) {
    const rowOffset = y * innerW;
    for (let x = 0; x < innerW; x++) {
      const idx = rowOffset + x;
      const hits = histogram[idx];

      let halo = 0.0;
      if (SOFT_HALO_MIX > 0 && x > 0 && x < innerW - 1 && y > 0 && y < innerH - 1) {
        halo = (
          histogram[idx - 1] +
          histogram[idx + 1] +
          histogram[idx - innerW] +
          histogram[idx + innerW]
        ) * 0.25;
      }

      const blendedHits = hits * (1.0 - SOFT_HALO_MIX) + halo * SOFT_HALO_MIX;
      const pIdx = idx * 4;

      if (blendedHits <= 0.0001) {
        pix[pIdx] = bgRgb[0];
        pix[pIdx + 1] = bgRgb[1];
        pix[pIdx + 2] = bgRgb[2];
        pix[pIdx + 3] = 255;
        continue;
      }

      const logNorm = Math.log(LOG_BASE_BIAS + blendedHits) / logDenom;
      const tone = Math.min(1.0, Math.pow(Math.max(0.0, logNorm) * TONE_EXPOSURE, TONE_GAMMA));

      const avgSpeed = hits > 0.0 ? Math.min(1.0, velocityAccum[idx] / hits) : 0.0;
      const colorShift = constrain(tone * (1.0 - VELOCITY_COLOR_WEIGHT) + avgSpeed * VELOCITY_COLOR_WEIGHT, 0.0, 1.0);
      const sampled = sampleFgGradient(colorShift);

      pix[pIdx] = Math.round(lerp(bgRgb[0], sampled[0], tone));
      pix[pIdx + 1] = Math.round(lerp(bgRgb[1], sampled[1], tone));
      pix[pIdx + 2] = Math.round(lerp(bgRgb[2], sampled[2], tone));
      pix[pIdx + 3] = 255;
    }
  }

  silkBuffer.updatePixels();
}

// ============================================================================
// COLOR & DRAWING HELPERS
// ============================================================================

function sampleFgGradient(t) {
  if (fgStopsRgb.length === 1) {
    return fgStopsRgb[0];
  }
  const scaled = constrain(t, 0, 1) * (fgStopsRgb.length - 1);
  const lowIdx = Math.floor(scaled);
  const highIdx = Math.min(fgStopsRgb.length - 1, lowIdx + 1);
  const frac = scaled - lowIdx;

  const stopA = fgStopsRgb[lowIdx];
  const stopB = fgStopsRgb[highIdx];
  return [
    lerp(stopA[0], stopB[0], frac),
    lerp(stopA[1], stopB[1], frac),
    lerp(stopA[2], stopB[2], frac)
  ];
}

function drawFrameBorder() {
  const accent = fgStopsRgb[fgStopsRgb.length - 1];
  noFill();
  stroke(accent[0], accent[1], accent[2], BORDER_ALPHA);
  strokeWeight(BORDER_WEIGHT);
  rect(innerX, innerY, innerW, innerH);
}

function hexToRgbArray(hexStr) {
  const clean = hexStr.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbArrayToHex(rgbArr) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return "#" + toHex(rgbArr[0]) + toHex(rgbArr[1]) + toHex(rgbArr[2]);
}
