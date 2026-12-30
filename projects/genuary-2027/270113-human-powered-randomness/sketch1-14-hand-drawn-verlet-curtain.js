/**
 * Sketch 1-14: Hand-Drawn Verlet Curtain
 * Prompt: "Genuary 2027 Day 13: Human Powered Randomness — cloth mesh eroded by sudden pointer spikes."
 *
 * Concept:
 * Simulates a heavy woven curtain hanging across a brutalist stratigraphic horizon
 * using a Verlet spring-mass constraint mesh. Ordinary pointer motion gently parts
 * the folds, while sudden acceleration spikes act as human entropy triggers that snap
 * individual fiber constraints and drop torn ribbons downward. Woven micro-texture
 * and tonal shifts reveal tension value across each stressed link.
 *
 * Controls:
 * - Move mouse gently: Part and sway the woven folds
 * - Fast mouse flicks / spikes: Snap stressed threads and fray the curtain
 * - Click canvas: Cycle color palette
 * - Press 'r' or 'R': Re-weave and restore the curtain
 * - Press 'w' or 'W': Partially weave damaged / torn areas
 * - Press Space: Send a lateral entropy gust
 *
 * Version: 2026.12.30.12.52.27
 */

// --- Global Configuration & Parameters ---
const SEED = 20270114; // default: 20270114
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
const RECORD_VIDEO = false; // default: false
let PALETTE_INDEX = 0; // default: 0
const SHOW_GRID = false; // default: false

const CLOTH_COLS = 30; // default: 30
const CLOTH_ROWS = 28; // default: 28
const SOLVER_ITERATIONS = 5; // default: 5
const GRAVITY = 0.34; // default: 0.34
const DAMPING = 0.985; // default: 0.985
const MOUSE_INFLUENCE_RADIUS = 72; // default: 72
const TEAR_ACCEL_THRESHOLD = 16.5; // default: 16.5
const TEAR_STRETCH_FACTOR = 2.05; // default: 2.05
const INITIAL_TEAR_COUNT = 10; // default: 10
const REWEAVE_RATIO = 0.35; // default: 0.35 (fraction of torn links repaired per 'w' press)
const STRATA_BAND_COUNT = 7; // default: 7

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure Black & White
const PALETTES = [
  ["#DDD6CA", "#232120", "#8C3B2B", "#4F5D6B", "#B8A994"], // Brutalist Linen & Rust
  ["#E3E1DA", "#1E2226", "#2E5266", "#9E4735", "#9B9688"], // Concrete Harbor
  ["#E8DFD1", "#281E19", "#A65E2E", "#556B2F", "#C3B299"], // Raw Umber Loom
  ["#D8DFE2", "#1B2329", "#3B6978", "#C85A53", "#84969E"], // Cold Loom Slate
  ["#EAE2D8", "#2B2625", "#6E473B", "#3E4E50", "#BBA898"], // Ochre Stratigraphy
  ["#E5E5E5", "#1A1A1A", "#4A4A4A", "#7A7A7A", "#B2B2B2"], // Grayscale Textile
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]  // Pure Black & White
];

// --- State ---
let isMobileView = false;
let nodes = [];
let links = [];
let threads = [];
let prevMouseVX = 0;
let prevMouseVY = 0;
let lastMouseX = 0;
let lastMouseY = 0;
let tornCount = 0;
let peakAccel = 0;
let windPhase = 0;
let strataOffsets = [];

function getTargetDimensions() {
  const mobileFlag =
    typeof localStorage !== "undefined" &&
    localStorage.getItem("cc_mobile_view") === "true";
  isMobileView = mobileFlag;
  if (mobileFlag) {
    return { w: 450, h: 800 };
  }
  return {
    w: Math.min(windowWidth, MAX_WIDTH),
    h: Math.min(windowHeight, MAX_HEIGHT)
  };
}

function getPalette() {
  const raw = PALETTES[PALETTE_INDEX % PALETTES.length];
  if (!INVERT_BG) {
    return {
      bg: raw[0],
      ink: raw[1],
      accentA: raw[2],
      accentB: raw[3],
      muted: raw[4]
    };
  }
  return {
    bg: raw[1],
    ink: raw[0],
    accentA: raw[2],
    accentB: raw[4],
    muted: raw[3]
  };
}

function setup() {
  const dims = getTargetDimensions();
  const canvas = createCanvas(dims.w, dims.h);
  canvas.style("display", "block");
  frameRate(ANIMATION_SPEED);
  pixelDensity(1);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  randomSeed(SEED);
  noiseSeed(SEED);

  buildCurtain();

  window.addEventListener("mobileviewchange", function () {
    const nextDims = getTargetDimensions();
    resizeCanvas(nextDims.w, nextDims.h);
    buildCurtain();
  });
}

