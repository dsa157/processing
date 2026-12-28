/**
 * Sketch 1-23: Pendulum Harmonograph Watermark
 * Genuary 2027 - Day 11: A pattern with a hidden secret
 * Version: 2026.12.28.14.45.00
 *
 * Visual Tradition: 19th-century brass harmonographs inside a macro,
 * claustrophobic framing. Four damped coupled-pendulum Lissajous paths
 * accumulate into an un-cleared palimpsest buffer using fine translucent
 * ink glazes so crossings glow softly into warm layered depth.
 * Calculated microscopic frequency detuning synchronized with a hidden
 * geometric knot ratio causes a crisp 5-lobed star watermark to condense
 * squarely inside the overlapping chaos.
 *
 * Zero Perlin/Simplex noise, zero Voronoi, zero L-systems.
 */

// --- Top-Level Parameters (with original suggested defaults) ---
const SEED = 270123; // default: 270123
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
const STEPS_PER_FRAME = 28; // default: 28
const DT = 0.018; // default: 0.018
const DAMPING_RATE = 0.0042; // default: 0.0042
const STROKE_ALPHA = 38; // default: 38
const STROKE_WT = 0.85; // default: 0.85
const CYCLE_FRAMES = 320; // default: 320
const SECRET_KNOT_SCALE = 0.44; // default: 0.44
const SECRET_FREQ_A = 3.0; // default: 3.0
const SECRET_FREQ_B = 5.0; // default: 5.0
const DETUNE_EPS = 0.0045; // default: 0.0045
const FADE_OVERLAY_ALPHA = 42; // default: 42
const MOBILE_VIEW_W = 480; // default: 480
const MOBILE_VIEW_H = 800; // default: 800
const VIDEO_BITRATE = 4000000; // default: 4000000

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W
const PALETTES = [
  // 0: Brass & Sepia Observatory (Adobe Kuler-inspired)
  { bg: "#14110E", inks: ["#E0B36A", "#C97D4A", "#F0D9A8", "#8F6538"] },
  // 1: Prussian Blueprint Gold (Adobe Kuler-inspired)
  { bg: "#0D1824", inks: ["#7AB8D4", "#D8B36A", "#E6EEF2", "#4E89A8"] },
  // 2: Antique Copperplate (Adobe Kuler-inspired)
  { bg: "#191412", inks: ["#D48C70", "#E8C39E", "#A65A46", "#F2DEC6"] },
  // 3: Botanical Emerald Glass (Adobe Kuler-inspired)
  { bg: "#0F1713", inks: ["#84B59A", "#D4C685", "#C7E0CE", "#55856B"] },
  // 4: Twilight Violet Brass (Adobe Kuler-inspired)
  { bg: "#16111C", inks: ["#C299D6", "#E2B578", "#EBDCF2", "#8E6BA3"] },
  // 5: Grayscale Study
  { bg: "#121212", inks: ["#D8D8D8", "#9E9E9E", "#F0F0F0", "#6B6B6B"] },
  // 6: Pure Black & White
  { bg: "#000000", inks: ["#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"] }
];

let pg = null;
let simTime = 0;
let prevPts = [null, null, null, null];
let pendulums = [];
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

function initHarmonograph(seedOffset) {
  const rng = makeRng(SEED + seedOffset * 97);
  simTime = 0;
  prevPts = [null, null, null, null];

  const rBase = Math.min(width, height) * SECRET_KNOT_SCALE;
  pendulums = [
    // Primary secret-bearing coupled pair (locks into 3:5 knot ratio)
    {
      ax1: rBase * 0.56, ax2: rBase * 0.44, ay1: rBase * 0.56, ay2: rBase * 0.44,
      fx1: SECRET_FREQ_A, fx2: SECRET_FREQ_B,
      fy1: SECRET_FREQ_A + DETUNE_EPS, fy2: SECRET_FREQ_B - DETUNE_EPS,
      px1: Math.PI * 0.5, px2: 0.0, py1: 0.0, py2: Math.PI * 0.5,
      d: DAMPING_RATE * 0.6
    },
    // Companion harmonic veil
    {
      ax1: rBase * 0.62, ax2: rBase * 0.38, ay1: rBase * 0.62, ay2: rBase * 0.38,
      fx1: 2.0 + DETUNE_EPS * 2, fx2: 3.0 - DETUNE_EPS,
      fy1: 2.0, fy2: 3.0 + DETUNE_EPS * 1.5,
      px1: rng() * Math.PI, px2: rng() * Math.PI, py1: rng() * Math.PI, py2: 0.4,
      d: DAMPING_RATE
    },
    // Secondary crisp rosette echo
    {
      ax1: rBase * 0.50, ax2: rBase * 0.50, ay1: rBase * 0.50, ay2: rBase * 0.50,
      fx1: SECRET_FREQ_A - DETUNE_EPS, fx2: SECRET_FREQ_B + DETUNE_EPS,
      fy1: SECRET_FREQ_A, fy2: SECRET_FREQ_B,
      px1: Math.PI * 0.5, px2: Math.PI, py1: 0.0, py2: Math.PI * 0.5,
      d: DAMPING_RATE * 0.72
    },
    // Fine macro framing sweep
    {
      ax1: rBase * 0.70, ax2: rBase * 0.32, ay1: rBase * 0.68, ay2: rBase * 0.34,
      fx1: 4.0 + DETUNE_EPS, fx2: 1.0 - DETUNE_EPS,
      fy1: 4.0 - DETUNE_EPS, fy2: 1.0 + DETUNE_EPS * 2,
      px1: 0.25 + rng() * 0.4, px2: 1.2, py1: 0.8, py2: 2.1,
      d: DAMPING_RATE * 1.15
    }
  ];
}

