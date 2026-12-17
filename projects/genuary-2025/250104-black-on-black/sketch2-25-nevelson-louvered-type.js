/**
 * 2-25. Nevelson Louvered Type Compartments (black on black creative typography)
 * Subdivides a display glyph mask with a BSP tree and fills each compartment
 * with angled dark louvers and orbiting cast shadows over pure black.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.25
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
const DISPLAY_TEXT = "BLK";   // default: "BLK"
const BSP_DEPTH = 5;          // default: 5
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
let boxes = [];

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
  buildCompartments();
}

function buildCompartments() {
  const g = createGraphics(200, 200);
  g.pixelDensity(1);
  g.background(0);
  g.fill(255);
  g.noStroke();
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  g.textSize(72);
  g.text(DISPLAY_TEXT, 100, 100);
  g.loadPixels();

  boxes = [];
  splitBox(0, 0, 1, 1, 0, g);
}

function splitBox(u, v, w, h, depth, g) {
  if (depth >= BSP_DEPTH) {
    const cx = constrain(floor((u + w * 0.5) * 199), 0, 199);
    const cy = constrain(floor((v + h * 0.5) * 199), 0, 199);
    const active = g.pixels[(cy * 200 + cx) * 4] > 128;
    boxes.push({ u, v, w, h, active, count: floor(random(3, 7)), horiz: random() > 0.5 });
    return;
  }
  const horiz = w < h ? true : (h < w ? false : random() > 0.5);
  const r = random(0.38, 0.62);
  if (horiz) {
    splitBox(u, v, w, h * r, depth + 1, g);
    splitBox(u, v + h * r, w, h * (1 - r), depth + 1, g);
  } else {
    splitBox(u, v, w * r, h, depth + 1, g);
    splitBox(u + w * r, v, w * (1 - r), h, depth + 1, g);
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let reliefCol = color(pal[2]);
  let rimCol = color(pal[4]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    reliefCol = color(255 - red(reliefCol), 255 - green(reliefCol), 255 - blue(reliefCol));
    rimCol = color(255 - red(rimCol), 255 - green(rimCol), 255 - blue(rimCol));
  }
  background(bgCol);

  const t = frameCount * LIGHT_SPEED;
  const sx = cos(t) * 3;
  const sy = sin(t) * 3;

  push();
  translate(PADDING, PADDING);

  for (let b of boxes) {
    const x = b.u * innerW + 2;
    const y = b.v * innerH + 2;
    const w = b.w * innerW - 4;
    const h = b.h * innerH - 4;

    if (SHOW_GRID) {
      noFill();
      stroke(pal[2]);
      strokeWeight(0.6);
      rect(x, y, w, h);
    }

    if (!b.active) continue;

    for (let i = 0; i < b.count; i++) {
      if (b.horiz) {
        const ly = y + (i * h) / b.count + 2;
        const lh = h / b.count - 4;
        noStroke();
        fill(bgCol);
        rect(x + sx, ly + sy, w, lh);
        fill(reliefCol);
        stroke(rimCol);
        strokeWeight(0.8);
        rect(x, ly, w, lh);
      } else {
        const lx = x + (i * w) / b.count + 2;
        const lw = w / b.count - 4;
        noStroke();
        fill(bgCol);
        rect(lx + sx, y + sy, lw, h);
        fill(reliefCol);
        stroke(rimCol);
        strokeWeight(0.8);
        rect(lx, y, lw, h);
      }
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch50_frame_" + nf(frameCount, 4), "png");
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
