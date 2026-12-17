/**
 * Sketch 1-19: Wave-Equation Rippling Prism Grid
 * Version: 2026.12.17.15.33.19
 * Description: 2D damped wave equation simulated on a grid and mapped to
 * floating 3D gradient tiles tinted by wave slope and velocity.
 */

// --- PARAMETERS ---
const SEED = 1919; // Default: 1919
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const PALETTE_INDEX = 3; // Default: 3 (0-6)
const SHOW_GRID = false; // Default: false

const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30

const WAVE_GRID = 18; // Default: 18
const DAMPING = 0.965; // Default: 0.965
const DROP_INTERVAL = 24; // Default: 24
const HEIGHT_MULT = 52; // Default: 52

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

let curr, prev, nextBuf;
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
  initWave();
}

function initPalette() {
  const pal = PALETTES[paletteIdx % PALETTES.length];
  activeCols = pal.slice(1).map((hx) => color(hx));
  bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
}

function initWave() {
  const total = WAVE_GRID * WAVE_GRID;
  curr = new Float32Array(total);
  prev = new Float32Array(total);
  nextBuf = new Float32Array(total);
  curr[floor(WAVE_GRID / 2) * WAVE_GRID + floor(WAVE_GRID / 2)] = 2.0;
}

function stepWave() {
  if (frameCount % DROP_INTERVAL === 0) {
    const rx = floor(random(2, WAVE_GRID - 2));
    const ry = floor(random(2, WAVE_GRID - 2));
    curr[ry * WAVE_GRID + rx] = 2.2;
  }

  for (let y = 1; y < WAVE_GRID - 1; y++) {
    for (let x = 1; x < WAVE_GRID - 1; x++) {
      const idx = y * WAVE_GRID + x;
      const avg =
        (curr[idx - 1] + curr[idx + 1] + curr[idx - WAVE_GRID] + curr[idx + WAVE_GRID]) * 0.5;
      nextBuf[idx] = (avg - prev[idx]) * DAMPING;
    }
  }
  [prev, curr, nextBuf] = [curr, nextBuf, prev];
}

function sampleGrad(t) {
  const w = ((t % 1) + 1) % 1;
  const sc = w * (activeCols.length - 1);
  const i = floor(sc);
  return lerpColor(activeCols[i], activeCols[min(i + 1, activeCols.length - 1)], sc - i);
}

function draw() {
  stepWave();
  background(bgCol);
  noLights();

  const t = (frameCount / ANIMATION_SPEED) * 0.25;
  const span = min(width, height) - PADDING * 2;
  const tileS = (span * 0.8) / WAVE_GRID;
  const hw = tileS * 0.44;

  push();
  rotateX(0.68);
  rotateZ(sin(t * 0.4) * 0.2);

  if (SHOW_GRID) {
    stroke(255, 45);
    strokeWeight(1);
  } else {
    noStroke();
  }

  for (let y = 0; y < WAVE_GRID; y++) {
    for (let x = 0; x < WAVE_GRID; x++) {
      const val = curr[y * WAVE_GRID + x];
      const px = map(x, 0, WAVE_GRID - 1, -span * 0.38, span * 0.38);
      const py = map(y, 0, WAVE_GRID - 1, -span * 0.38, span * 0.38);
      const pz = val * HEIGHT_MULT;
      const sweep = val * 0.45 + (x + y) / (WAVE_GRID * 2) - t;

      push();
      translate(px, py, pz);
      beginShape(QUADS);
      fill(sampleGrad(sweep)); vertex(-hw, -hw, 0);
      fill(sampleGrad(sweep + 0.14)); vertex(hw, -hw, 0);
      fill(sampleGrad(sweep + 0.28)); vertex(hw, hw, 0);
      fill(sampleGrad(sweep + 0.14)); vertex(-hw, hw, 0);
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
