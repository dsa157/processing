/*
 * Sketch 1-2: Crossed-Out Woodcut Study
 * Genuary 01 2027 — "no AI could do this"
 * Slow temporal palimpsest engraving simple everyday vessels and folded cloth
 * with contour woodcut hatching, occasional gouge-outs, and brisk cross-outs.
 * Version: 2026.12.19.19.01.02
 */

// --- Parameters (with original suggested defaults) ---
const SEED = 202702;               // Default: 202702
const MAX_WIDTH = 800;             // Default: 800
const MAX_HEIGHT = 800;            // Default: 800
const PADDING = 40;                // Default: 40
const INVERT_BG = false;           // Default: false
const MAX_FRAMES = 900;            // Default: 900
const SAVE_FRAMES = false;         // Default: false
const ANIMATION_SPEED = 30;        // Default: 30
let PALETTE_INDEX = 3;             // Default: 3 (Sepia Sketchbook)
const SHOW_GRID = false;           // Default: false

const STROKES_PER_FRAME = 14;      // Default: 14
const HATCH_SPACING = 6.5;         // Default: 6.5
const REVISION_INTERVAL = 110;     // Default: 110 (frames between human doubt edits)
const VESSEL_COUNT = 3;            // Default: 3
const JITTER_AMP = 1.6;            // Default: 1.6
const GRID_CELLS = 5;              // Default: 5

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
let buffer;
let hatchQueue = [];
let vessels = [];

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  createCanvas(canvasW, canvasH);
  workX = PADDING;
  workY = PADDING;
  workW = canvasW - PADDING * 2;
  workH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);
  resetStudy();
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  const bgHex = INVERT_BG ? pal[pal.length - 1] : pal[0];
  const inkHex = INVERT_BG ? pal[0] : pal[pal.length - 1];
  return { bgHex, inkHex, midHex: pal[1], softHex: pal[2], darkHex: pal[3] };
}

function resetStudy() {
  randomSeed(SEED + PALETTE_INDEX * 31);
  noiseSeed(SEED);
  const cols = getActiveColors();
  buffer = createGraphics(canvasW, canvasH);
  buffer.background(cols.bgHex);

  // Subtle woodblock paper tooth
  buffer.noStroke();
  const gVal = INVERT_BG ? 255 : 40;
  for (let i = 0; i < 4200; i++) {
    buffer.fill(gVal, random(4, 14));
    buffer.circle(random(canvasW), random(canvasH), random(0.6, 1.8));
  }

  // Table horizon line
  const hy = workY + workH * 0.72;
  buffer.stroke(cols.inkHex);
  buffer.strokeWeight(1.1);
  drawWobblyLine(buffer, workX, hy, workX + workW, hy, 1.4, 90);

  // Create vessels (simple cups/bowls/jugs)
  vessels = [];
  hatchQueue = [];
  for (let i = 0; i < VESSEL_COUNT; i++) {
    const cx = workX + workW * (0.24 + i * 0.27) + random(-22, 22);
    const cy = hy + random(-18, 26);
    const w = random(workW * 0.16, workW * 0.25);
    const h = random(workH * 0.24, workH * 0.42);
    vessels.push({ cx, cy, w, h });
    queueVesselHatches(cx, cy, w, h, i);
  }
}

