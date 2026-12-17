/**
 * 2-16. Hilbert-Curve Woven Typographic Tapestry (black on black creative typography)
 * Traces a continuous space-filling Hilbert curve, modulating stroke weight
 * and dark grayscale value whenever the line crosses a display glyph boundary.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.16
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
const HILBERT_ORDER = 5;      // default: 5
const WEAVE_SPEED = 0.025;    // default: 0.025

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
let pathPts = [];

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
  buildPath();
}

function hilbertPoint(index, order) {
  let x = 0;
  let y = 0;
  for (let s = 1; s < (1 << order); s <<= 1) {
    const rx = 1 & (index >> 1);
    const ry = 1 & (index ^ rx);
    if (ry === 0) {
      if (rx === 1) {
        x = s - 1 - x;
        y = s - 1 - y;
      }
      const tmp = x;
      x = y;
      y = tmp;
    }
    x += s * rx;
    y += s * ry;
    index >>= 2;
  }
  return { x, y };
}

function buildPath() {
  const n = 1 << HILBERT_ORDER;
  const g = createGraphics(n, n);
  g.pixelDensity(1);
  g.background(0);
  g.fill(255);
  g.noStroke();
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  g.textSize(n * 0.34);
  g.text(DISPLAY_TEXT, n * 0.5, n * 0.5);
  g.loadPixels();

  pathPts = [];
  const total = n * n;
  for (let i = 0; i < total; i++) {
    const p = hilbertPoint(i, HILBERT_ORDER);
    const inGlyph = g.pixels[(p.y * n + p.x) * 4] > 120;
    pathPts.push({ u: (p.x + 0.5) / n, v: (p.y + 0.5) / n, inGlyph });
  }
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

  const t = frameCount * WEAVE_SPEED;

  push();
  translate(PADDING, PADDING);
  noFill();

  for (let i = 0; i < pathPts.length - 1; i++) {
    const a = pathPts[i];
    const b = pathPts[i + 1];
    const active = a.inGlyph || b.inGlyph;
    const pulse = 0.7 + 0.3 * sin(i * 0.1 + t);
    stroke(active ? lerpColor(color(pal[2]), intCol, pulse) : extCol);
    strokeWeight(active ? 2.6 : 0.9);
    line(a.u * innerW, a.v * innerH, b.u * innerW, b.v * innerH);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch41_frame_" + nf(frameCount, 4), "png");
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
}
