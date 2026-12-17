/**
 * 1-24. Kintsugi-in-Reverse: Shadow Seams (black on black)
 * Radial Voronoi-shattered dark monolith fragments separated over a pure
 * black void with subtle bevel highlights along the fracture seams.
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
const SHARD_COUNT = 22;       // default: 22
const SAMPLE_STEP = 4;        // default: 4
const BREATHE_SPEED = 0.02;   // default: 0.02
const MAX_SEPARATION = 14;    // default: 14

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
let shards = [];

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

  for (let i = 0; i < SHARD_COUNT; i++) {
    const a = random(TWO_PI);
    const r = random(0.05, 0.42);
    shards.push({
      x: (0.5 + cos(a) * r) * innerW,
      y: (0.5 + sin(a) * r) * innerH,
      dx: cos(a),
      dy: sin(a)
    });
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let shardCol = color(pal[1]);
  let bevelCol = color(pal[3]);

  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    shardCol = color(255 - red(shardCol), 255 - green(shardCol), 255 - blue(shardCol));
    bevelCol = color(255 - red(bevelCol), 255 - green(bevelCol), 255 - blue(bevelCol));
  }
  background(bgCol);

  const sep = (0.35 + 0.65 * (0.5 + 0.5 * sin(frameCount * BREATHE_SPEED))) * MAX_SEPARATION;
  const cx = innerW * 0.5;
  const cy = innerH * 0.5;
  const maxR = min(innerW, innerH) * 0.44;

  push();
  translate(PADDING, PADDING);
  noStroke();

  for (let y = 0; y < innerH; y += SAMPLE_STEP) {
    for (let x = 0; x < innerW; x += SAMPLE_STEP) {
      let best = 0;
      let d1 = Infinity;
      let d2 = Infinity;
      for (let i = 0; i < SHARD_COUNT; i++) {
        const sx = shards[i].x + shards[i].dx * sep;
        const sy = shards[i].y + shards[i].dy * sep;
        const d = sqrt((x - sx) ** 2 + (y - sy) ** 2);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          best = i;
        } else if (d < d2) {
          d2 = d;
        }
      }

      const distCenter = sqrt((x - cx - shards[best].dx * sep) ** 2 + (y - cy - shards[best].dy * sep) ** 2);
      if (distCenter > maxR) continue;

      const seam = d2 - d1;
      if (seam < 3.5 + sep * 0.4) {
        continue;
      } else if (seam < 7.5 + sep * 0.4) {
        fill(bevelCol);
      } else {
        fill(shardCol);
      }
      rect(x, y, SAMPLE_STEP + 0.5, SAMPLE_STEP + 0.5);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch24_frame_" + nf(frameCount, 4), "png");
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
