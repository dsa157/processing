/**
 * 2-1. Articulated Seven-Segment Origami
 * Large HH:MM:SS seven-segment numerals where inactive bars fold and hinge smoothly
 * into active positions via articulated geometric linkages.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 2101; // default: 2101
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

const FOLD_EASE = 0.22; // default: 0.22
const DIGIT_GAP = 0.38; // default: 0.38 (gap between digits in a pair, in digit-widths)
const PAIR_GAP = 0.65; // default: 0.65 (extra colon gap between pairs, in digit-widths)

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

// Segments: a(top), b(tr), c(br), d(bot), e(bl), f(tl), g(mid)
const SEG_MAP = [
  [1, 1, 1, 1, 1, 1, 0], // 0
  [0, 1, 1, 0, 0, 0, 0], // 1
  [1, 1, 0, 1, 1, 0, 1], // 2
  [1, 1, 1, 1, 0, 0, 1], // 3
  [0, 1, 1, 0, 0, 1, 1], // 4
  [1, 0, 1, 1, 0, 1, 1], // 5
  [1, 0, 1, 1, 1, 1, 1], // 6
  [1, 1, 1, 0, 0, 0, 0], // 7
  [1, 1, 1, 1, 1, 1, 1], // 8
  [1, 1, 1, 1, 0, 1, 1]  // 9
];

let segStates = Array.from({ length: 6 }, () => Array(7).fill(0));
let canvasW = 800;
let canvasH = 800;

function drawOrigamiSegment(x1, y1, x2, y2, state, thick, fgHex, accentA) {
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  const ang = atan2(y2 - y1, x2 - x1);
  const len = dist(x1, y1, x2, y2);

  // Inactive ghost hinge
  stroke(fgHex + "18");
  strokeWeight(1);
  line(x1, y1, x2, y2);

  if (state < 0.03) return;
  push();
  translate(mx, my);
  rotate(ang + (1 - state) * HALF_PI);
  const w = len * 0.88 * state;
  const h = thick * (0.4 + 0.6 * state);
  noStroke();
  fill(state < 0.9 ? accentA : fgHex);
  beginShape();
  vertex(-w * 0.5, 0);
  vertex(-w * 0.5 + h * 0.5, -h * 0.5);
  vertex(w * 0.5 - h * 0.5, -h * 0.5);
  vertex(w * 0.5, 0);
  vertex(w * 0.5 - h * 0.5, h * 0.5);
  vertex(-w * 0.5 + h * 0.5, h * 0.5);
  endShape(CLOSE);
  pop();
}

function drawDigit(cx, cy, dw, dh, states, fgHex, accentA) {
  const hw = dw * 0.5;
  const hh = dh * 0.5;
  const thick = dw * 0.17;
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
    drawOrigamiSegment(
      cx + segs[s][0],
      cy + segs[s][1],
      cx + segs[s][2],
      cy + segs[s][3],
      states[s],
      thick,
      fgHex,
      accentA
    );
  }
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
  const pairCount = floor((count - 1) / 2);
  const totalW = canvasW - PADDING * 2;
  const dw = totalW / (count * (1 + DIGIT_GAP) + pairCount * PAIR_GAP);
  const dh = dw * 1.85;
  const step = dw * (1 + DIGIT_GAP);
  const extra = dw * PAIR_GAP;
  const layoutW = (count - 1) * step + pairCount * extra + dw;
  const startX = (canvasW - layoutW) * 0.5 + dw * 0.5;
  const cy = canvasH * 0.5;

  for (let i = 0; i < count; i++) {
    const target = SEG_MAP[digits[i]];
    for (let s = 0; s < 7; s++) {
      segStates[i][s] = lerp(segStates[i][s], target[s], FOLD_EASE);
    }
    const cx = startX + i * step + floor(i / 2) * extra;
    drawDigit(cx, cy, dw, dh, segStates[i], fgHex, accentA);

    if (i % 2 === 1 && i < count - 1) {
      noStroke();
      fill(INVERT_BG ? "#FFFFFF" : "#000000");
      const colonX = cx + (step + extra) * 0.5;
      ellipse(colonX, cy - dh * 0.2, dw * 0.14, dw * 0.14);
      ellipse(colonX, cy + dh * 0.2, dw * 0.14, dw * 0.14);
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("seven-segment-origami-" + nf(frameCount, 4), "png");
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
