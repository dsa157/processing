/**
 * Sketch 1-21: Curl-Noise Particle-Trail Gradient Grid
 * Version: 2026.12.17.15.33.21
 * Description: Grid-seeded divergence-free curl-noise ribbons rendered as
 * stroke-free soft alpha-gradient strips with sweeping chromatic trails.
 */

// --- PARAMETERS ---
const SEED = 2121; // Default: 2121
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const PALETTE_INDEX = 0; // Default: 0 (0-6)
const SHOW_GRID = false; // Default: false

const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30

const SEED_GRID = 7; // Default: 7
const TRAIL_LEN = 22; // Default: 22
const RIBBON_HALF_W = 14; // Default: 14
const CURL_SCALE = 0.0045; // Default: 0.0045
const STEP_SIZE = 5.5; // Default: 7.5
const MOTION_RATE = 0.06; // Default: 0.06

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

function curlVel(x, y, t) {
  const eps = 1.5;
  const n1 = noise((x + eps) * CURL_SCALE, y * CURL_SCALE, t);
  const n2 = noise((x - eps) * CURL_SCALE, y * CURL_SCALE, t);
  const n3 = noise(x * CURL_SCALE, (y + eps) * CURL_SCALE, t);
  const n4 = noise(x * CURL_SCALE, (y - eps) * CURL_SCALE, t);
  const dndy = (n3 - n4) / (2 * eps);
  const dndx = (n1 - n2) / (2 * eps);
  const mag = sqrt(dndy * dndy + dndx * dndx) + 1e-6;
  return { vx: dndy / mag, vy: -dndx / mag };
}

function sampleGrad(t, alphaVal) {
  const w = ((t % 1) + 1) % 1;
  const sc = w * (activeCols.length - 1);
  const i = floor(sc);
  const c = lerpColor(activeCols[i], activeCols[min(i + 1, activeCols.length - 1)], sc - i);
  c.setAlpha(alphaVal);
  return c;
}

function draw() {
  background(bgCol);
  noLights();

  const t = (frameCount / ANIMATION_SPEED) * MOTION_RATE;
  const span = min(width, height) - PADDING * 2;
  const cellS = (span * 0.85) / SEED_GRID;

  if (SHOW_GRID) {
    stroke(255, 35);
    noFill();
    for (let gy = 0; gy < SEED_GRID; gy++) {
      for (let gx = 0; gx < SEED_GRID; gx++) {
        const px = map(gx, 0, SEED_GRID - 1, -span * 0.4, span * 0.4);
        const py = map(gy, 0, SEED_GRID - 1, -span * 0.4, span * 0.4);
        rect(px - cellS * 0.5, py - cellS * 0.5, cellS, cellS);
      }
    }
  }
  noStroke();

  for (let gy = 0; gy < SEED_GRID; gy++) {
    for (let gx = 0; gx < SEED_GRID; gx++) {
      let px = map(gx, 0, SEED_GRID - 1, -span * 0.38, span * 0.38);
      let py = map(gy, 0, SEED_GRID - 1, -span * 0.38, span * 0.38);

      beginShape(TRIANGLE_STRIP);
      for (let s = 0; s < TRAIL_LEN; s++) {
        const v = curlVel(px, py, t);
        const nx = -v.vy;
        const ny = v.vx;
        const u = s / (TRAIL_LEN - 1);
        const w = sin(u * PI) * RIBBON_HALF_W;
        const sweep = u * 0.8 + (gx + gy) / (SEED_GRID * 2) - t * 0.6;
        const alphaV = sin(u * PI) * 210;

        fill(sampleGrad(sweep, alphaV));
        vertex(px + nx * w, py + ny * w, u * 25);
        fill(sampleGrad(sweep + 0.12, alphaV));
        vertex(px - nx * w, py - ny * w, u * 25);

        px += v.vx * STEP_SIZE;
        py += v.vy * STEP_SIZE;
      }
      endShape();
    }
  }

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