function windowResized() {
  const nextDims = getTargetDimensions();
  resizeCanvas(nextDims.w, nextDims.h);
  buildCurtain();
}

function buildCurtain() {
  randomSeed(SEED);
  noiseSeed(SEED);

  nodes = [];
  links = [];
  threads = [];
  tornCount = 0;
  peakAccel = 0;

  strataOffsets = [];
  for (let i = 0; i < STRATA_BAND_COUNT; i++) {
    strataOffsets.push(random(0.25, 0.92));
  }

  const padX = isMobileView ? 28 : PADDING + 22;
  const topY = isMobileView ? 88 : PADDING + 44;
  const clothW = width - padX * 2;
  const clothH = height * (isMobileView ? 0.68 : 0.7);
  const dx = clothW / (CLOTH_COLS - 1);
  const dy = clothH / (CLOTH_ROWS - 1);

  for (let r = 0; r < CLOTH_ROWS; r++) {
    for (let c = 0; c < CLOTH_COLS; c++) {
      // Natural pleated fold offset across the hanging bar
      const foldWave = sin(c * 0.62) * 8 + sin(c * 1.35) * 3;
      const x = padX + c * dx + sin(c * 0.48) * 2.5;
      const y = topY + r * dy + foldWave * (r / CLOTH_ROWS) * 0.25;
      const pinned = r === 0;
      nodes.push({
        x: x,
        y: y,
        ox: x - foldWave * 0.08 * (r / CLOTH_ROWS),
        oy: y,
        pinned: pinned,
        r: r,
        c: c,
        jitter: random(-1, 1)
      });
    }
  }

  const idx = function (r, c) {
    return r * CLOTH_COLS + c;
  };

  for (let r = 0; r < CLOTH_ROWS; r++) {
    for (let c = 0; c < CLOTH_COLS; c++) {
      if (c < CLOTH_COLS - 1) {
        const a = nodes[idx(r, c)];
        const b = nodes[idx(r, c + 1)];
        links.push({
          a: a,
          b: b,
          rest: dist(a.x, a.y, b.x, b.y),
          broken: false,
          tension: 0,
          orient: "h",
          jitterSeed: random(1000)
        });
      }
      if (r < CLOTH_ROWS - 1) {
        const a = nodes[idx(r, c)];
        const b = nodes[idx(r + 1, c)];
        links.push({
          a: a,
          b: b,
          rest: dist(a.x, a.y, b.x, b.y),
          broken: false,
          tension: 0,
          orient: "v",
          jitterSeed: random(1000)
        });
      }
    }
  }

  // Seed subtle initial human-entropy tears so frame 1 already shows dramatic unraveling
  let seededTears = 0;
  for (let i = 0; i < links.length && seededTears < INITIAL_TEAR_COUNT; i++) {
    const lk = links[i];
    if (
      lk.a.r > 8 &&
      lk.a.r < CLOTH_ROWS - 4 &&
      ((lk.a.c >= 9 && lk.a.c <= 11 && lk.a.r % 2 === 0) ||
        (lk.a.c >= 20 && lk.a.c <= 22 && lk.a.r > 15))
    ) {
      lk.broken = true;
      tornCount++;
      seededTears++;
    }
  }

  // Pre-relax mesh for draped folds on load
  for (let step = 0; step < 36; step++) {
    stepPhysics(0, 0, 0, 0, false);
  }
  lastMouseX = width * 0.5;
  lastMouseY = height * 0.4;
}

function spawnFrayThread(x, y, vx, vy) {
  threads.push({
    x: x,
    y: y,
    vx: vx * 0.35 + random(-1.8, 1.8),
    vy: vy * 0.25 + random(-2.2, 0.4),
    len: random(6, 16),
    ang: random(TWO_PI),
    vang: random(-0.18, 0.18),
    life: 1.0
  });
  if (threads.length > 140) {
    threads.shift();
  }
}

