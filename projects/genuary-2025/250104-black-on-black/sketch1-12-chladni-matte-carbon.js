/**
 * 1-12. Acoustic Standing Waves on Matte Carbon (black on black)
 * Chladni nodal lines computed from superposed 2D Fourier modes, scattering
 * dark-gray powder into zero-amplitude valleys on a matte carbon surface.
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
const GRAIN_COUNT = 5500;     // default: 5500
const MODE_M = 3.0;           // default: 3.0
const MODE_N = 5.0;           // default: 5.0
const MORPH_SPEED = 0.008;    // default: 0.008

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
let grains = [];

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

  for (let i = 0; i < GRAIN_COUNT; i++) {
    grains.push({ x: random(-1, 1), y: random(-1, 1) });
  }
}

function chladni(x, y, m, n) {
  return cos(n * PI * x) * cos(m * PI * y) - cos(m * PI * x) * cos(n * PI * y);
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let grainCol = color(pal[3]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    grainCol = color(255 - red(grainCol), 255 - green(grainCol), 255 - blue(grainCol));
  }
  background(bgCol);

  const t = frameCount * MORPH_SPEED;
  const m = MODE_M + sin(t) * 1.5;
  const n = MODE_N + cos(t * 0.7) * 1.5;

  push();
  translate(canvasW * 0.5, canvasH * 0.5);
  stroke(red(grainCol), green(grainCol), blue(grainCol), 190);
  strokeWeight(1.4);

  const halfW = innerW * 0.48;
  const halfH = innerH * 0.48;

  for (let g of grains) {
    const val = abs(chladni(g.x, g.y, m, n));
    if (val > 0.03) {
      g.x = constrain(g.x + random(-0.025, 0.025) * val, -1, 1);
      g.y = constrain(g.y + random(-0.025, 0.025) * val, -1, 1);
    }
    point(g.x * halfW, g.y * halfH);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch12_frame_" + nf(frameCount, 4), "png");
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
