/**
 * Sketch 1-16: Harmonic Pendulum Wave Grid
 * Version: 2026.12.17.15.33.16
 * Description: A 3D matrix of oscillating gradient planes whose frequencies
 * increment across rows and columns like a physical pendulum wave.
 */

// --- PARAMETERS ---
const SEED = 1616; // Default: 1616
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const PALETTE_INDEX = 0; // Default: 0 (0-6)
const SHOW_GRID = false; // Default: false

const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30

const PENDULUM_COLS = 10; // Default: 10
const PENDULUM_ROWS = 10; // Default: 10
const BASE_FREQ = 0.6; // Default: 0.6
const FREQ_STEP = 0.055; // Default: 0.055
const SWING_AMP = 1.1; // Default: 1.1

// Palette names:
// 0: Solar Flare (Kuler)
// 1: Neon Reef (Kuler)
// 2: Nordic Aurora (Kuler)
// 3: Velvet Dusk (Kuler)
// 4: Citrus Bloom (Kuler)
// 5: Studio Grayscale
// 6: Pure Monochrome
const PALETTES = [
  ["#120B24", "#FF3366", "#FF7733", "#FFD166", "#06D6A0"],
  ["#081426", "#00F5D4", "#00BBF9", "#9B5DE5", "#F15BB5"],
  ["#0B132B", "#1C2541", "#3A506B", "#5BC0BE", "#B8F2E6"],
  ["#1A1025", "#5B2A86", "#9A4C95", "#F07167", "#FED9B7"],
  ["#181D13", "#2D6A4F", "#74C69D", "#F4A261", "#E76F51"],
  ["#141414", "#444444", "#777777", "#AAAAAA", "#EAEAEA"],
  ["#000000", "#FFFFFF", "#000000", "#FFFFFF", "#000000"]
];

let activeCols = [];
let bgCol;
let paletteIdx = PALETTE_INDEX;

function setup() {
  const w = min(windowWidth, MAX_WIDTH);
  const h = min(windowHeight, MAX_HEIGHT);
  createCanvas(w, h, WEBGL);
  randomSeed(SEED);
  noiseSeed(SEED);
  initPalette();
}

function initPalette() {
  const pal = PALETTES[paletteIdx % PALETTES.length];
  activeCols = pal.slice(1).map((hx) => color(hx));
  bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
}

function sampleGrad(t) {
  const w = ((t % 1) + 1) % 1;
  const sc = w * (activeCols.length - 1);
  const i = floor(sc);
  return lerpColor(activeCols[i], activeCols[min(i + 1, activeCols.length - 1)], sc - i);
}

function draw() {
  background(bgCol);
  noLights();

  const t = (frameCount / ANIMATION_SPEED) * 0.8;
  const span = min(width, height) - PADDING * 2;
  const cellW = (span * 0.82) / PENDULUM_COLS;
  const cellH = (span * 0.82) / PENDULUM_ROWS;

  push();
  rotateX(0.42);

  if (SHOW_GRID) {
    stroke(255, 45);
    strokeWeight(1);
  } else {
    noStroke();
  }

  for (let gy = 0; gy < PENDULUM_ROWS; gy++) {
    for (let gx = 0; gx < PENDULUM_COLS; gx++) {
      const idx = gy * PENDULUM_COLS + gx;
      const freq = BASE_FREQ + idx * FREQ_STEP * 0.25;
      const ang = sin(t * freq) * SWING_AMP;
      const px = map(gx, 0, PENDULUM_COLS - 1, -span * 0.38, span * 0.38);
      const py = map(gy, 0, PENDULUM_ROWS - 1, -span * 0.38, span * 0.38);

      const sweep = (gx + gy) / (PENDULUM_COLS + PENDULUM_ROWS) + sin(t * freq) * 0.25 - t * 0.08;
      const cA = sampleGrad(sweep);
      const cB = sampleGrad(sweep + 0.38);

      push();
      translate(px, py, 0);
      rotateY(ang);
      rotateX(ang * 0.5);

      const hw = cellW * 0.42;
      const hh = cellH * 0.42;
      beginShape(QUADS);
      fill(cA); vertex(-hw, -hh, 0);
      fill(cA); vertex(hw, -hh, 0);
      fill(cB); vertex(hw, hh, 0);
      fill(cB); vertex(-hw, hh, 0);
      endShape();
      pop();
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("frame-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function windowResized() {
  resizeCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    paletteIdx = (paletteIdx + 1) % PALETTES.length;
    initPalette();
  }
}