function stepPhysics(mx, my, mvx, mvy, allowTear) {
  windPhase += 0.032;
  const accel = dist(mvx, mvy, prevMouseVX, prevMouseVY);
  if (allowTear && accel > peakAccel * 0.96) {
    peakAccel = accel;
  } else {
    peakAccel *= 0.985;
  }

  const spikeActive = allowTear && accel > TEAR_ACCEL_THRESHOLD;

  // Verlet integration
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (n.pinned) continue;

    let vx = (n.x - n.ox) * DAMPING;
    let vy = (n.y - n.oy) * DAMPING;

    // Gentle ambient draft along the curtain pleats
    const breeze =
      sin(windPhase + n.r * 0.2 + n.c * 0.14) * 0.055 +
      (noise(n.c * 0.12, n.r * 0.1, windPhase * 0.4) - 0.5) * 0.08;
    vx += breeze;

    // Pointer parting force
    if (allowTear) {
      const dx = n.x - mx;
      const dy = n.y - my;
      const d = sqrt(dx * dx + dy * dy);
      if (d < MOUSE_INFLUENCE_RADIUS && d > 0.001) {
        const push = (1 - d / MOUSE_INFLUENCE_RADIUS) * (spikeActive ? 0.55 : 0.22);
        vx += mvx * push;
        vy += mvy * push;
      }
    }

    n.ox = n.x;
    n.oy = n.y;
    n.x += vx;
    n.y += vy + GRAVITY;

    // Keep slightly within canvas bounds horizontally
    if (n.y > height - 18) {
      n.y = height - 18;
      n.ox = n.x - vx * 0.3;
    }
  }

  // Constraint relaxation & entropy tearing
  for (let iter = 0; iter < SOLVER_ITERATIONS; iter++) {
    for (let i = 0; i < links.length; i++) {
      const lk = links[i];
      if (lk.broken) continue;

      const dx = lk.b.x - lk.a.x;
      const dy = lk.b.y - lk.a.y;
      const d = sqrt(dx * dx + dy * dy) || 0.0001;
      const ratio = d / lk.rest;
      lk.tension = constrain((ratio - 0.96) * 2.2, 0, 1);

      if (allowTear && iter === 0) {
        const midX = (lk.a.x + lk.b.x) * 0.5;
        const midY = (lk.a.y + lk.b.y) * 0.5;
        const mouseD = dist(midX, midY, mx, my);
        if (
          (spikeActive && mouseD < MOUSE_INFLUENCE_RADIUS * 0.72 && random() < 0.26) ||
          ratio > TEAR_STRETCH_FACTOR
        ) {
          lk.broken = true;
          tornCount++;
          spawnFrayThread(midX, midY, mvx, mvy);
          continue;
        }
      }

      const diff = (lk.rest - d) / d;
      const shiftX = dx * 0.5 * diff;
      const shiftY = dy * 0.5 * diff;

      if (!lk.a.pinned) {
        lk.a.x -= shiftX;
        lk.a.y -= shiftY;
      }
      if (!lk.b.pinned) {
        lk.b.x += shiftX;
        lk.b.y += shiftY;
      }
    }
  }

  // Update drifting torn thread fibers
  for (let i = threads.length - 1; i >= 0; i--) {
    const t = threads[i];
    t.x += t.vx;
    t.y += t.vy;
    t.vy += 0.14;
    t.vx *= 0.97;
    t.ang += t.vang;
    t.life -= 0.012;
    if (t.life <= 0 || t.y > height + 30) {
      threads.splice(i, 1);
    }
  }

  prevMouseVX = mvx;
  prevMouseVY = mvy;
}

function drawStratigraphicBackdrop(pal) {
  background(pal.bg);
  const inkCol = color(pal.ink);
  const mutedCol = color(pal.muted);
  const accBCol = color(pal.accentB);

  // Brutalist stratigraphic horizon bands behind the curtain
  noStroke();
  for (let i = 0; i < strataOffsets.length; i++) {
    const yTop = height * (0.14 + i * 0.115);
    const bandH = height * (0.045 + (i % 3) * 0.018);
    if (i % 2 === 0) {
      fill(red(mutedCol), green(mutedCol), blue(mutedCol), 38 + i * 6);
    } else {
      fill(red(accBCol), green(accBCol), blue(accBCol), 18 + i * 4);
    }
    rect(0, yTop, width, bandH);

    stroke(red(inkCol), green(inkCol), blue(inkCol), 28);
    strokeWeight(0.75);
    line(0, yTop, width, yTop);
    noStroke();
  }

  if (SHOW_GRID) {
    stroke(red(inkCol), green(inkCol), blue(inkCol), 25);
    strokeWeight(0.5);
    const step = 40;
    for (let x = step; x < width; x += step) {
      line(x, 0, x, height);
    }
    for (let y = step; y < height; y += step) {
      line(0, y, width, y);
    }
  }
}

