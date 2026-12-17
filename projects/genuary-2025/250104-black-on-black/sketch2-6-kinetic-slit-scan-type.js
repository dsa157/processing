/**
 * 2-6. Kinetic Slit-Scan Monolith Type (black on black creative typography)
 * Slices a bold display word into horizontal strips offset in time via
 * layered Perlin noise and harmonic motion.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.06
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
const STRIP_COUNT = 44;       // default: 44
const SHIFT_AMP = 42;         // default: 42
const WAVE_SPEED = 0.025;     // default: 0.025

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
let typeGfx;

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
  buildTypeGfx();
}

function buildTypeGfx() {
  typeGfx = createGraphics(floor(innerW), floor(innerH));
  typeGfx.pixelDensity(1);
  typeGfx.clear();
  typeGfx.fill(255);
  typeGfx.noStroke();
  typeGfx.textAlign(CENTER, CENTER);
  typeGfx.textStyle(BOLD);
  typeGfx.textSize(min(innerW, innerH) * 0.28);
  typeGfx.text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.5);
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  background(bgCol);

  const t = frameCount * WAVE_SPEED;
  const stripH = innerH / STRIP_COUNT;

  push();
  translate(PADDING, PADDING);

  for (let i = 0; i < STRIP_COUNT; i++) {
    const sy = i * stripH;
    const n = noise(i * 0.14, t * 0.5);
    const dx = sin(t + i * 0.25) * SHIFT_AMP * n;
    const toneIdx = 1 + (i % 4);
    let tintCol = color(pal[toneIdx]);
    if (INVERT_BG) tintCol = color(255 - red(tintCol), 255 - green(tintCol), 255 - blue(tintCol));

    tint(tintCol);
    copy(typeGfx, 0, floor(sy), floor(innerW), ceil(stripH), floor(dx), floor(sy), floor(innerW), ceil(stripH));
    noTint();
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch31_frame_" + nf(frameCount, 4), "png");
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
  buildTypeGfx();
}
