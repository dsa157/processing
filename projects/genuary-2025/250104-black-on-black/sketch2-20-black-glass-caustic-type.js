/**
 * 2-20. Black Glass Caustic Refrac-Type (black on black creative typography)
 * Treats a blurred display glyph heightfield as a dark refractive lens,
 * tracing bent light rays into faint caustic lines over pure black.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.20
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
const RAY_GRID = 44;          // default: 44
const REFRACT_STRENGTH = 28;  // default: 28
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
  maskGfx.filter(BLUR, 7);
  maskGfx.loadPixels();
}

function sampleH(u, v, t) {
  const ix = constrain(floor(u * (maskGfx.width - 1)), 0, maskGfx.width - 1);
  const iy = constrain(floor(v * (maskGfx.height - 1)), 0, maskGfx.height - 1);
  const g = maskGfx.pixels[(iy * maskGfx.width + ix) * 4] / 255.0;
  return g + 0.15 * sin(u * 10 + t) * cos(v * 8 - t);
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let causticCol = color(pal[4]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    causticCol = color(255 - red(causticCol), 255 - green(causticCol), 255 - blue(causticCol));
  }
  background(bgCol);

  const t = frameCount * WAVE_SPEED;
  const eps = 0.015;
  const pts = [];

  for (let r = 0; r <= RAY_GRID; r++) {
    const row = [];
    for (let c = 0; c <= RAY_GRID; c++) {
      const u = c / RAY_GRID;
      const v = r / RAY_GRID;
      const gx = sampleH(u + eps, v, t) - sampleH(u - eps, v, t);
      const gy = sampleH(u, v + eps, t) - sampleH(u, v - eps, t);
      row.push({ x: u * innerW + gx * REFRACT_STRENGTH, y: v * innerH + gy * REFRACT_STRENGTH });
    }
    pts.push(row);
  }

  push();
  translate(PADDING, PADDING);
  stroke(red(causticCol), green(causticCol), blue(causticCol), 80);
  strokeWeight(1.1);
  for (let r = 0; r < RAY_GRID; r++) {
    for (let c = 0; c < RAY_GRID; c++) {
      line(pts[r][c].x, pts[r][c].y, pts[r][c + 1].x, pts[r][c + 1].y);
      line(pts[r][c].x, pts[r][c].y, pts[r + 1][c].x, pts[r + 1][c].y);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch45_frame_" + nf(frameCount, 4), "png");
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
