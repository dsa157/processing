/**
 * 2-13. Standing-Wave Barometer Columns
 * Three vertical graduated barometer tubes (HH, MM, SS) with scale ticks and
 * bold numeric readouts riding atop oscillating standing-wave fluid menisci.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 21313; // default: 21313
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

const WAVE_AMP = 6; // default: 6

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
let PALETTE_INDEX = 1; // default: 1

let canvasW = 800;
let canvasH = 800;

function drawColumn(cx, colW, topY, botY, val, maxVal, label, bgHex, fgHex, accentHex) {
  const ratio = constrain(val / maxVal, 0, 1);
  const levelY = lerp(botY - 24, topY + 24, ratio);

  // Fluid fill with standing-wave meniscus
  noStroke();
  fill(accentHex + "CC");
  beginShape();
  vertex(cx - colW * 0.5, botY);
  for (let x = 0; x <= colW; x += 6) {
    const px = cx - colW * 0.5 + x;
    const u = (x / colW) * PI * 3;
    const py = levelY + sin(u + frameCount * 0.12) * WAVE_AMP;
    vertex(px, py);
  }
  vertex(cx + colW * 0.5, botY);
  endShape(CLOSE);

  // Tube outline & scale ticks
  noFill();
  stroke(fgHex);
  strokeWeight(2);
  rect(cx - colW * 0.5, topY, colW, botY - topY, 6);

  strokeWeight(1);
  for (let t = 0; t <= 10; t++) {
    const ty = lerp(botY, topY, t / 10.0);
    line(cx - colW * 0.5, ty, cx - colW * 0.5 + (t % 5 === 0 ? 14 : 7), ty);
  }

  // Floating numeric cap above meniscus
  fill(fgHex);
  noStroke();
  textAlign(CENTER, BOTTOM);
  textStyle(BOLD);
  textSize(34);
  text(nf(val, 2), cx, levelY - 12);

  fill(fgHex + "99");
  textAlign(CENTER, TOP);
  textSize(12);
  text(label, cx, botY + 14);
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
  const hrMax = USE_24H ? 23 : 12;
  const hrVal = USE_24H ? now.getHours() : (now.getHours() % 12 === 0 ? 12 : now.getHours() % 12);

  const topY = PADDING + 30;
  const botY = canvasH - PADDING - 45;
  const colW = min(130, (canvasW - PADDING * 2) * 0.24);

  if (SHOW_SECONDS) {
    drawColumn(canvasW * 0.24, colW, topY, botY, hrVal, hrMax, "HOURS", bgHex, fgHex, accentB);
    drawColumn(canvasW * 0.5, colW, topY, botY, now.getMinutes(), 59, "MINUTES", bgHex, fgHex, accentC);
    drawColumn(canvasW * 0.76, colW, topY, botY, now.getSeconds(), 59, "SECONDS", bgHex, fgHex, accentA);
  } else {
    drawColumn(canvasW * 0.35, colW, topY, botY, hrVal, hrMax, "HOURS", bgHex, fgHex, accentB);
    drawColumn(canvasW * 0.65, colW, topY, botY, now.getMinutes(), 59, "MINUTES", bgHex, fgHex, accentC);
  }

  if (SAVE_FRAMES) {
    saveCanvas("barometer-columns-" + nf(frameCount, 4), "png");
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
