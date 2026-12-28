/**
 * Sketch 1-27: Slit-Scan Persistence Ribbon
 * Genuary 2027 - Day 11: A pattern with a hidden secret
 * Version: 2026.12.28.14.45.00
 *
 * Visual Tradition: Experimental slit-scan cinema inside a
 * horizon / stratigraphic composition.
 * Mechanism: A continuous ribbon of crisp high-contrast abstract noise bars
 * scrolls across the canvas while carving a subtractive phosphor-decay trail
 * beneath a narrow moving slit window. Each vertical column stores a slice of
 * the hidden phrase ("ECHO") interleaved with distractors; frozen, it reads
 * as rhythmic interference, yet continuous ambient looping—or hovering to
 * tune the slit width and drift—locks persistence-of-vision into clarity.
 *
 * Zero Perlin/Simplex noise, zero Voronoi, zero L-systems.
 */

// --- Top-Level Parameters (with original suggested defaults) ---
const SEED = 270127; // default: 270127
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const RECORD_VIDEO = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
let PALETTE_INDEX = 0; // default: 0
const SHOW_GRID = false; // default: false

// --- Sketch-Specific Parameters ---
const SECRET_ROWS = 7; // default: 7
const BAR_COLS = 96; // default: 96
const SCROLL_SPEED = 1.65; // default: 1.65
const DEFAULT_SLIT_WIDTH = 28; // default: 28
const MIN_SLIT_WIDTH = 10; // default: 10
const MAX_SLIT_WIDTH = 64; // default: 64
const PHOSPHOR_DECAY = 26; // default: 26 (alpha fade on persistence trail)
const DISTRACTOR_DENSITY = 0.42; // default: 0.42
const MOBILE_VIEW_W = 480; // default: 480
const MOBILE_VIEW_H = 800; // default: 800
const VIDEO_BITRATE = 4000000; // default: 4000000

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W
const PALETTES = [
  // 0: Phosphor Amber CRT (Adobe Kuler-inspired)
  { bg: "#11100D", bar: "#E0A84B", distract: "#5C492A", slit: "#FFF0C8" },
  // 1: Oscilloscope Cyan (Adobe Kuler-inspired)
  { bg: "#0B141A", bar: "#58C4D4", distract: "#254C57", slit: "#E0FAFF" },
  // 2: Vermilion Film Gate (Adobe Kuler-inspired)
  { bg: "#171110", bar: "#D95D41", distract: "#5C2C22", slit: "#FFE4DC" },
  // 3: Emerald Radar Sweep (Adobe Kuler-inspired)
  { bg: "#0C1510", bar: "#6BC48A", distract: "#284F36", slit: "#E2FFE9" },
  // 4: Silver Nitrate Strip (Adobe Kuler-inspired)
  { bg: "#16161A", bar: "#C8C2B8", distract: "#4F4C49", slit: "#F7F4ED" },
  // 5: Grayscale Study
  { bg: "#141414", bar: "#C4C4C4", distract: "#4A4A4A", slit: "#F5F5F5" },
  // 6: Pure Black & White
  { bg: "#000000", bar: "#FFFFFF", distract: "#FFFFFF", slit: "#FFFFFF" }
];

// 5x7 crisp bitmap glyphs spelling "ECHO"
const GLYPH_MAP = {
  E: [
    "11111",
    "10000",
    "10000",
    "11110",
    "10000",
    "10000",
    "11111"
  ],
  C: [
    "01111",
    "10000",
    "10000",
    "10000",
    "10000",
    "10000",
    "01111"
  ],
  H: [
    "10001",
    "10001",
    "10001",
    "11111",
    "10001",
    "10001",
    "10001"
  ],
  O: [
    "01110",
    "10001",
    "10001",
    "10001",
    "10001",
    "10001",
    "01110"
  ]
};

let ribbonSecret = [];
let ribbonNoise = [];
let persistPg = null;
let scrollPos = 0;
let mediaRecorder = null;
let recordedChunks = [];