function queueVesselHatches(cx, cy, w, h, idx) {
  const rows = floor(h / HATCH_SPACING);
  for (let r = 0; r <= rows; r++) {
    const t = r / max(1, rows);
    // Vase/cup profile curve
    const profile = 0.65 + 0.35 * sin(t * PI * 1.15 + idx * 0.5) - 0.18 * (1 - t);
    const halfW = w * 0.5 * profile;
    const y = cy - t * h;
    // Left shadow side dense, right side sparse (directional lighting)
    hatchQueue.push({
      x1: cx - halfW,
      y1: y + random(-1, 1),
      x2: cx + halfW * random(0.15, 0.85),
      y2: y + sin(t * PI) * 8 + random(-1.5, 1.5),
      wt: map(t, 0, 1, 2.2, 0.9),
      shade: random() > 0.25 ? "ink" : "mid",
    });
    if (r % 2 === 0) {
      // Cross-hatch on shaded left flank
      hatchQueue.push({
        x1: cx - halfW * 0.95,
        y1: y - 4,
        x2: cx - halfW * random(0.25, 0.6),
        y2: y + 11,
        wt: random(0.8, 1.6),
        shade: "ink",
      });
    }
  }
  // Rim ellipse segments
  for (let k = 0; k < 24; k++) {
    const a1 = (k / 24) * TWO_PI;
    const a2 = ((k + 1) / 24) * TWO_PI;
    const rx = w * 0.5 * 0.47;
    const ry = rx * 0.28;
    hatchQueue.push({
      x1: cx + cos(a1) * rx,
      y1: cy - h + sin(a1) * ry,
      x2: cx + cos(a2) * rx,
      y2: cy - h + sin(a2) * ry,
      wt: 1.5,
      shade: "ink",
    });
  }
}

function drawWobblyLine(gfx, x1, y1, x2, y2, amp, alpha) {
  const distLen = dist(x1, y1, x2, y2);
  const steps = max(4, floor(distLen / 8));
  gfx.push();
  gfx.noFill();
  gfx.drawingContext.globalAlpha = alpha / 255;
  gfx.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = lerp(x1, x2, t) + (noise(x1 * 0.02 + t * 2, y1 * 0.02) - 0.5) * amp * 2;
    const py = lerp(y1, y2, t) + (noise(y2 * 0.02, x2 * 0.02 + t * 2) - 0.5) * amp * 2;
    gfx.vertex(px, py);
  }
  gfx.endShape();
  gfx.pop();
}

function applyRevisionGouge() {
  const cols = getActiveColors();
  const v = vessels[floor(random(vessels.length))];
  if (random() < 0.5) {
    // Pale gouge-out scrape
    buffer.push();
    buffer.stroke(cols.bgHex);
    buffer.strokeWeight(random(3, 8));
    const gx = v.cx + random(-v.w * 0.4, v.w * 0.4);
    const gy = v.cy - random(v.h * 0.15, v.h * 0.85);
    drawWobblyLine(buffer, gx - 28, gy - 12, gx + 28, gy + 16, 2.2, 210);
    buffer.pop();
  } else {
    // Brisk diagonal cross-out showing hesitation
    buffer.push();
    buffer.stroke(cols.midHex);
    buffer.strokeWeight(random(1.0, 2.0));
    const cx = v.cx + random(-v.w * 0.3, v.w * 0.3);
    const cy = v.cy - random(v.h * 0.25, v.h * 0.75);
    const s = random(16, 34);
    drawWobblyLine(buffer, cx - s, cy - s * 0.8, cx + s, cy + s * 0.7, 1.8, 175);
    drawWobblyLine(buffer, cx - s * 0.9, cy + s * 0.6, cx + s, cy - s * 0.7, 1.8, 155);
    buffer.pop();
  }
  // Slightly offset re-inked pass
  queueVesselHatches(v.cx + random(-4, 4), v.cy + random(-2, 2), v.w * random(0.95, 1.04), v.h, floor(random(10)));
}

function draw() {
  const cols = getActiveColors();

  // Lay down progressive woodcut strokes
  for (let i = 0; i < STROKES_PER_FRAME; i++) {
    if (hatchQueue.length === 0) break;
    const h = hatchQueue.shift();
    buffer.stroke(h.shade === "ink" ? cols.inkHex : cols.midHex);
    buffer.strokeWeight(h.wt);
    drawWobblyLine(buffer, h.x1, h.y1, h.x2, h.y2, JITTER_AMP, h.shade === "ink" ? 215 : 155);
  }

  // Periodically introduce human doubt & revision
  if (frameCount > 0 && frameCount % REVISION_INTERVAL === 0) {
    applyRevisionGouge();
  }

  image(buffer, 0, 0);

  if (SHOW_GRID) {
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
    saveCanvas("sketch1-2-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  resetStudy();
}