function resetBuffer() {
  pg = createGraphics(width, height);
  pg.pixelDensity(1);
  const pal = PALETTES[PALETTE_INDEX];
  pg.background(INVERT_BG ? pal.inks[2] : pal.bg);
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
      link.download = "sketch1-23-pendulum-harmonograph-watermark.webm";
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

  resetBuffer();
  initHarmonograph(0);
  initVideoRecorder();

  window.addEventListener("mobileviewchange", () => {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    resetBuffer();
    initHarmonograph(Math.floor(frameCount / CYCLE_FRAMES));
  });
}

function windowResized() {
  const nextSz = getTargetSize();
  resizeCanvas(nextSz.w, nextSz.h);
  resetBuffer();
  initHarmonograph(Math.floor(frameCount / CYCLE_FRAMES));
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  resetBuffer();
  initHarmonograph(PALETTE_INDEX);
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  const isPureBW = PALETTE_INDEX === 6;
  const cycleIdx = Math.floor(frameCount / CYCLE_FRAMES);
  const cyclePos = frameCount % CYCLE_FRAMES;

  if (cyclePos === 0 && frameCount > 0) {
    initHarmonograph(cycleIdx);
  }

  // Gentle palimpsest fade only at the end of a cycle so curves condense then renew
  if (cyclePos > CYCLE_FRAMES - 26) {
    const bgCol = color(INVERT_BG ? pal.inks[2] : pal.bg);
    pg.noStroke();
    pg.fill(red(bgCol), green(bgCol), blue(bgCol), FADE_OVERLAY_ALPHA);
    pg.rect(0, 0, width, height);
  }

  const cx = width * 0.5;
  const cy = height * 0.5;

  pg.push();
  if (!INVERT_BG && !isPureBW) {
    pg.blendMode(ADD);
  }
  pg.strokeWeight(STROKE_WT);

  for (let s = 0; s < STEPS_PER_FRAME; s++) {
    simTime += DT;
    for (let k = 0; k < pendulums.length; k++) {
      const p = pendulums[k];
      const decay = Math.exp(-p.d * simTime);
      const px =
        cx +
        decay *
          (p.ax1 * Math.sin(p.fx1 * simTime + p.px1) +
            p.ax2 * Math.sin(p.fx2 * simTime + p.px2));
      const py =
        cy +
        decay *
          (p.ay1 * Math.sin(p.fy1 * simTime + p.py1) +
            p.ay2 * Math.sin(p.fy2 * simTime + p.py2));

      if (prevPts[k] !== null) {
        const inkCol = color(INVERT_BG ? pal.bg : pal.inks[k]);
        pg.stroke(
          red(inkCol),
          green(inkCol),
          blue(inkCol),
          isPureBW ? 140 : STROKE_ALPHA
        );
        pg.line(prevPts[k].x, prevPts[k].y, px, py);
      }
      prevPts[k] = { x: px, y: py };
    }
  }
  pg.pop();

  image(pg, 0, 0);

  if (SHOW_GRID) {
    stroke(INVERT_BG ? 0 : 255, 28);
    strokeWeight(1);
    line(cx, PADDING, cx, height - PADDING);
    line(PADDING, cy, width - PADDING, cy);
  }

  // Subtle brass aperture border
  noFill();
  stroke(INVERT_BG ? pal.bg : pal.inks[0]);
  strokeWeight(1);
  rect(PADDING * 0.5, PADDING * 0.5, width - PADDING, height - PADDING);

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-23-pendulum-harmonograph-watermark-" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
      }
      noLoop();
    }
  }
}
