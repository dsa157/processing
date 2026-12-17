/**
 * 1-18. Delaunay Faceted Basalt (black on black)
 * Jittered basalt mesh triangulated into facets whose Z-normals are shaded
 * against a low orbiting light source.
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
const SHOW_GRID = false;      // default: false

// Sketch-specific parameters
const MESH_COLS = 14;         // default: 14
const MESH_ROWS = 14;         // default: 14
const JITTER_AMOUNT = 0.36;   // default: 0.36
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
let vertices = [];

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

  for (let r = 0; r <= MESH_ROWS; r++) {
    const row = [];
    for (let c = 0; c <= MESH_COLS; c++) {
      const edge = (r === 0 || r === MESH_ROWS || c === 0 || c === MESH_COLS);
      const jx = edge ? 0 : random(-JITTER_AMOUNT, JITTER_AMOUNT);
      const jy = edge ? 0 : random(-JITTER_AMOUNT, JITTER_AMOUNT);
      row.push({
        u: (c + jx) / MESH_COLS,
        v: (r + jy) / MESH_ROWS,
        zBase: noise(c * 0.35, r * 0.35)
      });
    }
    vertices.push(row);
  }
}

function drawFacet(p1, p2, p3, lx, ly, t, pal) {
  const x1 = p1.u * innerW, y1 = p1.v * innerH;
  const x2 = p2.u * innerW, y2 = p2.v * innerH;
  const x3 = p3.u * innerW, y3 = p3.v * innerH;

  const z1 = p1.zBase + 0.25 * sin(t + p1.u * 5);
  const z2 = p2.zBase + 0.25 * sin(t + p2.u * 5);
  const z3 = p3.zBase + 0.25 * sin(t + p3.u * 5);

  const ux = p2.u - p1.u, uy = p2.v - p1.v, uz = (z2 - z1) * 0.25;
  const vx = p3.u - p1.u, vy = p3.v - p1.v, vz = (z3 - z1) * 0.25;

  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const mag = sqrt(nx * nx + ny * ny + nz * nz) || 1;

  const dot = max(0, (nx / mag) * lx + (ny / mag) * ly + abs(nz / mag) * 0.35);
  let col = lerpColor(color(pal[0]), color(pal[4]), constrain(dot, 0, 1));
  if (INVERT_BG) {
    col = color(255 - red(col), 255 - green(col), 255 - blue(col));
  }
  fill(col);
  if (SHOW_GRID) {
    stroke(INVERT_BG ? 210 : 30);
    strokeWeight(0.8);
  } else {
    stroke(col);
    strokeWeight(0.5);
  }
  triangle(x1, y1, x2, y2, x3, y3);
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
  background(bgCol);

  const t = frameCount * LIGHT_SPEED;
  const lx = cos(t) * 0.85;
  const ly = sin(t) * 0.85;

  push();
  translate(PADDING, PADDING);

  for (let r = 0; r < MESH_ROWS; r++) {
    for (let c = 0; c < MESH_COLS; c++) {
      const p00 = vertices[r][c];
      const p10 = vertices[r][c + 1];
      const p01 = vertices[r + 1][c];
      const p11 = vertices[r + 1][c + 1];
      if ((r + c) % 2 === 0) {
        drawFacet(p00, p10, p11, lx, ly, t, pal);
        drawFacet(p00, p11, p01, lx, ly, t, pal);
      } else {
        drawFacet(p00, p10, p01, lx, ly, t, pal);
        drawFacet(p10, p11, p01, lx, ly, t, pal);
      }
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch18_frame_" + nf(frameCount, 4), "png");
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
}
