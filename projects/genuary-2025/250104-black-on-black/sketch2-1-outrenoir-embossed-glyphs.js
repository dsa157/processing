/**
 * 2-1. Outrenoir Embossed Glyph Ridges (black on black creative typography)
 * Rasterizes bold display glyphs into an offscreen mask and carves parallel
 * horizontal ridges shaded by a sweeping grazing-angle directional light.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.01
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
const DISPLAY_TEXT = "NOIR";  // default: "NOIR"
const RIDGE_ROWS = 68;        // default: 68
const SEGMENTS_PER_ROW = 86;  // default: 86
const RIDGE_LIFT = 14.0;      // default: 14.0
const NOISE_SCALE = 0.015;    // default: 0.015
const LIGHT_SPEED = 0.022;    // default: 0.022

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
  maskGfx.textSize(min(innerW, innerH) * 0.34);
  maskGfx.text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.5);
  maskGfx.loadPixels();
}

function sampleMask(x, y) {
  const ix = constrain(floor(x), 0, maskGfx.width - 1);
  const iy = constrain(floor(y), 0, maskGfx.height - 1);
  return maskGfx.pixels[(iy * maskGfx.width + ix) * 4] / 255.0;
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
  background(bgCol);

  const t = frameCount * LIGHT_SPEED;
  const lx = cos(t);
  const ly = sin(t * 0.8);
  const rowStep = innerH / RIDGE_ROWS;
  const segStep = innerW / SEGMENTS_PER_ROW;

  push();
  translate(PADDING, PADDING);

  for (let r = 0; r < RIDGE_ROWS; r++) {
    const baseY = (r + 0.5) * rowStep;
    for (let s = 0; s < SEGMENTS_PER_ROW; s++) {
      const x1 = s * segStep;
      const x2 = (s + 1) * segStep;
      const m1 = sampleMask(x1, baseY);
      const m2 = sampleMask(x2, baseY);
      const n1 = noise(x1 * NOISE_SCALE, baseY * NOISE_SCALE);
      const n2 = noise(x2 * NOISE_SCALE, baseY * NOISE_SCALE);

      const y1 = baseY - m1 * RIDGE_LIFT + (n1 - 0.5) * 4;
      const y2 = baseY - m2 * RIDGE_LIFT + (n2 - 0.5) * 4;

      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = sqrt(dx * dx + dy * dy) || 1;
      const spec = pow(max(0, (-dy / len) * lx + (dx / len) * ly), 2.5);
      const tone = constrain(0.15 + m1 * 0.45 + spec * (0.25 + m1 * 0.45), 0, 1);

      let col = lerpColor(color(pal[1]), color(pal[4]), tone);
      if (INVERT_BG) {
        col = color(255 - red(col), 255 - green(col), 255 - blue(col));
      }
      stroke(col);
      strokeWeight(1.3 + m1 * 2.4);
      line(x1, y1, x2, y2);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch26_frame_" + nf(frameCount, 4), "png");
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
  buildMask();
}
