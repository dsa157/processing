/*
 * Reaction-Diffusion Micro-Cells — A Million of Something
 * Simulates a Gray-Scott reaction-diffusion system on a 1000x1000 grid
 * (exactly 1,000,000 chemical cells) rendered directly via pixel array
 * manipulation to form organic labyrinths and coral-like boundaries.
 *
 * Version: 2026.12.16.18.30.22
 */

// ============================================================================
// PARAMETERS (with original suggested default values in comments)
// ============================================================================

const SEED = 250108;                    // default: 250108 (global PRNG seed)

// Canvas & Layout
const MAX_WIDTH = 800;                  // default: 800 (max canvas width on desktop)
const MAX_HEIGHT = 800;                 // default: 800 (max canvas height on desktop)
const PADDING = 40;                     // default: 40 (outer margin around sketch)
const INVERT_BG = false;                // default: false (inverts background & tone polarity)
const BORDER_WEIGHT = 1;                // default: 1 (subtle frame line weight, 0 to disable)
const BORDER_ALPHA = 36;                // default: 36 (0-255 frame line opacity)

// Animation & Export
const MAX_FRAMES = 9000;                // default: 900
const SAVE_FRAMES = false;              // default: false
const ANIMATION_SPEED = 30;             // default: 30 (frames per base cycle)
const FRAME_RATE_TARGET = 60;           // default: 60

// 1,000,000-Cell Gray-Scott Grid Parameters (1000 x 1000 = 1,000,000 cells)
const GRID_WIDTH = 1000;                // default: 1000
const GRID_HEIGHT = 1000;               // default: 1000
const STEPS_PER_FRAME = 200;            // default: 2 (simulation iterations per frame; 20 = 10x growth)
const WARMUP_STEPS = 100;               // default: 20 (initial steps run during setup)
const DT = 1.0;                         // default: 1.0 (integration time step)

// Reaction-Diffusion Chemical Constants (Coral / Labyrinth regime)
const DIFFUSION_A = 1.0;                // default: 1.0 (activator U diffusion rate)
const DIFFUSION_B = 0.5;                // default: 0.5 (inhibitor V diffusion rate)
const FEED_RATE = 0.0545;               // default: 0.0545 (feed rate f)
const KILL_RATE = 0.062;                // default: 0.062 (kill rate k)
const FEED_DRIFT_AMP = 0.0018;          // default: 0.0018 (subtle cyclic feed modulation)
const FEED_DRIFT_CYCLES = 0.05;         // default: 0.05 (cycles per ANIMATION_SPEED)

// 3x3 Laplacian Stencil Weights
const LAPLACIAN_CENTER = -1.0;          // default: -1.0
const LAPLACIAN_ORTHO = 0.2;            // default: 0.2
const LAPLACIAN_DIAG = 0.05;            // default: 0.05

// Initial Seeding
const SEED_CLUSTER_COUNT = 28;          // default: 28 (organic chemical B colonies)
const SEED_RADIUS_MIN = 4;              // default: 4 (min seed colony radius in cells)
const SEED_RADIUS_MAX = 14;             // default: 14 (max seed colony radius in cells)
const SEED_RING_RADIUS = 180;           // default: 180 (central ring radius in cells)
const SEED_RING_THICKNESS = 5;          // default: 5 (central ring stroke width in cells)
const INITIAL_A_VALUE = 1.0;            // default: 1.0
const INITIAL_B_SEED = 1.0;             // default: 1.0

// Value & Edge Tone Mapping
const CONTRAST_GAIN = 2.6;              // default: 2.6 (scales chemical B concentration)
const VALUE_GAMMA = 0.85;               // default: 0.85 (shapes midtone labyrinth walls)
const EDGE_EMPHASIS = 0.22;             // default: 0.22 (highlights reaction front boundary)

// Color Palettes
// 0: Nocturne Silk (Adobe Kuler-inspired)
// 1: Terracotta Dusk (Adobe Kuler-inspired)
// 2: Bioluminescent Abyss (Adobe Kuler-inspired)
// 3: Sakura Ink (Adobe Kuler-inspired)
// 4: Nordic Copper (Adobe Kuler-inspired)
// 5: Studio Grayscale
// 6: Pure Black & White
const PALETTE_INDEX = 0;                // default: 2 (0-6)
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
let renderX = 0;
let renderY = 0;
let renderSize = 0;

let cellCount = GRID_WIDTH * GRID_HEIGHT;
let chemA = null;
let chemB = null;
let nextA = null;
let nextB = null;
let simImage = null;

let activePalette = [];
let bgHex = "#000000";
let bgRgb = [0, 0, 0];
let fgStopsRgb = [];
let toneLutRgb = null;

