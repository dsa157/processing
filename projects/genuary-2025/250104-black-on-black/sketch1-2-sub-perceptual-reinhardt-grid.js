/**
 * 1-2. Sub-Perceptual Reinhardt Grid (black on black)
 * Asymmetrical 5x5 rectangle grid with 1-3% value and temperature shifts,
 * unified by subtle Perlin micro-stipple texture.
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
const SHOW_GRID = false;      // default: false

// Sketch-specific parameters
const GRID_COLS = 5;          // default: 5
const GRID_ROWS = 5;          // default: 5
const STIPPLE_COUNT = 2800;   // default: 2800
const BREATHE_SPEED = 0.015;  // default: 0.015
const BREATHE_AMOUNT = 0.35;  // default: 0.35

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
let colWeights = [];
let rowWeights = [];
let cellPaletteIdx = [];
let stipples = [];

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

  for (let i = 0; i < GRID_COLS; i++) colWeights.push(random(0.7, 1.4));
  for (let j = 0; j < GRID_ROWS; j++) rowWeights.push(random(0.7, 1.4));
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) {
    cellPaletteIdx.push(floor(random(1, 5)));
  }
  for (let i = 0; i < STIPPLE_COUNT; i++) {
    stipples.push({
      u: random(1),
      v: random(1),
      a: random(8, 22)
    });
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
  background(bgCol);

  const totalCW = colWeights.reduce((a, b) => a + b, 0);
  const totalRW = rowWeights.reduce((a, b) => a + b, 0);
  const t = frameCount * BREATHE_SPEED;

  push();
  translate(PADDING, PADDING);

  let y = 0;
  for (let r = 0; r < GRID_ROWS; r++) {
    const ch = (rowWeights[r] / totalRW) * innerH;
    let x = 0;
    for (let c = 0; c < GRID_COLS; c++) {
      const cw = (colWeights[c] / totalCW) * innerW;
      const idx = r * GRID_COLS + c;
      const baseCol = color(pal[cellPaletteIdx[idx]]);
      const shift = (sin(t + idx * 0.6) * 0.5 + 0.5) * BREATHE_AMOUNT;
      let cellCol = lerpColor(baseCol, color(pal[4]), shift);
      if (INVERT_BG) {
        cellCol = color(255 - red(cellCol), 255 - green(cellCol), 255 - blue(cellCol));
      }
      noStroke();
      fill(cellCol);
      rect(x, y, cw + 0.5, ch + 0.5);

      if (SHOW_GRID) {
        noFill();
        stroke(INVERT_BG ? 200 : 35);
        strokeWeight(1);
        rect(x, y, cw, ch);
      }
      x += cw;
    }
    y += ch;
  }

  for (let i = 0; i < stipples.length; i++) {
    const p = stipples[i];
    const px = p.u * innerW;
    const py = p.v * innerH;
    const n = noise(px * 0.02, py * 0.02, t * 0.2);
    const val = INVERT_BG ? 235 : 22;
    stroke(val, p.a * n);
    strokeWeight(1);
    point(px, py);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2_frame_" + nf(frameCount, 4), "png");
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
