/**
 * 2-24. Parallax Layered Glass Numerals
 * Hours, minutes, and seconds sit on three separated translucent glass planes
 * stacked along the Z-axis, shifting with gentle parallax and soft drop shadows.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 22424; // default: 22424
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

const PARALLAX_AMP = 26; // default: 26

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

function drawGlassPlane(cx, cy, pw, ph, label, valStr, depthScale, pxOff, pyOff, bgHex, fgHex, accentHex) {
  const x = cx + pxOff * depthScale;
  const y = cy + pyOff * depthScale;

  // Soft drop shadow
  noStroke();
  fill(fgHex + "1A");
  rectMode(CENTER);
  rect(x + 10 * depthScale, y + 12 * depthScale, pw, ph, 14);

  // Translucent glass pane
  const paneCol = color(bgHex);
  paneCol.setAlpha(205);
  fill(paneCol);
  stroke(accentHex);
  strokeWeight(2);
  rect(x, y, pw, ph, 14);

  // Numeral & unit label
  noStroke();
  fill(fgHex);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(ph * 0.52);
  text(valStr, x, y + 4);

  fill(accentHex);
  textSize(max(9, ph * 0.08));
  textAlign(LEFT, TOP);
  text(label, x - pw * 0.5 + pw * 0.055, y - ph * 0.5 + ph * 0.07);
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

  const now = new Date();
  const displayHr = USE_24H ? now.getHours() : (now.getHours() % 12 === 0 ? 12 : now.getHours() % 12);

  const availW = canvasW - PADDING * 2;
  const availH = canvasH - PADDING * 2;
  const scaleF = min(1, availW / 540, availH / 460);
  const pw = 260 * scaleF;
  const ph = 170 * scaleF;
  const offX = 110 * scaleF;
  const offY = 90 * scaleF;
  const amp = PARALLAX_AMP * scaleF;

  const pxOff = sin(frameCount * 0.025) * amp;
  const pyOff = cos(frameCount * 0.02) * (amp * 0.5);

  const cx = canvasW * 0.5;
  const cy = canvasH * 0.5;

  drawGlassPlane(cx - offX, cy - offY, pw, ph, "HOURS", nf(displayHr, 2), 0.4, pxOff, pyOff, bgHex, fgHex, accentB);
  drawGlassPlane(cx, cy, pw, ph, "MINUTES", nf(now.getMinutes(), 2), 0.85, pxOff, pyOff, bgHex, fgHex, accentC);
  if (SHOW_SECONDS) {
    drawGlassPlane(cx + offX, cy + offY, pw, ph, "SECONDS", nf(now.getSeconds(), 2), 1.35, pxOff, pyOff, bgHex, fgHex, accentA);
  }

  if (SAVE_FRAMES) {
    saveCanvas("parallax-glass-" + nf(frameCount, 4), "png");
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
