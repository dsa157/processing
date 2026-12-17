/**
 * Sketch 2-22: Phase-Locked Metronome Grid
 * Kuramoto-coupled metronome pendulum grid rendered with weighted
 * charcoal swing arcs and crisp brass pivots.
 * Version: 2026.12.17.19.01.17
 */

// --- Parameters ---
const SEED = 222; // Default: 222
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 2; // Default: 2
const SHOW_GRID = false; // Default: false

const METRONOME_N = 7; // Default: 7
const COUPLING_K = 0.022; // Default: 0.022
const BASE_FREQ = 0.07; // Default: 0.07
const EXPLODE_SLOW_MULT = 0.28; // Default: 0.28
const FREQ_RECOVERY_RATE = 0.012; // Default: 0.012
const PERTURB_MIN_WAIT = 260; // Default: 260
const PERTURB_MAX_WAIT = 420; // Default: 420
const PERTURB_DURATION = 48; // Default: 48
const SYNC_WAVE_SPEED = 0.032; // Default: 0.032
const SYNC_TOLERANCE = 0.16; // Default: 0.16
const EXPLOSION_PARTICLES = 22; // Default: 22

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Charcoal & Brass | 1: Indigo | 2: Warm Studio | 3: Sage | 4: Nocturne | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F4EFE6", "#1C1B19", "#C89B3C", "#C84B31", "#3A5A6B"],
  ["#EFF3F6", "#14213D", "#4A6FA5", "#FCA311", "#D94E34"],
  ["#FAF0E6", "#261E19", "#B85D3B", "#52796F", "#D4A373"],
  ["#F0F4EF", "#1E261F", "#4A7C59", "#8FC0A9", "#C86D51"],
  ["#15161A", "#EDEAE4", "#E09F3E", "#5C80BC", "#9E2A2B"],
  ["#F0F0F0", "#181818", "#505050", "#828282", "#B5B5B5"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let phases = [];
let freqs = [];
let rogue = { r: -1, c: -1, timer: 0, mult: 1.0, waveRadius: 99 };
let allSynced = true;
let nextPerturbFrame = 70;
let explosions = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  initKuramoto();
}

function initKuramoto() {
  phases = [];
  freqs = [];
  for (let r = 0; r < METRONOME_N; r++) {
    phases[r] = [];
    freqs[r] = [];
    for (let c = 0; c < METRONOME_N; c++) {
      phases[r][c] = 0;
      freqs[r][c] = BASE_FREQ;
    }
  }
  rogue = { r: -1, c: -1, timer: 0, mult: 1.0, waveRadius: 99 };
  allSynced = true;
  explosions = [];
  nextPerturbFrame = floor(random(PERTURB_MIN_WAIT, PERTURB_MAX_WAIT));
}

