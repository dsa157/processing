/**
 * 1-3. Velvet vs. Lacquer Voronoi Relief (black on black)
 * Lloyd-relaxed Voronoi cells alternating between matte stippled velvet
 * and smooth reflective dark lacquer with crisp specular rim lines.
 * Version: 2026.12.17.14.31.30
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
const CELL_COUNT = 26;        // default: 26
const RELAX_STEPS = 2;        // default: 2
const SAMPLE_STEP = 5;        // default: 5
const ORBIT_SPEED = 0.02;     // default: 0.02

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
let cellTypes = [];
let voronoiGrid = [];
let cols, rows;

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

  for (let i = 0; i < CELL_COUNT; i++) {
    sites.push({ x: random(innerW), y: random(innerH) });
    cellTypes.push(i % 2 === 0 ? 0 : 1);
  }
  relaxSites();
  buildGrid();
}

function relaxSites() {
  for (let step = 0; step < RELAX_STEPS; step++) {
    const sumX = new Array(CELL_COUNT).fill(0);
    const sumY = new Array(CELL_COUNT).fill(0);
    const counts = new Array(CELL_COUNT).fill(0);
    for (let y = 0; y < innerH; y += SAMPLE_STEP) {
      for (let x = 0; x < innerW; x += SAMPLE_STEP) {
        const idx = nearestSite(x, y);
        sumX[idx] += x;
        sumY[idx] += y;
        counts[idx]++;
      }
    }
    for (let i = 0; i < CELL_COUNT; i++) {
      if (counts[i] > 0) {
        sites[i].x = sumX[i] / counts[i];
        sites[i].y = sumY[i] / counts[i];
      }
    }
  }
}

function nearestSite(x, y) {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < CELL_COUNT; i++) {
    const dx = x - sites[i].x;
    const dy = y - sites[i].y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

function buildGrid() {
  cols = ceil(innerW / SAMPLE_STEP);
  rows = ceil(innerH / SAMPLE_STEP);
  voronoiGrid = new Int16Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      voronoiGrid[r * cols + c] = nearestSite(c * SAMPLE_STEP, r * SAMPLE_STEP);
    }
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
  background(bgCol);

  const t = frameCount * ORBIT_SPEED;
  const lx = cos(t);
  const ly = sin(t);

  push();
  translate(PADDING, PADDING);
  noStroke();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = voronoiGrid[r * cols + c];
      const isEdge =
        (c > 0 && voronoiGrid[r * cols + (c - 1)] !== idx) ||
        (r > 0 && voronoiGrid[(r - 1) * cols + c] !== idx);

      const px = c * SAMPLE_STEP;
      const py = r * SAMPLE_STEP;
      let col;

      if (isEdge) {
        const dx = px - sites[idx].x;
        const dy = py - sites[idx].y;
        const mag = sqrt(dx * dx + dy * dy) || 1;
        const rim = max(0, (dx / mag) * lx + (dy / mag) * ly);
        col = lerpColor(color(pal[1]), color(pal[4]), rim);
      } else if (cellTypes[idx] === 0) {
        const grain = noise(px * 0.25, py * 0.25);
        col = lerpColor(color(pal[0]), color(pal[2]), grain * 0.85);
      } else {
        const dx = (px - sites[idx].x) / (innerW * 0.35);
        const dy = (py - sites[idx].y) / (innerH * 0.35);
        const sheen = pow(max(0, 1 - sqrt(dx * dx + dy * dy)), 2) * (0.5 + 0.5 * (dx * lx + dy * ly));
        col = lerpColor(color(pal[1]), color(pal[3]), constrain(sheen, 0, 1));
      }

      if (INVERT_BG) {
        col = color(255 - red(col), 255 - green(col), 255 - blue(col));
      }
      fill(col);
      rect(px, py, SAMPLE_STEP + 0.5, SAMPLE_STEP + 0.5);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3_frame_" + nf(frameCount, 4), "png");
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
  buildGrid();
}
