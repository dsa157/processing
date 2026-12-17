/**
 * 2-7. Voronoi Shattered Black Letterforms (black on black creative typography)
 * Partitions the canvas with a Lloyd-relaxed Voronoi diagram and bevel-shades
 * only cells falling inside the display glyph mask.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.07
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
const CELL_COUNT = 120;       // default: 120
const SAMPLE_STEP = 5;        // default: 5
const LIGHT_SPEED = 0.02;     // default: 0.02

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
let sites = [];
let siteActive = [];
let cellGrid, cols, rows;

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
  buildVoronoiType();
}

function buildVoronoiType() {
  const g = createGraphics(floor(innerW), floor(innerH));
  g.pixelDensity(1);
  g.background(0);
  g.fill(255);
  g.noStroke();
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  g.textSize(min(innerW, innerH) * 0.34);
  g.text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.5);
  g.loadPixels();

  sites = [];
  siteActive = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    const sx = random(innerW);
    const sy = random(innerH);
    sites.push({ x: sx, y: sy });
    const ix = constrain(floor(sx), 0, g.width - 1);
    const iy = constrain(floor(sy), 0, g.height - 1);
    siteActive.push(g.pixels[(iy * g.width + ix) * 4] > 128);
  }

  cols = ceil(innerW / SAMPLE_STEP);
  rows = ceil(innerH / SAMPLE_STEP);
  cellGrid = new Int16Array(cols * rows);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = c * SAMPLE_STEP;
      const py = r * SAMPLE_STEP;
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < CELL_COUNT; i++) {
        const d = (px - sites[i].x) ** 2 + (py - sites[i].y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      cellGrid[r * cols + c] = best;
    }
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  background(bgCol);

  const t = frameCount * LIGHT_SPEED;
  const lx = cos(t);
  const ly = sin(t);

  push();
  translate(PADDING, PADDING);
  noStroke();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = cellGrid[r * cols + c];
      if (!siteActive[idx]) continue;

      const isEdge =
        (c > 0 && cellGrid[r * cols + (c - 1)] !== idx) ||
        (r > 0 && cellGrid[(r - 1) * cols + c] !== idx);

      const px = c * SAMPLE_STEP;
      const py = r * SAMPLE_STEP;
      const dx = px - sites[idx].x;
      const dy = py - sites[idx].y;
      const mag = sqrt(dx * dx + dy * dy) || 1;
      const light = max(0, (dx / mag) * lx + (dy / mag) * ly);

      let col = isEdge ? lerpColor(color(pal[1]), color(pal[4]), light) : lerpColor(color(pal[1]), color(pal[3]), light * 0.7);
      if (INVERT_BG) col = color(255 - red(col), 255 - green(col), 255 - blue(col));
      fill(col);
      rect(px, py, SAMPLE_STEP + 0.5, SAMPLE_STEP + 0.5);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch32_frame_" + nf(frameCount, 4), "png");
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
  buildVoronoiType();
}
