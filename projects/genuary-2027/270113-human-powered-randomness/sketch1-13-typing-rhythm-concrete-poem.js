/**
 * Sketch 1-13: Typing-Rhythm Concrete Poem
 * Prompt: "Genuary 2027 Day 13: Human Powered Randomness — typographic grids shaped by keystrokes."
 *
 * Concept:
 * Captures pressed characters into a Markov chain that populates a Swiss-style
 * typographic grid reminiscent of concrete poetry. Baseline, kerning, scale, and
 * overprint ink density displace strictly from each key's inter-arrival variance.
 * Rendered with subtle photocopy degradation — clipped threshold blocks, toner
 * speckles, and ghosted misregistered overprints — on a living palimpsest canvas.
 *
 * Controls:
 * - Type any printable key: Feed live character & timing delta into the Markov poem
 * - Click canvas: Cycle color palette
 * - Backspace / Delete: Clear & re-seed poem
 * - 'r' is reserved as a poem letter; double-click canvas to regenerate seed
 *
 * Version: 2026.12.30.12.17.31
 */

// --- Global Configuration & Parameters ---
const SEED = 20270113; // default: 20270113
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

const GRID_COLS = 14; // default: 14
const GRID_ROWS = 14; // default: 14
const BASE_TEXT_SIZE_RATIO = 0.62; // default: 0.62
const MAX_GLYPH_LAYERS = 3; // default: 3
const TONER_SPECKLE_COUNT = 260; // default: 260
const GHOST_OFFSET_MAX = 6; // default: 6
const FAST_DELTA_MS = 95; // default: 95
const SLOW_DELTA_MS = 480; // default: 480
const AUTO_PULSE_INTERVAL = 24; // default: 24
const INITIAL_GLYPH_COUNT = 165; // default: 165

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure Black & White
const PALETTES = [
  ["#F4EFE6", "#1C1B1A", "#C83E2B", "#264653", "#D4A373"], // Swiss Copy Press (default: warm newsprint, soot, vermilion, slate, kraft)
  ["#EAE6DF", "#192A3E", "#E05A47", "#3D7A80", "#C4B7A6"], // Zurich Archive
  ["#F2F0EB", "#141414", "#0047AB", "#D9381E", "#8A8F98"], // International Typographic
  ["#F6F1E7", "#2B2118", "#9B2226", "#CA6702", "#5C6B73"], // Offset Ochre
  ["#EDF0EC", "#16211E", "#2A6F62", "#B5483A", "#7A8B84"], // Blueprint Mint
  ["#F0F0F0", "#181818", "#484848", "#787878", "#B0B0B0"], // Grayscale Toner
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]  // Pure Black & White
];

const SEED_CORPUS =
  "HUMAN RHYTHM ERROR SIGNAL NOISE PULSE SILENCE PAUSE DRIFT FORM GRID INK " +
  "ECHO PRESS TRACE MARK GAP JITTER TEMPO STROKE TYPE SPACE ORDER CHANCE ";

// --- State ---
let isMobileView = false;
let markovMap = {};
let lastChar = "H";
let lastKeyTime = 0;
let deltaHistory = [];
let glyphCells = [];
let cursorCol = 0;
let cursorRow = 0;
let tonerSpeckles = [];
let lastClickMs = 0;
let paperLayer;
let needsFullRedraw = true;
let totalTyped = 0;
let avgDeltaMs = 180;
let varianceMs = 60;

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

  initSketch();

  window.addEventListener("mobileviewchange", function () {
    const nextDims = getTargetDimensions();
    resizeCanvas(nextDims.w, nextDims.h);
    rebuildPaperTexture();
    needsFullRedraw = true;
  });
}

function windowResized() {
  const nextDims = getTargetDimensions();
  resizeCanvas(nextDims.w, nextDims.h);
  rebuildPaperTexture();
  needsFullRedraw = true;
}

