/**
 * 1-4. Moire Interference Striations (black on black)
 * Overlapping rotated high-frequency line lattices modulated by harmonic waves
 * to produce shifting optical interference in dark monochrome.
 * Click anywhere in the canvas to cycle through palettes.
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
const LATTICE_SPACING = 6;    // default: 6
const LAYER_COUNT = 3;        // default: 3
const DRIFT_SPEED = 0.008;    // default: 0.008
const WAVE_AMPLITUDE = 14.0;  // default: 14.0
const WAVE_FREQ = 0.02;       // default: 0.02
const LINE_ALPHA = 225;       // default: 225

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
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
  background(bgCol);

  const t = frameCount * DRIFT_SPEED;
  const diag = sqrt(innerW * innerW + innerH * innerH);

  push();
  translate(PADDING, PADDING);
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(0, 0, innerW, innerH);
  drawingContext.clip();

  translate(innerW * 0.5, innerH * 0.5);

  for (let layer = 0; layer < LAYER_COUNT; layer++) {
    const angle = (layer - 1) * 0.045 + sin(t + layer * 1.3) * 0.05;
    let lineCol = color(pal[layer + 2]);
    if (INVERT_BG) {
      lineCol = color(255 - red(lineCol), 255 - green(lineCol), 255 - blue(lineCol));
    }
    stroke(red(lineCol), green(lineCol), blue(lineCol), LINE_ALPHA);
    strokeWeight(1.4);
    noFill();

    push();
    rotate(angle);
    for (let x = -diag * 0.6; x <= diag * 0.6; x += LATTICE_SPACING) {
      beginShape();
      for (let y = -diag * 0.6; y <= diag * 0.6; y += 24) {
        const offset = sin(y * WAVE_FREQ + t * 2.0 + layer) * WAVE_AMPLITUDE;
        vertex(x + offset, y);
      }
      endShape();
    }
    pop();
  }

  drawingContext.restore();
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch4_frame_" + nf(frameCount, 4), "png");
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
