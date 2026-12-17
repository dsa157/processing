/**
 * 2-4. Moire Interference Letterform Screens (black on black creative typography)
 * Clips rotated high-frequency line lattices to positive and negative glyph
 * masks, producing shifting dark optical interference across letterforms.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.04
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
const DISPLAY_TEXT = "SHADE"; // default: "SHADE"
const LINE_STEP = 5;          // default: 5
const DRIFT_SPEED = 0.012;    // default: 0.012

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
  maskGfx.textSize(min(innerW, innerH) * 0.24);
  maskGfx.text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.5);
  maskGfx.loadPixels();
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let extCol = color(pal[1]);
  let intCol = color(pal[4]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    extCol = color(255 - red(extCol), 255 - green(extCol), 255 - blue(extCol));
    intCol = color(255 - red(intCol), 255 - green(intCol), 255 - blue(intCol));
  }
  background(bgCol);

  const t = frameCount * DRIFT_SPEED;
  const a1 = sin(t) * 0.06;
  const a2 = -sin(t * 0.7) * 0.08 + 0.06;

  push();
  translate(PADDING, PADDING);

  for (let y = 0; y < innerH; y += LINE_STEP) {
    for (let x = 0; x < innerW; x += LINE_STEP) {
      const ix = floor(x);
      const iy = floor(y);
      const inGlyph = maskGfx.pixels[(iy * maskGfx.width + ix) * 4] > 128;

      const u = (x - innerW * 0.5);
      const v = (y - innerH * 0.5);
      const w1 = sin((u * cos(a1) - v * sin(a1)) * 0.35 + t * 2.0);
      const w2 = sin((u * cos(a2) - v * sin(a2)) * 0.35 - t * 1.5);
      const moire = (w1 * w2 + 1) * 0.5;

      const c = inGlyph ? lerpColor(extCol, intCol, moire) : lerpColor(bgCol, extCol, moire * 0.7);
      noStroke();
      fill(c);
      rect(x, y, LINE_STEP + 0.4, LINE_STEP + 0.4);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch29_frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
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
  buildMask();
}
