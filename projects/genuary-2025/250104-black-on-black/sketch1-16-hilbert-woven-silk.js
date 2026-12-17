/**
 * 1-16. Hilbert-Curve Woven Silk (black on black)
 * High-order space-filling Hilbert curve in alternating dark tones with
 * Perlin noise vertex tension mimicking woven black silk thread.
 * Version: 2026.12.17.14.31.30
 */

// --- Global Parameters ---
const SEED = 20250104;        // default: 20250104
const MAX_WIDTH = 800;        // default: 800
const MAX_HEIGHT = 800;       // default: 800
const PADDING = 40;           // default: 40
const INVERT_BG = false;      // default: false
const MAX_FRAMES = 900;       // default: 900
const SAVE_FRAMES = false;    // default: false
const ANIMATION_SPEED = 30;   // default: 30
const PALETTE_INDEX = 0;      // default: 0

// Sketch-specific parameters
const HILBERT_ORDER = 5;      // default: 5
const TENSION_AMP = 4.2;      // default: 4.2
const WEAVE_SPEED = 0.015;    // default: 0.015

// 7 Dark Neutral Grayscale Hex Palettes (pure black background, dark to mid-dark grays):
// 0: Deep Void Gray
// 1: Charcoal Matte
// 2: Graphite Mist
// 3: Obsidian Veil
// 4: Soot & Ash
// 5: Smoked Gray
// 6: Pure Black & Mid-Dark Gray
const PALETTES = [
  ["#000000", "#101010", "#1E1E1E", "#2E2E2E", "#424242"],
  ["#000000", "#141414", "#222222", "#343434", "#484848"],
  ["#000000", "#181818", "#282828", "#3A3A3A", "#4E4E4E"],
  ["#000000", "#121212", "#202020", "#323232", "#464646"],
  ["#000000", "#161616", "#262626", "#383838", "#505050"],
  ["#000000", "#1A1A1A", "#2C2C2C", "#3E3E3E", "#545454"],
  ["#000000", "#141414", "#282828", "#3E3E3E", "#5C5C5C"]
];

let canvasW, canvasH, innerW, innerH;
let activePaletteIndex = PALETTE_INDEX;
let pathPts = [];

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  const cnv = createCanvas(canvasW, canvasH);
  cnv.parent("canvas-container");
  randomSeed(SEED);
  noiseSeed(SEED);
  innerW = canvasW - PADDING * 2;
  innerH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);

  const n = 1 << HILBERT_ORDER;
  const total = n * n;
  for (let i = 0; i < total; i++) {
    const p = hilbertPoint(i, HILBERT_ORDER);
    pathPts.push({ u: (p.x + 0.5) / n, v: (p.y + 0.5) / n });
  }
}

function hilbertPoint(index, order) {
  let x = 0;
  let y = 0;
  for (let s = 1; s < (1 << order); s <<= 1) {
    const rx = 1 & (index >> 1);
    const ry = 1 & (index ^ rx);
    if (ry === 0) {
      if (rx === 1) {
        x = s - 1 - x;
        y = s - 1 - y;
      }
      const tmp = x;
      x = y;
      y = tmp;
    }
    x += s * rx;
    y += s * ry;
    index >>= 2;
  }
  return { x, y };
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
  background(bgCol);

  const t = frameCount * WEAVE_SPEED;
  let colA = color(pal[2]);
  let colB = color(pal[4]);
  if (INVERT_BG) {
    colA = color(255 - red(colA), 255 - green(colA), 255 - blue(colA));
    colB = color(255 - red(colB), 255 - green(colB), 255 - blue(colB));
  }

  push();
  translate(PADDING, PADDING);
  noFill();
  strokeWeight(1.8);

  for (let i = 0; i < pathPts.length - 1; i++) {
    const a = pathPts[i];
    const b = pathPts[i + 1];
    const ax = a.u * innerW + (noise(a.u * 6, a.v * 6, t) - 0.5) * TENSION_AMP * 2;
    const ay = a.v * innerH + (noise(a.u * 6 + 9, a.v * 6, t) - 0.5) * TENSION_AMP * 2;
    const bx = b.u * innerW + (noise(b.u * 6, b.v * 6, t) - 0.5) * TENSION_AMP * 2;
    const by = b.v * innerH + (noise(b.u * 6 + 9, b.v * 6, t) - 0.5) * TENSION_AMP * 2;

    const sheen = 0.5 + 0.5 * sin(i * 0.08 + t * 2.0);
    stroke(lerpColor(colA, colB, sheen));
    line(ax, ay, bx, by);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch16_frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= canvasW && mouseY >= 0 && mouseY <= canvasH) {
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
  }
}

function windowResized() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
  innerW = canvasW - PADDING * 2;
  innerH = canvasH - PADDING * 2;
}
