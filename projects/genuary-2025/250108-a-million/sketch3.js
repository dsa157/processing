/*
 * Micro-Line Flow Field — A Million of Something
 * Traces 1,000,000 short, semi-transparent line segments advected through a
 * divergence-free 2D curl-noise vector field, building a woven textile texture
 * with color shifts tied to velocity angle.
 *
 * Version: 2026.12.16.18.25.34
 */

// ============================================================================
// PARAMETERS (with original suggested default values in comments)
// ============================================================================

const SEED = 250108;                    // default: 250108 (global PRNG seed)

// Canvas & Layout
const MAX_WIDTH = 800;                  // default: 800 (max canvas width on desktop)
const MAX_HEIGHT = 800;                 // default: 800 (max canvas height on desktop)
const PADDING = 40;                     // default: 40 (outer margin around sketch)
const INVERT_BG = false;                // default: false (inverts background & stroke polarity)
const BORDER_WEIGHT = 1;                // default: 1 (subtle frame line weight, 0 to disable)
const BORDER_ALPHA = 36;                // default: 36 (0-255 frame line opacity)

// Animation & Export
const MAX_FRAMES = 900;                 // default: 900
const SAVE_FRAMES = false;              // default: false
const ANIMATION_SPEED = 30;             // default: 30 (frames per base cycle)
const FRAME_RATE_TARGET = 60;           // default: 60

// 1,000,000 Micro-Line & Particle Parameters
const TOTAL_SEGMENTS = 1000000;         // default: 1000000 (target 1M micro-line segments)
const PARTICLE_COUNT = 2000;            // default: 2000 (active weavers)
const STEPS_PER_FRAME = 5;              // default: 5 (2000 * 5 = 10000 segments/frame)
const MAX_PARTICLE_AGE = 45;            // default: 45 (steps before respawning at a fresh site)
const STEP_LENGTH = 3.2;                // default: 3.2 (micro-line segment length in px)
const STROKE_WEIGHT = 0.85;             // default: 0.85 (fine thread thickness)
const STROKE_ALPHA = 22;                // default: 22 (0-255 semi-transparent weave opacity)
const POST_MILLION_FADE_ALPHA = 3;      // default: 3 (gentle veil after 1M to keep weaving alive)

// Curl-Noise Vector Field Parameters
const NOISE_SCALE = 0.0038;             // default: 0.0038 (spatial frequency of flow field)
const NOISE_OCTAVES = 3;                // default: 3 (detail octaves)
const NOISE_FALLOFF = 0.5;              // default: 0.5 (octave amplitude decay)
const CURL_EPSILON = 0.0025;            // default: 0.0025 (finite-difference step for curl)
const CURL_Z_DRIFT = 0.0018;            // default: 0.0018 (slow temporal evolution per cycle)
const ANGLE_COLOR_CYCLES = 1.0;         // default: 1.0 (harmonic cycles around 2*PI)
const ANGLE_COLOR_BIAS = 0.25;          // default: 0.25 (phase offset for palette mapping)

// Color Palettes
// 0: Nocturne Silk (Adobe Kuler-inspired)
// 1: Terracotta Dusk (Adobe Kuler-inspired)
// 2: Bioluminescent Abyss (Adobe Kuler-inspired)
// 3: Sakura Ink (Adobe Kuler-inspired)
// 4: Nordic Copper (Adobe Kuler-inspired)
// 5: Studio Grayscale
// 6: Pure Black & White
const PALETTE_INDEX = 0;                // default: 4 (0-6)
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

let canvasW = 0;
let canvasH = 0;
let innerX = 0;
let innerY = 0;
let innerW = 0;
let innerH = 0;

let flowBuffer = null;
let particles = [];
let totalSegmentsDrawn = 0;
let zOffset = 0.0;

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
  noiseDetail(NOISE_OCTAVES, NOISE_FALLOFF);

  canvasW = Math.min(windowWidth, MAX_WIDTH);
  canvasH = Math.min(windowHeight, MAX_HEIGHT);

  createCanvas(canvasW, canvasH);
  pixelDensity(1);
  frameRate(FRAME_RATE_TARGET);

  initPalette();
  initViewportLayout();
  initParticles();
  background(bgHex);
}

