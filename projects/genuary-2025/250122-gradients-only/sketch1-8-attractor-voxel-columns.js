/**
 * Sketch 1-8: Attractor-Guided 3D Voxel Columns
 * Version: 2026.12.17.15.33.08
 * Description: A 3D grid of vertical columns whose heights and per-vertex
 * gradients respond to a rotating Lorenz strange attractor.
 */

// --- PARAMETERS ---
const SEED = 808; // Default: 808
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const PALETTE_INDEX = 2; // Default: 2 (0-6)
const SHOW_GRID = false; // Default: false

const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30

const COL_GRID = 25; // Default: 11
const MIN_COL_H = 18; // Default: 18
const MAX_COL_H = 175; // Default: 175
const LORENZ_SIGMA = 10; // Default: 10
const LORENZ_RHO = 28; // Default: 28
const LORENZ_BETA = 8 / 3; // Default: 8 / 3
const ATTRACTOR_INFLUENCE = 120; // Default: 120
const DRAG_ROTATE_SPEED = 0.008; // Default: 0.008

// Palette names:
// 0: Solar Flare (Kuler)
// 1: Neon Reef (Kuler)
// 2: Nordic Aurora (Kuler)
// 3: Velvet Dusk (Kuler)
// 4: Citrus Bloom (Kuler)
// 5: Studio Grayscale
// 6: Pure Monochrome
const PALETTES = [
  ["#120B24", "#FF3366", "#FF7733", "#FFD166", "#06D6A0"],
  ["#081426", "#00F5D4", "#00BBF9", "#9B5DE5", "#F15BB5"],
  ["#0B132B", "#1C2541", "#3A506B", "#5BC0BE", "#B8F2E6"],
  ["#1A1025", "#5B2A86", "#9A4C95", "#F07167", "#FED9B7"],
  ["#181D13", "#2D6A4F", "#74C69D", "#F4A261", "#E76F51"],
  ["#141414", "#444444", "#777777", "#AAAAAA", "#EAEAEA"],
  ["#000000", "#FFFFFF", "#000000", "#FFFFFF", "#000000"]
];

let lx = 0.1, ly = 0, lz = 0;
let trail = [];
let activeCols = [];
let bgCol;
let paletteIdx = PALETTE_INDEX;
let camRotX = 0.68;
let camRotY = 0;
let pressX = 0;
let pressY = 0;

function setup() {
  const w = min(windowWidth, MAX_WIDTH);
  const h = min(windowHeight, MAX_HEIGHT);
  createCanvas(w, h, WEBGL);
  randomSeed(SEED);
  noiseSeed(SEED);
  initPalette();
  for (let i = 0; i < 60; i++) stepLorenz();
}

function initPalette() {
  const pal = PALETTES[paletteIdx % PALETTES.length];
  activeCols = pal.slice(1).map((hx) => color(hx));
  bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
}

function stepLorenz() {
  const dt = 0.009;
  const dx = LORENZ_SIGMA * (ly - lx) * dt;
  const dy = (lx * (LORENZ_RHO - lz) - ly) * dt;
  const dz = (lx * ly - LORENZ_BETA * lz) * dt;
  lx += dx;
  ly += dy;
  lz += dz;
  trail.push({ x: lx * 6, y: ly * 6, z: (lz - 25) * 4 });
  if (trail.length > 35) trail.shift();
}

function sampleGrad(t) {
  const w = ((t % 1) + 1) % 1;
  const sc = w * activeCols.length;
  const i = floor(sc) % activeCols.length;
  const nextI = (i + 1) % activeCols.length;
  const f = sc - floor(sc);
  const eased = f * f * (3 - 2 * f);
  return lerpColor(activeCols[i], activeCols[nextI], eased);
}

function drawGradColumn(w, h, cTop, cBot) {
  const hw = w * 0.5;
  beginShape(QUADS);
  // Top
  fill(cTop); vertex(-hw, -h, -hw);
  fill(cTop); vertex(hw, -h, -hw);
  fill(cTop); vertex(hw, -h, hw);
  fill(cTop); vertex(-hw, -h, hw);
  // Sides
  fill(cTop); vertex(-hw, -h, hw); fill(cTop); vertex(hw, -h, hw);
  fill(cBot); vertex(hw, 0, hw); fill(cBot); vertex(-hw, 0, hw);

  fill(cTop); vertex(hw, -h, hw); fill(cTop); vertex(hw, -h, -hw);
  fill(cBot); vertex(hw, 0, -hw); fill(cBot); vertex(hw, 0, hw);

  fill(cTop); vertex(hw, -h, -hw); fill(cTop); vertex(-hw, -h, -hw);
  fill(cBot); vertex(-hw, 0, -hw); fill(cBot); vertex(hw, 0, -hw);

  fill(cTop); vertex(-hw, -h, -hw); fill(cTop); vertex(-hw, -h, hw);
  fill(cBot); vertex(-hw, 0, hw); fill(cBot); vertex(-hw, 0, -hw);
  endShape();
}

function draw() {
  stepLorenz();
  background(bgCol);
  noLights();

  const t = (frameCount / ANIMATION_SPEED) * 0.25;
  const span = min(width, height) - PADDING * 2;
  const step = (span * 0.65) / COL_GRID;
  const colW = step * 0.78;
  const head = trail[trail.length - 1];

  push();
  translate(0, span * 0.14, 0);
  rotateX(camRotX);
  rotateY(camRotY + t * 0.55);

  if (SHOW_GRID) {
    stroke(255, 45);
    strokeWeight(1);
  } else {
    noStroke();
  }

  for (let gx = 0; gx < COL_GRID; gx++) {
    for (let gz = 0; gz < COL_GRID; gz++) {
      const px = map(gx, 0, COL_GRID - 1, -span * 0.3, span * 0.3);
      const pz = map(gz, 0, COL_GRID - 1, -span * 0.3, span * 0.3);
      const d = dist(px, pz, head.x, head.y);
      const prox = exp(-d / ATTRACTOR_INFLUENCE);
      const h = lerp(MIN_COL_H, MAX_COL_H, prox);
      const sweep = prox * 0.45 + (gx + gz) / (COL_GRID * 2) - t * 0.22;

      push();
      translate(px, 0, pz);
      drawGradColumn(colW, h, sampleGrad(sweep), sampleGrad(sweep + 0.35));
      pop();
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("frame-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function windowResized() {
  resizeCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
}

function mousePressed() {
  pressX = mouseX;
  pressY = mouseY;
}

function mouseDragged() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    camRotY += (mouseX - pmouseX) * DRAG_ROTATE_SPEED;
    camRotX -= (mouseY - pmouseY) * DRAG_ROTATE_SPEED;
  }
}

function mouseReleased() {
  if (
    dist(pressX, pressY, mouseX, mouseY) < 6 &&
    mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height
  ) {
    paletteIdx = (paletteIdx + 1) % PALETTES.length;
    initPalette();
  }
}
