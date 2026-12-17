/**
 * 1-6. Reaction-Diffusion Bas-Relief (black on black)
 * Gray-Scott reaction-diffusion concentration gradient mapped to surface normals
 * and shaded with a low-angle rim light in deep monochrome values.
 * Version: 2026.12.17.14.34.00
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
const RD_SIZE = 200;          // default: 120
const FEED_RATE = 0.055;      // default: 0.055
const KILL_RATE = 0.062;      // default: 0.062
const DIFF_A = 1.1;           // default: 1.0
const DIFF_B = 0.5;           // default: 0.5
const STEPS_PER_FRAME = 16;    // default: 6
const LIGHT_SPEED = 0.015;    // default: 0.015
const STAGNATION_THRESHOLD = 0.00002; // default: 0.00012
const STAGNATION_FRAMES = 60; // default: 30
const WARMUP_FRAMES = 60;     // default: 60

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
let generationCount = 0;
let stagnantFrames = 0;
let genFrames = 0;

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

  const total = RD_SIZE * RD_SIZE;
  gridA = new Float32Array(total);
  gridB = new Float32Array(total);
  nextA = new Float32Array(total);
  nextB = new Float32Array(total);
  seedRD();
}

function seedRD() {
  gridA.fill(1.0);
  gridB.fill(0.0);
  stagnantFrames = 0;
  genFrames = 0;

  for (let s = 0; s < 14; s++) {
    const cx = floor(random(15, RD_SIZE - 15));
    const cy = floor(random(15, RD_SIZE - 15));
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        gridB[(cy + dy) * RD_SIZE + (cx + dx)] = 1.0;
      }
    }
  }
}

function stepRD() {
  let totalDelta = 0;
  for (let y = 1; y < RD_SIZE - 1; y++) {
    for (let x = 1; x < RD_SIZE - 1; x++) {
      const i = y * RD_SIZE + x;
      const a = gridA[i];
      const b = gridB[i];

      const lapA =
        gridA[i - 1] * 0.2 + gridA[i + 1] * 0.2 +
        gridA[i - RD_SIZE] * 0.2 + gridA[i + RD_SIZE] * 0.2 +
        gridA[i - RD_SIZE - 1] * 0.05 + gridA[i - RD_SIZE + 1] * 0.05 +
        gridA[i + RD_SIZE - 1] * 0.05 + gridA[i + RD_SIZE + 1] * 0.05 - a;

      const lapB =
        gridB[i - 1] * 0.2 + gridB[i + 1] * 0.2 +
        gridB[i - RD_SIZE] * 0.2 + gridB[i + RD_SIZE] * 0.2 +
        gridB[i - RD_SIZE - 1] * 0.05 + gridB[i - RD_SIZE + 1] * 0.05 +
        gridB[i + RD_SIZE - 1] * 0.05 + gridB[i + RD_SIZE + 1] * 0.05 - b;

      const abb = a * b * b;
      nextA[i] = constrain(a + (DIFF_A * lapA - abb + FEED_RATE * (1 - a)), 0, 1);
      const nb = constrain(b + (DIFF_B * lapB + abb - (KILL_RATE + FEED_RATE) * b), 0, 1);
      nextB[i] = nb;
      totalDelta += abs(nb - b);
    }
  }
  [gridA, nextA] = [nextA, gridA];
  [gridB, nextB] = [nextB, gridB];
  return totalDelta / (RD_SIZE * RD_SIZE);
}

function draw() {
  let lastDelta = 0;
  for (let k = 0; k < STEPS_PER_FRAME; k++) lastDelta = stepRD();
  genFrames++;

  if (genFrames > WARMUP_FRAMES) {
    if (lastDelta < STAGNATION_THRESHOLD) {
      stagnantFrames++;
      if (stagnantFrames >= STAGNATION_FRAMES) {
        generationCount++;
        randomSeed(SEED + generationCount * 101);
        noiseSeed(SEED + generationCount * 101);
        seedRD();
      }
    } else {
      stagnantFrames = 0;
    }
  }

  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
  background(bgCol);

  const t = frameCount * LIGHT_SPEED;
  const lx = cos(t);
  const ly = sin(t);
  const cellW = innerW / RD_SIZE;
  const cellH = innerH / RD_SIZE;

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
      if (INVERT_BG) {
        col = color(255 - red(col), 255 - green(col), 255 - blue(col));
      }
      fill(col);
      rect(x * cellW, y * cellH, cellW + 0.6, cellH + 0.6);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch6_frame_" + nf(frameCount, 4), "png");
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
