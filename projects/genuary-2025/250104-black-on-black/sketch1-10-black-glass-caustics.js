/**
 * 1-10. Black Glass Caustics (black on black)
 * Overlapping Gerstner-like wave heightfield tracing refracted light convergence
 * as faint caustic lines across a dark obsidian floor.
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
const RAY_GRID = 44;          // default: 44
const REFRACT_STRENGTH = 24;  // default: 24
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
}

function waveHeight(u, v, t) {
  const w1 = sin(u * 9.0 + t * 1.1) * cos(v * 7.0 - t * 0.8);
  const w2 = sin((u + v) * 12.0 - t * 1.4) * 0.6;
  const w3 = noise(u * 4.5 + t * 0.2, v * 4.5 - t * 0.2) * 1.4;
  return w1 + w2 + w3;
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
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
      const gx = waveHeight(u + eps, v, t) - waveHeight(u - eps, v, t);
      const gy = waveHeight(u, v + eps, t) - waveHeight(u, v - eps, t);
      row.push({
        x: u * innerW + gx * REFRACT_STRENGTH,
        y: v * innerH + gy * REFRACT_STRENGTH
      });
    }
    pts.push(row);
  }

  let causticCol = color(pal[4]);
  if (INVERT_BG) {
    causticCol = color(255 - red(causticCol), 255 - green(causticCol), 255 - blue(causticCol));
  }

  push();
  translate(PADDING, PADDING);
  noFill();
  stroke(red(causticCol), green(causticCol), blue(causticCol), 42);
  strokeWeight(1.1);

  for (let r = 0; r < RAY_GRID; r++) {
    for (let c = 0; c < RAY_GRID; c++) {
      const p00 = pts[r][c];
      const p10 = pts[r][c + 1];
      const p01 = pts[r + 1][c];
      line(p00.x, p00.y, p10.x, p10.y);
      line(p00.x, p00.y, p01.x, p01.y);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch10_frame_" + nf(frameCount, 4), "png");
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
