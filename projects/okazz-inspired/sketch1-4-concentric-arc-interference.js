/**
 * Sketch 1-4: Concentric Arc Interference
 * Hexagonal wave emitters rendering phase-aligned concentric arc segments
 * at intersections, producing emergent textile-like interference.
 * Version: 2026.12.17.16.56.04
 */

// --- Parameters ---
const SEED = 204; // Default: 204
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 3; // Default: 3
const SHOW_GRID = false; // Default: false

const EMITTER_SPACING = 150; // Default: 150
const RINGS_PER_EMITTER = 11; // Default: 11
const RING_STEP = 16; // Default: 16
const ARC_SEGMENTS = 36; // Default: 36

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Linen & Indigo | 1: Terracotta Loom | 2: Glacier Mint | 3: Dusk Velvet | 4: Amber Noir | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F6F3EC", "#1C2541", "#3A506B", "#5BC0BE", "#E07A5F"],
  ["#FAF0E6", "#2B2D42", "#D90429", "#8D99AE", "#EF233C"],
  ["#EDF2F4", "#1B4332", "#2D6A4F", "#52B788", "#95D5B2"],
  ["#1A1423", "#F2E9E4", "#9A8C98", "#C9ADA7", "#F28482"],
  ["#121212", "#F5F5F5", "#F4A261", "#E76F51", "#2A9D8F"],
  ["#F3F3F3", "#191919", "#505050", "#808080", "#B0B0B0"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let emitters = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  noiseSeed(SEED);
  initEmitters();
}

function initEmitters() {
  emitters = [];
  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const rowH = EMITTER_SPACING * 0.866;
  let row = 0;
  for (let y = rowH * 0.5; y <= innerH - rowH * 0.25; y += rowH) {
    const xOff = (row % 2 === 0) ? EMITTER_SPACING * 0.5 : EMITTER_SPACING;
    for (let x = xOff; x <= innerW - EMITTER_SPACING * 0.25; x += EMITTER_SPACING) {
      emitters.push({
        x,
        y,
        phase: random(TWO_PI),
        colIdx: 2 + (emitters.length % 3)
      });
    }
    row++;
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const t = (frameCount / ANIMATION_SPEED) * 0.8;
  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;

  push();
  translate(PADDING, PADDING);

  if (SHOW_GRID) {
    stroke(fg);
    strokeWeight(0.3);
    for (let e of emitters) {
      line(e.x - 8, e.y, e.x + 8, e.y);
      line(e.x, e.y - 8, e.x, e.y + 8);
    }
  }

  noFill();
  for (let e of emitters) {
    const col = color(pal[e.colIdx]);
    for (let rIdx = 1; rIdx <= RINGS_PER_EMITTER; rIdx++) {
      const r = ((rIdx * RING_STEP + t * 14) % (RINGS_PER_EMITTER * RING_STEP)) + 8;
      const alpha = map(r, 8, RINGS_PER_EMITTER * RING_STEP, 210, 30);

      for (let s = 0; s < ARC_SEGMENTS; s++) {
        const a0 = (s / ARC_SEGMENTS) * TWO_PI;
        const a1 = ((s + 0.72) / ARC_SEGMENTS) * TWO_PI;
        const mx = e.x + cos(a0) * r;
        const my = e.y + sin(a0) * r;
        if (mx < 0 || mx > innerW || my < 0 || my > innerH) continue;

        // Phase interference check with nearest neighbor
        let sumWave = sin(r * 0.08 - t + e.phase);
        for (let other of emitters) {
          if (other === e) continue;
          const d = dist(mx, my, other.x, other.y);
          sumWave += sin(d * 0.08 - t + other.phase);
        }

        if (sumWave > 0.35) {
          col.setAlpha(alpha);
          stroke(col);
          strokeWeight(map(sumWave, 0.35, 3.0, 0.8, 2.4));
          arc(e.x, e.y, r * 2, r * 2, a0, a1);
        }
      }
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-4-" + nf(frameCount, 4), "png");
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
  initEmitters();
}