function draw() {
  const pal = getPalette();
  const pointerActive =
    mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  const mvx = pointerActive ? constrain(mouseX - lastMouseX, -65, 65) : 0;
  const mvy = pointerActive ? constrain(mouseY - lastMouseY, -65, 65) : 0;

  stepPhysics(mouseX, mouseY, mvx, mvy, pointerActive && (abs(mvx) > 0.2 || abs(mvy) > 0.2));
  lastMouseX = mouseX;
  lastMouseY = mouseY;

  drawStratigraphicBackdrop(pal);

  const inkCol = color(pal.ink);
  const accACol = color(pal.accentA);
  const accBCol = color(pal.accentB);

  // Hand-drawn jittered woven curtain links
  noFill();
  for (let i = 0; i < links.length; i++) {
    const lk = links[i];
    if (lk.broken) continue;

    const tensionCol =
      lk.tension > 0.58
        ? accACol
        : lk.tension > 0.25
        ? accBCol
        : inkCol;

    const wt =
      lk.orient === "v"
        ? map(lk.tension, 0, 1, 1.35, 2.2)
        : map(lk.tension, 0, 1, 0.9, 1.55);

    stroke(
      red(tensionCol),
      green(tensionCol),
      blue(tensionCol),
      lk.orient === "v" ? 215 : 155
    );
    strokeWeight(wt);

    // Subtle hand-drawn wobble along each thread
    const midX = (lk.a.x + lk.b.x) * 0.5;
    const midY = (lk.a.y + lk.b.y) * 0.5;
    const wob = (noise(lk.jitterSeed + frameCount * 0.01) - 0.5) * 1.9;
    if (lk.orient === "v") {
      line(lk.a.x, lk.a.y, midX + wob, midY);
      line(midX + wob, midY, lk.b.x, lk.b.y);
    } else {
      line(lk.a.x, lk.a.y, midX, midY + wob);
      line(midX, midY + wob, lk.b.x, lk.b.y);
    }
  }

  // Heavy top mounting bar & pin rivets
  const topLeft = nodes[0];
  const topRight = nodes[CLOTH_COLS - 1];
  stroke(pal.ink);
  strokeWeight(4);
  line(topLeft.x - 16, topLeft.y - 3, topRight.x + 16, topRight.y - 3);
  noStroke();
  fill(pal.accentA);
  for (let c = 0; c < CLOTH_COLS; c += 2) {
    const p = nodes[c];
    ellipse(p.x, p.y - 3, 4.5, 4.5);
  }

  // Torn drifting fiber threads
  for (let i = 0; i < threads.length; i++) {
    const t = threads[i];
    stroke(red(accACol), green(accACol), blue(accACol), t.life * 220);
    strokeWeight(1.2);
    const dx = cos(t.ang) * t.len * 0.5;
    const dy = sin(t.ang) * t.len * 0.5;
    line(t.x - dx, t.y - dy, t.x + dx, t.y + dy);
  }

  // Minimal technical readout
  noStroke();
  fill(pal.ink);
  textFont("Courier New");
  textSize(10);
  textAlign(LEFT, TOP);
  text("VERLET CURTAIN  //  FLICK TO TEAR", PADDING * 0.7, 22);
  textAlign(RIGHT, TOP);
  text("TORN " + nf(tornCount, 3) + "   PK " + nf(round(peakAccel), 2), width - PADDING * 0.7, 22);

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-14-frame-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

function partiallyWeaveDamagedAreas() {
  const brokenIndices = [];
  for (let i = 0; i < links.length; i++) {
    if (links[i].broken) brokenIndices.push(i);
  }
  if (brokenIndices.length === 0) return;

  // Shuffle broken links and repair a partial subset
  for (let i = brokenIndices.length - 1; i > 0; i--) {
    const j = Math.floor(random(i + 1));
    const tmp = brokenIndices[i];
    brokenIndices[i] = brokenIndices[j];
    brokenIndices[j] = tmp;
  }

  const targetRepair = Math.max(1, Math.ceil(brokenIndices.length * REWEAVE_RATIO));
  for (let k = 0; k < targetRepair; k++) {
    const lk = links[brokenIndices[k]];
    lk.broken = false;
    lk.tension = 0.45;
    tornCount = Math.max(0, tornCount - 1);
    const midX = (lk.a.x + lk.b.x) * 0.5;
    const midY = (lk.a.y + lk.b.y) * 0.5;
    if (!lk.a.pinned) {
      lk.a.x = lerp(lk.a.x, midX, 0.25);
      lk.a.y = lerp(lk.a.y, midY, 0.25);
      lk.a.ox = lk.a.x;
      lk.a.oy = lk.a.y;
    }
    if (!lk.b.pinned) {
      lk.b.x = lerp(lk.b.x, midX, 0.25);
      lk.b.y = lerp(lk.b.y, midY, 0.25);
      lk.b.ox = lk.b.x;
      lk.b.oy = lk.b.y;
    }
  }
}

function keyPressed() {
  if (key === "r" || key === "R") {
    buildCurtain();
  } else if (key === "w" || key === "W") {
    partiallyWeaveDamagedAreas();
  } else if (key === " ") {
    for (let i = 0; i < nodes.length; i++) {
      if (!nodes[i].pinned) {
        nodes[i].ox -= random(4, 14) * (random() < 0.5 ? 1 : -1);
      }
    }
    return false;
  }
}

function mousePressed(event) {
  if (
    event &&
    event.target &&
    event.target.tagName === "CANVAS" &&
    mouseX >= 0 &&
    mouseX <= width &&
    mouseY >= 0 &&
    mouseY <= height
  ) {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  }
}