function makeRng(seedVal) {
  let state = seedVal >>> 0;
  return function () {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildRibbonData() {
  const rng = makeRng(SEED);
  const phrase = "ECHO";
  const wordCols = [];
  for (let i = 0; i < phrase.length; i++) {
    const g = GLYPH_MAP[phrase[i]];
    for (let c = 0; c < 5; c++) {
      const colBits = [];
      for (let r = 0; r < SECRET_ROWS; r++) {
        colBits.push(g[r][c] === "1" ? 1 : 0);
      }
      wordCols.push(colBits);
    }
    // 2 blank spacer columns between letters
    wordCols.push([0, 0, 0, 0, 0, 0, 0]);
    wordCols.push([0, 0, 0, 0, 0, 0, 0]);
  }

  ribbonSecret = [];
  ribbonNoise = [];
  const startOffset = Math.floor((BAR_COLS - wordCols.length) * 0.5);

  for (let c = 0; c < BAR_COLS; c++) {
    const secretCol = [];
    const noiseCol = [];
    const localIdx = c - startOffset;
    const isWord = localIdx >= 0 && localIdx < wordCols.length;
    for (let r = 0; r < SECRET_ROWS; r++) {
      secretCol.push(isWord ? wordCols[localIdx][r] : 0);
      noiseCol.push(rng() < DISTRACTOR_DENSITY ? 1 : 0);
    }
    ribbonSecret.push(secretCol);
    ribbonNoise.push(noiseCol);
  }
}

function initPersistBuffer() {
  persistPg = createGraphics(width, height);
  persistPg.pixelDensity(1);
  persistPg.background(PALETTES[PALETTE_INDEX].bg);
}

function getTargetSize() {
  let isMobile = false;
  try {
    isMobile = localStorage.getItem("cc_mobile_view") === "true";
  } catch (err) {
    isMobile = false;
  }
  if (isMobile) return { w: MOBILE_VIEW_W, h: MOBILE_VIEW_H };
  return {
    w: Math.min(windowWidth, MAX_WIDTH),
    h: Math.min(windowHeight, MAX_HEIGHT)
  };
}

function initVideoRecorder() {
  if (!RECORD_VIDEO) return;
  try {
    const cvs = document.querySelector("canvas");
    if (!cvs || !cvs.captureStream || typeof MediaRecorder === "undefined") return;
    const stream = cvs.captureStream(ANIMATION_SPEED);
    mediaRecorder = new MediaRecorder(stream, {
      mimeType: "video/webm",
      videoBitsPerSecond: VIDEO_BITRATE
    });
    recordedChunks = [];
    mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "sketch1-27-slit-scan-persistence-ribbon.webm";
      link.click();
      URL.revokeObjectURL(url);
    };
    mediaRecorder.start();
  } catch (err) {
    mediaRecorder = null;
  }
}

function setup() {
  const sz = getTargetSize();
  createCanvas(sz.w, sz.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);
  randomSeed(SEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  buildRibbonData();
  initPersistBuffer();
  initVideoRecorder();

  window.addEventListener("mobileviewchange", () => {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    initPersistBuffer();
  });
}

function windowResized() {
  const nextSz = getTargetSize();
  resizeCanvas(nextSz.w, nextSz.h);
  initPersistBuffer();
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  initPersistBuffer();
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  const isPureBW = PALETTE_INDEX === 6;
  const bgHex = INVERT_BG ? pal.slit : pal.bg;
  const bgCol = color(bgHex);

  const ox = PADDING;
  const pw = width - PADDING * 2;
  const bandH = Math.min(height - PADDING * 2, pw * 0.48);
  const oy = (height - bandH) * 0.5;
  const rowH = bandH / SECRET_ROWS;
  const colW = pw / BAR_COLS;

  // Interactive tuning when hovering inside canvas
  const hoverIn = mouseX >= ox && mouseX <= ox + pw && mouseY >= PADDING && mouseY <= height - PADDING;
  const slitWidth = hoverIn
    ? lerp(MIN_SLIT_WIDTH, MAX_SLIT_WIDTH, constrain((mouseY - PADDING) / (height - PADDING * 2), 0, 1))
    : DEFAULT_SLIT_WIDTH;
  const speed = hoverIn
    ? lerp(0.5, 3.2, constrain((mouseX - ox) / pw, 0, 1))
    : SCROLL_SPEED;

  scrollPos = (scrollPos + speed * 0.18) % BAR_COLS;

  // Moving narrow slit window sweeps horizontally
  const slitPhase = (frameCount * 0.028) % 1;
  const slitX = hoverIn ? mouseX : ox + slitPhase * pw;

  // Fade persistence trail inside offscreen buffer
  persistPg.noStroke();
  persistPg.fill(red(bgCol), green(bgCol), blue(bgCol), PHOSPHOR_DECAY);
  persistPg.rect(0, 0, width, height);

  // Stamp the hidden secret slice inside the moving slit window (phosphor reveal)
  const barCol = color(INVERT_BG ? pal.bg : pal.slit);
  persistPg.fill(red(barCol), green(barCol), blue(barCol), isPureBW ? 255 : 225);
  for (let c = 0; c < BAR_COLS; c++) {
    const sx = ox + c * colW;
    if (Math.abs(sx + colW * 0.5 - slitX) <= slitWidth * 0.5) {
      for (let r = 0; r < SECRET_ROWS; r++) {
        if (ribbonSecret[c][r] === 1) {
          persistPg.rect(sx, oy + r * rowH + 1, colW - 1, rowH - 2);
        }
      }
    }
  }

  // Draw crisp background + phosphor persistence layer
  background(bgHex);
  image(persistPg, 0, 0);

  // Draw scrolling abstract distractor ribbon bars interleaved over the full horizon band
  const distCol = color(INVERT_BG ? pal.bg : pal.distract);
  const actCol = color(INVERT_BG ? pal.bg : pal.bar);
  noStroke();
  for (let c = 0; c < BAR_COLS; c++) {
    const shifted = Math.floor((c + scrollPos) % BAR_COLS);
    const sx = ox + c * colW;
    const nearSlit = Math.abs(sx + colW * 0.5 - slitX) <= slitWidth * 0.5;
    for (let r = 0; r < SECRET_ROWS; r++) {
      if (ribbonNoise[shifted][r] === 1 && !nearSlit) {
        if (isPureBW) {
          fill(INVERT_BG ? 0 : 255, 255);
          rect(sx + colW * 0.2, oy + r * rowH + rowH * 0.28, colW * 0.5, rowH * 0.44);
        } else {
          fill(red(distCol), green(distCol), blue(distCol), 165);
          rect(sx, oy + r * rowH + 2, colW - 1.5, rowH - 4);
        }
      }
    }
  }

  // Stratigraphic horizon bars above and below the slit-scan ribbon
  stroke(red(actCol), green(actCol), blue(actCol), isPureBW ? 255 : 140);
  strokeWeight(1.2);
  line(ox, oy - 12, ox + pw, oy - 12);
  line(ox, oy + bandH + 12, ox + pw, oy + bandH + 12);

  // Hairline moving slit aperture indicator
  stroke(red(barCol), green(barCol), blue(barCol), isPureBW ? 255 : 190);
  strokeWeight(1);
  line(slitX - slitWidth * 0.5, oy - 18, slitX - slitWidth * 0.5, oy + bandH + 18);
  line(slitX + slitWidth * 0.5, oy - 18, slitX + slitWidth * 0.5, oy + bandH + 18);

  if (SHOW_GRID) {
    stroke(red(distCol), green(distCol), blue(distCol), 80);
    strokeWeight(0.5);
    for (let r = 0; r <= SECRET_ROWS; r++) {
      line(ox, oy + r * rowH, ox + pw, oy + r * rowH);
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-27-slit-scan-persistence-ribbon-" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
      }
      noLoop();
    }
  }
}