function spawnExplosion(x, y, colIdx) {
  const sparks = [];
  for (let i = 0; i < EXPLOSION_PARTICLES; i++) {
    const a = (i / EXPLOSION_PARTICLES) * TWO_PI + random(-0.15, 0.15);
    const spd = random(2.0, 5.5);
    sparks.push({ x, y, vx: cos(a) * spd, vy: sin(a) * spd, sz: random(2.5, 5.5) });
  }
  explosions.push({ x, y, r: 6, life: 1.0, colIdx, sparks });
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const side = min(width, height) - PADDING * 2;
  const ox = (width - side) * 0.5;
  const oy = (height - side) * 0.5;
  const cell = side / METRONOME_N;
  const dt = 30 / max(ANIMATION_SPEED, 1);

  // Check if all pendulums have resynced to the exploded pendulum
  let maxPhaseDiff = 0;
  if (rogue.r >= 0) {
    const targetP = phases[rogue.r][rogue.c];
    for (let r = 0; r < METRONOME_N; r++) {
      for (let c = 0; c < METRONOME_N; c++) {
        const diff = abs(atan2(sin(phases[r][c] - targetP), cos(phases[r][c] - targetP)));
        if (diff > maxPhaseDiff) maxPhaseDiff = diff;
      }
    }
  }

  // Trigger or step random pendulum speed perturbation only after all pendulums have resynced
  if (rogue.timer > 0) {
    rogue.timer--;
    if (rogue.timer === 0) {
      rogue.waveRadius = 0.5;
    }
  } else if (!allSynced) {
    rogue.waveRadius += SYNC_WAVE_SPEED * dt;
    if (maxPhaseDiff < SYNC_TOLERANCE && rogue.waveRadius >= METRONOME_N) {
      allSynced = true;
      nextPerturbFrame = frameCount + floor(random(PERTURB_MIN_WAIT, PERTURB_MAX_WAIT));
    }
  } else if (frameCount >= nextPerturbFrame) {
    rogue.r = floor(random(METRONOME_N));
    rogue.c = floor(random(METRONOME_N));
    rogue.mult = random(EXPLODE_SLOW_MULT * 0.85, EXPLODE_SLOW_MULT * 1.15);
    rogue.timer = PERTURB_DURATION;
    rogue.waveRadius = 0;
    allSynced = false;

    // Immediately jolt the rogue pendulum completely out of phase and slow it down
    phases[rogue.r][rogue.c] += PI + random(-0.5, 0.5);
    freqs[rogue.r][rogue.c] = BASE_FREQ * rogue.mult;

    // Trigger visible explosion at the rogue weight's bob position
    const rcx = (rogue.c + 0.5) * cell;
    const rcy = (rogue.r + 0.78) * cell;
    const rArm = cell * 0.56;
    const rSwing = sin(phases[rogue.r][rogue.c]) * 0.75;
    spawnExplosion(rcx + sin(rSwing) * rArm, rcy - cos(rSwing) * rArm, 3);
  }

  // Step Kuramoto coupled oscillators with outward-radiating sync wave
  const nextPhases = phases.map((row) => row.slice());
  for (let r = 0; r < METRONOME_N; r++) {
    for (let c = 0; c < METRONOME_N; c++) {
      let sumSin = 0;
      for (let [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < METRONOME_N && nc >= 0 && nc < METRONOME_N) {
          sumSin += sin(phases[nr][nc] - phases[r][c]);
        }
      }
      const isExplodedAnchor = rogue.r >= 0 && r === rogue.r && c === rogue.c;
      const d = rogue.r >= 0 ? dist(r, c, rogue.r, rogue.c) : 99;
      let syncPull = 0;

      if (allSynced) {
        // Once all pendulums are resynced, smoothly speed everyone back up to BASE_FREQ
        freqs[r][c] = lerp(freqs[r][c], BASE_FREQ, FREQ_RECOVERY_RATE * dt);
      } else if (isExplodedAnchor) {
        // Keep exploded pendulum at its slower exploded speed until all pendulums resync
        syncPull = 0;
      } else if (rogue.timer === 0 && d <= rogue.waveRadius) {
        // Other pendulums ripple outward from nearest neighbors to match the exploded pendulum
        const falloff = exp(-max(0, d - 1) * 0.25);
        syncPull = sin(phases[rogue.r][rogue.c] - phases[r][c]) * COUPLING_K * 2.2 * falloff;
        freqs[r][c] = lerp(freqs[r][c], freqs[rogue.r][rogue.c], FREQ_RECOVERY_RATE * 2.0 * dt);
      }

      const localK = (!allSynced && isExplodedAnchor) ? 0 : (d <= rogue.waveRadius ? COUPLING_K : COUPLING_K * 0.15);
      nextPhases[r][c] += (freqs[r][c] + localK * sumSin + syncPull) * dt;
    }
  }
  phases = nextPhases;

  push();
  translate(ox, oy);

  for (let r = 0; r < METRONOME_N; r++) {
    for (let c = 0; c < METRONOME_N; c++) {
      const cx = (c + 0.5) * cell;
      const cy = (r + 0.78) * cell;
      const armLen = cell * 0.56;
      const swing = sin(phases[r][c]) * 0.75;
      const bx = cx + sin(swing) * armLen;
      const by = cy - cos(swing) * armLen;

      if (SHOW_GRID) {
        stroke(fg);
        strokeWeight(0.2);
        noFill();
        rect(c * cell, r * cell, cell, cell);
      }

      // Charcoal swing arc (highlights as sync wave radiates through)
      const dToRogue = rogue.r >= 0 ? dist(r, c, rogue.r, rogue.c) : 99;
      const onWaveFront = rogue.timer === 0 && abs(dToRogue - rogue.waveRadius) < 0.9;
      noFill();
      stroke(onWaveFront ? pal[3] : pal[2 + ((r + c) % 3)]);
      strokeWeight(onWaveFront ? 2.4 : 1.1);
      arc(cx, cy, armLen * 2, armLen * 2, -HALF_PI - 0.75, -HALF_PI + 0.75);

      // Metronome arm & brass pivot
      const isRogue = rogue.timer > 0 && r === rogue.r && c === rogue.c;
      stroke(isRogue ? pal[3] : fg);
      strokeWeight(isRogue ? 2.4 : 1.6);
      line(cx, cy, bx, by);
      fill(pal[2]);
      noStroke();
      circle(cx, cy, 6);
      fill(isRogue ? pal[3] : fg);
      circle(bx, by, isRogue ? 11 : 8);
    }
  }

  // Render weight explosions (expanding shockwaves + radial sparks)
  for (let i = explosions.length - 1; i >= 0; i--) {
    const ex = explosions[i];
    ex.r += 3.2 * dt;
    ex.life -= 0.032 * dt;
    if (ex.life <= 0) {
      explosions.splice(i, 1);
      continue;
    }
    const ringCol = color(pal[ex.colIdx]);
    ringCol.setAlpha(ex.life * 210);
    noFill();
    stroke(ringCol);
    strokeWeight(2.0);
    circle(ex.x, ex.y, ex.r * 2);
    strokeWeight(1.0);
    circle(ex.x, ex.y, ex.r * 1.3);

    noStroke();
    fill(ringCol);
    for (let sp of ex.sparks) {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.94;
      sp.vy *= 0.94;
      circle(sp.x, sp.y, sp.sz * ex.life);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-22-" + nf(frameCount, 4), "png");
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
