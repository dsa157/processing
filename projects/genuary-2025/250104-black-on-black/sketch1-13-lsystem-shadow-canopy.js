/**
 * 1-13. L-System Shadow Canopy (black on black)
 * Botanical L-system branching structure in deep charcoal over an obsidian
 * ground with soft radial ambient occlusion around branch intersections.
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
const L_ITERATIONS = 4;       // default: 4
const BASE_ANGLE = 23.0;      // default: 23.0
const SWAY_SPEED = 0.015;     // default: 0.015
const SWAY_AMP = 0.035;       // default: 0.035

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
let lSystemStr = "F";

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

  const rule = "FF+[+F-F-F]-[-F+F+F]";
  for (let i = 0; i < L_ITERATIONS; i++) {
    let next = "";
    for (let ch of lSystemStr) {
      next += ch === "F" ? rule : ch;
    }
    lSystemStr = next;
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let branchCol = color(pal[3]);
  let aoCol = color(pal[1]);

  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    branchCol = color(255 - red(branchCol), 255 - green(branchCol), 255 - blue(branchCol));
    aoCol = color(255 - red(aoCol), 255 - green(aoCol), 255 - blue(aoCol));
  }
  background(bgCol);

  const t = frameCount * SWAY_SPEED;
  const stepLen = innerH * 0.022;
  const baseRad = radians(BASE_ANGLE);

  push();
  translate(canvasW * 0.5, canvasH - PADDING);

  let depth = 0;
  for (let i = 0; i < lSystemStr.length; i++) {
    const ch = lSystemStr[i];
    if (ch === "F") {
      const w = max(0.7, 3.6 - depth * 0.45);
      stroke(red(aoCol), green(aoCol), blue(aoCol), 90);
      strokeWeight(w + 4);
      line(0, 0, 0, -stepLen);

      stroke(branchCol);
      strokeWeight(w);
      line(0, 0, 0, -stepLen);
      translate(0, -stepLen);
    } else if (ch === "+") {
      rotate(baseRad + sin(t + depth) * SWAY_AMP);
    } else if (ch === "-") {
      rotate(-baseRad + cos(t + depth) * SWAY_AMP);
    } else if (ch === "[") {
      push();
      depth++;
    } else if (ch === "]") {
      pop();
      depth--;
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch13_frame_" + nf(frameCount, 4), "png");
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
