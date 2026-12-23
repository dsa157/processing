/*
 * Sketch 3-5: CRT Phosphor Burrow
 * Genuary 2027 - Day 2: Y2K Bug
 * A glowing worm tunnels through a curved, scanline-heavy binary terminal,
 * leaving burnt-in phosphor trails that slowly fade.
 * Version: 2026.12.23.15.54.00
 */

const SEED = 305; // Default: 305
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
let PALETTE_INDEX = 0; // Default: 0

const FADE_ALPHA = 18; // Default: 18
const CELL_SIZE = 14; // Default: 14
const BURROW_RADIUS = 28; // Default: 28
const WORM_SPEED = 6.5; // Default: 6.5
const TRAIL_DECAY = 0.02; // Default: 0.02
const MOUSE_IDLE_FRAMES = 30; // Default: 30
const RESET_FADE_FRAMES = 60; // Default: 60
const BEZEL_RADIUS = 28; // Default: 28
const BEZEL_STROKE = 12; // Default: 12

// Palettes:
// 0: CRT Phosphor Green (Kuler)
// 1: Amber Monitor (Kuler)
// 2: Cyan Terminal (Kuler)
// 3: Crimson Burn-In (Kuler)
// 4: Acid CRT (Kuler)
// 5: Grayscale
// 6: Pure Black & White
const PALETTES = [
  ["#050A06", "#00FF66", "#B8FF00", "#FF2A2A", "#0E2414"],
  ["#0C0804", "#FFB000", "#FFE600", "#FF2A2A", "#26180A"],
  ["#050A12", "#00E5FF", "#7DD3FC", "#FF2A6D", "#0E2036"],
  ["#100508", "#FF2A55", "#FDA4AF", "#FFE600", "#2A0E16"],
  ["#080C06", "#CCFF00", "#00FFAA", "#FF0055", "#182412"],
  ["#0D0D0D", "#FFFFFF", "#BBBBBB", "#777777", "#262626"],
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#000000"]
];

let wx, wy;
let bitCells = [];
let wormTrail = [];
let targetCell = null;
let lastMouseMoveFrame = -999;
let resetTimer = 0;

function setup() {
  const isMobile = localStorage.getItem("cc_mobile_view") === "true";
  const w = isMobile ? 480 : Math.min(windowWidth, MAX_WIDTH);
  const h = isMobile ? 800 : Math.min(windowHeight, MAX_HEIGHT);
  createCanvas(w, h);
  frameRate(ANIMATION_SPEED);
  randomSeed(SEED);
  noiseSeed(SEED);
  textFont("monospace");
  textAlign(CENTER, CENTER);
  initTerminal();
  window.addEventListener("mobileviewchange", () => {
    resetTimer = 0;
    targetCell = null;
    initTerminal();
  });
}

function insideRoundedRect(px, py, x, y, w, h, r) {
  const rx = Math.max(x + r, Math.min(px, x + w - r));
  const ry = Math.max(y + r, Math.min(py, y + h - r));
  return Math.hypot(px - rx, py - ry) <= r;
}

function initTerminal() {
  wx = width * 0.5;
  wy = height * 0.5;
  wormTrail = [];
  targetCell = null;
  bitCells = [];
  const inset = PADDING + BEZEL_STROKE * 0.5 + 8;
  const rx = inset;
  const ry = inset;
  const rw = width - inset * 2;
  const rh = height - inset * 2;
  const innerR = Math.max(0, BEZEL_RADIUS - BEZEL_STROKE * 0.5);
  for (let y = ry + CELL_SIZE * 0.5; y <= ry + rh - CELL_SIZE * 0.5; y += CELL_SIZE) {
    for (let x = rx + CELL_SIZE * 0.5; x <= rx + rw - CELL_SIZE * 0.5; x += CELL_SIZE) {
      if (!insideRoundedRect(x, y, rx, ry, rw, rh, innerR)) continue;
      bitCells.push({
        x,
        y,
        bit: random() < 0.5 ? "1" : "0",
        destroyed: false,
        heat: 0
      });
    }
  }
}

