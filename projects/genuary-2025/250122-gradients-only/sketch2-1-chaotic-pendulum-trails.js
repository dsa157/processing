/**
 * Sketch 2-1: Chaotic Pendulums with Decaying Gradient Trails
 * Version: 2026.12.17.16.14.00
 * Description: Grid of double chaotic pendulums integrated with sub-stepped
 * physics, leaving smooth, tapered, decaying chromatic gradient trails.
 */

// --- PARAMETERS ---
const SEED = 2101; // Default: 2101 — Random/noise seed for reproducible arm lengths and initial angles
const MAX_WIDTH = 800; // Default: 800 — Maximum canvas width in pixels
const MAX_HEIGHT = 800; // Default: 800 — Maximum canvas height in pixels
const PADDING = 40; // Default: 40 — Outer margin around the pendulum grid in pixels
const INVERT_BG = false; // Default: false — Invert the active palette's background color
const PALETTE_INDEX = 1; // Default: 1 (0-6) — Initial color palette index (click canvas to cycle)
const SHOW_GRID = false; // Default: false — Show faint anchor dots at each pendulum pivot

const MAX_FRAMES = 900; // Default: 900 — Frame limit before stopping when SAVE_FRAMES is true
const SAVE_FRAMES = false; // Default: false — Save each frame as PNG and stop at MAX_FRAMES
const ANIMATION_SPEED = 30; // Default: 30 — Frames per unit time for the color sweep animation

const PENDULUM_COLS = 5; // Default: 3 — Number of pendulum columns in the grid
const PENDULUM_ROWS = 5; // Default: 3 — Number of pendulum rows in the grid
const GRAVITY = 0.55; // Default: 0.85 — Gravitational acceleration driving the pendulums (higher = faster swing)
const SIM_SUBSTEPS = 4; // Default: 4 — Physics sub-steps per frame for numerical stability
const DT = 0.16; // Default: 0.16 — Simulation time step per frame (higher = faster motion)
const DAMPING = 1.0; // Default: 1.0 — Velocity multiplier per sub-step (1.0 = no energy loss, <1.0 = decays)
const TRAIL_LENGTH = 220; // Default: 220 — Number of historical bob positions kept per decaying trail
const TRAIL_DECAY_POWER = 1.25; // Default: 1.25 — Exponent for trail fade curve (lower = stays visible longer, higher = fades faster)
const TRAIL_MAX_WIDTH = 14; // Default: 14 — Maximum ribbon width at the trail head in pixels
const ARM_RATIO_MIN = 0.14; // Default: 0.14 — Minimum arm length as a fraction of cell size
const ARM_RATIO_MAX = 0.24; // Default: 0.24 — Maximum arm length as a fraction of cell size
const SHOW_PENDULUM_ARM = false; // Default: true — Draw gradient-shaded pendulum arms
const SHOW_PENDULUM_WEIGHT = false; // Default: true — Draw gradient-shaded pendulum bob weights
const ARM_WIDTH = 1.5; // Default: 1.5 — Thickness of the pendulum arms in pixels
const WEIGHT_RADIUS = 3.5; // Default: 3.5 — Radius of the outer pendulum bob weight in pixels

// Palette names:
// 0: Solar Flare (Kuler)
// 1: Neon Reef (Kuler)
// 2: Nordic Aurora (Kuler)
// 3: Velvet Dusk (Kuler)
// 4: Citrus Bloom (Kuler)
// 5: Studio Grayscale
// 6: Pure Monochrome
const PALETTES = [
  ["#120B24", "#FF3366", "#FF7733", "#FFD166", "#06D6A0"],
  ["#081426", "#00F5D4", "#00BBF9", "#9B5DE5", "#F15BB5"],
  ["#0B132B", "#1C2541", "#3A506B", "#5BC0BE", "#B8F2E6"],
  ["#1A1025", "#5B2A86", "#9A4C95", "#F07167", "#FED9B7"],
  ["#181D13", "#2D6A4F", "#74C69D", "#F4A261", "#E76F51"],
  ["#141414", "#444444", "#777777", "#AAAAAA", "#EAEAEA"],
  ["#000000", "#FFFFFF", "#000000", "#FFFFFF", "#000000"]
];

