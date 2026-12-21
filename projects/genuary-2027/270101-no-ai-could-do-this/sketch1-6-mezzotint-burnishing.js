/*
 * Sketch 1-6: Mezzotint Eraser Burnishing
 * Genuary 01 2027 — "no AI could do this"
 * Velvety rocker-textured dark mezzotint ground slowly burnished into warm
 * chiaroscuro highlights by cursor movement (or a gentle autonomous hand).
 * Version: 2026.12.19.19.01.06
 */

// --- Parameters (with original suggested defaults) ---
const SEED = 202706;               // Default: 202706
const MAX_WIDTH = 800;             // Default: 800
const MAX_HEIGHT = 800;            // Default: 800
const PADDING = 40;                // Default: 40
const INVERT_BG = false;           // Default: false
const MAX_FRAMES = 900;            // Default: 900
const SAVE_FRAMES = false;         // Default: false
const ANIMATION_SPEED = 30;        // Default: 30
let PALETTE_INDEX = 3;             // Default: 3 (Sepia Sketchbook)
const SHOW_GRID = false;           // Default: false

const BURR_COUNT = 16000;          // Default: 16000
const BURNISH_RADIUS = 38;         // Default: 38
const BURNISH_ALPHA = 18;          // Default: 18
const AUTO_SPEED = 0.022;          // Default: 0.022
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
let plateGfx;
let bx, by;

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  createCanvas(canvasW, canvasH);
  workX = PADDING;
  workY = PADDING;
  workW = canvasW - PADDING * 2;
  workH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);
  resetPlate();
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  return {
    paperHex: INVERT_BG ? pal[pal.length - 1] : pal[0],
    groundHex: INVERT_BG ? pal[0] : pal[pal.length - 1],
    highlightHex: pal[2],
  };
}

function resetPlate() {
  randomSeed(SEED + PALETTE_INDEX * 19);
  noiseSeed(SEED);
  const cols = getActiveColors();
  plateGfx = createGraphics(canvasW, canvasH);
  plateGfx.background(cols.paperHex);

  // Dark velvety mezzotint ground inside margins
  plateGfx.noStroke();
  plateGfx.fill(cols.groundHex);
  plateGfx.rect(workX, workY, workW, workH);

  // Rocker burrs across 4 crossing angles
  const hC = color(cols.highlightHex);
  const pC = color(cols.paperHex);
  const angles = [0, QUARTER_PI, HALF_PI, HALF_PI + QUARTER_PI];
  plateGfx.strokeWeight(0.65);
  for (let i = 0; i < BURR_COUNT; i++) {
    const x = random(workX, workX + workW);
    const y = random(workY, workY + workH);
    const ang = angles[i % angles.length] + random(-0.08, 0.08);
    const len = random(3, 9);
    if (random() < 0.35) {
      plateGfx.stroke(red(hC), green(hC), blue(hC), random(14, 34));
    } else {
      plateGfx.stroke(red(pC), green(pC), blue(pC), random(6, 18));
    }
    plateGfx.line(x, y, x + cos(ang) * len, y + sin(ang) * len);
  }

  bx = workX + workW * 0.5;
  by = workY + workH * 0.5;
}

function draw() {
  const cols = getActiveColors();

  // Cursor guides the burnisher; otherwise gentle spiral chiaroscuro reveal
  const userInside = mouseX > workX && mouseX < workX + workW && mouseY > workY && mouseY < workY + workH;
  if (userInside && (abs(movedX) > 0.2 || abs(movedY) > 0.2)) {
    bx = lerp(bx, mouseX, 0.32);
    by = lerp(by, mouseY, 0.32);
  } else {
    const t = frameCount * AUTO_SPEED;
    const rad = workW * (0.14 + 0.16 * sin(t * 0.37));
    bx = workX + workW * 0.5 + cos(t) * rad + sin(t * 2.1) * 34;
    by = workY + workH * 0.5 + sin(t * 0.9) * rad * 0.85;
  }

  // Softly burnish burrs away in thin overlapping passes
  const pC = color(cols.paperHex);
  plateGfx.noStroke();
  for (let r = 4; r >= 1; r--) {
    plateGfx.fill(red(pC), green(pC), blue(pC), BURNISH_ALPHA / r);
    plateGfx.ellipse(
      bx + random(-4, 4),
      by + random(-4, 4),
      BURNISH_RADIUS * (r * 0.52),
      BURNISH_RADIUS * (r * 0.48) * random(0.85, 1.15)
    );
  }

  image(plateGfx, 0, 0);

  // Subtle burnisher nib ring
  push();
  noFill();
  stroke(cols.paperHex);
  strokeWeight(0.8);
  drawingContext.globalAlpha = 0.35;
  circle(bx, by, BURNISH_RADIUS * 0.85);
  pop();

  if (SHOW_GRID) {
    push();
    stroke(cols.paperHex);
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
    saveCanvas("sketch1-6-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  resetPlate();
}