function initSketch() {
  randomSeed(SEED);
  noiseSeed(SEED);
  markovMap = {};
  deltaHistory = [];
  glyphCells = [];
  cursorCol = 0;
  cursorRow = 0;
  totalTyped = 0;
  lastKeyTime = millis();

  for (let r = 0; r < GRID_ROWS; r++) {
    const rowArr = [];
    for (let c = 0; c < GRID_COLS; c++) {
      rowArr.push([]);
    }
    glyphCells.push(rowArr);
  }

  // Seed Markov table from concrete poem corpus
  for (let i = 0; i < SEED_CORPUS.length - 1; i++) {
    recordTransition(SEED_CORPUS[i], SEED_CORPUS[i + 1]);
  }
  lastChar = "H";

  // Seed photocopy toner speckles
  tonerSpeckles = [];
  for (let i = 0; i < TONER_SPECKLE_COUNT; i++) {
    tonerSpeckles.push({
      nx: random(),
      ny: random(),
      sz: random(0.6, 2.8),
      shade: random() < 0.72 ? 1 : 2,
      alpha: random(25, 110)
    });
  }

  // Pre-seed a realistic human typing rhythm trace so frame 1 is rich and complete
  let burstMode = false;
  let burstRemaining = 0;
  let curCh = "H";
  for (let i = 0; i < INITIAL_GLYPH_COUNT; i++) {
    if (burstRemaining <= 0) {
      burstMode = random() < 0.58;
      burstRemaining = burstMode ? floor(random(5, 16)) : floor(random(2, 7));
      if (!burstMode && random() < 0.5) {
        // Deliberate austere silence jump
        advanceCursor(floor(random(2, 5)));
      }
    }
    burstRemaining--;
    const fakeDelta = burstMode ? random(45, 130) : random(260, 740);
    const nextCh = pickMarkovChar(curCh);
    stampCharacter(nextCh, fakeDelta, false);
    curCh = nextCh;
  }

  rebuildPaperTexture();
  needsFullRedraw = true;
}

function recordTransition(fromCh, toCh) {
  if (!markovMap[fromCh]) {
    markovMap[fromCh] = [];
  }
  markovMap[fromCh].push(toCh);
}

function pickMarkovChar(fromCh) {
  const options = markovMap[fromCh];
  if (options && options.length > 0) {
    return options[floor(random(options.length))];
  }
  const idx = floor(random(SEED_CORPUS.length));
  return SEED_CORPUS[idx];
}

function advanceCursor(steps) {
  cursorCol += steps;
  while (cursorCol >= GRID_COLS) {
    cursorCol -= GRID_COLS;
    cursorRow = (cursorRow + 1) % GRID_ROWS;
  }
}

function updateTimingStats(deltaMs) {
  const clamped = constrain(deltaMs, 20, 1400);
  deltaHistory.push(clamped);
  if (deltaHistory.length > 24) {
    deltaHistory.shift();
  }
  let sum = 0;
  for (let i = 0; i < deltaHistory.length; i++) {
    sum += deltaHistory[i];
  }
  avgDeltaMs = sum / max(1, deltaHistory.length);
  let varSum = 0;
  for (let i = 0; i < deltaHistory.length; i++) {
    const d = deltaHistory[i] - avgDeltaMs;
    varSum += d * d;
  }
  varianceMs = sqrt(varSum / max(1, deltaHistory.length));
}

function stampCharacter(ch, deltaMs, fromLiveUser) {
  updateTimingStats(deltaMs);
  const upperCh = ch.toUpperCase();
  if (fromLiveUser) {
    recordTransition(lastChar, upperCh);
    lastChar = upperCh;
  }

  // Silence skip for very slow gaps
  if (upperCh === " ") {
    advanceCursor(1 + (deltaMs > SLOW_DELTA_MS ? 1 : 0));
    return;
  }

  const speedNorm = constrain(
    map(deltaMs, FAST_DELTA_MS, SLOW_DELTA_MS, 1, 0),
    0,
    1
  );
  const jitterNorm = constrain(varianceMs / 260, 0, 1);
  const useAccent = deltaMs < FAST_DELTA_MS * 1.15 || (totalTyped % 17 === 0);
  const useSecondary = !useAccent && jitterNorm > 0.55 && totalTyped % 5 === 0;

  const stack = glyphCells[cursorRow][cursorCol];
  const entry = {
    ch: upperCh,
    dx: map((deltaMs % 37) / 36, 0, 1, -0.28, 0.28) * (0.4 + jitterNorm),
    dy: map(((deltaMs * 7) % 41) / 40, 0, 1, -0.24, 0.24) * (0.4 + speedNorm),
    scaleMul: map(speedNorm, 0, 1, 0.88, 1.48),
    rot: map((deltaMs % 19) / 18, 0, 1, -0.09, 0.09) * jitterNorm,
    tone: useAccent ? 2 : useSecondary ? 3 : 1,
    alpha: map(speedNorm, 0, 1, 145, 240),
    ghostX: map(((deltaMs * 3) % 23) / 22, 0, 1, -GHOST_OFFSET_MAX, GHOST_OFFSET_MAX) * speedNorm,
    ghostY: map(((deltaMs * 5) % 17) / 16, 0, 1, -GHOST_OFFSET_MAX * 0.6, GHOST_OFFSET_MAX * 0.6) * jitterNorm,
    hasBlock: speedNorm > 0.84 && stack.length === 0,
    heavy: speedNorm > 0.52,
    birthFrame: frameCount
  };

  stack.push(entry);
  if (stack.length > MAX_GLYPH_LAYERS) {
    stack.shift();
  }

  totalTyped++;
  // Rapid typing clusters tightly; deliberate typing opens austere margins
  if (deltaMs < FAST_DELTA_MS) {
    if (totalTyped % 2 === 0) advanceCursor(1);
  } else if (deltaMs > SLOW_DELTA_MS) {
    advanceCursor(2);
  } else {
    advanceCursor(1);
  }

  needsFullRedraw = true;
}