let pendulums = [];
let activeCols = [];
let bgCol;
let paletteIdx = PALETTE_INDEX;

function setup() {
  const w = min(windowWidth, MAX_WIDTH);
  const h = min(windowHeight, MAX_HEIGHT);
  createCanvas(w, h, WEBGL);
  randomSeed(SEED);
  noiseSeed(SEED);
  initPalette();
  initPendulums();
}

function initPalette() {
  const pal = PALETTES[paletteIdx % PALETTES.length];
  activeCols = pal.slice(1).map((hx) => color(hx));
  bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
}

function initPendulums() {
  pendulums = [];
  const span = min(width, height) - PADDING * 2;
  const cellW = span / PENDULUM_COLS;
  const cellH = span / PENDULUM_ROWS;
  const cellMin = min(cellW, cellH);

  for (let gy = 0; gy < PENDULUM_ROWS; gy++) {
    for (let gx = 0; gx < PENDULUM_COLS; gx++) {
      const cx = (gx + 0.5) * cellW - span * 0.5;
      const cy = (gy + 0.5) * cellH - span * 0.5;
      const idx = gy * PENDULUM_COLS + gx;
      const l1 = random(cellMin * ARM_RATIO_MIN, cellMin * ARM_RATIO_MAX);
      const l2 = random(cellMin * ARM_RATIO_MIN, cellMin * ARM_RATIO_MAX);
      pendulums.push({
        cx,
        cy,
        l1,
        l2,
        m1: 1.0,
        m2: 1.0,
        a1: HALF_PI + 0.65 + idx * 0.04 + random(-0.08, 0.08),
        a2: HALF_PI + 0.95 - idx * 0.03 + random(-0.08, 0.08),
        v1: 0,
        v2: 0,
        phase: idx / (PENDULUM_COLS * PENDULUM_ROWS),
        trail: []
      });
    }
  }
}

function stepPendulum(p) {
  for (let s = 0; s < SIM_SUBSTEPS; s++) {
    const dtSub = DT / SIM_SUBSTEPS;
    const da = p.a1 - p.a2;
    const sinDa = sin(da);
    const cosDa = cos(da);
    const mSum = p.m1 + p.m2;
    const denom = 2 * p.m1 + p.m2 - p.m2 * cos(2 * da);

    const num1 =
      -GRAVITY * (2 * p.m1 + p.m2) * sin(p.a1) -
      p.m2 * GRAVITY * sin(p.a1 - 2 * p.a2) -
      2 * sinDa * p.m2 * (p.v2 * p.v2 * p.l2 + p.v1 * p.v1 * p.l1 * cosDa);
    const acc1 = num1 / (p.l1 * denom);

    const num2 =
      2 *
      sinDa *
      (p.v1 * p.v1 * p.l1 * mSum +
        GRAVITY * mSum * cos(p.a1) +
        p.v2 * p.v2 * p.l2 * p.m2 * cosDa);
    const acc2 = num2 / (p.l2 * denom);

    p.v1 = (p.v1 + acc1 * dtSub) * DAMPING;
    p.v2 = (p.v2 + acc2 * dtSub) * DAMPING;
    p.a1 += p.v1 * dtSub;
    p.a2 += p.v2 * dtSub;
  }

  const x1 = p.cx + p.l1 * sin(p.a1);
  const y1 = p.cy + p.l1 * cos(p.a1);
  const x2 = x1 + p.l2 * sin(p.a2);
  const y2 = y1 + p.l2 * cos(p.a2);

  p.trail.push({ x: x2, y: y2, x1, y1 });
  if (p.trail.length > TRAIL_LENGTH) {
    p.trail.shift();
  }
}

