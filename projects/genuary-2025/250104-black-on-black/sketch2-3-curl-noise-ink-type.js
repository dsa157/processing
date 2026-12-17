/**
 * 2-3. Curl-Noise Ink Dissolution (black on black creative typography)
 * Seeds particles inside display letterforms and advects them through a
 * divergence-free curl-noise field, dissolving typography into graphite currents.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.54.00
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
const DISPLAY_TEXT = "BLACK";  // default: "VOID"
const FONT_FAMILY = "Impact"; // default: "Arial Black"
const TEXT_SCALE = 0.24;      // default: 0.24
const PARTICLE_COUNT = 2000;  // default: 1400
const CURL_SCALE = 0.006;     // default: 0.006
const STEP_SPEED = 3.4;       // default: 1.4
const HORIZ_DRIFT = 0.08;     // default: 0.28
const CONTOUR_FOLLOW = 1.4;   // default: 1.4
const MIN_LIFE = 30;          // default: 24
const MAX_LIFE = 50;          // default: 64
const STROKE_ALPHA = 48;      // default: 48
const FADE_ALPHA = 10;        // default: 10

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
let initialized = false;
let maskGfx;
let glowGfx;
let particles = [];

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
  buildMaskAndParticles();
}

function buildMaskAndParticles() {
  maskGfx = createGraphics(floor(innerW), floor(innerH));
  maskGfx.pixelDensity(1);
  maskGfx.background(0);
  maskGfx.fill(255);
  maskGfx.noStroke();
  maskGfx.textAlign(CENTER, CENTER);
  maskGfx.textFont(FONT_FAMILY);
  maskGfx.textStyle(BOLD);
  maskGfx.textSize(min(innerW, innerH) * TEXT_SCALE);
  maskGfx.text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.5);
  maskGfx.loadPixels();

  glowGfx = createGraphics(floor(innerW), floor(innerH));
  glowGfx.pixelDensity(1);
  glowGfx.image(maskGfx, 0, 0);
  glowGfx.filter(BLUR, 12);
  glowGfx.loadPixels();

  particles = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push(spawnInside());
  }
}

function spawnInside() {
  for (let tries = 0; tries < 200; tries++) {
    const x = random(innerW);
    const y = random(innerH);
    const ix = floor(x);
    const iy = floor(y);
    if (maskGfx.pixels[(iy * maskGfx.width + ix) * 4] > 128) {
      const maxLife = floor(random(MIN_LIFE, MAX_LIFE));
      const dir = x < innerW * 0.5 ? -1 : 1;
      return { x, y, life: maxLife, maxLife, dir, tone: floor(random(2, 5)) };
    }
  }
  return { x: innerW * 0.5, y: innerH * 0.5, life: MAX_LIFE, maxLife: MAX_LIFE, dir: random() > 0.5 ? 1 : -1, tone: 3 };
}

function sampleGlow(x, y) {
  const ix = constrain(floor(x), 0, glowGfx.width - 1);
  const iy = constrain(floor(y), 0, glowGfx.height - 1);
  return glowGfx.pixels[(iy * glowGfx.width + ix) * 4] / 255.0;
}

function curlAt(x, y, z) {
  const eps = 0.001;
  const a = (noise(x * CURL_SCALE, (y + eps) * CURL_SCALE, z) - noise(x * CURL_SCALE, (y - eps) * CURL_SCALE, z)) / (2 * eps);
  const b = (noise((x + eps) * CURL_SCALE, y * CURL_SCALE, z) - noise((x - eps) * CURL_SCALE, y * CURL_SCALE, z)) / (2 * eps);
  return { vx: a, vy: -b };
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  if (!initialized) {
    background(bgCol);
    initialized = true;
  } else {
    noStroke();
    fill(red(bgCol), green(bgCol), blue(bgCol), FADE_ALPHA);
    rect(0, 0, canvasW, canvasH);
  }

  const z = frameCount * 0.003;
  push();
  translate(PADDING, PADDING);

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const px = p.x;
    const py = p.y;
    const v = curlAt(px, py, z);
    const mag = sqrt(v.vx * v.vx + v.vy * v.vy) || 1;
    const gx = sampleGlow(px + 2, py) - sampleGlow(px - 2, py);
    const gy = sampleGlow(px, py + 2) - sampleGlow(px, py - 2);
    const gMag = sqrt(gx * gx + gy * gy) || 1;
    const tx = (-gy / gMag) * CONTOUR_FOLLOW;
    const ty = (gx / gMag) * CONTOUR_FOLLOW;

    const vx = (v.vx / mag) * 0.65 + tx + p.dir * HORIZ_DRIFT;
    const vy = (v.vy / mag) * 0.65 + ty;
    p.x += vx * STEP_SPEED;
    p.y += vy * STEP_SPEED;
    p.life--;

    const lifeAlpha = (p.life / p.maxLife) * STROKE_ALPHA;
    let c = color(pal[p.tone]);
    if (INVERT_BG) c = color(255 - red(c), 255 - green(c), 255 - blue(c));
    stroke(red(c), green(c), blue(c), lifeAlpha);
    strokeWeight(1.1);
    line(px, py, p.x, p.y);

    if (p.life <= 0 || p.x < 0 || p.x > innerW || p.y < 0 || p.y > innerH) {
      particles[i] = spawnInside();
    }
  }

  // Overlay the display letters in pure black on top of the noise ink
  fill(bgCol);
  noStroke();
  textAlign(CENTER, CENTER);
  textFont(FONT_FAMILY);
  textStyle(BOLD);
  textSize(min(innerW, innerH) * TEXT_SCALE);
  text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.5);
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch28_frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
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
  buildMaskAndParticles();
  initialized = false;
}
