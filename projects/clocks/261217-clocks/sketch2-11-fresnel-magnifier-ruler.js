/**
 * 2-11. Fresnel Lens Magnifier Ruler
 * Static typographic strips listing hours, minutes, and seconds pass behind three
 * cylindrical Fresnel lens windows that optically magnify the current HH:MM:SS.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 21111; // default: 21111
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
const SHOW_GRID = false; // default: false
const SHOW_SECONDS = true; // default: true
const USE_24H = true; // default: true
let SHOW_LABELS = true; // default: true
const SHOW_TICKS = false; // default: false (show vertical hatches between labels)

const LENS_RADIUS = 56; // default: 56
const MOBILE_BREAKPOINT = 600; // default: 600 (canvas width below which mobile step applies)
const MOBILE_HOUR_STEP = 5; // default: 5 (label interval for hours on mobile)
const MOBILE_MIN_SEC_STEP = 10; // default: 10 (label interval for minutes/seconds on mobile)

// Palettes: 0: Bauhaus Warm, 1: Nordic Slate, 2: Terracotta Ink, 3: Deep Abyss, 4: Sage Brass, 5: Grayscale, 6: Pure B&W
const PALETTES = [
  ["#F4F1EA", "#1E1E24", "#D95D39", "#2B59C3", "#E6AF2E"], // Bauhaus Warm
  ["#141821", "#E5E9F0", "#88C0D0", "#5E81AC", "#EBCB8B"], // Nordic Slate
  ["#FBF7F0", "#2A1F1D", "#C84B31", "#346751", "#ECDBBA"], // Terracotta Ink
  ["#0B101B", "#DCE4F2", "#38BDF8", "#818CF8", "#F472B6"], // Deep Abyss
  ["#EFECE6", "#252A26", "#4A6B53", "#B5835A", "#8FA998"], // Sage Brass
  ["#F2F2F2", "#1A1A1A", "#555555", "#888888", "#CCCCCC"], // Grayscale
  ["#FFFFFF", "#000000", "#000000", "#000000", "#FFFFFF"]  // Pure B&W
];
let PALETTE_INDEX = 0; // default: 0

let labelBoxes = [];
let canvasW = 800;
let canvasH = 800;

function drawLensStrip(cy, minVal, maxVal, curVal, label, bgHex, fgHex, accentHex) {
  const isMobile = canvasW < MOBILE_BREAKPOINT;
  const lensR = isMobile ? LENS_RADIUS * 0.78 : LENS_RADIUS;
  const x0 = PADDING + 20;
  const x1 = canvasW - PADDING - 20;
  const span = maxVal - minVal + 1;
  const lensX = map(curVal, minVal, maxVal, x0 + 28, x1 - 28);

  // Base number strip
  textAlign(CENTER, CENTER);
  textStyle(NORMAL);
  for (let v = minVal; v <= maxVal; v++) {
    const px = map(v, minVal, maxVal, x0 + 28, x1 - 28);
    const d = abs(px - lensX);
    if (d < lensR * 0.55) continue;
    const mobileStep = span > 24 ? MOBILE_MIN_SEC_STEP : MOBILE_HOUR_STEP;
    const hideLabel = isMobile ? (v % mobileStep !== 0) : (span > 24 && v % 5 !== 0);
    if (hideLabel) {
      if (SHOW_TICKS) {
        stroke(fgHex + "33");
        strokeWeight(1);
        line(px, cy - 6, px, cy + 6);
      }
    } else {
      noStroke();
      fill(fgHex + "66");
      textSize(isMobile ? 9 : 10);
      text(nf(v, 2), px, cy);
    }
  }

  // Fresnel cylindrical lens housing
  fill(bgHex);
  stroke(accentHex);
  strokeWeight(2.5);
  rectMode(CENTER);
  rect(lensX, cy, lensR * 1.4, 72, 10);

  // Subtle Fresnel vertical ribs
  if (SHOW_TICKS) {
    stroke(fgHex + "18");
    strokeWeight(1);
    for (let rx = -lensR * 0.5; rx <= lensR * 0.5; rx += 8) {
      line(lensX + rx, cy - 34, lensX + rx, cy + 34);
    }
  }

  // Magnified active numeral
  noStroke();
  fill(accentHex);
  textStyle(BOLD);
  textSize(isMobile ? 30 : 36);
  text(nf(curVal, 2), lensX, cy + 2);

  labelBoxes.push({ x0: x0 - 6, y0: cy - 64, x1: x0 + 96, y1: cy - 34 });
  if (SHOW_LABELS) {
    fill(fgHex + "99");
    textAlign(LEFT, BOTTOM);
    textSize(11);
    text(label, x0, cy - 42);
  }
  rectMode(CORNER);
}

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  const cnv = createCanvas(canvasW, canvasH);
  cnv.parent("canvas-host");
  frameRate(ANIMATION_SPEED);
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  const bgHex = INVERT_BG ? pal[1] : pal[0];
  const fgHex = INVERT_BG ? pal[0] : pal[1];
  const accentA = pal[2];
  const accentB = pal[3];
  const accentC = pal[4];

  background(bgHex);
  labelBoxes = [];

  const now = new Date();
  const hrMin = USE_24H ? 0 : 1;
  const hrMax = USE_24H ? 23 : 12;
  const hrVal = USE_24H ? now.getHours() : (now.getHours() % 12 === 0 ? 12 : now.getHours() % 12);

  if (SHOW_SECONDS) {
    drawLensStrip(canvasH * 0.28, hrMin, hrMax, hrVal, "HOURS", bgHex, fgHex, accentB);
    drawLensStrip(canvasH * 0.5, 0, 59, now.getMinutes(), "MINUTES", bgHex, fgHex, accentC);
    drawLensStrip(canvasH * 0.72, 0, 59, now.getSeconds(), "SECONDS", bgHex, fgHex, accentA);
  } else {
    drawLensStrip(canvasH * 0.38, hrMin, hrMax, hrVal, "HOURS", bgHex, fgHex, accentB);
    drawLensStrip(canvasH * 0.62, 0, 59, now.getMinutes(), "MINUTES", bgHex, fgHex, accentC);
  }

  if (SAVE_FRAMES) {
    saveCanvas("fresnel-ruler-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  for (let i = 0; i < labelBoxes.length; i++) {
    const b = labelBoxes[i];
    if (mouseX >= b.x0 && mouseX <= b.x1 && mouseY >= b.y0 && mouseY <= b.y1) {
      SHOW_LABELS = !SHOW_LABELS;
      return;
    }
  }
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}

function windowResized() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
}
