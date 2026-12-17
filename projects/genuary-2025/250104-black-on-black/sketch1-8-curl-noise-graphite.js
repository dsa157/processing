/**
 * 1-8. Curl-Noise Graphite Currents (black on black)
 * Thousands of fine particles advected through a divergence-free curl-noise
 * field, accumulating silky burnished graphite strokes on black paper.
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
const PARTICLE_COUNT = 1200;  // default: 1200
const CURL_SCALE = 0.0045;    // default: 0.0045
const STEP_SPEED = 1.6;       // default: 1.6
const STROKE_ALPHA = 18;      // default: 18
const EPSILON = 0.001;        // default: 0.001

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
let particles = [];
let initialized = false;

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

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      x: random(innerW),
      y: random(innerH),
      tone: floor(random(1, 5))
    });
  }
}

function curlAt(x, y, z) {
  const n1 = noise(x * CURL_SCALE, (y + EPSILON) * CURL_SCALE, z);
  const n2 = noise(x * CURL_SCALE, (y - EPSILON) * CURL_SCALE, z);
  const a = (n1 - n2) / (2 * EPSILON);

  const n3 = noise((x + EPSILON) * CURL_SCALE, y * CURL_SCALE, z);
  const n4 = noise((x - EPSILON) * CURL_SCALE, y * CURL_SCALE, z);
  const b = (n3 - n4) / (2 * EPSILON);

  return { vx: a * 0.012, vy: -b * 0.012 };
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  if (!initialized) {
    let bgCol = color(pal[0]);
    if (INVERT_BG) {
      bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    }
    background(bgCol);
    initialized = true;
  }

  const z = frameCount * 0.002;

  push();
  translate(PADDING, PADDING);

  for (let p of particles) {
    const px = p.x;
    const py = p.y;
    const v = curlAt(px, py, z);
    const mag = sqrt(v.vx * v.vx + v.vy * v.vy) || 1;
    p.x += (v.vx / mag) * STEP_SPEED;
    p.y += (v.vy / mag) * STEP_SPEED;

    if (p.x < 0 || p.x > innerW || p.y < 0 || p.y > innerH) {
      p.x = random(innerW);
      p.y = random(innerH);
      continue;
    }

    let c = color(pal[p.tone]);
    if (INVERT_BG) {
      c = color(255 - red(c), 255 - green(c), 255 - blue(c));
    }
    stroke(red(c), green(c), blue(c), STROKE_ALPHA);
    strokeWeight(1.1);
    line(px, py, p.x, p.y);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch8_frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= canvasW && mouseY >= 0 && mouseY <= canvasH) {
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
    initialized = false;
  }
}

function windowResized() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
  innerW = canvasW - PADDING * 2;
  innerH = canvasH - PADDING * 2;
  initialized = false;
}
