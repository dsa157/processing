/**
 * Sketch 1-6: 3D Toroidal Moire Gradient Bands
 * Version: 2026.12.17.15.33.06
 * Description: Nested 3D tori rendered as high-resolution triangle strips with
 * translucent spectral gradients rotating at detuned speeds to trigger Moire bands.
 */

// --- PARAMETERS ---
const SEED = 606; // Default: 606
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const PALETTE_INDEX = 0; // Default: 0 (0-6)
const SHOW_GRID = false; // Default: false

const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30

const MAJOR_SEGMENTS = 72; // Default: 72
const MINOR_SEGMENTS = 32; // Default: 32
const TORUS_MAJOR_RATIO = 0.28; // Default: 0.28
const TORUS_MINOR_RATIO = 0.11; // Default: 0.11
const OUTER_SCALE = 1.18; // Default: 1.18
const TOROID_OPACITY = 1.0; // Default: 1.0 (0.0 - 1.0)
const DETUNE_RATIO = 1.37; // Default: 1.37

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

function sampleGrad(t, alphaVal) {
  const w = ((t % 1) + 1) % 1;
  const sc = w * activeCols.length;
  const i = floor(sc) % activeCols.length;
  const nextI = (i + 1) % activeCols.length;
  const f = sc - floor(sc);
  const eased = f * f * (3 - 2 * f);
  const c = lerpColor(activeCols[i], activeCols[nextI], eased);
  c.setAlpha(alphaVal);
  return c;
}

function drawGradientTorus(R, r, tOffset, alphaVal) {
  for (let i = 0; i < MAJOR_SEGMENTS; i++) {
    const u0 = (i / MAJOR_SEGMENTS) * TWO_PI;
    const u1 = ((i + 1) / MAJOR_SEGMENTS) * TWO_PI;

    beginShape(TRIANGLE_STRIP);
    for (let j = 0; j <= MINOR_SEGMENTS; j++) {
      const v = (j / MINOR_SEGMENTS) * TWO_PI;
      const cv = cos(v);
      const sv = sin(v);

      for (let k = 0; k < 2; k++) {
        const u = k === 0 ? u0 : u1;
        const x = (R + r * cv) * cos(u);
        const y = (R + r * cv) * sin(u);
        const z = r * sv;

        const bandWave = (u / TWO_PI) * 2.0 + (v / TWO_PI) * 1.0 + tOffset;
        fill(sampleGrad(bandWave, alphaVal));
        vertex(x, y, z);
      }
    }
    endShape();
  }
}

function draw() {
  background(bgCol);
  noLights();
  blendMode(BLEND);

  const t = (frameCount / ANIMATION_SPEED) * 0.4;
  const span = min(width, height) - PADDING * 2;
  const majR = span * TORUS_MAJOR_RATIO;
  const minR = span * TORUS_MINOR_RATIO;

  if (SHOW_GRID) {
    stroke(255, 45);
    strokeWeight(1);
  } else {
    noStroke();
  }

  const toroidAlpha = constrain(TOROID_OPACITY, 0, 1) * 255;

  push();
  rotateX(0.55 + sin(t * 0.6) * 0.25);
  rotateY(t * 0.45);
  drawGradientTorus(majR, minR, -t * 0.35, toroidAlpha);
  pop();

  push();
  rotateX(0.55 + cos(t * 0.5) * 0.3);
  rotateY(-t * 0.45 * DETUNE_RATIO);
  rotateZ(t * 0.25);
  drawGradientTorus(majR * OUTER_SCALE, minR * 0.92, t * 0.45, toroidAlpha);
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
