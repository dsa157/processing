/**
 * Sketch 2-6: Four-Bar Linkage Calligraphy
 * Grid of Grashof four-bar mechanical linkages tracing fountain-pen
 * coupler curves around crisp pivot pins.
 * Version: 2026.12.17.18.51.05
 */

// --- Parameters ---
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 0; // Default: 0
const SHOW_GRID = false; // Default: false

const GRID_ROWS = 7; // Default: 4
const GRID_COLS = 5; // Default: 4
const TRACE_STEPS = 72; // Default: 72

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Fountain Ink | 1: Blueprint | 2: Warm Copper | 3: Sage Draft | 4: Nocturne | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F6F2E9", "#1B1B1E", "#2D4263", "#C84B31", "#C89B3C"],
  ["#0E2433", "#E8F1F5", "#4DA8DA", "#98C1D9", "#EE6C4D"],
  ["#FAF0E6", "#261E19", "#B85D3B", "#52796F", "#D4A373"],
  ["#F0F4EF", "#1E261F", "#4A7C59", "#8FC0A9", "#C86D51"],
  ["#14161A", "#EAE6DF", "#E09F3E", "#5C80BC", "#9E2A2B"],
  ["#F0F0F0", "#181818", "#505050", "#828282", "#B5B5B5"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let activeSeed = Date.now();
let linkages = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(activeSeed);
  initLinkages();
}

function initLinkages() {
  linkages = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      let r1, r2, r3, base;
      // Sample wide random segment lengths that satisfy closed-loop assembly
      for (let tries = 0; tries < 40; tries++) {
        r1 = random(10, 36);
        base = random(26, 70);
        r2 = random(34, 82);
        r3 = random(30, 78);
        if (r2 + r3 > base + r1 + 6 && abs(r2 - r3) < abs(base - r1) - 4) break;
      }
      if (r2 + r3 <= base + r1 + 6) r2 = base + r1 + 12;

      linkages.push({
        r,
        c,
        r1,
        r2,
        r3,
        base,
        baseTilt: random(-0.45, 0.45),
        couplerT: random(0.2, 0.85),
        couplerPerp: random(-24, 24),
        dir: random() < 0.5 ? 1 : -1,
        speed: random(0.65, 1.45),
        phase: random(TWO_PI),
        colIdx: 2 + ((r + c) % 3)
      });
    }
  }
}

function solveFourBar(lk, theta) {
  const halfB = lk.base * 0.5;
  const ax = -cos(lk.baseTilt) * halfB;
  const ay = -sin(lk.baseTilt) * halfB;
  const dx = cos(lk.baseTilt) * halfB;
  const dy = sin(lk.baseTilt) * halfB;
  const bx = ax + cos(theta) * lk.r1;
  const by = ay + sin(theta) * lk.r1;

  const distBD = dist(bx, by, dx, dy);
  const clamped = constrain(distBD, abs(lk.r2 - lk.r3) + 1, lk.r2 + lk.r3 - 1);
  const angBD = atan2(dy - by, dx - bx);
  const cosA = constrain((lk.r2 * lk.r2 + clamped * clamped - lk.r3 * lk.r3) / (2 * lk.r2 * clamped), -1, 1);
  const cx = bx + cos(angBD - acos(cosA)) * lk.r2;
  const cy = by + sin(angBD - acos(cosA)) * lk.r2;

  const ux = (cx - bx) / max(lk.r2, 1);
  const uy = (cy - by) / max(lk.r2, 1);
  const mx = lerp(bx, cx, lk.couplerT) - uy * lk.couplerPerp;
  const my = lerp(by, cy, lk.couplerT) + ux * lk.couplerPerp;
  return { ax, ay, bx, by, cx, cy, dx, dy, mx, my };
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const cell = min(innerW / GRID_COLS, innerH / GRID_ROWS);
  const gridW = cell * GRID_COLS;
  const gridH = cell * GRID_ROWS;
  const ox = (width - gridW) * 0.5;
  const oy = (height - gridH) * 0.5;
  const t = (frameCount / ANIMATION_SPEED) * 0.8;

  push();
  translate(ox, oy);

  for (let lk of linkages) {
    const cx = (lk.c + 0.5) * cell;
    const cy = (lk.r + 0.5) * cell;

    if (SHOW_GRID) {
      stroke(fg);
      strokeWeight(0.2);
      noFill();
      rect(lk.c * cell, lk.r * cell, cell, cell);
    }

    push();
    translate(cx, cy + 12);

    // Coupler curve trace
    noFill();
    stroke(pal[lk.colIdx]);
    strokeWeight(1.4);
    beginShape();
    for (let s = 0; s <= TRACE_STEPS; s++) {
      const ang = (s / TRACE_STEPS) * TWO_PI;
      const pt = solveFourBar(lk, ang);
      vertex(pt.mx, pt.my);
    }
    endShape(CLOSE);

    // Active linkage rods & pivot pins
    const cur = solveFourBar(lk, t * lk.dir * lk.speed + lk.phase);
    stroke(fg);
    strokeWeight(1.3);
    line(cur.ax, cur.ay, cur.bx, cur.by);
    line(cur.bx, cur.by, cur.cx, cur.cy);
    line(cur.cx, cur.cy, cur.dx, cur.dy);
    fill(bg);
    circle(cur.ax, cur.ay, 5);
    circle(cur.dx, cur.dy, 5);
    fill(pal[lk.colIdx]);
    circle(cur.mx, cur.my, 7);
    pop();
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-6-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
    activeSeed++;
    randomSeed(activeSeed);
    initLinkages();
  }
}

function windowResized() {
  resizeCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
}
