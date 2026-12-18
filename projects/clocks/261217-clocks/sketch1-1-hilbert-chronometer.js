/**
 * 1-1. Hilbert-Curve Chronometer
 * Maps the 86,400 seconds of a day along a 1D Hilbert space-filling curve of order 6 (4096 cells).
 * Elapsed time is traced as a continuous modulated ink line; the active second glows as a
 * subdividing focal node.
 * Version: 2026.12.17.19.42.00
 */

const SEED = 101; // default: 101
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

const HILBERT_ORDER = 6; // default: 6 (4096 vertices)
const TOTAL_DAY_SECONDS = 86400; // default: 86400
const BASE_STROKE_MIN = 0.8; // default: 0.8
const BASE_STROKE_MAX = 2.6; // default: 2.6
const LOCAL_SUBDIV_RADIUS = 12; // default: 12
const FOCAL_GLOW_SIZE = 14; // default: 14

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

let hilbertPts = [];
let canvasW = 800;
let canvasH = 800;

function hilbertD2XY(n, d) {
  let rx, ry, s, t = d;
  let x = 0;
  let y = 0;
  for (s = 1; s < n; s *= 2) {
    rx = 1 & (t >> 1);
    ry = 1 & (t ^ rx);
    if (ry === 0) {
      if (rx === 1) {
        x = s - 1 - x;
        y = s - 1 - y;
      }
      const tmp = x;
      x = y;
      y = tmp;
    }
    x += s * rx;
    y += s * ry;
    t >>= 2;
  }
  return { x, y };
}

function buildHilbertCurve(size) {
  const n = 1 << HILBERT_ORDER;
  const total = n * n;
  const pts = [];
  const step = size / (n - 1);
  const startX = (canvasW - size) * 0.5;
  const startY = (canvasH - size) * 0.5;
  for (let i = 0; i < total; i++) {
    const p = hilbertD2XY(n, i);
    pts.push({
      x: startX + p.x * step,
      y: startY + p.y * step
    });
  }
  return pts;
}

function getPaletteColor(idx) {
  const pal = PALETTES[PALETTE_INDEX];
  return pal[idx % pal.length];
}

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  const cnv = createCanvas(canvasW, canvasH);
  cnv.parent("canvas-host");
  frameRate(ANIMATION_SPEED);
  const drawSize = min(canvasW, canvasH) - PADDING * 2;
  hilbertPts = buildHilbertCurve(drawSize);
}

function draw() {
  const bgHex = INVERT_BG ? getPaletteColor(1) : getPaletteColor(0);
  const fgHex = INVERT_BG ? getPaletteColor(0) : getPaletteColor(1);
  const accentA = getPaletteColor(2);
  const accentB = getPaletteColor(3);
  const accentC = getPaletteColor(4);

  background(bgHex);

  const now = new Date();
  const hr = USE_24H ? now.getHours() : now.getHours() % 12;
  const totalSec = USE_24H ? TOTAL_DAY_SECONDS : TOTAL_DAY_SECONDS * 0.5;
  const secPart = SHOW_SECONDS ? now.getSeconds() + now.getMilliseconds() / 1000.0 : 0;
  const secOfDay = hr * 3600 + now.getMinutes() * 60 + secPart;
  const progress = constrain(secOfDay / totalSec, 0, 1);
  const maxIdx = floor(progress * (hilbertPts.length - 1));

  if (SHOW_GRID) {
    stroke(fgHex + "22");
    strokeWeight(0.6);
    noFill();
    for (let i = 0; i < hilbertPts.length - 1; i++) {
      line(hilbertPts[i].x, hilbertPts[i].y, hilbertPts[i + 1].x, hilbertPts[i + 1].y);
    }
  }

  // Faint future path
  stroke(fgHex + "18");
  strokeWeight(0.8);
  noFill();
  beginShape();
  for (let i = maxIdx; i < hilbertPts.length; i += 2) {
    vertex(hilbertPts[i].x, hilbertPts[i].y);
  }
  endShape();

  // Elapsed modulated ink line
  const breath = sin(frameCount * 0.06) * 0.35 + 0.65;
  noFill();
  for (let i = 0; i < maxIdx; i++) {
    const p1 = hilbertPts[i];
    const p2 = hilbertPts[i + 1];
    const distToHead = maxIdx - i;
    const isLocal = distToHead < LOCAL_SUBDIV_RADIUS;
    const w = isLocal
      ? lerp(BASE_STROKE_MAX * 1.4, BASE_STROKE_MIN, distToHead / LOCAL_SUBDIV_RADIUS)
      : lerp(BASE_STROKE_MIN, BASE_STROKE_MAX, (sin(i * 0.08 + frameCount * 0.04) * 0.5 + 0.5) * breath);

    if (isLocal) {
      stroke(accentA);
    } else if (i % 170 === 0) {
      stroke(accentB);
    } else {
      stroke(fgHex);
    }
    strokeWeight(w);
    line(p1.x, p1.y, p2.x, p2.y);

    // Local recursive subdivision echo around active second
    if (SHOW_SECONDS && isLocal && i < maxIdx - 1) {
      const mx = (p1.x + p2.x) * 0.5;
      const my = (p1.y + p2.y) * 0.5;
      const nx = -(p2.y - p1.y) * 0.35;
      const ny = (p2.x - p1.x) * 0.35;
      stroke(accentC + "99");
      strokeWeight(0.9);
      line(mx - nx, my - ny, mx + nx, my + ny);
    }
  }

  // Active second focal node
  if (SHOW_SECONDS) {
    const head = hilbertPts[maxIdx];
    const pulse = sin(frameCount * 0.12) * 0.3 + 0.7;
    noStroke();
    fill(accentA + "38");
    ellipse(head.x, head.y, FOCAL_GLOW_SIZE * (1.2 + pulse), FOCAL_GLOW_SIZE * (1.2 + pulse));
    fill(accentA);
    ellipse(head.x, head.y, FOCAL_GLOW_SIZE * 0.45, FOCAL_GLOW_SIZE * 0.45);
  }

  if (SAVE_FRAMES) {
    saveCanvas("hilbert-chronometer-" + nf(frameCount, 4), "png");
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
  const drawSize = min(canvasW, canvasH) - PADDING * 2;
  hilbertPts = buildHilbertCurve(drawSize);
}
