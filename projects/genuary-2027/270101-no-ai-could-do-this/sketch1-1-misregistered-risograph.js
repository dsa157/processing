/*
 * Sketch 1-1: Misregistered Risograph Draft
 * Genuary 01 2027 — "no AI could do this"
 * Multi-pass risograph composition with stochastic halftones, translucent soy-ink
 * overprinting, hand-crank registration drift, margin crop marks, and paper tooth.
 * Version: 2026.12.19.19.01.01
 */

// --- Parameters (with original suggested defaults) ---
const SEED = 202701;               // Default: 202701
const MAX_WIDTH = 800;             // Default: 800
const MAX_HEIGHT = 800;            // Default: 800
const PADDING = 40;                // Default: 40
const INVERT_BG = false;           // Default: false
const MAX_FRAMES = 900;            // Default: 900
const SAVE_FRAMES = false;         // Default: false
const ANIMATION_SPEED = 30;        // Default: 30
let PALETTE_INDEX = 4;             // Default: 4 (Risograph Dusk)
const SHOW_GRID = false;           // Default: false

const LAYER_COUNT = 3;             // Default: 3 (ink drums)
const SHAPES_PER_LAYER = 7;        // Default: 7
const DRIFT_RANGE = 11;            // Default: 11 (px misregistration)
const HALFTONE_DENSITY = 4600;     // Default: 4600 (dots per layer)
const DOT_MIN_SIZE = 1.1;          // Default: 1.1
const DOT_MAX_SIZE = 3.2;          // Default: 3.2
const PAPER_GRAIN_COUNT = 6500;    // Default: 6500
const CROP_MARK_LEN = 16;          // Default: 16
const BREATH_AMP = 1.6;            // Default: 1.6 (subtle live registration wobble)
const BREATH_RATE = 0.015;         // Default: 0.015
const INK_ALPHA = 175;             // Default: 175
const GRID_CELLS = 6;              // Default: 6
const WOBBLE_STEPS = 28;           // Default: 28
const WOBBLE_AMP = 5.5;            // Default: 5.5

// 7 Color Palettes:
// 0: Warm Letterpress (Adobe Kuler-inspired)
// 1: Terracotta Studio (Adobe Kuler-inspired)
// 2: Botanical Cyanotype (Adobe Kuler-inspired)
// 3: Sepia Sketchbook (Adobe Kuler-inspired)
// 4: Risograph Dusk (Adobe Kuler-inspired)
// 5: Grayscale Rag
// 6: Pure Black & White
const PALETTES = [
  ["#F4EFE6", "#D95D39", "#2E5266", "#E2A03F", "#3A2E2A"],
  ["#F7F1E8", "#C85A32", "#6E7F5E", "#D9A441", "#2B211E"],
  ["#F2EFE9", "#1E3F5A", "#4A7C8C", "#A8C5C8", "#232B32"],
  ["#F3ECDE", "#8C5E3C", "#B88B65", "#5C4033", "#2A1F1A"],
  ["#F5EFE4", "#D1495B", "#00798C", "#EDAE49", "#2F2A38"],
  ["#F2F2F0", "#C8C8C4", "#8C8C88", "#50504E", "#1E1E1D"],
  ["#FFFFFF", "#FFFFFF", "#000000", "#000000", "#000000"],
];

let canvasW, canvasH, workX, workY, workW, workH;
let paperGfx;
let layerSpecs = [];
let layerDrums = [];

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  createCanvas(canvasW, canvasH);
  workX = PADDING;
  workY = PADDING;
  workW = canvasW - PADDING * 2;
  workH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);
  buildArtwork();
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  const bgHex = INVERT_BG ? pal[pal.length - 1] : pal[0];
  const inkHex = INVERT_BG ? pal[0] : pal[pal.length - 1];
  const accents = [pal[1], pal[2], pal[3]];
  return { bgHex, inkHex, accents };
}