function rebuildPaperTexture() {
  paperLayer = createGraphics(width, height);
  paperLayer.pixelDensity(1);
  const pal = getPalette();
  paperLayer.background(pal.bg);

  // Subtle photocopy paper grain & faint roller scan streaks
  paperLayer.noStroke();
  const baseCol = color(pal.ink);
  for (let i = 0; i < 1800; i++) {
    const px = random(width);
    const py = random(height);
    const sz = random(0.8, 2.2);
    paperLayer.fill(red(baseCol), green(baseCol), blue(baseCol), random(4, 16));
    paperLayer.rect(px, py, sz, sz);
  }
  paperLayer.stroke(red(baseCol), green(baseCol), blue(baseCol), 10);
  paperLayer.strokeWeight(1);
  for (let i = 0; i < 18; i++) {
    const sy = random(height);
    paperLayer.line(0, sy, width, sy + random(-2, 2));
  }
}

function getGridMetrics() {
  const padX = isMobileView ? 24 : PADDING;
  const padTop = isMobileView ? 48 : PADDING + 22;
  const padBottom = isMobileView ? 58 : PADDING + 36;
  const gridW = width - padX * 2;
  const gridH = height - padTop - padBottom;
  const cellW = gridW / GRID_COLS;
  const cellH = gridH / GRID_ROWS;
  return { padX, padTop, padBottom, gridW, gridH, cellW, cellH };
}

