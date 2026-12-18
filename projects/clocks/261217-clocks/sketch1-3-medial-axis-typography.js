/**
 * 1-3. Medial-Axis Typography Clock
 * Renders HH:MM numerals into an offscreen mask, extracts their topological skeleton
 * via Zhang-Suen thinning, and animates perpendicular rib-ticks along the spines
 * to mark passing seconds.
 * Version: 2026.12.17.19.42.00
 */

const SEED = 303; // default: 303
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
const SHOW_GRID = false; // default: false
const SHOW_SECONDS = true; // default: true
const USE_24H = true; // default: true

const MASK_W = 140; // default: 140
const MASK_H = 60; // default: 60
const RIB_LENGTH = 10; // default: 10
const SPINE_DOT_SIZE = 2.4; // default: 2.4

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

let lastTimeKey = "";
let skeletonPts = [];
let maskGfx;
let canvasW = 800;
let canvasH = 800;

function extractSkeleton(timeStr) {
  maskGfx.background(0);
  maskGfx.fill(255);
  maskGfx.noStroke();
  maskGfx.textAlign(CENTER, CENTER);
  maskGfx.textStyle(BOLD);
  maskGfx.textSize(36);
  maskGfx.text(timeStr, MASK_W * 0.5, MASK_H * 0.5);
  maskGfx.loadPixels();

  const grid = new Uint8Array(MASK_W * MASK_H);
  for (let y = 1; y < MASK_H - 1; y++) {
    for (let x = 1; x < MASK_W - 1; x++) {
      const idx = (y * MASK_W + x) * 4;
      grid[y * MASK_W + x] = maskGfx.pixels[idx] > 128 ? 1 : 0;
    }
  }

  // Zhang-Suen thinning
  let changed = true;
  let iter = 0;
  while (changed && iter < 18) {
    changed = false;
    iter++;
    for (let step = 0; step < 2; step++) {
      const toRemove = [];
      for (let y = 1; y < MASK_H - 1; y++) {
        for (let x = 1; x < MASK_W - 1; x++) {
          const i = y * MASK_W + x;
          if (grid[i] === 0) continue;
          const p2 = grid[(y - 1) * MASK_W + x];
          const p3 = grid[(y - 1) * MASK_W + x + 1];
          const p4 = grid[y * MASK_W + x + 1];
          const p5 = grid[(y + 1) * MASK_W + x + 1];
          const p6 = grid[(y + 1) * MASK_W + x];
          const p7 = grid[(y + 1) * MASK_W + x - 1];
          const p8 = grid[y * MASK_W + x - 1];
          const p9 = grid[(y - 1) * MASK_W + x - 1];
          const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
          if (B < 2 || B > 6) continue;
          const seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
          let A = 0;
          for (let k = 0; k < 8; k++) {
            if (seq[k] === 0 && seq[k + 1] === 1) A++;
          }
          if (A !== 1) continue;
          if (step === 0) {
            if (p2 * p4 * p6 === 0 && p4 * p6 * p8 === 0) toRemove.push(i);
          } else {
            if (p2 * p4 * p8 === 0 && p2 * p6 * p8 === 0) toRemove.push(i);
          }
        }
      }
      if (toRemove.length > 0) {
        changed = true;
        for (let r = 0; r < toRemove.length; r++) grid[toRemove[r]] = 0;
      }
    }
  }

  const pts = [];
  for (let y = 1; y < MASK_H - 1; y++) {
    for (let x = 1; x < MASK_W - 1; x++) {
      if (grid[y * MASK_W + x] === 1) {
        // Estimate tangent from neighbors
        const dx = grid[y * MASK_W + x + 1] - grid[y * MASK_W + x - 1];
        const dy = grid[(y + 1) * MASK_W + x] - grid[(y - 1) * MASK_W + x];
        pts.push({ nx: x / MASK_W, ny: y / MASK_H, tx: dx, ty: dy });
      }
    }
  }
  return pts;
}

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  const cnv = createCanvas(canvasW, canvasH);
  cnv.parent("canvas-host");
  frameRate(ANIMATION_SPEED);
  maskGfx = createGraphics(MASK_W, MASK_H);
  maskGfx.pixelDensity(1);
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  const bgHex = INVERT_BG ? pal[1] : pal[0];
  const fgHex = INVERT_BG ? pal[0] : pal[1];
  const accentA = pal[2];
  const accentB = pal[3];

  background(bgHex);

  const now = new Date();
  const displayHr = USE_24H ? now.getHours() : (now.getHours() % 12 === 0 ? 12 : now.getHours() % 12);
  const timeKey = nf(displayHr, 2) + ":" + nf(now.getMinutes(), 2);
  if (timeKey !== lastTimeKey) {
    lastTimeKey = timeKey;
    skeletonPts = extractSkeleton(timeKey);
  }

  const drawW = canvasW - PADDING * 2;
  const drawH = drawW * (MASK_H / MASK_W);
  const ox = (canvasW - drawW) * 0.5;
  const oy = (canvasH - drawH) * 0.5;

  if (SHOW_GRID) {
    stroke(fgHex + "1A");
    strokeWeight(1);
    noFill();
    rect(ox, oy, drawW, drawH);
  }

  const secFrac = (now.getSeconds() + now.getMilliseconds() / 1000.0) / 60.0;
  const activeCount = floor(secFrac * skeletonPts.length);

  for (let i = 0; i < skeletonPts.length; i++) {
    const p = skeletonPts[i];
    const px = ox + p.nx * drawW;
    const py = oy + p.ny * drawH;
    const isActive = SHOW_SECONDS ? i <= activeCount : true;

    // Perpendicular rib-tick
    if (SHOW_SECONDS) {
      const angle = atan2(p.ty, p.tx) + HALF_PI + sin(frameCount * 0.05 + i * 0.1) * 0.15;
      const rib = isActive ? RIB_LENGTH * 1.15 : RIB_LENGTH * 0.45;
      stroke(isActive ? accentA + "AA" : fgHex + "33");
      strokeWeight(isActive ? 1.2 : 0.7);
      line(
        px - cos(angle) * rib,
        py - sin(angle) * rib,
        px + cos(angle) * rib,
        py + sin(angle) * rib
      );
    }

    noStroke();
    fill(isActive ? fgHex : accentB + "66");
    ellipse(px, py, SPINE_DOT_SIZE, SPINE_DOT_SIZE);
  }

  if (SAVE_FRAMES) {
    saveCanvas("medial-axis-clock-" + nf(frameCount, 4), "png");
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
}