function buildArtwork() {
  randomSeed(SEED);
  noiseSeed(SEED);
  const cols = getActiveColors();

  // Pre-render toothy paper surface
  paperGfx = createGraphics(canvasW, canvasH);
  paperGfx.background(cols.bgHex);
  paperGfx.noStroke();
  const grainDark = INVERT_BG ? 255 : 55;
  for (let i = 0; i < PAPER_GRAIN_COUNT; i++) {
    const gx = random(canvasW);
    const gy = random(canvasH);
    const gs = random(0.6, 2.1);
    paperGfx.fill(grainDark, random(5, 18));
    paperGfx.circle(gx, gy, gs);
  }
  // Subtle fiber flecks
  paperGfx.strokeWeight(0.6);
  for (let i = 0; i < 420; i++) {
    const fx = random(canvasW);
    const fy = random(canvasH);
    const ang = random(TWO_PI);
    const flen = random(3, 12);
    paperGfx.stroke(grainDark, random(8, 22));
    paperGfx.line(fx, fy, fx + cos(ang) * flen, fy + sin(ang) * flen);
  }

  // Generate shared geometric layout then build per-drum halftone buffers
  const baseShapes = [];
  for (let s = 0; s < SHAPES_PER_LAYER; s++) {
    const kind = floor(random(3));
    const cx = random(workW * 0.14, workW * 0.86);
    const cy = random(workH * 0.14, workH * 0.86);
    const rw = random(workW * 0.14, workW * 0.36);
    const rh = random(workH * 0.14, workH * 0.36);
    const rot = random(-0.22, 0.22);
    const layerMask = [random() > 0.25, random() > 0.25, random() > 0.35];
    if (!layerMask[0] && !layerMask[1] && !layerMask[2]) layerMask[s % 3] = true;
    baseShapes.push({ kind, cx, cy, rw, rh, rot, layerMask });
  }

  layerSpecs = [];
  layerDrums = [];
  for (let l = 0; l < LAYER_COUNT; l++) {
    const drumHex = cols.accents[l % cols.accents.length];
    const baseDx = random(-DRIFT_RANGE, DRIFT_RANGE);
    const baseDy = random(-DRIFT_RANGE, DRIFT_RANGE);
    const phase = random(TWO_PI);
    layerSpecs.push({ drumHex, baseDx, baseDy, phase });

    // Create silhouette mask offscreen
    const maskGfx = createGraphics(workW, workH);
    maskGfx.background(0);
    maskGfx.fill(255);
    maskGfx.noStroke();
    for (let s = 0; s < baseShapes.length; s++) {
      const sh = baseShapes[s];
      if (!sh.layerMask[l]) continue;
      maskGfx.push();
      maskGfx.translate(sh.cx + random(-3, 3), sh.cy + random(-3, 3));
      maskGfx.rotate(sh.rot);
      maskGfx.beginShape();
      if (sh.kind === 0) {
        // Wobbly organic rounded rectangle
        const hw = sh.rw * 0.5;
        const hh = sh.rh * 0.5;
        for (let k = 0; k < WOBBLE_STEPS; k++) {
          const t = (k / WOBBLE_STEPS) * TWO_PI;
          const r = 1 / max(abs(cos(t)), abs(sin(t)));
          const px = cos(t) * r * hw * 0.92 + sin(t * 3 + s) * WOBBLE_AMP;
          const py = sin(t) * r * hh * 0.92 + cos(t * 2 + l) * WOBBLE_AMP;
          maskGfx.vertex(px, py);
        }
      } else if (sh.kind === 1) {
        // Irregular oval / stone
        for (let k = 0; k < WOBBLE_STEPS; k++) {
          const t = (k / WOBBLE_STEPS) * TWO_PI;
          const wobble = 1 + 0.08 * sin(t * 3 + s * 1.7) + 0.05 * cos(t * 5 + l);
          maskGfx.vertex(cos(t) * sh.rw * 0.5 * wobble, sin(t) * sh.rh * 0.5 * wobble);
        }
      } else {
        // Tilted half-arch / tab
        maskGfx.vertex(-sh.rw * 0.45, sh.rh * 0.42);
        maskGfx.vertex(-sh.rw * 0.45, -sh.rh * 0.1);
        for (let k = 0; k <= 14; k++) {
          const a = map(k, 0, 14, PI, TWO_PI);
          maskGfx.vertex(cos(a) * sh.rw * 0.45, -sh.rh * 0.1 + sin(a) * sh.rh * 0.42);
        }
        maskGfx.vertex(sh.rw * 0.45, sh.rh * 0.42);
      }
      maskGfx.endShape(CLOSE);
      maskGfx.pop();
    }
    maskGfx.loadPixels();

    // Render stochastic halftone ink dots into transparent drum buffer
    const drumGfx = createGraphics(workW, workH);
    drumGfx.clear();
    drumGfx.noStroke();
    const c = color(drumHex);
    drumGfx.fill(red(c), green(c), blue(c), INK_ALPHA);
    for (let d = 0; d < HALFTONE_DENSITY; d++) {
      const dx = random(workW);
      const dy = random(workH);
      const idx = (floor(dy) * workW + floor(dx)) * 4;
      const hit = maskGfx.pixels[idx] > 128;
      // Sparse stray speck outside mask mimics real drum scatter
      if (hit || random() < 0.025) {
        const edgeBoost = hit ? 1.0 : 0.45;
        const sz = random(DOT_MIN_SIZE, DOT_MAX_SIZE) * edgeBoost;
        drumGfx.circle(dx, dy, sz);
      }
    }
    // Add soft translucent solid underpass for trapped soy-ink richness
    drumGfx.tint(red(c), green(c), blue(c), 88);
    drumGfx.image(maskGfx, 0, 0);
    // Punch mask background black back to transparent via pixel pass
    drumGfx.loadPixels();
    for (let p = 0; p < drumGfx.pixels.length; p += 4) {
      const mVal = maskGfx.pixels[p];
      if (mVal < 128) {
        // Keep only stray ink dots
        if (drumGfx.pixels[p] === 0 && drumGfx.pixels[p + 1] === 0 && drumGfx.pixels[p + 2] === 0) {
          drumGfx.pixels[p + 3] = 0;
        }
      }
    }
    drumGfx.updatePixels();
    layerDrums.push(drumGfx);
  }
}