function renderComposition() {
  const pal = getPalette();
  image(paperLayer, 0, 0);

  const m = getGridMetrics();
  const inkCol = color(pal.ink);
  const accACol = color(pal.accentA);
  const accBCol = color(pal.accentB);
  const mutedCol = color(pal.muted);

  // Swiss header rules & typographic masthead
  stroke(pal.ink);
  strokeWeight(1.5);
  line(m.padX, m.padTop - 10, m.padX + m.gridW, m.padTop - 10);
  strokeWeight(0.6);
  line(m.padX, m.padTop + m.gridH + 8, m.padX + m.gridW, m.padTop + m.gridH + 8);

  noStroke();
  fill(pal.ink);
  textFont("Helvetica");
  textStyle(BOLD);
  textSize(isMobileView ? 11 : 12);
  textAlign(LEFT, BOTTOM);
  text("CONCRETE / ENTROPY INDEX", m.padX, m.padTop - 15);
  textStyle(NORMAL);
  textSize(isMobileView ? 10 : 11);
  textAlign(RIGHT, BOTTOM);
  text(
    "AVG " + nf(round(avgDeltaMs), 3) + "MS  VAR " + nf(round(varianceMs), 3) + "MS",
    m.padX + m.gridW,
    m.padTop - 15
  );

  // Optional structural grid
  if (SHOW_GRID) {
    stroke(red(mutedCol), green(mutedCol), blue(mutedCol), 70);
    strokeWeight(0.6);
    for (let c = 0; c <= GRID_COLS; c++) {
      const gx = m.padX + c * m.cellW;
      line(gx, m.padTop, gx, m.padTop + m.gridH);
    }
    for (let r = 0; r <= GRID_ROWS; r++) {
      const gy = m.padTop + r * m.cellH;
      line(m.padX, gy, m.padX + m.gridW, gy);
    }
  } else {
    // Subtle Swiss margin crosshairs at quadrant intersections
    stroke(red(inkCol), green(inkCol), blue(inkCol), 55);
    strokeWeight(0.75);
    const midX = m.padX + m.gridW * 0.5;
    const midY = m.padTop + m.gridH * 0.5;
    line(midX - 5, midY, midX + 5, midY);
    line(midX, midY - 5, midX, midY + 5);
  }

  // Render cells: photocopy threshold blocks, ghosted overprints, primary glyphs
  const baseFontSize = min(m.cellW, m.cellH) * BASE_TEXT_SIZE_RATIO;
  textAlign(CENTER, CENTER);

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const stack = glyphCells[r][c];
      if (stack.length === 0) continue;

      const cx = m.padX + (c + 0.5) * m.cellW;
      const cy = m.padTop + (r + 0.5) * m.cellH;

      for (let i = 0; i < stack.length; i++) {
        const g = stack[i];
        const agePulse =
          frameCount - g.birthFrame < 14
            ? map(frameCount - g.birthFrame, 0, 14, 1.18, 1.0)
            : 1.0;

        let chosen = inkCol;
        if (g.tone === 2) chosen = accACol;
        else if (g.tone === 3) chosen = accBCol;

        const px = cx + g.dx * m.cellW;
        const py = cy + g.dy * m.cellH;

        push();
        translate(px, py);
        rotate(g.rot);

        // High-density photocopy threshold bar behind frantic rapid characters
        if (g.hasBlock) {
          noStroke();
          fill(red(chosen), green(chosen), blue(chosen), 215);
          rectMode(CENTER);
          rect(0, 0, m.cellW * 0.86, m.cellH * 0.82);
        }

        textFont(g.heavy ? "Helvetica" : "Courier New");
        textStyle(g.heavy ? BOLD : NORMAL);
        textSize(baseFontSize * g.scaleMul * agePulse);

        // Ghosted misregistered photocopy overprint
        noStroke();
        fill(red(chosen), green(chosen), blue(chosen), g.alpha * 0.28);
        text(g.ch, g.ghostX, g.ghostY);

        // Primary crisp stamp
        if (g.hasBlock) {
          fill(pal.bg);
        } else {
          fill(red(chosen), green(chosen), blue(chosen), g.alpha);
        }
        text(g.ch, 0, 0);
        pop();
      }
    }
  }

  // Live typing cursor bracket
  const curX = m.padX + cursorCol * m.cellW;
  const curY = m.padTop + cursorRow * m.cellH;
  const blink = (floor(frameCount / 14) % 2) === 0;
  if (blink) {
    stroke(pal.accentA);
    strokeWeight(1.5);
    noFill();
    rectMode(CORNER);
    rect(curX + 2, curY + 2, m.cellW - 4, m.cellH - 4);
  }

  // Photocopy toner speckles across frame
  noStroke();
  for (let i = 0; i < tonerSpeckles.length; i++) {
    const sp = tonerSpeckles[i];
    const spCol = sp.shade === 1 ? inkCol : mutedCol;
    fill(red(spCol), green(spCol), blue(spCol), sp.alpha);
    rect(sp.nx * width, sp.ny * height, sp.sz, sp.sz);
  }

  // Footer rhythm barcode from recent inter-arrival deltas
  const barY = m.padTop + m.gridH + 16;
  const barW = m.gridW * 0.65;
  const count = deltaHistory.length;
  if (count > 0) {
    const stepW = barW / 24;
    for (let i = 0; i < count; i++) {
      const hNorm = constrain(map(deltaHistory[i], 30, 750, 0.2, 1.0), 0.2, 1.0);
      const col = deltaHistory[i] < FAST_DELTA_MS ? pal.accentA : pal.ink;
      noStroke();
      fill(col);
      rect(m.padX + i * stepW, barY, max(2, stepW - 2), 14 * hNorm);
    }
  }

  noStroke();
  fill(pal.ink);
  textFont("Courier New");
  textStyle(NORMAL);
  textSize(10);
  textAlign(RIGHT, TOP);
  text("TYPE TO WEAVE / N=" + totalTyped, m.padX + m.gridW, barY + 2);
}

function draw() {
  // Subtle ambient drift by sampling one Markov step slowly if idle
  if (millis() - lastKeyTime > 2600 && frameCount % AUTO_PULSE_INTERVAL === 0) {
    const nextCh = pickMarkovChar(lastChar);
    const driftDelta = constrain(avgDeltaMs + random(-140, 210), 65, 620);
    lastChar = nextCh;
    stampCharacter(nextCh, driftDelta, false);
  }

  renderComposition();
  needsFullRedraw = false;

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-13-frame-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

function keyPressed() {
  if (keyCode === BACKSPACE || keyCode === DELETE) {
    initSketch();
    return false;
  }
  if (key && key.length === 1 && key.charCodeAt(0) >= 32 && key.charCodeAt(0) <= 126) {
    const nowMs = millis();
    const deltaMs = nowMs - lastKeyTime;
    lastKeyTime = nowMs;
    stampCharacter(key, deltaMs, true);
    return false;
  }
  return true;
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
    const nowMs = millis();
    if (nowMs - lastClickMs < 280) {
      initSketch();
    } else {
      PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
      rebuildPaperTexture();
      needsFullRedraw = true;
    }
    lastClickMs = nowMs;
  }
}