function sampleGrad(t, alphaVal) {
  const w = ((t % 1) + 1) % 1;
  const sc = w * activeCols.length;
  const i = floor(sc) % activeCols.length;
  const nextI = (i + 1) % activeCols.length;
  const f = sc - floor(sc);
  const eased = f * f * (3 - 2 * f);
  const c = lerpColor(activeCols[i], activeCols[nextI], eased);
  c.setAlpha(alphaVal);
  return c;
}

function drawGradArm(x0, y0, x1, y1, w, c0, c1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = sqrt(dx * dx + dy * dy) + 1e-6;
  const nx = (-dy / len) * (w * 0.5);
  const ny = (dx / len) * (w * 0.5);
  beginShape(QUADS);
  fill(c0); vertex(x0 + nx, y0 + ny, 20);
  fill(c0); vertex(x0 - nx, y0 - ny, 20);
  fill(c1); vertex(x1 - nx, y1 - ny, 20);
  fill(c1); vertex(x1 + nx, y1 + ny, 20);
  endShape();
}

function drawGradWeight(cx, cy, rad, cCenter, cEdge) {
  const steps = 18;
  beginShape(TRIANGLE_FAN);
  fill(cCenter);
  vertex(cx, cy, 22);
  fill(cEdge);
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TWO_PI;
    vertex(cx + cos(a) * rad, cy + sin(a) * rad, 21);
  }
  endShape();
}

function draw() {
  background(bgCol);
  noLights();

  const t = (frameCount / ANIMATION_SPEED) * 0.18;

  noStroke();
  for (let p of pendulums) {
    stepPendulum(p);
    const tr = p.trail;
    if (tr.length < 2) continue;

    beginShape(TRIANGLE_STRIP);
    for (let i = 0; i < tr.length; i++) {
      const cur = tr[i];
      const prev = tr[max(0, i - 1)];
      const nxt = tr[min(tr.length - 1, i + 1)];
      let dx = nxt.x - prev.x;
      let dy = nxt.y - prev.y;
      const len = sqrt(dx * dx + dy * dy) + 1e-6;
      const nx = -dy / len;
      const ny = dx / len;

      const u = i / (tr.length - 1);
      const decay = pow(u, TRAIL_DECAY_POWER);
      const halfW = decay * TRAIL_MAX_WIDTH * 0.5;
      const alphaV = decay * 245;
      const sweep = u * 0.9 + p.phase - t;

      fill(sampleGrad(sweep, alphaV));
      vertex(cur.x + nx * halfW, cur.y + ny * halfW, decay * 18);

      fill(sampleGrad(sweep + 0.08, alphaV));
      vertex(cur.x - nx * halfW, cur.y - ny * halfW, decay * 18);
    }
    endShape();

    const head = tr[tr.length - 1];
    const headSweep = 0.9 + p.phase - t;

    if (SHOW_PENDULUM_ARM) {
      drawGradArm(p.cx, p.cy, head.x1, head.y1, ARM_WIDTH, sampleGrad(headSweep + 0.3, 190), sampleGrad(headSweep + 0.15, 225));
      drawGradArm(head.x1, head.y1, head.x, head.y, ARM_WIDTH, sampleGrad(headSweep + 0.15, 225), sampleGrad(headSweep, 245));
    }

    if (SHOW_PENDULUM_WEIGHT) {
      drawGradWeight(head.x1, head.y1, WEIGHT_RADIUS * 0.8, sampleGrad(headSweep + 0.15, 255), sampleGrad(headSweep + 0.4, 180));
      drawGradWeight(head.x, head.y, WEIGHT_RADIUS, sampleGrad(headSweep, 255), sampleGrad(headSweep + 0.25, 180));
    }

    if (SHOW_GRID) {
      stroke(255, 45);
      strokeWeight(1);
      noFill();
      circle(p.cx, p.cy, 4);
      noStroke();
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("frame-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function windowResized() {
  resizeCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    paletteIdx = (paletteIdx + 1) % PALETTES.length;
    initPalette();
    randomSeed(SEED);
    initPendulums();
  }
}