function draw() {
  image(paperGfx, 0, 0);
  const cols = getActiveColors();

  // Optional alignment grid
  if (SHOW_GRID) {
    push();
    stroke(cols.inkHex);
    strokeWeight(0.5);
    drawingContext.globalAlpha = 0.2;
    for (let i = 0; i <= GRID_CELLS; i++) {
      const gx = workX + (workW / GRID_CELLS) * i;
      const gy = workY + (workH / GRID_CELLS) * i;
      line(gx, workY, gx, workY + workH);
      line(workX, gy, workX + workW, gy);
    }
    pop();
  }

  // Composite drums with subtle living registration wobble
  push();
  blendMode(INVERT_BG ? SCREEN : MULTIPLY);
  for (let l = 0; l < LAYER_COUNT; l++) {
    const spec = layerSpecs[l];
    const ox = spec.baseDx + sin(frameCount * BREATH_RATE + spec.phase) * BREATH_AMP;
    const oy = spec.baseDy + cos(frameCount * BREATH_RATE * 0.8 + spec.phase) * BREATH_AMP;
    image(layerDrums[l], workX + ox, workY + oy);
  }
  pop();

  // Draw imperfect hand-ruled crop marks & registration ticks
  drawCropMarks(cols.inkHex);

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-1-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function drawCropMarks(inkHex) {
  push();
  stroke(inkHex);
  strokeWeight(1);
  drawingContext.globalAlpha = 0.55;
  const m = 8;
  // Corners
  line(workX - m - CROP_MARK_LEN, workY, workX - m, workY);
  line(workX, workY - m - CROP_MARK_LEN, workX, workY - m);

  line(workX + workW + m, workY, workX + workW + m + CROP_MARK_LEN, workY);
  line(workX + workW, workY - m - CROP_MARK_LEN, workX + workW, workY - m);

  line(workX - m - CROP_MARK_LEN, workY + workH, workX - m, workY + workH);
  line(workX, workY + workH + m, workX, workY + workH + m + CROP_MARK_LEN);

  line(workX + workW + m, workY + workH, workX + workW + m + CROP_MARK_LEN, workY + workH);
  line(workX + workW, workY + workH + m, workX + workW, workY + workH + m + CROP_MARK_LEN);

  // Tiny registration bullseye at top center
  const bx = workX + workW * 0.5;
  const by = workY - 18;
  noFill();
  circle(bx, by, 9);
  line(bx - 7, by, bx + 7, by);
  line(bx, by - 7, bx, by + 7);
  pop();
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  buildArtwork();
}
