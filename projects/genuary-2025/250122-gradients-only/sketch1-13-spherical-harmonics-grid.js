/**
 * Sketch 1-13: 3D Spherical Harmonics Grid
 * Version: 2026.12.17.15.33.13
 * Description: Latitude-longitude 3D sphere displaced radially by animated
 * spherical harmonics and shaded with smooth curvature-driven gradients.
 */

// --- PARAMETERS ---
const SEED = 1313; // Default: 1313
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const PALETTE_INDEX = 2; // Default: 2 (0-6)
const SHOW_GRID = false; // Default: false

const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30

const LAT_STEPS = 48; // Default: 48
const LON_STEPS = 64; // Default: 64
const BASE_RADIUS_RATIO = 0.28; // Default: 0.28
const HARMONIC_AMP = 0.36; // Default: 0.36
const M_LOBE = 4; // Default: 4
const N_LOBE = 3; // Default: 3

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
  const sc = w * activeCols.length;
  const i = floor(sc) % activeCols.length;
  const nextI = (i + 1) % activeCols.length;
  const f = sc - floor(sc);
  const eased = f * f * (3 - 2 * f);
  return lerpColor(activeCols[i], activeCols[nextI], eased);
}

function harmonicRadius(theta, phi, baseR, t) {
  const h1 = sin(M_LOBE * phi + t) * cos(N_LOBE * theta - t * 0.7);
  const h2 = cos((M_LOBE - 1) * theta + t * 0.5) * sin((N_LOBE + 1) * phi);
  return baseR * (1 + HARMONIC_AMP * (h1 * 0.6 + h2 * 0.4));
}

function draw() {
  background(bgCol);
  noLights();

  const t = (frameCount / ANIMATION_SPEED) * 0.55;
  const span = min(width, height) - PADDING * 2;
  const baseR = span * BASE_RADIUS_RATIO;

  push();
  rotateX(0.4 + sin(t * 0.4) * 0.3);
  rotateY(t * 0.35);

  if (SHOW_GRID) {
    stroke(255, 45);
    strokeWeight(1);
  } else {
    noStroke();
  }

  for (let i = 0; i < LAT_STEPS; i++) {
    const th0 = (i / LAT_STEPS) * PI;
    const th1 = ((i + 1) / LAT_STEPS) * PI;

    beginShape(TRIANGLE_STRIP);
    for (let j = 0; j <= LON_STEPS; j++) {
      const phi = (j / LON_STEPS) * TWO_PI;
      for (let row = 0; row < 2; row++) {
        const th = row === 0 ? th0 : th1;
        const r = harmonicRadius(th, phi, baseR, t);
        const x = r * sin(th) * cos(phi);
        const y = r * cos(th);
        const z = r * sin(th) * sin(phi);

        const rNorm = (r / baseR - (1 - HARMONIC_AMP)) / (2 * HARMONIC_AMP);
        const sweep = rNorm * 0.65 + (th / PI) * 0.35 - t * 0.15;
        fill(sampleGrad(sweep));
        vertex(x, y, z);
      }
    }
    endShape();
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
