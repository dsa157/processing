/**
 * 2-8. Spring-Coupled Ribbon Tape Scale
 * Three horizontal graduated ruler ribbons (Hours, Minutes, Seconds) glide behind
 * a fixed vertical hairline cursor with smooth spring-damper physics.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 2808; // default: 2808
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
const SHOW_GRID = false; // default: false
const SHOW_SECONDS = true; // default: true
const USE_24H = false; // default: true

const TICK_SPACING = 54; // default: 54
const SPRING_K = 0.18; // default: 0.18
const DAMPING = 0.72; // default: 0.72

// Palettes: 0: Bauhaus Warm, 1: Nordic Slate, 2: Terracotta Ink, 3: Deep Abyss, 4: Sage Brass, 5: Grayscale, 6: Pure B&W
const PALETTES = [
  ["#F4F1EA", "#1E1E24", "#D95D39", "#2B59C3", "#E6AF2E"], // Bauhaus Warm
  ["#141821", "#E5E9F0", "#88C0D0", "#5E81AC", "#EBCB8B"], // Nordic Slate
  ["#FBF7F0", "#2A1F1D", "#C84B31", "#346751", "#9E6240"], // Terracotta Ink
  ["#0B101B", "#DCE4F2", "#38BDF8", "#818CF8", "#F472B6"], // Deep Abyss
  ["#EFECE6", "#252A26", "#4A6B53", "#B5835A", "#8FA998"], // Sage Brass
  ["#F2F2F2", "#1A1A1A", "#555555", "#888888", "#3A3A3A"], // Grayscale
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]  // Pure B&W
];
let PALETTE_INDEX = 0; // default: 0

let tapes = [
  { pos: 0, vel: 0 },
  { pos: 0, vel: 0 },
  { pos: 0, vel: 0 }
];
let canvasW = 800;
let canvasH = 800;

function drawTape(cy, bandH, maxVal, curVal, label, tapeObj, bgHex, fgHex, accentHex, minVal) {
  let diff = curVal - tapeObj.pos;
  const span = maxVal - minVal + 1;
  if (diff < -span * 0.5) tapeObj.pos -= span;
  if (diff > span * 0.5) tapeObj.pos += span;
  diff = curVal - tapeObj.pos;

  tapeObj.vel = (tapeObj.vel + diff * SPRING_K) * DAMPING;
  tapeObj.pos += tapeObj.vel;

  const cx = canvasW * 0.5;
  const x0 = PADDING;
  const w = canvasW - PADDING * 2;

  push();
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(x0, cy - bandH * 0.5, w, bandH);
  drawingContext.clip();

  fill(bgHex);
  noStroke();
  rect(x0, cy - bandH * 0.5, w, bandH);

  fill(fgHex + "0C");
  stroke(fgHex + "44");
  strokeWeight(1);
  rect(x0, cy - bandH * 0.5, w, bandH);

  const visibleRadius = ceil(w / TICK_SPACING) + 2;
  const centerIdx = round(tapeObj.pos);

  for (let offset = -visibleRadius; offset <= visibleRadius; offset++) {
    const rawIdx = centerIdx + offset;
    const val = (((rawIdx - minVal) % span) + span) % span + minVal;
    const px = cx + (rawIdx - tapeObj.pos) * TICK_SPACING;

    stroke(fgHex + "88");
    strokeWeight(1.5);
    line(px, cy - bandH * 0.5, px, cy - bandH * 0.25);
    line(px, cy + bandH * 0.5, px, cy + bandH * 0.25);

    const isCenter = abs(rawIdx - tapeObj.pos) < 0.4;
    const nearSelected = !isCenter && abs(rawIdx - tapeObj.pos) <= 1.4;
    if (nearSelected) continue;
    const activeCol = accentHex.toLowerCase() === bgHex.toLowerCase() ? fgHex : accentHex;
    noStroke();
    fill(isCenter ? activeCol : fgHex);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(isCenter ? 32 : 20);
    text(nf(val, 2), px, cy);
  }

  drawingContext.restore();
  pop();

  noStroke();
  fill(fgHex + "88");
  textAlign(LEFT, BOTTOM);
  textStyle(BOLD);
  textSize(11);
  text(label, x0 + 6, cy - bandH * 0.5 - 4);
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

  const now = new Date();
  const hrMin = USE_24H ? 0 : 1;
  const hrMax = USE_24H ? 23 : 12;
  const hrVal = USE_24H ? now.getHours() : (now.getHours() % 12 === 0 ? 12 : now.getHours() % 12);
  const mnVal = now.getMinutes();
  const scVal = now.getSeconds();

  // Fixed central hairline cursor behind the ribbons
  stroke(accentA);
  strokeWeight(1.5);
  line(canvasW * 0.5, PADDING + 20, canvasW * 0.5, canvasH - PADDING - 20);

  const bandH = 88;
  if (SHOW_SECONDS) {
    drawTape(canvasH * 0.28, bandH, hrMax, hrVal, "HOURS", tapes[0], bgHex, fgHex, accentB, hrMin);
    drawTape(canvasH * 0.5, bandH, 59, mnVal, "MINUTES", tapes[1], bgHex, fgHex, accentC, 0);
    drawTape(canvasH * 0.72, bandH, 59, scVal, "SECONDS", tapes[2], bgHex, fgHex, accentA, 0);
  } else {
    drawTape(canvasH * 0.38, bandH, hrMax, hrVal, "HOURS", tapes[0], bgHex, fgHex, accentB, hrMin);
    drawTape(canvasH * 0.62, bandH, 59, mnVal, "MINUTES", tapes[1], bgHex, fgHex, accentC, 0);
  }

  if (SAVE_FRAMES) {
    saveCanvas("ribbon-tape-scale-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}

function windowResized() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
}
