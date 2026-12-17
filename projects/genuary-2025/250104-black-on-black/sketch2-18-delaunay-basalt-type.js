/**
 * 2-18. Delaunay Faceted Basalt Typography (black on black creative typography)
 * Jittered basalt mesh whose facets inside display letterforms are elevated
 * and shaded against a low orbiting light source over pure black.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.15.19.00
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
const DISPLAY_TEXT = "BLACK";  // default: "NOIR"
const FONT_FAMILY = "ARIAL BLACK"; // default: "Arial Black"
const MESH_COLS = 80;         // default: 22
const MESH_ROWS = 80;         // default: 22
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
let verts = [];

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
  buildMesh();
}

function buildMesh() {
  const g = createGraphics(200, 200);
  g.pixelDensity(1);
  g.background(0);
  g.fill(255);
  g.noStroke();
  g.textAlign(CENTER, CENTER);
  g.textFont(FONT_FAMILY);
  g.textStyle(BOLD);
  let sz = 68;
  g.textSize(sz);
  while (g.textWidth(DISPLAY_TEXT) > 180 && sz > 10) {
    sz *= 0.92;
    g.textSize(sz);
  }
  g.text(DISPLAY_TEXT, 100, 100);
  g.loadPixels();

  verts = [];
  for (let r = 0; r <= MESH_ROWS; r++) {
    const row = [];
    for (let c = 0; c <= MESH_COLS; c++) {
      const edge = r === 0 || r === MESH_ROWS || c === 0 || c === MESH_COLS;
      const u = (c + (edge ? 0 : random(-0.32, 0.32))) / MESH_COLS;
      const v = (r + (edge ? 0 : random(-0.32, 0.32))) / MESH_ROWS;
      const ix = constrain(floor(u * 199), 0, 199);
      const iy = constrain(floor(v * 199), 0, 199);
      const h = g.pixels[(iy * 200 + ix) * 4] / 255.0;
      row.push({ u, v, zBase: h * 0.45 + noise(c * 0.4, r * 0.4) * 0.2 });
    }
    verts.push(row);
  }
}

function drawFacet(p1, p2, p3, lx, ly, t, pal) {
  const x1 = p1.u * innerW, y1 = p1.v * innerH;
  const x2 = p2.u * innerW, y2 = p2.v * innerH;
  const x3 = p3.u * innerW, y3 = p3.v * innerH;

  const z1 = p1.zBase + 0.08 * sin(t + p1.u * 6);
  const z2 = p2.zBase + 0.08 * sin(t + p2.u * 6);
  const z3 = p3.zBase + 0.08 * sin(t + p3.u * 6);

  const ux = p2.u - p1.u, uy = p2.v - p1.v, uz = (z2 - z1) * 0.3;
  const vx = p3.u - p1.u, vy = p3.v - p1.v, vz = (z3 - z1) * 0.3;
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const mag = sqrt(nx * nx + ny * ny + nz * nz) || 1;
  const dot = max(0, (nx / mag) * lx + (ny / mag) * ly + abs(nz / mag) * 0.25);

  const elev = (p1.zBase + p2.zBase + p3.zBase) / 3.0;
  let col = lerpColor(color(pal[0]), color(pal[4]), constrain(dot * (0.4 + elev * 1.4), 0, 1));
  if (INVERT_BG) col = color(255 - red(col), 255 - green(col), 255 - blue(col));
  fill(col);
  stroke(SHOW_GRID ? color(pal[3]) : col);
  strokeWeight(SHOW_GRID ? 0.8 : 0.4);
  triangle(x1, y1, x2, y2, x3, y3);
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  background(bgCol);

  const t = frameCount * LIGHT_SPEED;
  const lx = cos(t) * 0.9;
  const ly = sin(t) * 0.9;

  push();
  translate(PADDING, PADDING);

  for (let r = 0; r < MESH_ROWS; r++) {
    for (let c = 0; c < MESH_COLS; c++) {
      const p00 = verts[r][c], p10 = verts[r][c + 1];
      const p01 = verts[r + 1][c], p11 = verts[r + 1][c + 1];
      drawFacet(p00, p10, p11, lx, ly, t, pal);
      drawFacet(p00, p11, p01, lx, ly, t, pal);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch43_frame_" + nf(frameCount, 4), "png");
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
