/**
 * Sketch 2-1: Hooke's Law Ink Loom
 * Vertical matrix of damped Hooke's law mass-spring chains anchored to
 * horizontal bars, rendered with dry-brush ink strokes that darken under compression.
 * Version: 2026.12.17.18.10.01
 */

// --- Parameters ---
const SEED = 201; // Default: 201
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 0; // Default: 0

const LOOM_COLS = 7; // Default: 11
const COIL_TURNS = 10; // Default: 10
const SPRING_K = 0.08; // Default: 0.08
const DAMPING = 0.992; // Default: 0.992

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Sumi & Ochre | 1: Prussian Press | 2: Terracotta Rag | 3: Sage Loom | 4: Nocturne Ink | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F4EFE6", "#1C1B19", "#C86D51", "#4F6D7A", "#C89B3C"],
  ["#EFF3F6", "#14213D", "#3A5A6B", "#D94E34", "#FCA311"],
  ["#FAF0E6", "#261E19", "#B85D3B", "#6B705C", "#D4A373"],
  ["#F0F4EF", "#1E261F", "#4A7C59", "#8FC0A9", "#C86D51"],
  ["#15161A", "#EDEAE4", "#E09F3E", "#5C80BC", "#9E2A2B"],
  ["#F0F0F0", "#181818", "#505050", "#828282", "#B5B5B5"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let springs = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  initSprings();
}

function initSprings() {
  springs = [];
  const innerH = height - PADDING * 2;
  const restLen = innerH * 0.5;
  for (let i = 0; i < LOOM_COLS; i++) {
    springs.push({
      y: restLen + sin(i * 0.7) * (innerH * 0.22),
      vy: random(-2, 2),
      rest: restLen,
      colIdx: 2 + (i % 3),
      phase: i * 0.55
    });
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const colStep = innerW / (LOOM_COLS + 1);
  const t = (frameCount / ANIMATION_SPEED) * 1.4;

  push();
  translate(PADDING, PADDING);

  // Top & bottom rigid loom bars
  stroke(fg);
  strokeWeight(2.0);
  line(0, 0, innerW, 0);
  line(0, innerH, innerW, innerH);

  for (let i = 0; i < springs.length; i++) {
    const sp = springs[i];
    const x = (i + 1) * colStep;
    const drive = sin(t + sp.phase) * 0.65;
    const force = -SPRING_K * (sp.y - sp.rest) + drive;
    sp.vy = (sp.vy + force) * DAMPING;
    sp.y = constrain(sp.y + sp.vy, 40, innerH - 40);

    const compression = constrain(map(sp.y, 40, innerH - 40, 1.0, 0.2), 0.2, 1.0);
    const coilAmp = map(compression, 0.2, 1.0, 8, 22);

    // Upper coiled spring (darkens & thickens under compression)
    const ink = color(fg);
    ink.setAlpha(map(compression, 0.2, 1.0, 120, 245));
    stroke(ink);
    strokeWeight(map(compression, 0.2, 1.0, 0.9, 2.8));
    noFill();
    beginShape();
    for (let s = 0; s <= COIL_TURNS * 8; s++) {
      const frac = s / (COIL_TURNS * 8);
      const cy = frac * sp.y;
      const cx = x + sin(frac * COIL_TURNS * TWO_PI) * coilAmp * sin(frac * PI);
      vertex(cx, cy);
    }
    endShape();

    // Lower tension tether
    stroke(pal[sp.colIdx]);
    strokeWeight(1.1);
    line(x, sp.y, x, innerH);

    // Mass weight bob
    fill(pal[sp.colIdx]);
    stroke(fg);
    strokeWeight(1.2);
    circle(x, sp.y, 18);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-1-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
  }
}

function windowResized() {
  resizeCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  initSprings();
}
