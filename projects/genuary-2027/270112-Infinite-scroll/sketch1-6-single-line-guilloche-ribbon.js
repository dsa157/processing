/**
 * Single-Line Guilloche Ribbon
 * Brainstorm ID: 1-6
 * Version: 2026.12.29.16.15.00
 *
 * Austere vertical scroll rooted in copperplate banknote guilloche engraving
 * and 1970s pen-plotter art. A razor-thin continuous parametric epicycloid /
 * hypotrochoid ribbon glides downward across vast negative space as its
 * secondary frequency and amplitude slowly drift.
 */

// ---------------------------------------------------------------------------
// Global Configuration & Parameters
// ---------------------------------------------------------------------------
let SEED = 20270112; // Default: 20270112
let MAX_WIDTH = 800; // Default: 800
let MAX_HEIGHT = 800; // Default: 800
let MOBILE_WIDTH = 450; // Default: 450
let MOBILE_HEIGHT = 800; // Default: 800
let PADDING = 40; // Default: 40
let INVERT_BG = false; // Default: false

let MAX_FRAMES = 900; // Default: 900 (0 = unlimited)
let SAVE_FRAMES = false; // Default: false
let ANIMATION_SPEED = 30; // Default: 30
let RECORD_VIDEO = false; // Default: false

let SHOW_GRID = false; // Default: false
let PALETTE_INDEX = 0; // Default: 0

// Guilloche & scroll parameters
let SCROLL_SPEED = 1.65; // Default: 1.65
let PHASE_STEP = 0.042; // Default: 0.042
let SAMPLES_PER_FRAME = 18; // Default: 18
let MAX_TRAIL_POINTS = 2800; // Default: 2800
let BASE_STROKE_W = 0.72; // Default: 0.72
let RIBBON_ALPHA = 195; // Default: 195
let RIBBON_AXIS_RATIO = 0.44; // Default: 0.44 (subtle off-axis balance)
let PRIMARY_AMP_RATIO = 0.145; // Default: 0.145
let SECONDARY_AMP_RATIO = 0.072; // Default: 0.072
let MOD_FREQ_PRIMARY = 1.0; // Default: 1.0
let MOD_FREQ_SECONDARY = 7.35; // Default: 7.35
let DRIFT_SPEED = 0.0028; // Default: 0.0028
let TWIN_RIBBON_OFFSET = 14; // Default: 14

