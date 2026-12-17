/**
 * 1-14. Truchet Slate Interlock (black on black)
 * Multi-scale Truchet arcs and diagonals alternating deep slate fills
 * with beveled inner lines to suggest physical thickness.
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
const TILE_GRID = 10;         // default: 10
const PULSE_SPEED = 0.02;     // default: 0.02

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
let tiles = [];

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

  for (let r = 0; r < TILE_GRID; r++) {
    for (let c = 0; c < TILE_GRID; c++) {
      tiles.push({
        r, c,
        orient: floor(random(2)),
        phase: random(TWO_PI)
      });
    }
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let tileCol = color(pal[2]);
  let bevelCol = color(pal[4]);

  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    tileCol = color(255 - red(tileCol), 255 - green(tileCol), 255 - blue(tileCol));
    bevelCol = color(255 - red(bevelCol), 255 - green(bevelCol), 255 - blue(bevelCol));
  }
  background(bgCol);

  const cellW = innerW / TILE_GRID;
  const cellH = innerH / TILE_GRID;
  const t = frameCount * PULSE_SPEED;

  push();
  translate(PADDING, PADDING);

  for (let tile of tiles) {
    const x = tile.c * cellW;
    const y = tile.r * cellH;
    const glow = 0.5 + 0.5 * sin(t + tile.phase);

    push();
    translate(x + cellW * 0.5, y + cellH * 0.5);
    rotate(tile.orient * HALF_PI);

    if (SHOW_GRID) {
      noFill();
      stroke(bevelCol);
      strokeWeight(0.6);
      rect(-cellW * 0.5, -cellH * 0.5, cellW, cellH);
    }

    noFill();
    stroke(tileCol);
    strokeWeight(cellW * 0.32);
    arc(-cellW * 0.5, -cellH * 0.5, cellW, cellH, 0, HALF_PI);
    arc(cellW * 0.5, cellH * 0.5, cellW, cellH, PI, PI + HALF_PI);

    stroke(red(bevelCol), green(bevelCol), blue(bevelCol), 110 + 90 * glow);
    strokeWeight(1.5);
    arc(-cellW * 0.5, -cellH * 0.5, cellW, cellH, 0, HALF_PI);
    arc(cellW * 0.5, cellH * 0.5, cellW, cellH, PI, PI + HALF_PI);
    pop();
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch14_frame_" + nf(frameCount, 4), "png");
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
