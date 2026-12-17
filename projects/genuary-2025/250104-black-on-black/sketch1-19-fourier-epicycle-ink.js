/**
 * 1-19. Fourier Epicycle Ink Traces (black on black)
 * Nested rotating Fourier epicycles drawing ghostly looping dark ink traces
 * with slow fade trails over a deep obsidian void.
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
const EPICYCLE_COUNT = 7;     // default: 7
const TRAIL_LENGTH = 500;     // default: 500
const ROTATION_SPEED = 0.025; // default: 0.025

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
let cycles = [];
let trail = [];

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

  const baseR = min(innerW, innerH) * 0.22;
  for (let i = 0; i < EPICYCLE_COUNT; i++) {
    cycles.push({
      radius: baseR * pow(0.62, i),
      freq: (i % 2 === 0 ? 1 : -1) * (i * 2 + 1),
      phase: random(TWO_PI)
    });
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let armCol = color(pal[2]);
  let traceCol = color(pal[4]);

  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    armCol = color(255 - red(armCol), 255 - green(armCol), 255 - blue(armCol));
    traceCol = color(255 - red(traceCol), 255 - green(traceCol), 255 - blue(traceCol));
  }
  background(bgCol);

  const t = frameCount * ROTATION_SPEED;
  let x = 0;
  let y = 0;

  push();
  translate(canvasW * 0.5, canvasH * 0.5);

  noFill();
  stroke(red(armCol), green(armCol), blue(armCol), 90);
  strokeWeight(0.8);
  for (let c of cycles) {
    const px = x;
    const py = y;
    const a = t * c.freq + c.phase;
    x += cos(a) * c.radius;
    y += sin(a) * c.radius;
    ellipse(px, py, c.radius * 2, c.radius * 2);
    line(px, py, x, y);
  }

  trail.push({ x, y });
  if (trail.length > TRAIL_LENGTH) trail.shift();

  for (let i = 1; i < trail.length; i++) {
    const alpha = map(i, 0, trail.length, 15, 210);
    stroke(red(traceCol), green(traceCol), blue(traceCol), alpha);
    strokeWeight(1.5);
    line(trail[i - 1].x, trail[i - 1].y, trail[i].x, trail[i].y);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch19_frame_" + nf(frameCount, 4), "png");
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
