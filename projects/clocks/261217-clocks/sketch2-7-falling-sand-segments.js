/**
 * 2-7. Falling-Sand Seven-Segment Chambers
 * Six glass-walled seven-segment channels for HH:MM:SS where active segments fill
 * with cascading, self-leveling sand grains that drain and refill on digit transitions.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 2707; // default: 2707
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

const GRAINS_PER_SEG = 26; // default: 26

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
let PALETTE_INDEX = 2; // default: 2

const SEG_MAP = [
  [1, 1, 1, 1, 1, 1, 0],
  [0, 1, 1, 0, 0, 0, 0],
  [1, 1, 0, 1, 1, 0, 1],
  [1, 1, 1, 1, 0, 0, 1],
  [0, 1, 1, 0, 0, 1, 1],
  [1, 0, 1, 1, 0, 1, 1],
  [1, 0, 1, 1, 1, 1, 1],
  [1, 1, 1, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 0, 1, 1]
];

let segFill = Array.from({ length: 6 }, () => Array(7).fill(0));
let canvasW = 800;
let canvasH = 800;

function drawSandSegment(x1, y1, x2, y2, fillLvl, thick, fgHex, sandHex) {
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  const ang = atan2(y2 - y1, x2 - x1);
  const len = dist(x1, y1, x2, y2) * 0.86;

  push();
  translate(mx, my);
  rotate(ang);

  // Glass chamber outline
  noFill();
  stroke(fgHex + "33");
  strokeWeight(1.2);
  rectMode(CENTER);
  rect(0, 0, len, thick, thick * 0.4);

  if (fillLvl > 0.04) {
    noStroke();
    fill(sandHex);
    const activeCount = floor(GRAINS_PER_SEG * fillLvl);
    for (let g = 0; g < activeCount; g++) {
      const u = map(g, 0, GRAINS_PER_SEG - 1, -len * 0.44, len * 0.44);
      const v = sin(g * 12.7 + frameCount * 0.15 * (1 - fillLvl)) * (thick * 0.25);
      ellipse(u, v, 3.6, 3.6);
    }
  }
  pop();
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
  const accentB = pal[4];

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
  const dw = totalW / (count * 1.45);
  const dh = dw * 1.85;
  const thick = dw * 0.22;
  const cy = canvasH * 0.5;
  const startX = (canvasW - (count * dw * 1.2 + floor((count - 1) / 2) * dw * 0.35)) * 0.5 + dw * 0.6;

  for (let i = 0; i < count; i++) {
    const target = SEG_MAP[digits[i]];
    const pairGap = floor(i / 2) * (dw * 0.35);
    const cx = startX + i * dw * 1.2 + pairGap;
    const hw = dw * 0.5;
    const hh = dh * 0.5;
    const segs = [
      [-hw, -hh, hw, -hh],
      [hw, -hh, hw, 0],
      [hw, 0, hw, hh],
      [-hw, hh, hw, hh],
      [-hw, 0, -hw, hh],
      [-hw, -hh, -hw, 0],
      [-hw, 0, hw, 0]
    ];
    for (let s = 0; s < 7; s++) {
      segFill[i][s] = lerp(segFill[i][s], target[s], 0.2);
      drawSandSegment(
        cx + segs[s][0],
        cy + segs[s][1],
        cx + segs[s][2],
        cy + segs[s][3],
        segFill[i][s],
        thick,
        fgHex,
        i >= 4 ? accentA : accentB
      );
    }

    if (i % 2 === 1 && i < count - 1) {
      noStroke();
      fill(accentA);
      const colonX = cx + dw * 0.77;
      ellipse(colonX, cy - dh * 0.2, 8, 8);
      ellipse(colonX, cy + dh * 0.2, 8, 8);
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("falling-sand-segments-" + nf(frameCount, 4), "png");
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