function findNearestUneatenBit(x, y) {
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < bitCells.length; i++) {
    const cell = bitCells[i];
    if (cell.destroyed) continue;
    const d = dist(x, y, cell.x, cell.y);
    if (d < bestD) {
      bestD = d;
      best = cell;
    }
  }
  return best;
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  background(INVERT_BG ? pal[1] : pal[0]);

  const bound = PADDING + 20;
  const mouseActive = frameCount - lastMouseMoveFrame < MOUSE_IDLE_FRAMES;
  let tx = wx;
  let ty = wy;

  if (mouseActive) {
    tx = constrain(mouseX, bound, width - bound);
    ty = constrain(mouseY, bound, height - bound);
  } else {
    if (!targetCell || targetCell.destroyed) {
      targetCell = findNearestUneatenBit(wx, wy);
    }
    if (targetCell) {
      tx = targetCell.x;
      ty = targetCell.y;
    }
  }

  const dx = tx - wx;
  const dy = ty - wy;
  const dToTarget = Math.hypot(dx, dy);
  if (dToTarget > 1) {
    const baseAng = Math.atan2(dy, dx);
    const wobble = mouseActive ? 0 : (noise(frameCount * 0.08) - 0.5) * 0.5;
    const step = Math.min(WORM_SPEED, dToTarget);
    wx += Math.cos(baseAng + wobble) * step;
    wy += Math.sin(baseAng + wobble) * step;
  }
  wx = constrain(wx, bound, width - bound);
  wy = constrain(wy, bound, height - bound);

  wormTrail.unshift({ x: wx, y: wy });
  if (wormTrail.length > 14) wormTrail.pop();

  // Dense pack of 1s and 0s inside the rounded rectangular CRT frame
  noStroke();
  textSize(CELL_SIZE * 0.85);
  let remaining = 0;

  for (let i = 0; i < bitCells.length; i++) {
    const cell = bitCells[i];
    const d = dist(wx, wy, cell.x, cell.y);
    if (!cell.destroyed && d < BURROW_RADIUS) {
      cell.destroyed = true;
      cell.heat = 1.0;
    }

    if (!cell.destroyed) {
      remaining++;
      const c = color(pal[1]);
      c.setAlpha(155);
      fill(c);
      text(cell.bit, cell.x, cell.y);
    } else if (cell.heat > 0) {
      // Burnt-in phosphor glow fading to dark burrow
      cell.heat = Math.max(0, cell.heat - TRAIL_DECAY);
      const burn = lerpColor(color(pal[3]), color(pal[2]), cell.heat);
      burn.setAlpha(cell.heat * 230);
      fill(burn);
      text(cell.heat > 0.6 ? "0" : ".", cell.x, cell.y);
    }
  }

  // Glowing phosphor worm body
  for (let i = wormTrail.length - 1; i >= 0; i--) {
    const pt = wormTrail[i];
    const sz = map(i, 0, wormTrail.length, 26, 8);
    const glow = color(pal[1]);
    glow.setAlpha(map(i, 0, wormTrail.length, 150, 30));
    fill(glow);
    ellipse(pt.x, pt.y, sz * 1.5, sz * 1.5);
    fill(i === 0 ? pal[3] : pal[2]);
    ellipse(pt.x, pt.y, sz * 0.7, sz * 0.7);
  }

  // Heavy CRT horizontal scanlines + curved bezel frame
  stroke(pal[0]);
  strokeWeight(1.5);
  for (let y = PADDING; y < height - PADDING; y += 5) {
    line(PADDING, y, width - PADDING, y);
  }
  noFill();
  stroke(pal[4]);
  strokeWeight(BEZEL_STROKE);
  rect(PADDING, PADDING, width - PADDING * 2, height - PADDING * 2, BEZEL_RADIUS);

  if (remaining === 0) {
    resetTimer++;
    const fadeCol = color(INVERT_BG ? pal[1] : pal[0]);
    fadeCol.setAlpha(map(resetTimer, 0, RESET_FADE_FRAMES * 0.75, 0, 255, true));
    noStroke();
    fill(fadeCol);
    rect(0, 0, width, height);

    if (resetTimer >= RESET_FADE_FRAMES) {
      resetTimer = 0;
      initTerminal();
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-5_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mouseMoved() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    lastMouseMoveFrame = frameCount;
  }
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}
