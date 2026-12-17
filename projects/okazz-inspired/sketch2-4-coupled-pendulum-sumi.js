/**
 * Sketch 2-4: Coupled Pendulum Sumi-e
 * Coupled double pendulums whose bobs cast velocity-driven sumi-ink
 * droplets and fading trails.
 * Version: 2026.12.17.18.38.57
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
const PALETTE_INDEX = 0; // Default: 0

const PENDULUM_COUNT = 5; // Default: 5
const GRAVITY = 0.55; // Default: 0.55
const TRAIL_MAX = 48; // Default: 48
const SUBSTEPS = 4; // Default: 4
const CURVE_SUBDIVS = 4; // Default: 4
const MOUSE_KICK_RADIUS = 64; // Default: 64
const MOUSE_KICK_FORCE = 0.052; // Default: 0.0022
const CLICK_KICK_FORCE = 0.300; // Default: 0.045
const MAX_ANG_VEL = 0.095; // Default: 0.095

// 7 Palettes: 5 Adobe Kuler-insired + 1 Grayscale + 1 Pure B&W
// 0: Sumi Paper | 1: Indigo Wash | 2: Vermilion Ink | 3: Sage Mist | 4: Nocturne | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F5F1E8", "#1A1917", "#C84B31", "#3A5A6B", "#C89B3C"],
  ["#EFF3F6", "#14213D", "#4A6FA5", "#FCA311", "#D94E34"],
  ["#FAF0E6", "#231F20", "#D94E34", "#52796F", "#E0A458"],
  ["#F0F4EF", "#1E261F", "#4A7C59", "#8FC0A9", "#C86D51"],
  ["#14161A", "#EAE6DF", "#E09F3E", "#5C80BC", "#9E2A2B"],
  ["#F0F0F0", "#181818", "#505050", "#828282", "#B5B5B5"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let pendulums = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  initPendulums();
}

function initPendulums() {
  pendulums = [];
  for (let i = 0; i < PENDULUM_COUNT; i++) {
    pendulums.push({
      a1: PI * 0.6 + i * 0.14,
      a2: PI * 0.8 - i * 0.18,
      v1: 0,
      v2: 0,
      l1: 115,
      l2: 115,
      m1: 10,
      m2: 10,
      trail: [],
      colIdx: 2 + (i % 3)
    });
  }
}

function stepPendulum(p, dt) {
  const { m1, m2, l1, l2, a1, a2, v1, v2 } = p;
  const num1 = -GRAVITY * (2 * m1 + m2) * sin(a1) - m2 * GRAVITY * sin(a1 - 2 * a2)
    - 2 * sin(a1 - a2) * m2 * (v2 * v2 * l2 + v1 * v1 * l1 * cos(a1 - a2));
  const den1 = l1 * (2 * m1 + m2 - m2 * cos(2 * a1 - 2 * a2));
  const acc1 = num1 / den1;

  const num2 = 2 * sin(a1 - a2) * (v1 * v1 * l1 * (m1 + m2) + GRAVITY * (m1 + m2) * cos(a1)
    + v2 * v2 * l2 * m2 * cos(a1 - a2));
  const den2 = l2 * (2 * m1 + m2 - m2 * cos(2 * a1 - 2 * a2));
  const acc2 = num2 / den2;

  const damp = pow(0.996, dt);
  p.v1 = (p.v1 + acc1 * dt) * damp;
  p.v2 = (p.v2 + acc2 * dt) * damp;
  p.a1 += p.v1 * dt;
  p.a2 += p.v2 * dt;
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const innerW = width - PADDING * 2;
  const railY = height * 0.33;

  // Mounting rail at 33% height
  stroke(fg);
  strokeWeight(2.0);
  line(PADDING, railY, width - PADDING, railY);

  for (let i = 0; i < pendulums.length; i++) {
    const p = pendulums[i];
    const ox = PADDING + ((i + 0.5) / PENDULUM_COUNT) * innerW;

    for (let s = 0; s < SUBSTEPS; s++) {
      stepPendulum(p, 1.0 / SUBSTEPS);
    }

    const x1 = ox + p.l1 * sin(p.a1);
    const y1 = railY + p.l1 * cos(p.a1);
    const x2 = x1 + p.l2 * sin(p.a2);
    const y2 = y1 + p.l2 * cos(p.a2);
    p.x1 = x1;
    p.y1 = y1;
    p.x2 = x2;
    p.y2 = y2;

    const spd = abs(p.v1) + abs(p.v2);
    p.trail.push({ x: x2, y: y2, spd });
    if (p.trail.length > TRAIL_MAX) p.trail.shift();

    // Smooth Catmull-Rom sumi-ink velocity trail
    noFill();
    strokeCap(ROUND);
    strokeJoin(ROUND);
    const nPts = p.trail.length;
    if (nPts >= 2) {
      for (let k = 0; k < nPts - 1; k++) {
        const p0 = p.trail[max(0, k - 1)];
        const p1 = p.trail[k];
        const p2 = p.trail[k + 1];
        const p3 = p.trail[min(nPts - 1, k + 2)];

        const c = color(pal[p.colIdx]);
        c.setAlpha(map(k, 0, nPts - 1, 12, 205));
        stroke(c);
        strokeWeight(map(lerp(p1.spd, p2.spd, 0.5), 0, 0.2, 1.0, 5.5));

        let prevX = p1.x;
        let prevY = p1.y;
        for (let sub = 1; sub <= CURVE_SUBDIVS; sub++) {
          const u = sub / CURVE_SUBDIVS;
          const sx = curvePoint(p0.x, p1.x, p2.x, p3.x, u);
          const sy = curvePoint(p0.y, p1.y, p2.y, p3.y, u);
          line(prevX, prevY, sx, sy);
          prevX = sx;
          prevY = sy;
        }
      }
    }

    // Rigid pendulum rods & bobs
    stroke(fg);
    strokeWeight(1.2);
    line(ox, railY, x1, y1);
    line(x1, y1, x2, y2);
    fill(fg);
    circle(x1, y1, 7);
    fill(pal[p.colIdx]);
    circle(x2, y2, 12);
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-4-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mouseMoved() {
  const mvx = constrain(mouseX - pmouseX, -18, 18);
  const mvy = constrain(mouseY - pmouseY, -18, 18);
  if (abs(mvx) + abs(mvy) < 0.5) return;

  for (let p of pendulums) {
    if (p.x1 === undefined) continue;
    const d1 = dist(mouseX, mouseY, p.x1, p.y1);
    const d2 = dist(mouseX, mouseY, p.x2, p.y2);

    if (d1 < MOUSE_KICK_RADIUS) {
      const falloff = 1.0 - d1 / MOUSE_KICK_RADIUS;
      const tangent = cos(p.a1) * mvx - sin(p.a1) * mvy;
      p.v1 = constrain(p.v1 + tangent * MOUSE_KICK_FORCE * falloff, -MAX_ANG_VEL, MAX_ANG_VEL);
    }
    if (d2 < MOUSE_KICK_RADIUS) {
      const falloff = 1.0 - d2 / MOUSE_KICK_RADIUS;
      const tangent = cos(p.a2) * mvx - sin(p.a2) * mvy;
      p.v2 = constrain(p.v2 + tangent * MOUSE_KICK_FORCE * 1.4 * falloff, -MAX_ANG_VEL, MAX_ANG_VEL);
    }
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
    for (let p of pendulums) {
      const dir1 = p.x1 !== undefined && p.x1 < mouseX ? -1 : 1;
      const dir2 = random() < 0.5 ? -1 : 1;
      p.v1 = constrain(p.v1 + dir1 * random(0.4, 1.0) * CLICK_KICK_FORCE, -MAX_ANG_VEL, MAX_ANG_VEL);
      p.v2 = constrain(p.v2 + dir2 * random(0.5, 1.2) * CLICK_KICK_FORCE, -MAX_ANG_VEL, MAX_ANG_VEL);
    }
  }
}

function windowResized() {
  resizeCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
}
