/**
 * Sketch 2-19: Hilbert Pipe Organ
 * Space-filling Hilbert curve routed through rotary valve hubs with
 * traveling pneumatic pressure waves in engraved ink.
 * Version: 2026.12.17.18.10.19
 */

// --- Parameters ---
const SEED = 219; // Default: 219
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 0; // Default: 0

const HILBERT_ORDER = 5; // Default: 4

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Engraved Organ | 1: Blueprint | 2: Terracotta | 3: Sage | 4: Nocturne | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F4EFE6", "#1C1B19", "#C84B31", "#3A5A6B", "#C89B3C"],
  ["#0E2433", "#E8F1F5", "#4DA8DA", "#98C1D9", "#EE6C4D"],
  ["#FAF0E6", "#261E19", "#B85D3B", "#52796F", "#D4A373"],
  ["#F0F4EF", "#1E261F", "#4A7C59", "#8FC0A9", "#C86D51"],
  ["#15161A", "#EDEAE4", "#E09F3E", "#5C80BC", "#9E2A2B"],
  ["#F0F0F0", "#181818", "#505050", "#828282", "#B5B5B5"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let pathPts = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  buildHilbert();
}

function hilbertIndexToXY(index, order) {
  let x = 0;
  let y = 0;
  for (let s = 1; s < (1 << order); s <<= 1) {
    const rx = 1 & (index >> 1);
    const ry = 1 & (index ^ rx);
    if (ry === 0) {
      if (rx === 1) {
        x = s - 1 - x;
        y = s - 1 - y;
      }
      const tmp = x;
      x = y;
      y = tmp;
    }
    x += s * rx;
    y += s * ry;
    index >>= 2;
  }
  return { x, y };
}

function buildHilbert() {
  pathPts = [];
  const n = 1 << HILBERT_ORDER;
  const total = n * n;
  const side = min(width, height) - PADDING * 2;
  const step = side / n;
  for (let i = 0; i < total; i++) {
    const pt = hilbertIndexToXY(i, HILBERT_ORDER);
    pathPts.push({ x: (pt.x + 0.5) * step, y: (pt.y + 0.5) * step });
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const side = min(width, height) - PADDING * 2;
  const ox = (width - side) * 0.5;
  const oy = (height - side) * 0.5;
  const t = (frameCount / ANIMATION_SPEED) * 1.4;

  push();
  translate(ox, oy);

  for (let i = 0; i < pathPts.length - 1; i++) {
    const a = pathPts[i];
    const b = pathPts[i + 1];
    const wave = 0.5 + 0.5 * sin(i * 0.25 - t * 2.5);
    stroke(lerpColor(color(fg), color(pal[2 + (i % 3)]), wave));
    strokeWeight(1.0 + wave * 4.5);
    line(a.x, a.y, b.x, b.y);

    if (i % 16 === 0) {
      fill(bg);
      stroke(fg);
      strokeWeight(1.0);
      circle(a.x, a.y, 10 + wave * 6);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-19-" + nf(frameCount, 4), "png");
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
  buildHilbert();
}
