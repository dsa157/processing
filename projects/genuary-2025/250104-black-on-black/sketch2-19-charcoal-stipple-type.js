/**
 * 2-19. Charcoal Stipple Attractor Letterforms (black on black creative typography)
 * Importance-samples a dense stipple cloud biased toward display glyph interiors,
 * building typographic value purely through dot density over pure black.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.19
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
const DISPLAY_TEXT = "BLACK"; // default: "BLACK"
const DOTS_PER_FRAME = 1400;  // default: 1400
const DOT_ALPHA = 34;         // default: 34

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
let maskGfx;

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
  buildMask();
}

function buildMask() {
  maskGfx = createGraphics(floor(innerW), floor(innerH));
  maskGfx.pixelDensity(1);
  maskGfx.background(0);
  maskGfx.fill(255);
  maskGfx.noStroke();
  maskGfx.textAlign(CENTER, CENTER);
  maskGfx.textStyle(BOLD);
  maskGfx.textSize(min(innerW, innerH) * 0.25);
  maskGfx.text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.5);
  maskGfx.filter(BLUR, 4);
  maskGfx.loadPixels();
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  if (!initialized) {
    let bgCol = color(pal[0]);
    if (INVERT_BG) bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    background(bgCol);
    initialized = true;
  }

  let dotCol = color(pal[4]);
  if (INVERT_BG) dotCol = color(255 - red(dotCol), 255 - green(dotCol), 255 - blue(dotCol));

  push();
  translate(PADDING, PADDING);
  stroke(red(dotCol), green(dotCol), blue(dotCol), DOT_ALPHA);
  strokeWeight(1.1);

  for (let i = 0; i < DOTS_PER_FRAME; i++) {
    const x = random(innerW);
    const y = random(innerH);
    const val = maskGfx.pixels[(floor(y) * maskGfx.width + floor(x)) * 4] / 255.0;
    if (random() < val * 0.85 + 0.04) {
      point(x, y);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch44_frame_" + nf(frameCount, 4), "png");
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
  buildMask();
  initialized = false;
}
