/*
 * Sketch 1-10: Capillary Wash & Gravity Tilt
 * Genuary 01 2027 — "no AI could do this"
 * Lightweight fibrous heightfield where deposited pigment drops diffuse and
 * pool downslope according to cursor-controlled gravity tilt.
 * Version: 2026.12.19.19.01.10
 */

// --- Parameters (with original suggested defaults) ---
const SEED = 202710;               // Default: 202710
const MAX_WIDTH = 800;             // Default: 800
const MAX_HEIGHT = 800;            // Default: 800
const PADDING = 40;                // Default: 40
const INVERT_BG = false;           // Default: false
const MAX_FRAMES = 900;            // Default: 900
const SAVE_FRAMES = false;         // Default: false
const ANIMATION_SPEED = 30;        // Default: 30
let PALETTE_INDEX = 2;             // Default: 2 (Botanical Cyanotype)
const SHOW_GRID = false;           // Default: false

const DROP_COUNT = 260;            // Default: 260 (pigment walkers)
const STEP_SPEED = 1.6;            // Default: 1.6
const GRAVITY_STRENGTH = 0.55;     // Default: 0.55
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
let washGfx;
let drops = [];

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  createCanvas(canvasW, canvasH);
  workX = PADDING;
  workY = PADDING;
  workW = canvasW - PADDING * 2;
  workH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);
  resetWash();
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  return {
    bgHex: INVERT_BG ? pal[pal.length - 1] : pal[0],
    inkHex: INVERT_BG ? pal[0] : pal[pal.length - 1],
    pigments: [pal[1], pal[2], pal[3]],
  };
}

function resetWash() {
  randomSeed(SEED + PALETTE_INDEX * 31);
  noiseSeed(SEED);
  const cols = getActiveColors();
  washGfx = createGraphics(canvasW, canvasH);
  washGfx.background(cols.bgHex);

  // Subtle paper fiber grain
  washGfx.noStroke();
  const gv = INVERT_BG ? 255 : 44;
  for (let i = 0; i < 4200; i++) {
    washGfx.fill(gv, random(3, 12));
    washGfx.circle(random(canvasW), random(canvasH), random(0.6, 2.0));
  }

  drops = [];
  for (let i = 0; i < DROP_COUNT; i++) {
    const cluster = i % 3;
    const cx = workX + workW * (0.28 + cluster * 0.22);
    const cy = workY + workH * (0.36 + (cluster % 2) * 0.16);
    drops.push({
      x: cx + random(-45, 45),
      y: cy + random(-45, 45),
      vx: random(-0.4, 0.4),
      vy: random(-0.4, 0.4),
      life: random(120, 420),
      sz: random(4, 15),
      hex: cols.pigments[cluster % cols.pigments.length],
    });
  }
}

function paperHeight(x, y) {
  return noise(x * 0.018, y * 0.018);
}

function draw() {
  const cols = getActiveColors();
  const inside = mouseX > 0 && mouseX < canvasW && mouseY > 0 && mouseY < canvasH;
  const gx = inside ? map(mouseX, 0, canvasW, -GRAVITY_STRENGTH, GRAVITY_STRENGTH) : sin(frameCount * 0.014) * GRAVITY_STRENGTH * 0.65;
  const gy = inside ? map(mouseY, 0, canvasH, -GRAVITY_STRENGTH, GRAVITY_STRENGTH) : cos(frameCount * 0.011) * GRAVITY_STRENGTH * 0.65 + 0.12;

  washGfx.noStroke();
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];
    const h0 = paperHeight(d.x, d.y);
    const hx = paperHeight(d.x + 3, d.y) - h0;
    const hy = paperHeight(d.x, d.y + 3) - h0;

    d.vx = d.vx * 0.9 + (gx - hx * 2.8) * 0.18 + random(-0.08, 0.08);
    d.vy = d.vy * 0.9 + (gy - hy * 2.8) * 0.18 + random(-0.08, 0.08);
    d.x += d.vx * STEP_SPEED;
    d.y += d.vy * STEP_SPEED;
    d.life -= 1;

    const c = color(d.hex);
    washGfx.fill(red(c), green(c), blue(c), map(d.life, 0, 420, 12, 4));
    washGfx.circle(d.x, d.y, d.sz);

    // Dark mineral tideline speck when slowing
    if (abs(d.vx) + abs(d.vy) < 0.25 && random() < 0.08) {
      washGfx.fill(red(c) * 0.72, green(c) * 0.72, blue(c) * 0.72, 24);
      washGfx.circle(d.x + random(-2, 2), d.y + random(-2, 2), random(1.2, 2.8));
    }

    if (d.life <= 0 || d.x < workX || d.x > workX + workW || d.y < workY || d.y > workY + workH) {
      const cluster = i % 3;
      d.x = workX + workW * (0.24 + cluster * 0.26) + random(-60, 60);
      d.y = workY + workH * random(0.22, 0.72);
      d.vx = 0;
      d.vy = 0;
      d.life = random(140, 380);
    }
  }

  image(washGfx, 0, 0);

  if (SHOW_GRID) {
    push();
    stroke(cols.inkHex);
    strokeWeight(0.5);
    drawingContext.globalAlpha = 0.2;
    for (let i = 0; i <= GRID_CELLS; i++) {
      const xg = workX + (workW / GRID_CELLS) * i;
      const yg = workY + (workH / GRID_CELLS) * i;
      line(xg, workY, xg, workY + workH);
      line(workX, yg, workX + workW, yg);
    }
    pop();
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-10-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  resetWash();
}
