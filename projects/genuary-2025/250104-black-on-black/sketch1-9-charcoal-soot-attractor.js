/**
 * 1-9. Charcoal-on-Soot Stipple Attractor (black on black)
 * Clifford strange attractor plotted with jittered micro-dots whose density
 * defines subtle value transitions from deep soot to dark charcoal.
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
const DOTS_PER_FRAME = 2200;  // default: 2200
const ATTR_A = -1.7;          // default: -1.7
const ATTR_B = 1.8;           // default: 1.8
const ATTR_C = -0.9;          // default: -0.9
const ATTR_D = -0.4;          // default: -0.4
const DOT_ALPHA = 20;         // default: 20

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
let ax = 0.1;
let ay = 0.1;
let initialized = false;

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
  if (!initialized) {
    let bgCol = color(pal[0]);
    if (INVERT_BG) {
      bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    }
    background(bgCol);
    initialized = true;
  }

  const drift = sin(frameCount * 0.005) * 0.04;
  const scaleX = innerW * 0.22;
  const scaleY = innerH * 0.22;

  push();
  translate(canvasW * 0.5, canvasH * 0.5);

  let dotCol = color(pal[3]);
  if (INVERT_BG) {
    dotCol = color(255 - red(dotCol), 255 - green(dotCol), 255 - blue(dotCol));
  }
  stroke(red(dotCol), green(dotCol), blue(dotCol), DOT_ALPHA);
  strokeWeight(1);

  for (let i = 0; i < DOTS_PER_FRAME; i++) {
    const nx = sin((ATTR_A + drift) * ay) + ATTR_C * cos((ATTR_A + drift) * ax);
    const ny = sin(ATTR_B * ax) + ATTR_D * cos(ATTR_B * ay);
    ax = nx;
    ay = ny;
    point(ax * scaleX + random(-0.6, 0.6), ay * scaleY + random(-0.6, 0.6));
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch9_frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= canvasW && mouseY >= 0 && mouseY <= canvasH) {
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
    initialized = false;
  }
}

function windowResized() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
  innerW = canvasW - PADDING * 2;
  innerH = canvasH - PADDING * 2;
  initialized = false;
}
