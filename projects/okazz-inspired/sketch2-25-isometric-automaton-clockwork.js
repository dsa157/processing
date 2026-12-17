/**
 * Sketch 2-25: Isometric Automaton Clockwork
 * Isometric mechanical automaton driven by a sinusoidal camshaft in
 * technical ink and warm sepia shadow washes.
 * Version: 2026.12.17.19.22.46
 */

// --- Parameters ---
const SEED = 225; // Default: 225
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 0; // Default: 0

const ISO_N = 6; // Default: 6
const BALL_SIZE = 14; // Default: 14
const BALL_GRAVITY = 0.24; // Default: 0.24
const OPAQUE_PILLARS = false; // Default: false

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Technical Sepia | 1: Blueprint | 2: Terracotta | 3: Sage | 4: Nocturne | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F4EFE6", "#1C1B19", "#C89B3C", "#B85D3B", "#3A5A6B"],
  ["#0E2433", "#E8F1F5", "#4DA8DA", "#98C1D9", "#EE6C4D"],
  ["#FAF0E6", "#261E19", "#B85D3B", "#52796F", "#D4A373"],
  ["#F0F4EF", "#1E261F", "#4A7C59", "#8FC0A9", "#C86D51"],
  ["#15161A", "#EDEAE4", "#E09F3E", "#5C80BC", "#9E2A2B"],
  ["#F0F0F0", "#181818", "#505050", "#828282", "#B5B5B5"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let ball = {};

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  initBall();
}

function initBall() {
  ball = {
    gx: 1.36,
    gy: 1.36,
    gz: 75,
    vx: 0.04,
    vy: 0.03,
    vz: 0
  };
}

function isoProject(gx, gy, gz, tileS) {
  return {
    x: (gx - gy) * tileS * 0.866,
    y: (gx + gy) * tileS * 0.5 - gz
  };
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const side = min(width, height) - PADDING * 2;
  const tileS = side / (ISO_N * 2.1);
  const t = (frameCount / ANIMATION_SPEED) * 1.1;
  const dt = 30 / max(ANIMATION_SPEED, 1);

  // Update 3D bouncing ball in isometric grid space
  ball.gx += ball.vx * dt;
  ball.gy += ball.vy * dt;
  ball.vz -= BALL_GRAVITY * dt;
  ball.gz += ball.vz * dt;

  if (ball.gx < 0.36 || ball.gx > ISO_N - 0.64) {
    ball.vx *= -1;
    ball.gx = constrain(ball.gx, 0.36, ISO_N - 0.64);
  }
  if (ball.gy < 0.36 || ball.gy > ISO_N - 0.64) {
    ball.vy *= -1;
    ball.gy = constrain(ball.gy, 0.36, ISO_N - 0.64);
  }

  const curR = constrain(floor(ball.gy), 0, ISO_N - 1);
  const curC = constrain(floor(ball.gx), 0, ISO_N - 1);
  const curLift = 22 + sin(t + curR * 0.65 + curC * 0.55) * 20;
  const curLiftVel = cos(t + curR * 0.65 + curC * 0.55) * 20 * (1.1 / max(ANIMATION_SPEED, 1));

  if (ball.gz <= curLift + BALL_SIZE * 0.3 && ball.vz < curLiftVel) {
    ball.gz = curLift + BALL_SIZE * 0.3;
    // Bounce height is boosted when pillar is rising and dampened when falling
    const baseBounce = random(3.6, 5.0);
    ball.vz = max(2.2, baseBounce + curLiftVel * 3.2);

    // Pick a random next pillar to bounce toward
    const nextR = floor(random(ISO_N));
    const nextC = floor(random(ISO_N));
    const flightFrames = max(18, (2 * ball.vz) / BALL_GRAVITY);
    ball.vx = (nextC + 0.36 - ball.gx) / flightFrames;
    ball.vy = (nextR + 0.36 - ball.gy) / flightFrames;
  }

  push();
  translate(width * 0.5, height * 0.5 - side * 0.16);

  for (let r = 0; r < ISO_N; r++) {
    for (let c = 0; c < ISO_N; c++) {
      const lift = 22 + sin(t + r * 0.65 + c * 0.55) * 20;
      const base = isoProject(c, r, 0, tileS);
      const top = isoProject(c, r, lift, tileS);

      const pN = isoProject(c, r, lift, tileS);
      const pE = isoProject(c + 0.72, r, lift, tileS);
      const pS = isoProject(c + 0.72, r + 0.72, lift, tileS);
      const pW = isoProject(c, r + 0.72, lift, tileS);

      const bE = isoProject(c + 0.72, r, 0, tileS);
      const bS = isoProject(c + 0.72, r + 0.72, 0, tileS);
      const bW = isoProject(c, r + 0.72, 0, tileS);

      // Right & left faces (opaque or translucent sepia wash)
      const baseCol = color(pal[2 + ((r + c) % 3)]);
      const washR = OPAQUE_PILLARS ? lerpColor(baseCol, color(fg), 0.18) : color(baseCol);
      washR.setAlpha(OPAQUE_PILLARS ? 255 : 130);
      fill(washR);
      stroke(fg);
      strokeWeight(1.0);
      quad(pE.x, pE.y, pS.x, pS.y, bS.x, bS.y, bE.x, bE.y);

      const washL = OPAQUE_PILLARS ? lerpColor(baseCol, color(bg), 0.22) : color(baseCol);
      washL.setAlpha(OPAQUE_PILLARS ? 255 : 75);
      fill(washL);
      quad(pW.x, pW.y, pS.x, pS.y, bS.x, bS.y, bW.x, bW.y);

      // Top piston cap
      fill(bg);
      quad(pN.x, pN.y, pE.x, pE.y, pS.x, pS.y, pW.x, pW.y);

      // Camshaft pin on top
      fill(pal[2 + ((r + c) % 3)]);
      noStroke();
      circle((pN.x + pS.x) * 0.5, (pN.y + pS.y) * 0.5, 6);
    }
  }

  // Ball shadow on current pillar cap
  const shadowPos = isoProject(ball.gx, ball.gy, curLift, tileS);
  const alt = max(0, ball.gz - curLift);
  const shCol = color(fg);
  shCol.setAlpha(map(alt, 0, 90, 90, 15, true));
  fill(shCol);
  noStroke();
  ellipse(shadowPos.x, shadowPos.y, BALL_SIZE * 1.1, BALL_SIZE * 0.55);

  // Bouncing ball
  const ballPos = isoProject(ball.gx, ball.gy, ball.gz, tileS);
  fill(pal[3]);
  stroke(fg);
  strokeWeight(1.3);
  circle(ballPos.x, ballPos.y, BALL_SIZE);
  fill(bg);
  noStroke();
  circle(ballPos.x - BALL_SIZE * 0.2, ballPos.y - BALL_SIZE * 0.2, BALL_SIZE * 0.28);
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-25-" + nf(frameCount, 4), "png");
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
}
