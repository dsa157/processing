/**
 * 2-12. Acoustic Chladni Glyph Resonance (black on black creative typography)
 * Blends 2D Chladni standing-wave equations with a glyph mask so dark
 * powder settles into both nodal lines and typographic valleys.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.12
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
const GRAIN_COUNT = 5200;     // default: 5200
const MORPH_SPEED = 0.01;     // default: 0.01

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
  buildMask();

  for (let i = 0; i < GRAIN_COUNT; i++) {
    grains.push({ x: random(-1, 1), y: random(-1, 1) });
  }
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

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let grainCol = color(pal[4]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    grainCol = color(255 - red(grainCol), 255 - green(grainCol), 255 - blue(grainCol));
  }
  background(bgCol);

  const t = frameCount * MORPH_SPEED;
  const m = 3 + sin(t) * 1.4;
  const n = 5 + cos(t * 0.8) * 1.4;

  push();
  translate(canvasW * 0.5, canvasH * 0.5);
  stroke(red(grainCol), green(grainCol), blue(grainCol), 200);
  strokeWeight(1.4);

  const hw = innerW * 0.48;
  const hh = innerH * 0.48;

  for (let g of grains) {
    const px = constrain(floor((g.x * 0.5 + 0.5) * maskGfx.width), 0, maskGfx.width - 1);
    const py = constrain(floor((g.y * 0.5 + 0.5) * maskGfx.height), 0, maskGfx.height - 1);
    const inGlyph = maskGfx.pixels[(py * maskGfx.width + px) * 4] > 128;

    const c = abs(cos(n * PI * g.x) * cos(m * PI * g.y) - cos(m * PI * g.x) * cos(n * PI * g.y));
    const amp = inGlyph ? c * 0.25 : c;
    if (amp > 0.035) {
      g.x = constrain(g.x + random(-0.025, 0.025) * amp, -1, 1);
      g.y = constrain(g.y + random(-0.025, 0.025) * amp, -1, 1);
    }
    point(g.x * hw, g.y * hh);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch37_frame_" + nf(frameCount, 4), "png");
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
