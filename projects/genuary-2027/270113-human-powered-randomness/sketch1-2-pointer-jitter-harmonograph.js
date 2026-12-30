/**
 * Sketch 1-2: Pointer-Jitter Harmonograph
 * Genuary 2027, Day 13: Human Powered Randomness
 * Prompt: "Genuary 2027 Day 13: Human Powered Randomness — pendulum drawings steered by hand tremor."
 *
 * Concept:
 *   Draws crisp, meditative damped dual-pendulum harmonograph rosettes using near-integer
 *   musical harmonic ratios tuned by hand-tremor variance. Whenever the pointer stops
 *   moving at a new location, a fresh elegant harmonograph figure blossoms centered at
 *   that resting position while previous figures remain on the archival plotter sheet.
 *
 * Controls:
 *   - Move & stop mouse : Spawn a new elegant harmonograph centered where the cursor stops
 *   - Click canvas / 'p': Cycle color palette & redraw all harmonographs
 *   - 'c'               : Toggle per-design palette coloring (except B&W palette)
 *   - 'b'               : Cycle background color within the active palette
 *   - 'g'               : Toggle plotter guide crosshairs
 *   - 'i'               : Invert background polarity
 *   - 'r'               : Reset to the single initial seeded harmonograph
 *
 * Version: 2026.12.30.12.37.18
 */

// --- Global Configuration & Parameters ---
const SEED = 270113;              // default: 270113
let MAX_WIDTH = 800;              // default: 800
let MAX_HEIGHT = 800;             // default: 800
let PADDING = 40;                 // default: 40
let INVERT_BG = false;            // default: false
let MAX_FRAMES = 900;             // default: 900
let SAVE_FRAMES = false;          // default: false
let ANIMATION_SPEED = 30;         // default: 30
let RECORD_VIDEO = false;         // default: false
let PALETTE_INDEX = 0;            // default: 0
let BG_SLOT = 0;                  // default: 0  (index within active palette used as background)
let SHOW_GRID = false;            // default: false
let MULTI_COLOR_FIGURES = false;  // default: false  (each design uses a distinct palette ink)

// --- Sketch-Specific Parameters ---
const INITIAL_STEPS = 2400;       // default: 2400
const STEPS_PER_FRAME = 18;       // default: 18
const DT_STEP = 0.022;            // default: 0.022
const BASE_FREQ_X1 = 2.008;       // default: 2.008
const BASE_FREQ_X2 = 3.014;       // default: 3.014
const BASE_FREQ_Y1 = 2.000;       // default: 2.000
const BASE_FREQ_Y2 = 2.989;       // default: 2.989
const BASE_DAMPING = 0.0042;      // default: 0.0042
const FIGURE_SCALE_RATIO = 0.25;  // default: 0.25  (extreme negative space: 70%+ open)
const SPAWN_SCALE_MIN = 0.14;     // default: 0.14
const SPAWN_SCALE_MAX = 0.22;     // default: 0.22
const CENTER_OFFSET_X = 0.58;     // default: 0.58  (off-center plotter placement)
const CENTER_OFFSET_Y = 0.44;     // default: 0.44
const MIN_INK_WEIGHT = 0.55;      // default: 0.55
const MAX_INK_WEIGHT = 2.15;      // default: 2.15
const TREMOR_WINDOW = 16;         // default: 16
const SETTLE_DELAY_MS = 220;      // default: 220  (pause duration before redrawing at new spot)
const MIN_SPAWN_DIST = 44;        // default: 44   (minimum distance between spawned centers)
const MAX_FIGURES = 14;           // default: 14

const HARMONIC_RATIOS = [         // near-integer musical ratios produce elegant curves
  [2.0, 3.0, 2.0, 3.0],
  [3.0, 4.0, 2.0, 3.0],
  [2.0, 5.0, 3.0, 2.0],
  [3.0, 5.0, 4.0, 3.0],
  [1.0, 2.0, 3.0, 2.0],
  [4.0, 3.0, 3.0, 5.0]
];

