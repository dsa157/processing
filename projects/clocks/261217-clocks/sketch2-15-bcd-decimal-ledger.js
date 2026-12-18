/**
 * 2-15. BCD Binary-Coded Decimal Ledger
 * Six vertical columns of 4 geometric cells (HH:MM:SS) with 8-4-2-1 row weight
 * labels on the left and decimal totals printed cleanly beneath each column.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 21515; // default: 21515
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
let SHOW_LEGEND = true; // default: true
const LEGEND_FONT = "Arial Black"; // default: "sans-serif" (e.g. "monospace", "Georgia", "Helvetica")

const BOUNCE_K = 0.24; // default: 0.24 (spring stiffness for bit transitions)
const BOUNCE_DAMPING = 0.72; // default: 0.72 (spring damping; lower = more bounce)

// Palettes: 0: Bauhaus Warm, 1: Nordic Slate, 2: Terracotta Ink, 3: Deep Abyss, 4: Sage Brass, 5: Grayscale, 6: Pure B&W
const PALETTES = [
  ["#F4F1EA", "#1E1E24", "#D95D39", "#2B59C3", "#E6AF2E"], // Bauhaus Warm
  ["#141821", "#E5E9F0", "#88C0D0", "#5E81AC", "#EBCB8B"], // Nordic Slate
  ["#FBF7F0", "#2A1F1D", "#C84B31", "#346751", "#9E6240"], // Terracotta Ink
  ["#0B101B", "#DCE4F2", "#38BDF8", "#818CF8", "#F472B6"], // Deep Abyss
  ["#EFECE6", "#252A26", "#4A6B53", "#B5835A", "#8FA998"], // Sage Brass
  ["#F2F2F2", "#1A1A1A", "#555555", "#888888", "#3A3A3A"], // Grayscale
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]  // Pure B&W
];
let PALETTE_INDEX = 0; // default: 0

const ROW_BITS = [8, 4, 2, 1];
let bitStates = Array.from({ length: 6 }, () =>
  Array.from({ length: 4 }, () => ({ pos: 0, vel: 0 }))
);
let legendBounds = { x0: 0, x1: 0, y0: 0, y1: 0 };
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
  const accentC = pal[4];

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
  const x0 = PADDING + 20;
  const w = canvasW - (PADDING + 20) * 2;
  const cellS = min(76, w / (count * 1.35));
  const gap = (w - cellS * count) / max(1, count - 1);
  const topY = canvasH * 0.5 - cellS * 2.2;
  const legendY = topY + 4 * (cellS + 10) + 12;

  legendBounds = {
    x0: x0 - 10,
    x1: x0 + w + 10,
    y0: legendY - 8,
    y1: legendY + 42
  };

  for (let c = 0; c < count; c++) {
    const val = digits[c];
    const px = x0 + c * (cellS + gap);
    let colHex = c < 2 ? accentB : c < 4 ? accentC : accentA;
    if (colHex.toLowerCase() === bgHex.toLowerCase()) colHex = fgHex;

    for (let r = 0; r < 4; r++) {
      const bitOn = (val & ROW_BITS[r]) !== 0;
      const tgt = bitOn ? 1 : 0;
      const st = bitStates[c][r];
      if (tgt === 0) {
        st.pos = 0;
        st.vel = 0;
      } else {
        st.vel = (st.vel + (tgt - st.pos) * BOUNCE_K) * BOUNCE_DAMPING;
        st.pos += st.vel;
      }

      const py = topY + r * (cellS + 10);
      stroke(fgHex + "44");
      strokeWeight(1.5);
      fill(bgHex);
      rect(px, py, cellS, cellS, 8);

      const s = max(0, st.pos);
      if (s > 0.04) {
        const innerS = cellS * s;
        const offset = (cellS - innerS) * 0.5;
        noStroke();
        fill(colHex);
        rect(px + offset, py + offset, innerS, innerS, 8 * min(1, s));
      }
    }

    // Horizontal legend decimal readout below column
    if (SHOW_LEGEND) {
      noStroke();
      fill(fgHex);
      textAlign(CENTER, TOP);
      textFont(LEGEND_FONT);
      textStyle(BOLD);
      textSize(28);
      text(val, px + cellS * 0.5, legendY);
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("bcd-ledger-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  if (
    mouseX >= legendBounds.x0 &&
    mouseX <= legendBounds.x1 &&
    mouseY >= legendBounds.y0 &&
    mouseY <= legendBounds.y1
  ) {
    SHOW_LEGEND = !SHOW_LEGEND;
  } else {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  }
}

function windowResized() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
}
