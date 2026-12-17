/**
 * Sketch 2-10: Convex-Hull Tension Struts
 * Oscillating spring-masses wrapped in a dynamically computed convex hull
 * rendered as inked architectural drafting struts with charcoal shading.
 * Version: 2026.12.17.18.16.44
 */

// --- Parameters ---
const SEED = 210; // Default: 210
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 0; // Default: 0

const CLUSTER_COUNT = 11; // Default: 3
const MASSES_PER_CLUSTER = 9; // Default: 9

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Charcoal Draft | 1: Blueprint | 2: Terracotta | 3: Sage Ink | 4: Nocturne | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F4EFE6", "#1C1B19", "#C84B31", "#3A5A6B", "#C89B3C"],
  ["#0E2433", "#E8F1F5", "#4DA8DA", "#98C1D9", "#EE6C4D"],
  ["#FAF0E6", "#261E19", "#B85D3B", "#52796F", "#D4A373"],
  ["#F0F4EF", "#1E261F", "#4A7C59", "#8FC0A9", "#C86D51"],
  ["#15161A", "#EDEAE4", "#E09F3E", "#5C80BC", "#9E2A2B"],
  ["#F0F0F0", "#181818", "#505050", "#828282", "#B5B5B5"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let clusters = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  initClusters();
}

function initClusters() {
  clusters = [];
  const side = min(width, height) - PADDING * 2;
  const cols = ceil(sqrt(CLUSTER_COUNT));
  const rows = ceil(CLUSTER_COUNT / cols);
  const cellW = side / cols;
  const cellH = side / rows;
  const spread = min(cellW, cellH) * 0.36;

  // Build shuffled grid cells so clusters distribute evenly across the canvas
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({ r, c });
    }
  }
  for (let i = cells.length - 1; i > 0; i--) {
    const j = floor(random(i + 1));
    const tmp = cells[i];
    cells[i] = cells[j];
    cells[j] = tmp;
  }

  for (let k = 0; k < CLUSTER_COUNT; k++) {
    const pts = [];
    const cell = cells[k];
    const cx = (cell.c + 0.5) * cellW + random(-cellW * 0.14, cellW * 0.14);
    const cy = (cell.r + 0.5) * cellH + random(-cellH * 0.14, cellH * 0.14);
    for (let i = 0; i < MASSES_PER_CLUSTER; i++) {
      pts.push({
        bx: constrain(cx + random(-spread, spread), 24, side - 24),
        by: constrain(cy + random(-spread, spread), 24, side - 24),
        rx: random(14, min(46, spread * 0.6)),
        ry: random(14, min(46, spread * 0.6)),
        fx: random(0.6, 1.4),
        fy: random(0.6, 1.4),
        ph: random(TWO_PI)
      });
    }
    clusters.push({ pts, colIdx: 2 + (k % 3) });
  }
}

function convexHull(points) {
  const sorted = points.slice().sort((a, b) => a.x === b.x ? a.y - b.y : a.x - b.x);
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [];
  for (let p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const side = min(width, height) - PADDING * 2;
  const ox = (width - side) * 0.5;
  const oy = (height - side) * 0.5;
  const t = (frameCount / ANIMATION_SPEED) * 0.85;

  push();
  translate(ox, oy);

  for (let cl of clusters) {
    const live = cl.pts.map((p) => ({
      x: constrain(p.bx + cos(t * p.fx + p.ph) * p.rx, 10, side - 10),
      y: constrain(p.by + sin(t * p.fy + p.ph) * p.ry, 10, side - 10)
    }));

    const hull = convexHull(live);

    // Charcoal wash inside hull
    const wash = color(pal[cl.colIdx]);
    wash.setAlpha(55);
    fill(wash);
    stroke(fg);
    strokeWeight(1.5);
    beginShape();
    for (let h of hull) vertex(h.x, h.y);
    endShape(CLOSE);

    // Internal spring struts & mass nodes
    stroke(fg);
    strokeWeight(0.6);
    for (let i = 0; i < live.length; i++) {
      const a = live[i];
      const b = live[(i + 1) % live.length];
      line(a.x, a.y, b.x, b.y);
    }
    fill(pal[cl.colIdx]);
    noStroke();
    for (let p of live) circle(p.x, p.y, 7);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-10-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
  }
}

function windowResized() {
  resizeCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  randomSeed(SEED);
  initClusters();
}