// Color Palettes: [paper, primaryInk, secondaryInk, accent, rule]
const PALETTES = [
  // 1. Banknote Copperplate (Ivory & Engraving Indigo)
  ["#F6F3EC", "#1B2E3C", "#49697D", "#9B3D2E", "#D6CFC0"],
  // 2. Swiss Currency (Warm White & Deep Forest)
  ["#F3F4EF", "#183329", "#3B6656", "#B35A2C", "#CAD2C9"],
  // 3. Intaglio Sepia (Cream Vellum & Iron Gall)
  ["#F5EFE2", "#2D2118", "#614A38", "#8F3939", "#D7CDBA"],
  // 4. Midnight Plotter (Deep Charcoal & Silver Ink)
  ["#141619", "#E6E2D8", "#9CA3AD", "#D47352", "#2A2E35"],
  // 5. Mint Security (Pale Sage & Prussian Blue)
  ["#EDF3F0", "#163047", "#35607A", "#C4622D", "#C8D6CF"],
  // 6. Grayscale
  ["#EDEDED", "#181818", "#5A5A5A", "#383838", "#CCCCCC"],
  // 7. Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

// Internal state
let viewX = 0;
let viewY = 0;
let viewW = 0;
let viewH = 0;
let points = [];
let phaseAcc = 0;
let driftAcc = 0;
let totalScrollY = 0;

// ---------------------------------------------------------------------------
// Helpers & Responsive Sizing
// ---------------------------------------------------------------------------
function computeCanvasSize() {
  if (localStorage.getItem("cc_mobile_view") === "true") {
    return { w: MOBILE_WIDTH, h: MOBILE_HEIGHT };
  }
  return { w: Math.min(windowWidth, MAX_WIDTH), h: Math.min(windowHeight, MAX_HEIGHT) };
}

function getActiveColors() {
  let pal = PALETTES[PALETTE_INDEX];
  let bgHex = INVERT_BG ? pal[1] : pal[0];
  let inkHex = INVERT_BG ? pal[0] : pal[1];
  let secHex = pal[2];
  let accHex = pal[3];
  let ruleHex = INVERT_BG ? pal[2] : pal[4];
  return { bgHex, inkHex, secHex, accHex, ruleHex };
}

function pushSample(insertY) {
  let axisX = viewX + viewW * RIBBON_AXIS_RATIO;
  let r1 = viewW * PRIMARY_AMP_RATIO;
  let r2 = viewW * SECONDARY_AMP_RATIO * (0.72 + 0.45 * sin(driftAcc * 1.3));
  let freq2 = MOD_FREQ_SECONDARY + sin(driftAcc * 0.7) * 2.4;

  // Hypotrochoid/epicycloid horizontal modulation with sculptural twist
  let px =
    axisX +
    r1 * sin(phaseAcc * MOD_FREQ_PRIMARY) +
    r2 * sin(phaseAcc * freq2 + driftAcc) +
    viewW * 0.04 * sin(driftAcc * 0.55);

  let py = insertY + r2 * 0.52 * cos(phaseAcc * freq2 - driftAcc * 0.6);

  points.push({ x: px, y: py, twist: cos(phaseAcc * freq2) });

  phaseAcc += PHASE_STEP;
  driftAcc += DRIFT_SPEED;

  if (points.length > MAX_TRAIL_POINTS) {
    points.shift();
  }
}

function initSketch() {
  randomSeed(SEED);
  noiseSeed(SEED);

  viewX = PADDING;
  viewY = PADDING;
  viewW = max(240, width - PADDING * 2);
  viewH = max(240, height - PADDING * 2);

  points = [];
  phaseAcc = 0;
  driftAcc = 0;
  totalScrollY = 0;

  // Pre-seed ribbon from bottom to top so the canvas opens rich and balanced
  let seedSteps = ceil((viewH + 140) / (SCROLL_SPEED / SAMPLES_PER_FRAME));
  let capped = min(seedSteps, MAX_TRAIL_POINTS - 10);
  for (let i = 0; i < capped; i++) {
    let dy = SCROLL_SPEED / SAMPLES_PER_FRAME;
    for (let j = 0; j < points.length; j++) {
      points[j].y += dy;
    }
    pushSample(viewY - 36);
  }
}

function onPaletteChange() {
  // Colors apply dynamically in draw()
}

// ---------------------------------------------------------------------------
// p5.js Lifecycle
// ---------------------------------------------------------------------------
function setup() {
  let sz = computeCanvasSize();
  createCanvas(sz.w, sz.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);

  window.__CC_MAX_FRAMES = MAX_FRAMES;
  window.__CC_RECORD_VIDEO = RECORD_VIDEO;

  if (!window.__CC_MOBILE_LISTENER) {
    window.__CC_MOBILE_LISTENER = true;
    window.addEventListener("mobileviewchange", () => {
      const nsz = computeCanvasSize();
      resizeCanvas(nsz.w, nsz.h);
      initSketch();
    });
  }

  initSketch();
}

function windowResized() {
  const sz = computeCanvasSize();
  resizeCanvas(sz.w, sz.h);
  initSketch();
}

function draw() {
  let cols = getActiveColors();
  let isBW = PALETTE_INDEX === PALETTES.length - 1;
  background(cols.bgHex);

  // Advance scroll and generate new guilloche segments at top edge
  let stepDy = SCROLL_SPEED / SAMPLES_PER_FRAME;
  for (let s = 0; s < SAMPLES_PER_FRAME; s++) {
    for (let i = 0; i < points.length; i++) {
      points[i].y += stepDy;
    }
    pushSample(viewY - 36);
  }
  totalScrollY += SCROLL_SPEED;

  // Prune off-screen bottom vertices cleanly
  while (points.length > 2 && points[0].y > viewY + viewH + 80) {
    points.shift();
  }

  push();
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(viewX, viewY, viewW, viewH);
  drawingContext.clip();

  fill(cols.bgHex);
  noStroke();
  rect(viewX, viewY, viewW, viewH);

  // Optional drafting crosshair grid
  if (SHOW_GRID) {
    stroke(cols.ruleHex);
    strokeWeight(0.6);
    let axisX = viewX + viewW * RIBBON_AXIS_RATIO;
    line(axisX, viewY, axisX, viewY + viewH);
    for (let y = viewY; y < viewY + viewH; y += 64) {
      line(viewX, y, viewX + viewW, y);
    }
  }

  // Secondary whisper harmonic echo line (skipped in pure B&W for austerity)
  if (!isBW && points.length > 1) {
    let sc = color(cols.secHex);
    noFill();
    stroke(red(sc), green(sc), blue(sc), RIBBON_ALPHA * 0.42);
    strokeWeight(BASE_STROKE_W * 0.8);
    beginShape();
    for (let i = 0; i < points.length; i++) {
      let pt = points[i];
      vertex(pt.x + TWIN_RIBBON_OFFSET * pt.twist, pt.y);
    }
    endShape();
  }

  // Primary continuous single-line guilloche ribbon
  if (points.length > 1) {
    let ic = color(cols.inkHex);
    noFill();
    stroke(red(ic), green(ic), blue(ic), isBW ? 255 : RIBBON_ALPHA);
    strokeWeight(BASE_STROKE_W);
    beginShape();
    for (let i = 0; i < points.length; i++) {
      let pt = points[i];
      vertex(pt.x, pt.y);
    }
    endShape();
  }

  // Subtle registration mark on right negative space margin
  let markX = viewX + viewW - 22;
  let markY = viewY + viewH * 0.5;
  stroke(cols.accHex);
  strokeWeight(1);
  line(markX - 6, markY, markX + 6, markY);
  line(markX, markY - 6, markX, markY + 6);

  drawingContext.restore();
  pop();

  // Crisp frame
  noFill();
  stroke(cols.ruleHex);
  strokeWeight(1);
  rect(viewX, viewY, viewW, viewH);

  // Caption
  noStroke();
  fill(cols.secHex);
  textFont("monospace");
  textSize(10);
  textAlign(LEFT, BOTTOM);
  text("GUILLOCHE RIBBON // 1-6", viewX, viewY - 10);
  textAlign(RIGHT, BOTTOM);
  text("PHASE " + nf(phaseAcc % TWO_PI, 1, 2), viewX + viewW, viewY - 10);

  if (SAVE_FRAMES) {
    saveCanvas("frames/" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  if (typeof onPaletteChange === "function") onPaletteChange();
}
