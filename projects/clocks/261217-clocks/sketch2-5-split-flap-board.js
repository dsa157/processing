/**
 * 2-5. Split-Flap Departure Board
 * Tactile 2.5D Solari-style split-flap board displaying HH:MM:SS where each
 * changing digit hinges downward with gravity-driven flap animation.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 2505; // default: 2505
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

const FLAP_SPEED = 0.16; // default: 0.16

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

let flaps = Array.from({ length: 6 }, () => ({ cur: 0, prev: 0, anim: 1 }));
let canvasW = 800;
let canvasH = 800;

function drawHalfText(cx, cy, w, h, digit, isTop, fgHex, cardHex) {
  push();
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(cx - w * 0.5, isTop ? cy - h * 0.5 : cy, w, h * 0.5);
  drawingContext.clip();

  fill(cardHex);
  noStroke();
  rect(cx - w * 0.5, cy - h * 0.5, w, h, 8);

  fill(fgHex);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(h * 0.68);
  text(digit, cx, cy + h * 0.03);

  drawingContext.restore();
  pop();
}

function drawFlapCard(cx, cy, w, h, f, bgHex, fgHex, accentA) {
  const cardHex = fgHex;
  const txtHex = bgHex;

  // Top half shows new digit; bottom half shows old digit until flap crosses 0.5
  drawHalfText(cx, cy, w, h, f.cur, true, txtHex, cardHex);
  drawHalfText(cx, cy, w, h, f.anim < 0.5 ? f.prev : f.cur, false, txtHex, cardHex);

  if (f.anim < 1.0) {
    const angle = f.anim * PI;
    const scaleY = cos(angle);
    push();
    translate(cx, cy);
    scale(1, abs(scaleY));
    const showNew = f.anim >= 0.5;
    const flapDigit = showNew ? f.cur : f.prev;
    drawingContext.save();
    drawingContext.beginPath();
    drawingContext.rect(-w * 0.5, showNew ? 0 : -h * 0.5, w, h * 0.5);
    drawingContext.clip();
    fill(cardHex);
    noStroke();
    rect(-w * 0.5, -h * 0.5, w, h, 8);
    fill(showNew ? accentA : txtHex);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(h * 0.68);
    text(flapDigit, 0, h * 0.03);
    drawingContext.restore();
    pop();
  }

  // Center split hinge line
  stroke(bgHex);
  strokeWeight(2.5);
  line(cx - w * 0.5, cy, cx + w * 0.5, cy);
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

  background(bgHex);

  const now = new Date();
  const displayHr = USE_24H ? now.getHours() : (now.getHours() % 12 === 0 ? 12 : now.getHours() % 12);
  const digits = SHOW_SECONDS
    ? [
        floor(displayHr / 10), displayHr % 10,
        floor(now.getMinutes() / 10), now.getMinutes() % 10,
        floor(now.getSeconds() / 10), now.getSeconds() % 10
      ]
    : [
        floor(displayHr / 10), displayHr % 10,
        floor(now.getMinutes() / 10), now.getMinutes() % 10
      ];

  const count = digits.length;
  const totalW = canvasW - PADDING * 2;
  const cardW = totalW / (count * 1.25);
  const cardH = cardW * 1.45;
  const cy = canvasH * 0.5;
  const startX = (canvasW - (count * cardW * 1.12 + floor((count - 1) / 2) * cardW * 0.28)) * 0.5 + cardW * 0.56;

  for (let i = 0; i < count; i++) {
    const f = flaps[i];
    if (digits[i] !== f.cur) {
      f.prev = f.cur;
      f.cur = digits[i];
      f.anim = 0;
    }
    if (f.anim < 1.0) f.anim = min(1.0, f.anim + FLAP_SPEED);

    const pairGap = floor(i / 2) * (cardW * 0.28);
    const cx = startX + i * cardW * 1.12 + pairGap;
    drawFlapCard(cx, cy, cardW, cardH, f, bgHex, fgHex, accentA);

    if (i % 2 === 1 && i < count - 1) {
      noStroke();
      fill(accentA);
      const colonX = cx + cardW * 0.69;
      ellipse(colonX, cy - cardH * 0.16, 8, 8);
      ellipse(colonX, cy + cardH * 0.16, 8, 8);
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("split-flap-board-" + nf(frameCount, 4), "png");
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
