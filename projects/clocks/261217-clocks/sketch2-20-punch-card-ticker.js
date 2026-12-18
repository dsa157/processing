/**
 * 2-20. Perforated Punch-Card Ticker
 * Models a Hollerith data punch card with 6 vertical 0-9 columns for HH:MM:SS
 * where punched rectangular slots mark the active digits, paired with printed
 * numerals along the top header.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 22020; // default: 22020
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
let PALETTE_INDEX = 4; // default: 4

let canvasW = 800;
let canvasH = 800;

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

  background(bgHex);

  const cardX = PADDING + 20;
  const cardY = PADDING + 50;
  const cardW = canvasW - (PADDING + 20) * 2;
  const cardH = canvasH - (PADDING + 50) * 2;

  // Hollerith card with clipped top-left corner
  fill(pal[4] + "33");
  stroke(fgHex);
  strokeWeight(2);
  beginShape();
  vertex(cardX + 32, cardY);
  vertex(cardX + cardW, cardY);
  vertex(cardX + cardW, cardY + cardH);
  vertex(cardX, cardY + cardH);
  vertex(cardX, cardY + 32);
  endShape(CLOSE);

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

  const cols = digits.length;
  const headerY = cardY + 46;
  const gridTop = cardY + 86;
  const rowH = (cardH - 110) / 10;
  const colW = (cardW - 60) / cols;

  for (let c = 0; c < cols; c++) {
    const cx = cardX + 30 + (c + 0.5) * colW;
    const activeDigit = digits[c];

    // Printed header digit
    noStroke();
    fill(c >= 4 ? accentA : fgHex);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(30);
    text(activeDigit, cx, headerY);

    for (let r = 0; r < 10; r++) {
      const py = gridTop + (r + 0.5) * rowH;
      const punched = r === activeDigit;
      if (punched) {
        fill(fgHex);
        stroke(accentA);
        strokeWeight(1.5);
        rectMode(CENTER);
        rect(cx, py, 24, rowH * 0.65, 2);
      } else {
        noStroke();
        fill(fgHex + "44");
        textStyle(NORMAL);
        textSize(12);
        text(r, cx, py);
      }
    }
    rectMode(CORNER);
  }

  // Row index rule on left
  stroke(accentB + "66");
  strokeWeight(1);
  line(cardX + 24, gridTop - 10, cardX + cardW - 24, gridTop - 10);

  if (SAVE_FRAMES) {
    saveCanvas("punch-card-ticker-" + nf(frameCount, 4), "png");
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
