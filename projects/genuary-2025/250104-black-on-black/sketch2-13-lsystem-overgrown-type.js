/**
 * 2-13. L-System Overgrown Black Type (black on black creative typography)
 * Grows botanical L-system tendrils anchored inside display glyph shapes
 * in layered dark grayscale lines over pure black.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.13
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
const DISPLAY_TEXT = "DARK";  // default: "DARK"
const PLANT_COUNT = 16;       // default: 16
const SWAY_SPEED = 0.02;      // default: 0.02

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
let lStr = "F";
let anchors = [];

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

  const rule = "F[+F]F[-F]F";
  for (let i = 0; i < 3; i++) {
    let next = "";
    for (let ch of lStr) next += ch === "F" ? rule : ch;
    lStr = next;
  }
  seedAnchors();
}

function seedAnchors() {
  const g = createGraphics(floor(innerW), floor(innerH));
  g.pixelDensity(1);
  g.background(0);
  g.fill(255);
  g.noStroke();
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  g.textSize(min(innerW, innerH) * 0.30);
  g.text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.5);
  g.loadPixels();

  anchors = [];
  for (let k = 0; k < PLANT_COUNT; k++) {
    for (let tries = 0; tries < 400; tries++) {
      const x = random(innerW);
      const y = random(innerH);
      if (g.pixels[(floor(y) * g.width + floor(x)) * 4] > 128) {
        anchors.push({ x, y, rot: random(-0.6, 0.6), len: random(2.5, 4.2) });
        break;
      }
    }
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let baseCol = color(pal[1]);
  let tipCol = color(pal[4]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    baseCol = color(255 - red(baseCol), 255 - green(baseCol), 255 - blue(baseCol));
    tipCol = color(255 - red(tipCol), 255 - green(tipCol), 255 - blue(tipCol));
  }
  background(bgCol);

  const t = frameCount * SWAY_SPEED;

  push();
  translate(PADDING, PADDING);

  // Subtle base silhouette
  fill(baseCol);
  noStroke();
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(min(innerW, innerH) * 0.30);
  text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.5);

  stroke(tipCol);
  strokeWeight(1.1);
  for (let a of anchors) {
    push();
    translate(a.x, a.y);
    rotate(a.rot);
    for (let ch of lStr) {
      if (ch === "F") {
        line(0, 0, 0, -a.len);
        translate(0, -a.len);
      } else if (ch === "+") {
        rotate(0.42 + sin(t) * 0.04);
      } else if (ch === "-") {
        rotate(-0.42 + cos(t) * 0.04);
      } else if (ch === "[") {
        push();
      } else if (ch === "]") {
        pop();
      }
    }
    pop();
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch38_frame_" + nf(frameCount, 4), "png");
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
  seedAnchors();
}
