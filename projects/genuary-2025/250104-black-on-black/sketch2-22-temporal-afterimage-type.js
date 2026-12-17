/**
 * 2-22. Temporal Afterimage Kinetic Type (black on black creative typography)
 * Drifts soft-edged dark grayscale letterforms across a pure black field
 * with ultra-slow alpha decay, leaving overlapping ghost trails.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.15.23.30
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
const PALETTE_INDEX = 1;      // default: 0

// Sketch-specific parameters
const DISPLAY_TEXT = "BLACK";  // default: "NOIR"
const FONT_FAMILY = "Arial Black"; // default: "Arial Black"
const DRIFT_SPEED = 0.014;    // default: 0.014
const FADE_ALPHA = 9;         // default: 9
const OVERLAY_OFFSET_X = -5;  // default: -5
const OVERLAY_OFFSET_Y = -5;  // default: -5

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
  let bgCol = color(pal[0]);
  let formCol = color(pal[3]);
  let rimCol = color(pal[4]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    formCol = color(255 - red(formCol), 255 - green(formCol), 255 - blue(formCol));
    rimCol = color(255 - red(rimCol), 255 - green(rimCol), 255 - blue(rimCol));
  }

  if (!initialized) {
    background(bgCol);
    initialized = true;
  } else {
    noStroke();
    fill(red(bgCol), green(bgCol), blue(bgCol), FADE_ALPHA);
    rect(0, 0, canvasW, canvasH);
  }

  const t = frameCount * DRIFT_SPEED;
  const cx = canvasW * 0.5 + sin(t * 1.1) * (innerW * 0.22);
  const cy = canvasH * 0.5 + cos(t * 0.8) * (innerH * 0.22);

  push();
  translate(cx, cy);
  rotate(sin(t * 0.5) * 0.25);
  textAlign(CENTER, CENTER);
  textFont(FONT_FAMILY);
  textStyle(BOLD);
  textSize(min(innerW, innerH) * 0.24);
  fill(red(formCol), green(formCol), blue(formCol), 36);
  stroke(red(rimCol), green(rimCol), blue(rimCol), 55);
  strokeWeight(1.2);
  text(DISPLAY_TEXT, 0, 0);

  // Pure black text layer on top of the moving text
  fill(bgCol);
  noStroke();
  text(DISPLAY_TEXT, OVERLAY_OFFSET_X, OVERLAY_OFFSET_Y);
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch47_frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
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
