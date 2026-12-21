/*
 * Sketch 1-5: Deckled Rag-Paper Backruns
 * Genuary 01 2027 — "no AI could do this"
 * Wet-on-wet watercolor blooms with dark pigment-settling drying edges,
 * cauliflower backruns, marginal test swatches, and tiny pencil tallies.
 * Version: 2026.12.19.19.01.05
 */

// --- Parameters (with original suggested defaults) ---
const SEED = 202705;               // Default: 202705
const MAX_WIDTH = 800;             // Default: 800
const MAX_HEIGHT = 800;            // Default: 800
const PADDING = 40;                // Default: 40
const INVERT_BG = false;           // Default: false
const MAX_FRAMES = 900;            // Default: 900
const SAVE_FRAMES = false;         // Default: false
const ANIMATION_SPEED = 30;        // Default: 30
let PALETTE_INDEX = 0;             // Default: 0 (Warm Letterpress)
const SHOW_GRID = false;           // Default: false

const WASH_COUNT = 11;             // Default: 11
const WASH_LAYERS = 22;            // Default: 22
const BACKRUN_DROPS = 9;           // Default: 9
const SWATCH_COUNT = 5;            // Default: 5
const GRAIN_DOTS = 5200;           // Default: 5200
const EDGE_DARK_ALPHA = 24;        // Default: 24
const GRID_CELLS = 6;              // Default: 6

// 7 Color Palettes:
// 0: Warm Letterpress (Adobe Kuler-inspired)
// 1: Terracotta Studio (Adobe Kuler-inspired)
// 2: Botanical Cyanotype (Adobe Kuler-inspired)
// 3: Sepia Sketchbook (Adobe Kuler-inspired)
// 4: Risograph Dusk (Adobe Kuler-inspired)
// 5: Grayscale Rag
// 6: Pure Black & White
const PALETTES = [
  ["#F4EFE6", "#D95D39", "#2E5266", "#E2A03F", "#3A2E2A"],
  ["#F7F1E8", "#C85A32", "#6E7F5E", "#D9A441", "#2B211E"],
  ["#F2EFE9", "#1E3F5A", "#4A7C8C", "#A8C5C8", "#232B32"],
  ["#F3ECDE", "#8C5E3C", "#B88B65", "#5C4033", "#2A1F1A"],
  ["#F5EFE4", "#D1495B", "#00798C", "#EDAE49", "#2F2A38"],
  ["#F2F2F0", "#C8C8C4", "#8C8C88", "#50504E", "#1E1E1D"],
  ["#FFFFFF", "#FFFFFF", "#000000", "#000000", "#000000"],
];

let canvasW, canvasH, workX, workY, workW, workH;
let paperGfx;

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  createCanvas(canvasW, canvasH);
  workX = PADDING;
  workY = PADDING;
  workW = canvasW - PADDING * 2;
  workH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);
  renderSheet();
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  return {
    bgHex: INVERT_BG ? pal[pal.length - 1] : pal[0],
    inkHex: INVERT_BG ? pal[0] : pal[pal.length - 1],
    washes: [pal[1], pal[2], pal[3]],
  };
}

function drawOrganicPoly(gfx, cx, cy, rx, ry, seedOff, verts) {
  gfx.beginShape();
  for (let i = 0; i < verts; i++) {
    const a = (i / verts) * TWO_PI;
    const n = noise(cos(a) * 1.4 + seedOff, sin(a) * 1.4 + seedOff);
    const r = map(n, 0, 1, 0.72, 1.24);
    gfx.curveVertex(cx + cos(a) * rx * r, cy + sin(a) * ry * r);
  }
  gfx.endShape(CLOSE);
}

