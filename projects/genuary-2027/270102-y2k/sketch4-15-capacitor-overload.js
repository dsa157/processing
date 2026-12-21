/*
 * Sketch 4-15: Capacitor Overload
 * Genuary 2027 - Day 2: Y2K Bug
 * Beetles latch onto capacitors on a board, draining their glow until they
 * swell and burst into a particle system of digital confetti.
 * Version: 2026.12.22.06.36.00
 */

const SEED = 415; // Default: 415
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const SHOW_GRID = false; // Default: false
let PALETTE_INDEX = 0; // Default: 0

const GRID_ROWS = 9; // Default: 3
const GRID_COLS = 7; // Default: 3
const MIN_GROWTH_SPEED = 0.004; // Default: 0.004
const MAX_GROWTH_SPEED = 0.014; // Default: 0.014

// Palettes:
// 0: Neon Overload (Kuler)
// 1: Phosphor Burst (Kuler)
// 2: Acid Confetti (Kuler)
// 3: Amber Capacitor (Kuler)
// 4: Slate Board (Kuler)
// 5: Grayscale
// 6: Pure Black & White
const PALETTES = [
  ["#090C12", "#00E5FF", "#FF2A6D", "#FFE600", "#1A2230"],
  ["#070D09", "#00FF66", "#FF1E42", "#B8FF00", "#14261A"],
  ["#0B0E09", "#CCFF00", "#FF0055", "#00F0FF", "#1C2418"],
  ["#100B06", "#FFB000", "#FF2A2A", "#FFF3D6", "#261A10"],
  ["#10141C", "#38BDF8", "#F43F5E", "#FACC15", "#1E293B"],
  ["#111111", "#FFFFFF", "#888888", "#CCCCCC", "#2A2A2A"],
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#000000"]
];

let caps = [];
let confetti = [];

function setup() {
  const w = Math.min(windowWidth, MAX_WIDTH);
  const h = Math.min(windowHeight, MAX_HEIGHT);
  createCanvas(w, h);
  frameRate(ANIMATION_SPEED);
  randomSeed(SEED);
  noiseSeed(SEED);
  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const cellW = innerW / GRID_COLS;
  const cellH = innerH / GRID_ROWS;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      caps.push({
        x: PADDING + (c + 0.5) * cellW,
        y: PADDING + (r + 0.5) * cellH,
        stress: random(0, 0.5),
        speed: random(MIN_GROWTH_SPEED, MAX_GROWTH_SPEED)
      });
    }
  }
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  background(INVERT_BG ? pal[3] : pal[0]);

  const cellMin = Math.min((width - PADDING * 2) / GRID_COLS, (height - PADDING * 2) / GRID_ROWS);
  const baseRad = cellMin * 0.22;
  const swellRad = cellMin * 0.16;
  const beetleSize = Math.max(5, cellMin * 0.08);

  for (let i = 0; i < caps.length; i++) {
    const cap = caps[i];
    cap.stress += cap.speed;
    if (cap.stress >= 1.0) {
      cap.stress = 0;
      cap.speed = random(MIN_GROWTH_SPEED, MAX_GROWTH_SPEED);
      for (let k = 0; k < 22; k++) {
        const a = random(TWO_PI);
        const sp = random(2, 7);
        confetti.push({
          x: cap.x,
          y: cap.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          colIdx: random([1, 2, 3]),
          life: 255
        });
      }
    }

    const rad = baseRad + cap.stress * swellRad;
    stroke(lerpColor(color(pal[1]), color(pal[2]), cap.stress));
    strokeWeight(2.2);
    fill(pal[4]);
    ellipse(cap.x, cap.y, rad * 2, rad * 2);

    // Latched beetle
    const ba = frameCount * 0.08 + i;
    noStroke();
    fill(pal[3]);
    ellipse(cap.x + Math.cos(ba) * rad, cap.y + Math.sin(ba) * rad, beetleSize, beetleSize);

    if (SHOW_GRID) {
      stroke(pal[4]);
      line(cap.x, PADDING, cap.x, height - PADDING);
    }
  }

  // Digital confetti bursts
  noStroke();
  for (let i = confetti.length - 1; i >= 0; i--) {
    const cf = confetti[i];
    cf.x += cf.vx;
    cf.y += cf.vy;
    cf.vy += 0.1;
    cf.life -= 4;
    if (cf.life <= 0) {
      confetti.splice(i, 1);
      continue;
    }
    const c = color(pal[cf.colIdx]);
    c.setAlpha(cf.life);
    fill(c);
    rect(cf.x, cf.y, 6, 6);
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch4-15_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}
