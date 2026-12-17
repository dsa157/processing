/**
 * 2-11. Isometric Extruded Shadow Letters (black on black creative typography)
 * Projects display letterforms onto an isometric grid, extruding active blocks
 * in three dark grayscale values with rhythmic height modulation.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.11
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
const SHOW_GRID = false;      // default: false

// Sketch-specific parameters
const DISPLAY_TEXT = "BLK";   // default: "BLK"
const GRID_RES = 18;          // default: 18
const PULSE_SPEED = 0.03;     // default: 0.03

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
let blocks = [];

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

  const g = createGraphics(GRID_RES, GRID_RES);
  g.pixelDensity(1);
  g.background(0);
  g.fill(255);
  g.noStroke();
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  g.textSize(GRID_RES * 0.48);
  g.text(DISPLAY_TEXT, GRID_RES * 0.5, GRID_RES * 0.5);
  g.loadPixels();

  for (let r = 0; r < GRID_RES; r++) {
    for (let c = 0; c < GRID_RES; c++) {
      const active = g.pixels[(r * GRID_RES + c) * 4] > 120;
      blocks.push({ r, c, active, baseH: active ? 28 : 4, phase: (r + c) * 0.35 });
    }
  }
}

function drawIsoBox(cx, cy, size, h, topCol, leftCol, rightCol, edgeCol) {
  const dx = size * 0.866;
  const dy = size * 0.5;
  stroke(edgeCol);
  strokeWeight(SHOW_GRID ? 0.8 : 0.4);
  fill(topCol);
  quad(cx, cy - h, cx + dx, cy + dy - h, cx, cy + dy * 2 - h, cx - dx, cy + dy - h);
  fill(leftCol);
  quad(cx - dx, cy + dy - h, cx, cy + dy * 2 - h, cx, cy + dy * 2, cx - dx, cy + dy);
  fill(rightCol);
  quad(cx, cy + dy * 2 - h, cx + dx, cy + dy - h, cx + dx, cy + dy, cx, cy + dy * 2);
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let leftCol = color(pal[1]);
  let rightCol = color(pal[2]);
  let topCol = color(pal[3]);
  let edgeCol = color(pal[4]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    leftCol = color(255 - red(leftCol), 255 - green(leftCol), 255 - blue(leftCol));
    rightCol = color(255 - red(rightCol), 255 - green(rightCol), 255 - blue(rightCol));
    topCol = color(255 - red(topCol), 255 - green(topCol), 255 - blue(topCol));
    edgeCol = color(255 - red(edgeCol), 255 - green(edgeCol), 255 - blue(edgeCol));
  }
  background(bgCol);

  const size = min(innerW, innerH) / (GRID_RES * 2.1);
  const t = frameCount * PULSE_SPEED;

  push();
  translate(canvasW * 0.5, PADDING + innerH * 0.14);

  for (let b of blocks) {
    if (!b.active && !SHOW_GRID) continue;
    const cx = (b.c - b.r) * size * 0.866;
    const cy = (b.c + b.r) * size * 0.5;
    const h = b.active ? b.baseH + sin(t + b.phase) * 10 : 2;
    drawIsoBox(cx, cy, size, h, topCol, leftCol, rightCol, edgeCol);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch36_frame_" + nf(frameCount, 4), "png");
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