function windowResized() {
  canvasW = Math.min(windowWidth, MAX_WIDTH);
  canvasH = Math.min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
  initViewportLayout();
  initParticles();
  totalSegmentsDrawn = 0;
  background(bgHex);
}

function initViewportLayout() {
  innerX = PADDING;
  innerY = PADDING;
  innerW = max(1, canvasW - PADDING * 2);
  innerH = max(1, canvasH - PADDING * 2);

  flowBuffer = createGraphics(innerW, innerH);
  flowBuffer.pixelDensity(1);
  flowBuffer.background(bgRgb[0], bgRgb[1], bgRgb[2]);
  flowBuffer.strokeWeight(STROKE_WEIGHT);
}

function draw() {
  const reachedMillion = totalSegmentsDrawn >= TOTAL_SEGMENTS;

  if (reachedMillion) {
    zOffset += CURL_Z_DRIFT / ANIMATION_SPEED;
    if (POST_MILLION_FADE_ALPHA > 0) {
      flowBuffer.noStroke();
      flowBuffer.fill(bgRgb[0], bgRgb[1], bgRgb[2], POST_MILLION_FADE_ALPHA);
      flowBuffer.rect(0, 0, innerW, innerH);
    }
  }

  weaveMicroLines(reachedMillion);

  background(bgHex);
  image(flowBuffer, innerX, innerY);

  if (BORDER_WEIGHT > 0) {
    drawFrameBorder();
  }

  if (SAVE_FRAMES) {
    saveCanvas("microline_flow_" + nf(frameCount, 4), "png");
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

function initParticles() {
  particles = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      x: random(innerW),
      y: random(innerH),
      age: Math.floor(random(MAX_PARTICLE_AGE))
    });
  }
}

// ============================================================================
// CURL-NOISE ADVECTION & WEAVING
// ============================================================================

function sampleCurlVelocity(px, py) {
  const nx = px * NOISE_SCALE;
  const ny = py * NOISE_SCALE;

  const nTop = noise(nx, ny - CURL_EPSILON, zOffset);
  const nBottom = noise(nx, ny + CURL_EPSILON, zOffset);
  const nLeft = noise(nx - CURL_EPSILON, ny, zOffset);
  const nRight = noise(nx + CURL_EPSILON, ny, zOffset);

  const dPsiDy = (nBottom - nTop) / (2.0 * CURL_EPSILON);
  const dPsiDx = (nRight - nLeft) / (2.0 * CURL_EPSILON);

  const vx = dPsiDy;
  const vy = -dPsiDx;
  const mag = Math.sqrt(vx * vx + vy * vy) + 1e-6;

  return {
    dx: vx / mag,
    dy: vy / mag,
    angle: Math.atan2(vy, vx)
  };
}

function weaveMicroLines(reachedMillion) {
  const remaining = reachedMillion ? Infinity : TOTAL_SEGMENTS - totalSegmentsDrawn;
  let drawnThisFrame = 0;

  for (let s = 0; s < STEPS_PER_FRAME; s++) {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      if (drawnThisFrame >= remaining) {
        break;
      }

      const pt = particles[i];
      const vel = sampleCurlVelocity(pt.x, pt.y);
      const nextX = pt.x + vel.dx * STEP_LENGTH;
      const nextY = pt.y + vel.dy * STEP_LENGTH;

      const angleT = 0.5 + 0.5 * Math.sin(vel.angle * ANGLE_COLOR_CYCLES + ANGLE_COLOR_BIAS);
      const sampled = sampleFgGradient(angleT);

      flowBuffer.stroke(sampled[0], sampled[1], sampled[2], STROKE_ALPHA);
      flowBuffer.line(pt.x, pt.y, nextX, nextY);

      pt.x = nextX;
      pt.y = nextY;
      pt.age += 1;
      drawnThisFrame += 1;

      if (
        pt.age >= MAX_PARTICLE_AGE ||
        pt.x < 0 ||
        pt.x >= innerW ||
        pt.y < 0 ||
        pt.y >= innerH
      ) {
        pt.x = random(innerW);
        pt.y = random(innerH);
        pt.age = 0;
      }
    }
    if (drawnThisFrame >= remaining) {
      break;
    }
  }

  if (!reachedMillion) {
    totalSegmentsDrawn += drawnThisFrame;
  }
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
