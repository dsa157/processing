/**
 * 2-5. Reaction-Diffusion Carved Type (black on black creative typography)
 * Pre-seeds a Gray-Scott reaction-diffusion grid along display glyph skeletons,
 * shading concentration gradients with an orbiting low-angle rim light.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.05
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
const DISPLAY_TEXT = "INK";   // default: "INK"
const RD_SIZE = 128;          // default: 128
const FEED_RATE = 0.055;      // default: 0.055
const KILL_RATE = 0.062;      // default: 0.062
const STEPS_PER_FRAME = 6;    // default: 6
const LIGHT_SPEED = 0.018;    // default: 0.018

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
let gridA, gridB, nextA, nextB;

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
  seedFromGlyphs();
}

function seedFromGlyphs() {
  const g = createGraphics(RD_SIZE, RD_SIZE);
  g.pixelDensity(1);
  g.background(0);
  g.fill(255);
  g.noStroke();
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  g.textSize(RD_SIZE * 0.42);
  g.text(DISPLAY_TEXT, RD_SIZE * 0.5, RD_SIZE * 0.5);
  g.loadPixels();

  const total = RD_SIZE * RD_SIZE;
  gridA = new Float32Array(total).fill(1.0);
  gridB = new Float32Array(total).fill(0.0);
  nextA = new Float32Array(total);
  nextB = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    if (g.pixels[i * 4] > 128 && random() < 0.35) {
      gridB[i] = 1.0;
    }
  }
}

function stepRD() {
  for (let y = 1; y < RD_SIZE - 1; y++) {
    for (let x = 1; x < RD_SIZE - 1; x++) {
      const i = y * RD_SIZE + x;
      const a = gridA[i];
      const b = gridB[i];
      const lapA = gridA[i - 1] * 0.2 + gridA[i + 1] * 0.2 + gridA[i - RD_SIZE] * 0.2 + gridA[i + RD_SIZE] * 0.2 +
        gridA[i - RD_SIZE - 1] * 0.05 + gridA[i - RD_SIZE + 1] * 0.05 + gridA[i + RD_SIZE - 1] * 0.05 + gridA[i + RD_SIZE + 1] * 0.05 - a;
      const lapB = gridB[i - 1] * 0.2 + gridB[i + 1] * 0.2 + gridB[i - RD_SIZE] * 0.2 + gridB[i + RD_SIZE] * 0.2 +
        gridB[i - RD_SIZE - 1] * 0.05 + gridB[i - RD_SIZE + 1] * 0.05 + gridB[i + RD_SIZE - 1] * 0.05 + gridB[i + RD_SIZE + 1] * 0.05 - b;
      const abb = a * b * b;
      nextA[i] = constrain(a + (lapA - abb + FEED_RATE * (1 - a)), 0, 1);
      nextB[i] = constrain(b + (0.5 * lapB + abb - (KILL_RATE + FEED_RATE) * b), 0, 1);
    }
  }
  [gridA, nextA] = [nextA, gridA];
  [gridB, nextB] = [nextB, gridB];
}

function draw() {
  for (let k = 0; k < STEPS_PER_FRAME; k++) stepRD();

  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  background(bgCol);

  const t = frameCount * LIGHT_SPEED;
  const lx = cos(t);
  const ly = sin(t);
  const cw = innerW / RD_SIZE;
  const ch = innerH / RD_SIZE;

  push();
  translate(PADDING, PADDING);
  noStroke();

  for (let y = 1; y < RD_SIZE - 1; y++) {
    for (let x = 1; x < RD_SIZE - 1; x++) {
      const i = y * RD_SIZE + x;
      const gx = gridB[i + 1] - gridB[i - 1];
      const gy = gridB[i + RD_SIZE] - gridB[i - RD_SIZE];
      const presence = constrain(gridB[i] * 3.5 + (abs(gx) + abs(gy)) * 4.0, 0, 1);
      if (presence <= 0.01) continue;
      const shade = constrain(((gx * lx + gy * ly) * 3.6 + gridB[i] * 0.65) * presence, 0, 1);
      let col = lerpColor(color(pal[0]), color(pal[4]), shade);
      if (INVERT_BG) col = color(255 - red(col), 255 - green(col), 255 - blue(col));
      fill(col);
      rect(x * cw, y * ch, cw + 0.5, ch + 0.5);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch30_frame_" + nf(frameCount, 4), "png");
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
