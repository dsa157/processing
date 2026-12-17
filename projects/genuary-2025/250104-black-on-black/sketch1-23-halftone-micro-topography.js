/**
 * 1-23. Halftone Micro-Dot Topography (black on black)
 * Multi-octave Perlin elevation map rendered as a rotated halftone grid
 * of dark charcoal circles over obsidian ground.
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
const DOT_SPACING = 11;       // default: 11
const NOISE_FREQ = 0.008;     // default: 0.008
const DRIFT_SPEED = 0.006;    // default: 0.006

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
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let dotCol = color(pal[3]);

  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    dotCol = color(255 - red(dotCol), 255 - green(dotCol), 255 - blue(dotCol));
  }
  background(bgCol);

  const t = frameCount * DRIFT_SPEED;

  push();
  translate(PADDING, PADDING);

  for (let y = DOT_SPACING * 0.5; y < innerH; y += DOT_SPACING) {
    for (let x = DOT_SPACING * 0.5; x < innerW; x += DOT_SPACING) {
      const n = noise(x * NOISE_FREQ, y * NOISE_FREQ, t);
      const r = map(n, 0.15, 0.85, 0.8, DOT_SPACING * 0.88, true);

      if (SHOW_GRID) {
        noFill();
        stroke(INVERT_BG ? 220 : 28);
        strokeWeight(0.5);
        rect(x - DOT_SPACING * 0.5, y - DOT_SPACING * 0.5, DOT_SPACING, DOT_SPACING);
      }

      noStroke();
      fill(dotCol);
      ellipse(x, y, r, r);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch23_frame_" + nf(frameCount, 4), "png");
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
