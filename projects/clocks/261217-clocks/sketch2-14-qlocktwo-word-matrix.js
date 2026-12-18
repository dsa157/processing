/**
 * 2-14. Illuminated Word-Matrix (Qlocktwo Style)
 * A Swiss typographic 11x10 letter grid that illuminates the current time phrase
 * in high contrast, with four corner dots for single minutes and an optional seconds bar.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 21414; // default: 21414
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
const SHOW_GRID = false; // default: false
const SHOW_SECONDS = false; // default: false (show/hide the seconds bar)
const USE_24H = true; // default: true
const SHOW_AM_PM = false; // default: false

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

const MATRIX = [
  "ITLISASAMPM",
  "ACQUARTERDC",
  "TWENTYFIVEX",
  "HALFBTENFTO",
  "PASTERUNINE",
  "ONESIXTHREE",
  "FOURFIVETWO",
  "EIGHTELEVEN",
  "SEVENTWELVE",
  "TENSEOCLOCK"
];

const WORDS = {
  IT: [0, 0, 2], IS: [0, 3, 2], AM: [0, 7, 2], PM: [0, 9, 2],
  A: [1, 0, 1], QUARTER: [1, 2, 7],
  TWENTY: [2, 0, 6], FIVE_M: [2, 6, 4],
  HALF: [3, 0, 4], TEN_M: [3, 5, 3], TO: [3, 9, 2],
  PAST: [4, 0, 4],
  H9: [4, 7, 4], H1: [5, 0, 3], H6: [5, 3, 3], H3: [5, 6, 5],
  H4: [6, 0, 4], H5: [6, 4, 4], H2: [6, 8, 3],
  H8: [7, 0, 5], H11: [7, 5, 6],
  H7: [8, 0, 5], H12: [8, 5, 6],
  H10: [9, 0, 3], OCLOCK: [9, 5, 6]
};

let displayMatrix = [];
let canvasW = 800;
let canvasH = 800;

function getActiveCells(hr, mn) {
  const lit = Array.from({ length: 10 }, () => Array(11).fill(false));
  const mark = (w) => {
    const [r, c, len] = WORDS[w];
    for (let i = 0; i < len; i++) lit[r][c + i] = true;
  };
  mark("IT");
  mark("IS");

  const m5 = floor(mn / 5) * 5;
  let dispH = hr;
  if (mn >= 35) dispH = (hr + 1) % 24;

  if (m5 === 0) mark("OCLOCK");
  else if (m5 === 5) { mark("FIVE_M"); mark("PAST"); }
  else if (m5 === 10) { mark("TEN_M"); mark("PAST"); }
  else if (m5 === 15) { mark("A"); mark("QUARTER"); mark("PAST"); }
  else if (m5 === 20) { mark("TWENTY"); mark("PAST"); }
  else if (m5 === 25) { mark("TWENTY"); mark("FIVE_M"); mark("PAST"); }
  else if (m5 === 30) { mark("HALF"); mark("PAST"); }
  else if (m5 === 35) { mark("TWENTY"); mark("FIVE_M"); mark("TO"); }
  else if (m5 === 40) { mark("TWENTY"); mark("TO"); }
  else if (m5 === 45) { mark("A"); mark("QUARTER"); mark("TO"); }
  else if (m5 === 50) { mark("TEN_M"); mark("TO"); }
  else if (m5 === 55) { mark("FIVE_M"); mark("TO"); }

  const h12 = dispH % 12 === 0 ? 12 : dispH % 12;
  mark("H" + h12);
  if (SHOW_AM_PM) mark(hr < 12 ? "AM" : "PM");
  return lit;
}

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  const pool = "BCDFGHJKLNOQRSTUVWXYZ";
  displayMatrix = MATRIX.map((row, r) =>
    row.split("").map((ch, c) =>
      !SHOW_AM_PM && r === 0 && c >= 7 ? pool.charAt(floor(random(pool.length))) : ch
    )
  );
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
  const hr = now.getHours();
  const mn = now.getMinutes();
  const sc = now.getSeconds();
  const lit = getActiveCells(hr, mn);

  const size = min(canvasW, canvasH) - PADDING * 2;
  const ox = (canvasW - size) * 0.5;
  const oy = (canvasH - size) * 0.5;
  const cellW = (size * 0.84) / 11;
  const cellH = (size * 0.84) / 10;
  const gx0 = ox + size * 0.08;
  const gy0 = oy + size * 0.08;

  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(min(cellW, cellH) * 0.62);
  noStroke();

  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 11; c++) {
      const px = gx0 + (c + 0.5) * cellW;
      const py = gy0 + (r + 0.5) * cellH;
      fill(lit[r][c] ? fgHex : fgHex + "24");
      text(displayMatrix[r][c], px, py);
    }
  }

  // Four corner dots for exact +1..+4 minutes
  const rem = mn % 5;
  const corners = [
    [ox + 22, oy + 22],
    [ox + size - 22, oy + 22],
    [ox + size - 22, oy + size - 22],
    [ox + 22, oy + size - 22]
  ];
  for (let i = 0; i < 4; i++) {
    fill(i < rem ? accentA : fgHex + "22");
    ellipse(corners[i][0], corners[i][1], 9, 9);
  }

  if (SHOW_SECONDS) {
    const barW = size * 0.72;
    const barX = (canvasW - barW) * 0.5;
    const barY = oy + size - 18;
    stroke(fgHex + "22");
    strokeWeight(2);
    line(barX, barY, barX + barW, barY);
    stroke(accentA);
    line(barX, barY, barX + barW * (sc / 59.0), barY);
  }

  if (SAVE_FRAMES) {
    saveCanvas("qlocktwo-matrix-" + nf(frameCount, 4), "png");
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
