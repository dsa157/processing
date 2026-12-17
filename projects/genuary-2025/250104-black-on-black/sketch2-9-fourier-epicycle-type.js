/**
 * 2-9. Fourier Epicycle Calligraphic Ghosts (black on black creative typography)
 * Decomposes geometric letter paths via DFT and traces them with rotating
 * epicycles in dark grayscale ink with slow alpha fade trails.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.09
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
const HARMONICS = 14;         // default: 14
const TRAIL_MAX = 320;        // default: 320
const TRACE_SPEED = 0.03;     // default: 0.03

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
let dftTerms = [];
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
  computeGlyphDFT();
}

function computeGlyphDFT() {
  // Stylized geometric 'N' + 'O' continuous loop path
  const raw = [
    [-0.75, 0.45], [-0.75, -0.45], [-0.25, 0.45], [-0.25, -0.45],
    [0.05, -0.45], [0.45, -0.45], [0.65, -0.25], [0.65, 0.25],
    [0.45, 0.45], [0.15, 0.45], [0.05, 0.25], [0.05, -0.25],
    [-0.25, 0.45], [-0.55, 0.45]
  ];
  const samples = [];
  const sub = 6;
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    const b = raw[(i + 1) % raw.length];
    for (let s = 0; s < sub; s++) {
      const f = s / sub;
      samples.push({ x: lerp(a[0], b[0], f), y: lerp(a[1], b[1], f) });
    }
  }

  const N = samples.length;
  dftTerms = [];
  for (let k = -HARMONICS; k <= HARMONICS; k++) {
    let re = 0;
    let im = 0;
    for (let n = 0; n < N; n++) {
      const phi = (TWO_PI * k * n) / N;
      re += samples[n].x * cos(phi) + samples[n].y * sin(phi);
      im += samples[n].y * cos(phi) - samples[n].x * sin(phi);
    }
    re /= N;
    im /= N;
    dftTerms.push({ freq: k, amp: sqrt(re * re + im * im), phase: atan2(im, re) });
  }
  dftTerms.sort((a, b) => b.amp - a.amp);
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

  const t = frameCount * TRACE_SPEED;
  const scaleR = min(innerW, innerH) * 0.42;
  let x = 0;
  let y = 0;

  push();
  translate(canvasW * 0.5, canvasH * 0.5);

  noFill();
  stroke(red(armCol), green(armCol), blue(armCol), 120);
  strokeWeight(0.8);
  for (let term of dftTerms) {
    const px = x;
    const py = y;
    const angle = term.freq * t + term.phase;
    x += term.amp * scaleR * cos(angle);
    y += term.amp * scaleR * sin(angle);
    ellipse(px, py, term.amp * scaleR * 2, term.amp * scaleR * 2);
    line(px, py, x, y);
  }

  trail.push({ x, y });
  if (trail.length > TRAIL_MAX) trail.shift();

  for (let i = 1; i < trail.length; i++) {
    const a = map(i, 0, trail.length, 15, 220);
    stroke(red(traceCol), green(traceCol), blue(traceCol), a);
    strokeWeight(2.0);
    line(trail[i - 1].x, trail[i - 1].y, trail[i].x, trail[i].y);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch34_frame_" + nf(frameCount, 4), "png");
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
}