function renderSheet() {
  randomSeed(SEED + PALETTE_INDEX * 41);
  noiseSeed(SEED);
  const cols = getActiveColors();
  paperGfx = createGraphics(canvasW, canvasH);
  paperGfx.background(cols.bgHex);

  // Subtle deckled inner sheet shadow
  const innerPad = 14;
  paperGfx.noStroke();
  paperGfx.fill(INVERT_BG ? 255 : 40, 12);
  drawOrganicPoly(
    paperGfx,
    canvasW * 0.5 + 3,
    canvasH * 0.5 + 4,
    workW * 0.52 + innerPad,
    workH * 0.52 + innerPad,
    1.1,
    36
  );

  // Watercolor washes
  for (let w = 0; w < WASH_COUNT; w++) {
    const hex = cols.washes[w % cols.washes.length];
    const c = color(hex);
    const cx = random(workX + workW * 0.16, workX + workW * 0.84);
    const cy = random(workY + workH * 0.16, workY + workH * 0.76);
    const rx = random(workW * 0.12, workW * 0.28);
    const ry = random(workH * 0.1, workH * 0.24);
    const sOff = random(100);

    // Stacked translucent pigment pools
    paperGfx.noStroke();
    for (let l = 0; l < WASH_LAYERS; l++) {
      paperGfx.fill(red(c), green(c), blue(c), random(5, 11));
      drawOrganicPoly(
        paperGfx,
        cx + random(-9, 9),
        cy + random(-9, 9),
        rx * random(0.86, 1.06),
        ry * random(0.86, 1.06),
        sOff + l * 0.08,
        24
      );
    }

    // Dark pigment drying rim
    paperGfx.noFill();
    paperGfx.stroke(red(c) * 0.78, green(c) * 0.78, blue(c) * 0.78, EDGE_DARK_ALPHA);
    paperGfx.strokeWeight(1.4);
    drawOrganicPoly(paperGfx, cx, cy, rx * 1.01, ry * 1.01, sOff, 26);

    // Cauliflower water backrun rings inside wet wash
    const bgC = color(cols.bgHex);
    for (let b = 0; b < BACKRUN_DROPS; b++) {
      const bx = cx + random(-rx * 0.45, rx * 0.45);
      const by = cy + random(-ry * 0.45, ry * 0.45);
      const br = random(10, 32);
      paperGfx.noStroke();
      paperGfx.fill(red(bgC), green(bgC), blue(bgC), random(14, 28));
      drawOrganicPoly(paperGfx, bx, by, br, br * random(0.8, 1.2), sOff + b * 1.3, 18);
      paperGfx.noFill();
      paperGfx.stroke(red(c) * 0.72, green(c) * 0.72, blue(c) * 0.72, 26);
      paperGfx.strokeWeight(0.9);
      drawOrganicPoly(paperGfx, bx, by, br, br * random(0.8, 1.2), sOff + b * 1.3, 18);
    }
  }

  // Margin test swatches along bottom edge
  const swatchY = workY + workH - 22;
  for (let s = 0; s < SWATCH_COUNT; s++) {
    const sx = workX + 26 + s * 44;
    const sc = color(cols.washes[s % cols.washes.length]);
    paperGfx.noStroke();
    paperGfx.fill(red(sc), green(sc), blue(sc), 120);
    paperGfx.ellipse(sx + random(-2, 2), swatchY, random(24, 34), random(12, 18));
    paperGfx.stroke(red(sc) * 0.7, green(sc) * 0.7, blue(sc) * 0.7, 80);
    paperGfx.strokeWeight(0.6);
    paperGfx.line(sx - 12, swatchY + 12, sx + 10, swatchY + 12);
  }

  // Tiny pencil tally marks in lower right margin
  paperGfx.stroke(cols.inkHex);
  paperGfx.strokeWeight(0.9);
  paperGfx.drawingContext.globalAlpha = 0.45;
  const tx = workX + workW - 76;
  for (let t = 0; t < 12; t++) {
    const ox = t * 5 + (t >= 5 ? 6 : 0) + (t >= 10 ? 6 : 0);
    if (t % 5 === 4) {
      paperGfx.line(tx + ox - 20, swatchY + 5, tx + ox + 1, swatchY - 7);
    } else {
      paperGfx.line(tx + ox, swatchY - 7, tx + ox + random(-1.2, 1.2), swatchY + 6);
    }
  }
  paperGfx.drawingContext.globalAlpha = 1;

  // Cotton paper granulation
  paperGfx.noStroke();
  const gv = INVERT_BG ? 255 : 42;
  for (let i = 0; i < GRAIN_DOTS; i++) {
    paperGfx.fill(gv, random(3, 14));
    paperGfx.circle(random(canvasW), random(canvasH), random(0.6, 1.9));
  }
}

function draw() {
  image(paperGfx, 0, 0);

  if (SHOW_GRID) {
    const cols = getActiveColors();
    push();
    stroke(cols.inkHex);
    strokeWeight(0.5);
    drawingContext.globalAlpha = 0.2;
    for (let i = 0; i <= GRID_CELLS; i++) {
      const gx = workX + (workW / GRID_CELLS) * i;
      const gy = workY + (workH / GRID_CELLS) * i;
      line(gx, workY, gx, workY + workH);
      line(workX, gy, workX + workW, gy);
    }
    pop();
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-5-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  renderSheet();
}