// ============================================================================
// LIFECYCLE
// ============================================================================

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);

  canvasW = Math.min(windowWidth, MAX_WIDTH);
  canvasH = Math.min(windowHeight, MAX_HEIGHT);

  createCanvas(canvasW, canvasH);
  pixelDensity(1);
  frameRate(FRAME_RATE_TARGET);

  initPalette();
  updateViewportLayout();
  initReactionGrid();

  simImage = createImage(GRID_WIDTH, GRID_HEIGHT);

  for (let i = 0; i < WARMUP_STEPS; i++) {
    stepReactionDiffusion(FEED_RATE, KILL_RATE);
  }

  background(bgHex);
}

function windowResized() {
  canvasW = Math.min(windowWidth, MAX_WIDTH);
  canvasH = Math.min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
  updateViewportLayout();
  background(bgHex);
}

function draw() {
  const phase = (frameCount / ANIMATION_SPEED) * TWO_PI * FEED_DRIFT_CYCLES;
  const activeFeed = FEED_RATE + Math.sin(phase) * FEED_DRIFT_AMP;

  for (let s = 0; s < STEPS_PER_FRAME; s++) {
    stepReactionDiffusion(activeFeed, KILL_RATE);
  }

  renderCellsToImage();

  background(bgHex);
  image(simImage, renderX, renderY, renderSize, renderSize);

  if (BORDER_WEIGHT > 0) {
    drawFrameBorder();
  }

  if (SAVE_FRAMES) {
    saveCanvas("reaction_diffusion_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

// ============================================================================
// INITIALIZATION HELPERS
// ============================================================================

function updateViewportLayout() {
  const availW = max(1, canvasW - PADDING * 2);
  const availH = max(1, canvasH - PADDING * 2);
  renderSize = Math.min(availW, availH);
  renderX = (canvasW - renderSize) * 0.5;
  renderY = (canvasH - renderSize) * 0.5;
}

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

  // Precompute 256-entry tone LUT to avoid per-pixel pow/lerp over 1M cells
  toneLutRgb = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255.0;
    const sampled = sampleFgGradient(t);
    const base = i * 3;
    toneLutRgb[base] = Math.round(lerp(bgRgb[0], sampled[0], t));
    toneLutRgb[base + 1] = Math.round(lerp(bgRgb[1], sampled[1], t));
    toneLutRgb[base + 2] = Math.round(lerp(bgRgb[2], sampled[2], t));
  }
}

function initReactionGrid() {
  chemA = new Float32Array(cellCount);
  chemB = new Float32Array(cellCount);
  nextA = new Float32Array(cellCount);
  nextB = new Float32Array(cellCount);

  chemA.fill(INITIAL_A_VALUE);
  chemB.fill(0.0);

  // Seed central porous ring
  const halfW = GRID_WIDTH * 0.5;
  const halfH = GRID_HEIGHT * 0.5;
  const rMin = SEED_RING_RADIUS - SEED_RING_THICKNESS;
  const rMax = SEED_RING_RADIUS + SEED_RING_THICKNESS;

  for (let y = Math.floor(halfH - rMax); y <= Math.ceil(halfH + rMax); y++) {
    const dy = y - halfH;
    for (let x = Math.floor(halfW - rMax); x <= Math.ceil(halfW + rMax); x++) {
      const dx = x - halfW;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist >= rMin && dist <= rMax && random() > 0.25) {
        const idx = y * GRID_WIDTH + x;
        chemB[idx] = INITIAL_B_SEED;
      }
    }
  }

  // Seed organic chemical-B colonies
  for (let c = 0; c < SEED_CLUSTER_COUNT; c++) {
    const cx = Math.floor(random(SEED_RADIUS_MAX * 2, GRID_WIDTH - SEED_RADIUS_MAX * 2));
    const cy = Math.floor(random(SEED_RADIUS_MAX * 2, GRID_HEIGHT - SEED_RADIUS_MAX * 2));
    const rad = Math.floor(random(SEED_RADIUS_MIN, SEED_RADIUS_MAX));
    const radSq = rad * rad;

    for (let dy = -rad; dy <= rad; dy++) {
      const yy = cy + dy;
      for (let dx = -rad; dx <= rad; dx++) {
        if (dx * dx + dy * dy <= radSq) {
          const xx = cx + dx;
          chemB[yy * GRID_WIDTH + xx] = INITIAL_B_SEED;
        }
      }
    }
  }
}

// ============================================================================
// GRAY-SCOTT SIMULATION & PIXEL RENDERING
// ============================================================================

