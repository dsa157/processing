/**
 * 1-1. Outrenoir Specular Ridges (black on black)
 * Pierre Soulages-inspired dense parallel and diagonal incised ridges
 * shaded by a sweeping grazing-angle directional light.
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
const RIDGE_ROWS = 72;        // default: 72
const SEGMENTS_PER_ROW = 90;  // default: 90
const NOISE_SCALE = 0.014;    // default: 0.014
const RIDGE_AMPLITUDE = 9.0;  // default: 9.0
const MIN_STROKE_W = 1.2;     // default: 1.2
const MAX_STROKE_W = 4.6;     // default: 4.6
const LIGHT_SPEED = 0.018;    // default: 0.018
const SPECULAR_POWER = 3.5;   // default: 3.5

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

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bgHex = pal[0];
  let bgCol = color(bgHex);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
  background(bgCol);

  const t = frameCount * LIGHT_SPEED;
  const lightX = cos(t);
  const lightY = sin(t * 0.7);

  push();
  translate(PADDING, PADDING);

  const rowStep = innerH / RIDGE_ROWS;
  const segStep = innerW / SEGMENTS_PER_ROW;

  for (let r = 0; r < RIDGE_ROWS; r++) {
    const baseY = (r + 0.5) * rowStep;
    const isDiagonal = (r % 9 === 0);
    const angleBias = isDiagonal ? 0.14 : 0.0;

    for (let s = 0; s < SEGMENTS_PER_ROW; s++) {
      const x1 = s * segStep;
      const x2 = (s + 1) * segStep;
      const n1 = noise(x1 * NOISE_SCALE, baseY * NOISE_SCALE, 0.5);
      const n2 = noise(x2 * NOISE_SCALE, baseY * NOISE_SCALE, 0.5);

      const y1 = baseY + (n1 - 0.5) * RIDGE_AMPLITUDE + (x1 - innerW * 0.5) * angleBias;
      const y2 = baseY + (n2 - 0.5) * RIDGE_AMPLITUDE + (x2 - innerW * 0.5) * angleBias;

      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = sqrt(dx * dx + dy * dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      const spec = pow(max(0, nx * lightX + ny * lightY), SPECULAR_POWER);
      const cLow = color(pal[1]);
      const cHigh = color(pal[4]);
      let strokeCol = lerpColor(cLow, cHigh, spec);
      if (INVERT_BG) {
        strokeCol = color(255 - red(strokeCol), 255 - green(strokeCol), 255 - blue(strokeCol));
      }

      stroke(strokeCol);
      strokeWeight(lerp(MIN_STROKE_W, MAX_STROKE_W, n1));
      line(x1, y1, x2, y2);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch1_frame_" + nf(frameCount, 4), "png");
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