// --- Palettes (7 total: 5 Vivid Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W) ---
const PALETTES = [
  // 0: Vivid Neon on Black
  ["#000000", "#00F5D4", "#FF2A85", "#FFD166", "#9B5DE5"],
  // 1: Electric Dusk (deep indigo ground + coral, chartreuse, azure, tangerine)
  ["#120B3B", "#FF4F5E", "#C8FF00", "#00D4FF", "#FF9F1C"],
  // 2: Tropical Riot (warm cream ground + emerald, fuchsia, cobalt, vermilion)
  ["#FFF6E5", "#00A878", "#E6007A", "#0055FF", "#FF5400"],
  // 3: Crimson Velvet (deep ruby ground + gold, aqua, hot pink, mint)
  ["#2B0617", "#FFD60A", "#00F0FF", "#FF5CA8", "#4DFF88"],
  // 4: Pacific Pulse (rich teal ground + coral, lime, violet, sunflower)
  ["#042A2B", "#FF6B6B", "#B5FF3B", "#C77DFF", "#FFE66D"],
  // 5: Grayscale
  ["#EBEBEB", "#141414", "#4A4A4A", "#7C7C7C", "#B4B4B4"],
  // 6: Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

// --- Runtime State ---
let isMobileView = false;
let figures = [];
let velocityHistory = [];
let prevPtrX = -1;
let prevPtrY = -1;
let lastMoveMs = 0;
let pointerMovedSinceSpawn = false;
let lastSpawnX = -1;
let lastSpawnY = -1;
let lastAngle = 0;
let spawnCounter = 0;

function getPalette() {
  const idx = ((PALETTE_INDEX % PALETTES.length) + PALETTES.length) % PALETTES.length;
  return PALETTES[idx];
}

function getActiveBgIndex() {
  const pal = getPalette();
  const baseIdx = ((BG_SLOT % pal.length) + pal.length) % pal.length;
  if (INVERT_BG) {
    return (baseIdx + 1) % pal.length;
  }
  return baseIdx;
}

function getBgHex() {
  const pal = getPalette();
  return pal[getActiveBgIndex()];
}

function getInkPool() {
  const pal = getPalette();
  const bgIdx = getActiveBgIndex();
  const pool = [];
  for (let i = 0; i < pal.length; i++) {
    if (i !== bgIdx) pool.push(pal[i]);
  }
  return pool.length > 0 ? pool : [pal[0]];
}

function getInkHex(slot) {
  const pool = getInkPool();
  return pool[((slot % pool.length) + pool.length) % pool.length];
}

function isMobileActive() {
  try {
    return localStorage.getItem("cc_mobile_view") === "true";
  } catch (e) {
    return false;
  }
}

function computeCanvasDims() {
  isMobileView = isMobileActive();
  if (isMobileView) {
    return { w: 450, h: 800 };
  }
  return {
    w: Math.min(windowWidth, MAX_WIDTH),
    h: Math.min(windowHeight, MAX_HEIGHT)
  };
}

function createFigure(cxRatio, cyRatio, radiusRatio, fX1, fX2, fY1, fY2, pX1, pX2, pY1, pY2, damp, totalSteps, instant) {
  const fig = {
    cxRatio: cxRatio,
    cyRatio: cyRatio,
    radiusRatio: radiusRatio,
    fX1: fX1,
    fX2: fX2,
    fY1: fY1,
    fY2: fY2,
    pX1: pX1,
    pX2: pX2,
    pY1: pY1,
    pY2: pY2,
    ampX1: 1.0,
    ampX2: 0.62,
    ampY1: 0.96,
    ampY2: 0.58,
    damp: damp,
    totalSteps: totalSteps,
    currentStep: 0,
    points: []
  };
  if (instant) {
    advanceFigure(fig, 0, totalSteps, false);
  }
  return fig;
}

function sampleFigurePoint(fig, stepIdx) {
  const t = stepIdx * DT_STEP;
  const decay = Math.exp(-fig.damp * t);
  const nx =
    Math.sin(fig.fX1 * t + fig.pX1) * fig.ampX1 +
    Math.sin(fig.fX2 * t + fig.pX2) * fig.ampX2;
  const ny =
    Math.sin(fig.fY1 * t + fig.pY1) * fig.ampY1 +
    Math.sin(fig.fY2 * t + fig.pY2) * fig.ampY2;

  const cx = fig.cxRatio * width;
  const cy = fig.cyRatio * height;
  const rad = fig.radiusRatio * Math.min(width, height);
  const normScale = 0.56 * rad * decay;
  const px = cx + nx * normScale;
  const py = cy + ny * normScale;

  let spd = 0;
  if (fig.points.length > 0) {
    const last = fig.points[fig.points.length - 1];
    spd = Math.hypot(px - last.x, py - last.y);
  }
  return { x: px, y: py, spd: spd };
}

function recomputeFigurePoints(fig) {
  const targetSteps = fig.currentStep;
  fig.points = [];
  for (let i = 0; i < targetSteps; i++) {
    fig.points.push(sampleFigurePoint(fig, i));
  }
}

function drawFigureGuide(fig) {
  const cx = fig.cxRatio * width;
  const cy = fig.cyRatio * height;
  const rad = fig.radiusRatio * Math.min(width, height);
  const gCol = color(getInkHex(0));
  gCol.setAlpha(PALETTE_INDEX === 6 ? 255 : (SHOW_GRID ? 65 : 26));
  stroke(gCol);
  strokeWeight(0.6);

  const arm = SHOW_GRID ? rad * 1.15 : 10;
  line(cx - arm, cy, cx + arm, cy);
  line(cx, cy - arm, cx, cy + arm);

  if (SHOW_GRID) {
    noFill();
    circle(cx, cy, rad * 2.05);
  }
}

function drawSegment(p0, p1, inkBase, inkAccent) {
  const normSpd = constrain(p1.spd / 4.2, 0, 1);
  const sw = lerp(MAX_INK_WEIGHT, MIN_INK_WEIGHT, normSpd);
  let segCol;
  if (PALETTE_INDEX === 6) {
    segCol = color(getInkHex(0));
  } else {
    segCol = lerpColor(inkBase, inkAccent, normSpd * 0.35 + (1 - normSpd) * 0.15);
    const alphaVal = lerp(195, 78, normSpd);
    segCol.setAlpha(alphaVal);
  }
  stroke(segCol);
  strokeWeight(sw);
  line(p0.x, p0.y, p1.x, p1.y);
}

function getFigureInkPair(figIdx) {
  const pal = getPalette();
  // Pure B&W palette always stays strictly single-color
  if (PALETTE_INDEX === 6 || !MULTI_COLOR_FIGURES) {
    return {
      base: color(getInkHex(0)),
      accent: color(getInkHex(1))
    };
  }
  const inkCount = pal.length - 1;
  const primarySlot = figIdx % inkCount;
  const secondarySlot = (primarySlot + 1) % inkCount;
  return {
    base: color(getInkHex(primarySlot)),
    accent: color(getInkHex(secondarySlot))
  };
}

function advanceFigure(fig, figIdx, count, renderNow) {
  if (fig.currentStep >= fig.totalSteps) return;
  const prevLen = fig.points.length;
  const endStep = Math.min(fig.totalSteps, fig.currentStep + count);
  for (let i = fig.currentStep; i < endStep; i++) {
    fig.points.push(sampleFigurePoint(fig, i));
  }
  fig.currentStep = endStep;

  if (renderNow && fig.points.length > 1) {
    const inks = getFigureInkPair(figIdx);
    const startIdx = Math.max(1, prevLen);
    for (let i = startIdx; i < fig.points.length; i++) {
      drawSegment(fig.points[i - 1], fig.points[i], inks.base, inks.accent);
    }
  }
}

function drawAllFigures() {
  background(getBgHex());

  if (SHOW_GRID) {
    const outer = color(getInkHex(0));
    outer.setAlpha(38);
    stroke(outer);
    strokeWeight(0.6);
    noFill();
    rect(PADDING, PADDING, width - PADDING * 2, height - PADDING * 2);
  }

  for (let f = 0; f < figures.length; f++) {
    const fig = figures[f];
    const inks = getFigureInkPair(f);
    drawFigureGuide(fig);
    for (let i = 1; i < fig.points.length; i++) {
      drawSegment(fig.points[i - 1], fig.points[i], inks.base, inks.accent);
    }
  }

  // Subtle archival registration margin mark in lower-left negative space
  const markCol = color(getInkHex(0));
  markCol.setAlpha(PALETTE_INDEX === 6 ? 255 : 110);
  stroke(markCol);
  strokeWeight(0.8);
  line(PADDING, height - PADDING, PADDING + 28, height - PADDING);
  line(PADDING, height - PADDING - 6, PADDING, height - PADDING + 6);
}

function computeTremorVariance() {
  if (velocityHistory.length < 3) return 0;
  let mean = 0;
  for (let i = 0; i < velocityHistory.length; i++) {
    mean += velocityHistory[i];
  }
  mean /= velocityHistory.length;
  let v = 0;
  for (let i = 0; i < velocityHistory.length; i++) {
    const d = velocityHistory[i] - mean;
    v += d * d;
  }
  return Math.sqrt(v / velocityHistory.length);
}

function spawnHarmonographAt(px, py) {
  const tremor = computeTremorVariance();
  const ratioIdx = (spawnCounter + Math.abs(Math.floor(((lastAngle + Math.PI) / TWO_PI) * HARMONIC_RATIOS.length + tremor))) % HARMONIC_RATIOS.length;
  const chosen = HARMONIC_RATIOS[ratioIdx];
  const detune = constrain(0.006 + (tremor * 0.0014), 0.006, 0.017);

  const radiusRatio = constrain(
    map(tremor, 0, 18, SPAWN_SCALE_MIN, SPAWN_SCALE_MAX),
    SPAWN_SCALE_MIN,
    SPAWN_SCALE_MAX
  );

  const pX1 = (0.42 + lastAngle * 0.35 + spawnCounter * 0.71) % TWO_PI;
  const pX2 = (1.85 + tremor * 0.13 + spawnCounter * 1.19) % TWO_PI;
  const pY1 = (1.12 + Math.abs(lastAngle) * 0.42) % TWO_PI;
  const pY2 = (0.25 + spawnCounter * 0.53) % TWO_PI;
  const damp = constrain(BASE_DAMPING + (tremor % 5) * 0.00022, 0.0036, 0.0056);

  const newFig = createFigure(
    px / width,
    py / height,
    radiusRatio,
    chosen[0] + detune,
    chosen[1] + detune * 1.35,
    chosen[2],
    chosen[3] - detune * 0.9,
    pX1,
    pX2,
    pY1,
    pY2,
    damp,
    INITIAL_STEPS,
    false
  );

  figures.push(newFig);
  if (figures.length > MAX_FIGURES) {
    figures.shift();
    drawAllFigures();
  } else {
    drawFigureGuide(newFig);
  }

  lastSpawnX = px;
  lastSpawnY = py;
  spawnCounter += 1;
  pointerMovedSinceSpawn = false;
  velocityHistory = [];
}

function resetHarmonograph() {
  randomSeed(SEED);
  noiseSeed(SEED);
  figures = [];
  velocityHistory = [];
  prevPtrX = -1;
  prevPtrY = -1;
  pointerMovedSinceSpawn = false;
  lastSpawnX = width * CENTER_OFFSET_X;
  lastSpawnY = height * CENTER_OFFSET_Y;
  spawnCounter = 1;

  // Initial iconic seeded harmonograph drawn immediately on load
  const initialFig = createFigure(
    CENTER_OFFSET_X,
    CENTER_OFFSET_Y,
    FIGURE_SCALE_RATIO,
    BASE_FREQ_X1,
    BASE_FREQ_X2,
    BASE_FREQ_Y1,
    BASE_FREQ_Y2,
    0.42,
    1.85,
    1.12,
    0.25,
    BASE_DAMPING,
    INITIAL_STEPS,
    true
  );
  figures.push(initialFig);
  drawAllFigures();
}

function applyCanvasSize() {
  const dims = computeCanvasDims();
  resizeCanvas(dims.w, dims.h);
  PADDING = isMobileView ? 24 : 40;
  for (let i = 0; i < figures.length; i++) {
    recomputeFigurePoints(figures[i]);
  }
  drawAllFigures();
}

function setup() {
  const dims = computeCanvasDims();
  createCanvas(dims.w, dims.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  PADDING = isMobileView ? 24 : 40;
  resetHarmonograph();

  window.addEventListener("mobileviewchange", () => {
    applyCanvasSize();
  });
}

function draw() {
  const inside = mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  if (inside) {
    if (prevPtrX >= 0) {
      const dx = mouseX - prevPtrX;
      const dy = mouseY - prevPtrY;
      const spd = Math.hypot(dx, dy);
      if (spd > 1.2) {
        velocityHistory.push(spd);
        if (velocityHistory.length > TREMOR_WINDOW) {
          velocityHistory.shift();
        }
        lastAngle = Math.atan2(dy, dx);
        lastMoveMs = millis();
        pointerMovedSinceSpawn = true;
      }
    }
    prevPtrX = mouseX;
    prevPtrY = mouseY;

    // When the mouse stops moving at a new spot, draw a fresh elegant harmonograph there
    if (
      pointerMovedSinceSpawn &&
      millis() - lastMoveMs >= SETTLE_DELAY_MS &&
      Math.hypot(mouseX - lastSpawnX, mouseY - lastSpawnY) >= MIN_SPAWN_DIST
    ) {
      spawnHarmonographAt(mouseX, mouseY);
    }
  }

  // Smoothly animate any newly spawned harmonograph figure(s)
  for (let i = 0; i < figures.length; i++) {
    if (figures[i].currentStep < figures[i].totalSteps) {
      advanceFigure(figures[i], i, STEPS_PER_FRAME, true);
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("pointer-jitter-harmonograph-" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function keyPressed() {
  if (key === "c" || key === "C") {
    MULTI_COLOR_FIGURES = !MULTI_COLOR_FIGURES;
    drawAllFigures();
  } else if (key === "b" || key === "B") {
    const pal = getPalette();
    BG_SLOT = (BG_SLOT + 1) % pal.length;
    drawAllFigures();
  } else if (key === "p" || key === "P") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    BG_SLOT = 0;
    drawAllFigures();
  } else if (key === "g" || key === "G") {
    SHOW_GRID = !SHOW_GRID;
    drawAllFigures();
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
    drawAllFigures();
  } else if (key === "r" || key === "R") {
    resetHarmonograph();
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
    drawAllFigures();
  }
}

function windowResized() {
  applyCanvasSize();
}