function stepReactionDiffusion(feedVal, killVal) {
  const w = GRID_WIDTH;
  const h = GRID_HEIGHT;
  const wMinus1 = w - 1;
  const oneMinusFeed = 1.0 - 0.0;
  const killPlusFeed = killVal + feedVal;

  for (let y = 0; y < h; y++) {
    const yUp = (y === 0 ? h - 1 : y - 1) * w;
    const yMid = y * w;
    const yDown = (y === h - 1 ? 0 : y + 1) * w;

    // Left boundary (x = 0)
    stepCell(0, wMinus1, 1, yUp, yMid, yDown, feedVal, killPlusFeed);

    // Interior cells (branchless inner loop)
    for (let x = 1; x < wMinus1; x++) {
      const idx = yMid + x;
      const a = chemA[idx];
      const b = chemB[idx];

      const xm1 = x - 1;
      const xp1 = x + 1;

      const lapA =
        a * LAPLACIAN_CENTER +
        (chemA[yUp + x] + chemA[yDown + x] + chemA[yMid + xm1] + chemA[yMid + xp1]) * LAPLACIAN_ORTHO +
        (chemA[yUp + xm1] + chemA[yUp + xp1] + chemA[yDown + xm1] + chemA[yDown + xp1]) * LAPLACIAN_DIAG;

      const lapB =
        b * LAPLACIAN_CENTER +
        (chemB[yUp + x] + chemB[yDown + x] + chemB[yMid + xm1] + chemB[yMid + xp1]) * LAPLACIAN_ORTHO +
        (chemB[yUp + xm1] + chemB[yUp + xp1] + chemB[yDown + xm1] + chemB[yDown + xp1]) * LAPLACIAN_DIAG;

      const reaction = a * b * b;
      let outA = a + (DIFFUSION_A * lapA - reaction + feedVal * (oneMinusFeed - a)) * DT;
      let outB = b + (DIFFUSION_B * lapB + reaction - killPlusFeed * b) * DT;

      nextA[idx] = outA < 0.0 ? 0.0 : (outA > 1.0 ? 1.0 : outA);
      nextB[idx] = outB < 0.0 ? 0.0 : (outB > 1.0 ? 1.0 : outB);
    }

    // Right boundary (x = w - 1)
    stepCell(wMinus1, wMinus1 - 1, 0, yUp, yMid, yDown, feedVal, killPlusFeed);
  }

  const tmpA = chemA;
  chemA = nextA;
  nextA = tmpA;

  const tmpB = chemB;
  chemB = nextB;
  nextB = tmpB;
}

function stepCell(x, xLeft, xRight, yUp, yMid, yDown, feedVal, killPlusFeed) {
  const idx = yMid + x;
  const a = chemA[idx];
  const b = chemB[idx];

  const lapA =
    a * LAPLACIAN_CENTER +
    (chemA[yUp + x] + chemA[yDown + x] + chemA[yMid + xLeft] + chemA[yMid + xRight]) * LAPLACIAN_ORTHO +
    (chemA[yUp + xLeft] + chemA[yUp + xRight] + chemA[yDown + xLeft] + chemA[yDown + xRight]) * LAPLACIAN_DIAG;

  const lapB =
    b * LAPLACIAN_CENTER +
    (chemB[yUp + x] + chemB[yDown + x] + chemB[yMid + xLeft] + chemB[yMid + xRight]) * LAPLACIAN_ORTHO +
    (chemB[yUp + xLeft] + chemB[yUp + xRight] + chemB[yDown + xLeft] + chemB[yDown + xRight]) * LAPLACIAN_DIAG;

  const reaction = a * b * b;
  const outA = a + (DIFFUSION_A * lapA - reaction + feedVal * (1.0 - a)) * DT;
  const outB = b + (DIFFUSION_B * lapB + reaction - killPlusFeed * b) * DT;

  nextA[idx] = outA < 0.0 ? 0.0 : (outA > 1.0 ? 1.0 : outA);
  nextB[idx] = outB < 0.0 ? 0.0 : (outB > 1.0 ? 1.0 : outB);
}

function renderCellsToImage() {
  simImage.loadPixels();
  const pix = simImage.pixels;
  const bgR = bgRgb[0];
  const bgG = bgRgb[1];
  const bgB = bgRgb[2];

  for (let i = 0; i < cellCount; i++) {
    const b = chemB[i];
    const pIdx = i * 4;

    const rawConc = b * CONTRAST_GAIN;
    if (rawConc <= 0.002) {
      pix[pIdx] = bgR;
      pix[pIdx + 1] = bgG;
      pix[pIdx + 2] = bgB;
      pix[pIdx + 3] = 255;
      continue;
    }

    const clampedConc = rawConc > 1.0 ? 1.0 : rawConc;
    const diff = chemA[i] - b;
    const absDiff = diff < 0.0 ? -diff : diff;
    const frontGlow = absDiff < 1.0 ? (1.0 - absDiff) * EDGE_EMPHASIS : 0.0;

    let tone = Math.pow(clampedConc, VALUE_GAMMA) + frontGlow;
    if (tone > 1.0) tone = 1.0;

    const lutIdx = ((tone * 255.0) | 0) * 3;
    pix[pIdx] = toneLutRgb[lutIdx];
    pix[pIdx + 1] = toneLutRgb[lutIdx + 1];
    pix[pIdx + 2] = toneLutRgb[lutIdx + 2];
    pix[pIdx + 3] = 255;
  }

  simImage.updatePixels();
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
  rect(renderX, renderY, renderSize, renderSize);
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
