/**
 * 1-20. Worley-Noise Obsidian Bubbles (black on black)
 * Cellular Worley noise (F2 - F1) sculpting smooth viscous obsidian domes
 * with dark valley seams and subtle dome highlights.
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
const FEATURE_POINTS = 18;    // default: 18
const PIXEL_STEP = 6;         // default: 6
const DRIFT_SPEED = 0.35;     // default: 0.35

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
let pts = [];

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

  for (let i = 0; i < FEATURE_POINTS; i++) {
    pts.push({
      x: random(innerW),
      y: random(innerH),
      vx: random(-DRIFT_SPEED, DRIFT_SPEED),
      vy: random(-DRIFT_SPEED, DRIFT_SPEED)
    });
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
  background(bgCol);

  for (let p of pts) {
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < 0 || p.x > innerW) p.vx *= -1;
    if (p.y < 0 || p.y > innerH) p.vy *= -1;
  }

  push();
  translate(PADDING, PADDING);
  noStroke();

  for (let y = 0; y < innerH; y += PIXEL_STEP) {
    for (let x = 0; x < innerW; x += PIXEL_STEP) {
      let d1 = Infinity;
      let d2 = Infinity;
      for (let i = 0; i < FEATURE_POINTS; i++) {
        const dx = x - pts[i].x;
        const dy = y - pts[i].y;
        const d = sqrt(dx * dx + dy * dy);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }
      const val = constrain((d2 - d1) / (innerW * 0.16), 0, 1);
      let col = lerpColor(color(pal[0]), color(pal[4]), pow(val, 1.4));
      if (INVERT_BG) {
        col = color(255 - red(col), 255 - green(col), 255 - blue(col));
      }
      fill(col);
      rect(x, y, PIXEL_STEP + 0.5, PIXEL_STEP + 0.5);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch20_frame_" + nf(frameCount, 4), "png");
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
