/**
 * 2-6. Soroban Abacus Chronometer
 * Six vertical rods for HH:MM:SS modeled as a Japanese soroban abacus (1 five-bead
 * above, 4 one-beads below), with smooth spring sliding and decimal labels.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 2606; // default: 2606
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

const SLIDE_EASE = 0.24; // default: 0.24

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

let rodState = Array.from({ length: 6 }, () => ({ five: 0, ones: [0, 0, 0, 0] }));
let canvasW = 800;
let canvasH = 800;

function drawBead(x, y, bw, bh, fillHex, strokeHex) {
  fill(fillHex);
  stroke(strokeHex);
  strokeWeight(1.5);
  beginShape();
  vertex(x - bw * 0.5, y);
  vertex(x - bw * 0.25, y - bh * 0.5);
  vertex(x + bw * 0.25, y - bh * 0.5);
  vertex(x + bw * 0.5, y);
  vertex(x + bw * 0.25, y + bh * 0.5);
  vertex(x - bw * 0.25, y + bh * 0.5);
  endShape(CLOSE);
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
  const frameX = PADDING + 20;
  const frameY = PADDING + 60;
  const frameW = canvasW - (PADDING + 20) * 2;
  const frameH = canvasH - (PADDING + 80) * 2;
  const beamY = frameY + frameH * 0.27;

  // Abacus outer frame and reckoning bar
  noFill();
  stroke(fgHex);
  strokeWeight(4);
  rect(frameX, frameY, frameW, frameH, 6);
  line(frameX, beamY, frameX + frameW, beamY);

  const beadW = min(56, (frameW / count) * 0.62);
  const beadH = beadW * 0.56;

  for (let i = 0; i < count; i++) {
    const d = digits[i];
    const fiveTarget = d >= 5 ? 1 : 0;
    const oneCount = d % 5;

    rodState[i].five = lerp(rodState[i].five, fiveTarget, SLIDE_EASE);
    for (let b = 0; b < 4; b++) {
      const tVal = b < oneCount ? 1 : 0;
      rodState[i].ones[b] = lerp(rodState[i].ones[b], tVal, SLIDE_EASE);
    }

    const rx = map(i, 0, count - 1, frameX + frameW * 0.12, frameX + frameW * 0.88);

    // Vertical rod
    stroke(fgHex + "66");
    strokeWeight(2);
    line(rx, frameY, rx, frameY + frameH);

    // 5-bead above beam
    const fiveY = lerp(frameY + beadH * 0.8, beamY - beadH * 0.7, rodState[i].five);
    drawBead(rx, fiveY, beadW, beadH, fiveTarget ? accentA : bgHex, fgHex);

    // Four 1-beads below beam
    for (let b = 0; b < 4; b++) {
      const activeY = beamY + beadH * 0.75 + b * beadH * 1.1;
      const restY = frameY + frameH - beadH * 0.75 - (3 - b) * beadH * 1.1;
      const by = lerp(restY, activeY, rodState[i].ones[b]);
      drawBead(rx, by, beadW, beadH, b < oneCount ? accentB : bgHex, fgHex);
    }

    // Decimal readout below frame
    noStroke();
    fill(fgHex);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(24);
    text(d, rx, frameY + frameH + 30);
  }

  if (SAVE_FRAMES) {
    saveCanvas("soroban-abacus-" + nf(frameCount, 4), "png");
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
