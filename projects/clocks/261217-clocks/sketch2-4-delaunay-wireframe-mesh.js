/**
 * 2-4. Delaunay Wireframe Numeral Mesh
 * Triangulates bold HH:MM:SS vector outlines into a breathing wireframe mesh
 * while keeping outer digit contours locked and immediately legible.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 2404; // default: 2404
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

const MASK_W = 200; // default: 200
const MASK_H = 80; // default: 80
const SAMPLE_STEP = 5; // default: 5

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

let maskGfx;
let nodes = [];
let edges = [];
let lastKey = "";
let canvasW = 800;
let canvasH = 800;

function rebuildMesh(timeStr) {
  randomSeed(SEED);
  maskGfx.background(0);
  maskGfx.fill(255);
  maskGfx.noStroke();
  maskGfx.textAlign(CENTER, CENTER);
  maskGfx.textStyle(BOLD);
  maskGfx.textSize(SHOW_SECONDS ? 36 : 52);
  maskGfx.text(timeStr, MASK_W * 0.5, MASK_H * 0.5);
  maskGfx.loadPixels();

  nodes = [];
  edges = [];
  const w = canvasW - PADDING * 2;
  const h = w * (MASK_H / MASK_W);
  const ox = (canvasW - w) * 0.5;
  const oy = (canvasH - h) * 0.5;

  for (let y = 1; y < MASK_H - 1; y += SAMPLE_STEP) {
    for (let x = 1; x < MASK_W - 1; x += SAMPLE_STEP) {
      const on = maskGfx.pixels[(y * MASK_W + x) * 4] > 128;
      if (!on) continue;
      const edgeCheck =
        maskGfx.pixels[(y * MASK_W + (x - SAMPLE_STEP)) * 4] < 128 ||
        maskGfx.pixels[(y * MASK_W + (x + SAMPLE_STEP)) * 4] < 128 ||
        maskGfx.pixels[((y - SAMPLE_STEP) * MASK_W + x) * 4] < 128 ||
        maskGfx.pixels[((y + SAMPLE_STEP) * MASK_W + x) * 4] < 128;
      nodes.push({
        bx: ox + (x / MASK_W) * w,
        by: oy + (y / MASK_H) * h,
        isEdge: edgeCheck,
        phase: random(TWO_PI)
      });
    }
  }

  const maxDist = (w / MASK_W) * SAMPLE_STEP * 1.9;
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const d = dist(nodes[i].bx, nodes[i].by, nodes[j].bx, nodes[j].by);
      if (d <= maxDist) {
        edges.push([i, j]);
      }
    }
  }
}

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  const cnv = createCanvas(canvasW, canvasH);
  cnv.parent("canvas-host");
  frameRate(ANIMATION_SPEED);
  maskGfx = createGraphics(MASK_W, MASK_H);
  maskGfx.pixelDensity(1);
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
  const timeStr = SHOW_SECONDS
    ? nf(displayHr, 2) + ":" + nf(now.getMinutes(), 2) + ":" + nf(now.getSeconds(), 2)
    : nf(displayHr, 2) + ":" + nf(now.getMinutes(), 2);

  if (timeStr !== lastKey) {
    lastKey = timeStr;
    rebuildMesh(timeStr);
  }

  const t = frameCount * 0.05;
  const pts = nodes.map((n) => ({
    x: n.bx + (n.isEdge ? 0 : sin(t + n.phase) * 3.5),
    y: n.by + (n.isEdge ? 0 : cos(t + n.phase) * 3.5),
    isEdge: n.isEdge
  }));

  for (let i = 0; i < edges.length; i++) {
    const a = pts[edges[i][0]];
    const b = pts[edges[i][1]];
    const bothEdge = a.isEdge && b.isEdge;
    stroke(bothEdge ? fgHex : i % 3 === 0 ? accentA + "AA" : accentB + "99");
    strokeWeight(bothEdge ? 1.8 : 0.9);
    line(a.x, a.y, b.x, b.y);
  }

  if (SAVE_FRAMES) {
    saveCanvas("delaunay-mesh-" + nf(frameCount, 4), "png");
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
  lastKey = "";
}
