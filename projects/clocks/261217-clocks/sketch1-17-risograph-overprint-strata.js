/**
 * 1-17. Risograph Overprint Strata
 * Simulates four translucent spot-ink risograph layers for day-fraction, hour,
 * minute, and second via angled halftone dot screens with subtle misregistration.
 * Version: 2026.12.17.19.42.00
 */

const SEED = 1717; // default: 1717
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

const DOT_PITCH = 14; // default: 14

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

let canvasW = 800;
let canvasH = 800;

function drawHalftoneLayer(cx, cy, w, h, angle, ratio, hexCol, offsetX, offsetY) {
  push();
  translate(cx + offsetX, cy + offsetY);
  rotate(angle);
  const c = color(hexCol);
  c.setAlpha(155);
  fill(c);
  noStroke();
  const fillLimit = lerp(-h * 0.5, h * 0.5, ratio);
  for (let y = -h * 0.5; y <= fillLimit; y += DOT_PITCH) {
    for (let x = -w * 0.5; x <= w * 0.5; x += DOT_PITCH) {
      const d = map(y, -h * 0.5, h * 0.5, 9, 4);
      ellipse(x, y, d, d);
    }
  }
  pop();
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
  const hrDiv = USE_24H ? 24.0 : 12.0;
  const hrVal = USE_24H ? now.getHours() : (now.getHours() % 12);
  const hrRatio = (hrVal + now.getMinutes() / 60.0) / hrDiv;
  const mnRatio = (now.getMinutes() + now.getSeconds() / 60.0) / 60.0;
  const scRatio = (now.getSeconds() + now.getMilliseconds() / 1000.0) / 60.0;

  const w = (canvasW - PADDING * 2) * 0.72;
  const h = (canvasH - PADDING * 2) * 0.72;
  const cx = canvasW * 0.5;
  const cy = canvasH * 0.5;

  drawHalftoneLayer(cx, cy, w, h, 0.12, hrRatio, accentB, -8, -6);
  drawHalftoneLayer(cx, cy, w, h, -0.18, mnRatio, accentC, 6, -4);
  if (SHOW_SECONDS) drawHalftoneLayer(cx, cy, w, h, 0.04, scRatio, accentA, 0, 8);

  // Registration crop marks
  stroke(fgHex + "66");
  strokeWeight(1);
  noFill();
  rectMode(CENTER);
  rect(cx, cy, w + 30, h + 30);
  rectMode(CORNER);

  if (SAVE_FRAMES) {
    saveCanvas("risograph-strata-" + nf(frameCount, 4), "png");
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
