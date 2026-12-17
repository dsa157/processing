/**
 * 2-17. Signed Distance Field Beveled Black Type (black on black creative typography)
 * Computes a smooth-minimum 2D SDF for geometric letterforms and shades
 * them with Fresnel rim lighting over pure black.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.17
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
const SDF_STEP = 5;           // default: 5
const SMOOTH_K = 0.08;        // default: 0.08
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

function smin(a, b, k) {
  const h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

function sdSeg(px, py, ax, ay, bx, by, r) {
  const pax = px - ax, pay = py - ay;
  const bax = bx - ax, bay = by - ay;
  const h = constrain((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  return sqrt((pax - bax * h) ** 2 + (pay - bay * h) ** 2) - r;
}

function typeSDF(x, y, t) {
  const sway = sin(t) * 0.03;
  // Geometric "N" + "O"
  const n1 = sdSeg(x, y, -0.62, 0.35, -0.62, -0.35, 0.07);
  const n2 = sdSeg(x, y, -0.62, -0.35, -0.22, 0.35, 0.07);
  const n3 = sdSeg(x, y, -0.22, 0.35, -0.22, -0.35, 0.07);
  const dN = smin(smin(n1, n2, SMOOTH_K), n3, SMOOTH_K);

  const dO = abs(sqrt((x - 0.34 - sway) ** 2 + y ** 2) - 0.28) - 0.075;
  return smin(dN, dO, SMOOTH_K);
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  background(bgCol);

  const t = frameCount * ORBIT_SPEED;
  const lx = cos(t * 1.1);
  const ly = sin(t * 1.1);
  const eps = 0.01;

  push();
  translate(PADDING, PADDING);
  noStroke();

  for (let y = 0; y < innerH; y += SDF_STEP) {
    for (let x = 0; x < innerW; x += SDF_STEP) {
      const u = (x / innerW) * 2 - 1;
      const v = (y / innerH) * 2 - 1;
      const d = typeSDF(u, v, t);
      if (d < 0.025) {
        const gx = typeSDF(u + eps, v, t) - typeSDF(u - eps, v, t);
        const gy = typeSDF(u, v + eps, t) - typeSDF(u, v - eps, t);
        const len = sqrt(gx * gx + gy * gy) || 1;
        const rim = exp(-abs(d) * 20.0) * (0.4 + 0.6 * max(0, (gx / len) * lx + (gy / len) * ly));
        let col = lerpColor(color(pal[1]), color(pal[4]), constrain(rim, 0, 1));
        if (INVERT_BG) col = color(255 - red(col), 255 - green(col), 255 - blue(col));
        fill(col);
        rect(x, y, SDF_STEP + 0.5, SDF_STEP + 0.5);
      }
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch42_frame_" + nf(frameCount, 4), "png");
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
