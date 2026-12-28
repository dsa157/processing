/**
 * Sketch 1-25: Coulomb Dipole Field Lines
 * Genuary 2027 - Day 11: A pattern with a hidden secret
 * Version: 2026.12.28.14.45.00
 *
 * Visual Tradition: Vintage electrical engineering field manuals on an
 * extreme negative-space canvas with subtle drafting-paper grain.
 * Mechanism: Invisible positive and negative point charges lie along the
 * vertices of a secret geometric glyph (a stylized hourglass/diamond sigil).
 * The charges themselves are NEVER drawn. Only razor-thin equipotential
 * contour loops (computed via marching squares) and tiny directional field
 * compass ticks appear. An autonomous orbiting probe charge bends nearby
 * contours dynamically—and snaps to the pointer when dragged/hovered.
 *
 * Zero Perlin/Simplex noise, zero Voronoi, zero L-systems.
 */

// --- Top-Level Parameters (with original suggested defaults) ---
const SEED = 270125; // default: 270125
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
const FIELD_COLS = 54; // default: 54
const FIELD_ROWS = 54; // default: 54
const TICK_STEP = 3; // default: 3
const TICK_LEN = 7.5; // default: 7.5
const SOFTENING = 0.025; // default: 0.025
const CONTOUR_LEVELS = [-2.2, -1.35, -0.75, -0.32, 0.32, 0.75, 1.35, 2.2]; // default: symmetric equipotentials
const PROBE_CHARGE = 1.15; // default: 1.15
const ORBIT_SPEED = 0.022; // default: 0.022
const GRAIN_COUNT = 1600; // default: 1600
const MOBILE_VIEW_W = 480; // default: 480
const MOBILE_VIEW_H = 800; // default: 800
const VIDEO_BITRATE = 4000000; // default: 4000000

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W
const PALETTES = [
  // 0: Vintage Drafting Vellum (Adobe Kuler-inspired)
  { bg: "#F0EBDF", inkPos: "#24476B", inkNeg: "#A63D2F", tick: "#2E2A24", frame: "#5C5449" },
  // 1: Cyanotype Engineering Manual (Adobe Kuler-inspired)
  { bg: "#102133", inkPos: "#C8E0F4", inkNeg: "#E09A6A", tick: "#8BAAC7", frame: "#4A6D8C" },
  // 2: Sepia Field Journal (Adobe Kuler-inspired)
  { bg: "#ECE2CE", inkPos: "#3D4F3E", inkNeg: "#8E3B2E", tick: "#33291F", frame: "#6E5D48" },
  // 3: Architectural Slate (Adobe Kuler-inspired)
  { bg: "#E4E6E8", inkPos: "#1E3A5F", inkNeg: "#B54848", tick: "#2B3038", frame: "#636B75" },
  // 4: Ochre Oscilloscope (Adobe Kuler-inspired)
  { bg: "#181B18", inkPos: "#D9B95B", inkNeg: "#7CA88A", tick: "#A39B7E", frame: "#4F5447" },
  // 5: Grayscale Study
  { bg: "#EAEAEA", inkPos: "#1F1F1F", inkNeg: "#5C5C5C", tick: "#333333", frame: "#7A7A7A" },
  // 6: Pure Black & White
  { bg: "#FFFFFF", inkPos: "#000000", inkNeg: "#000000", tick: "#000000", frame: "#000000" }
];

// Invisible point charges encoding a hidden symmetric hourglass/diamond rune
const BASE_CHARGES = [
  { x: 0.36, y: 0.30, q: 1.0 },
  { x: 0.64, y: 0.30, q: 1.0 },
  { x: 0.50, y: 0.44, q: -1.35 },
  { x: 0.50, y: 0.56, q: 1.35 },
  { x: 0.36, y: 0.70, q: -1.0 },
  { x: 0.64, y: 0.70, q: -1.0 }
];

let potGrid = null;
let grainPts = [];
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

function initGrain() {
  const rng = makeRng(SEED);
  grainPts = [];
  for (let i = 0; i < GRAIN_COUNT; i++) {
    grainPts.push({ x: rng(), y: rng(), a: 10 + rng() * 14 });
  }
}

function computePotential(probeX, probeY) {
  if (!potGrid) potGrid = new Float32Array((FIELD_COLS + 1) * (FIELD_ROWS + 1));

  for (let r = 0; r <= FIELD_ROWS; r++) {
    const ny = r / FIELD_ROWS;
    for (let c = 0; c <= FIELD_COLS; c++) {
      const nx = c / FIELD_COLS;
      let v = 0;
      for (let k = 0; k < BASE_CHARGES.length; k++) {
        const ch = BASE_CHARGES[k];
        const dx = nx - ch.x;
        const dy = ny - ch.y;
        const d = Math.sqrt(dx * dx + dy * dy + SOFTENING * SOFTENING);
        v += ch.q / (d * 6.5);
      }
      // Autonomous/interactive probe charge bends nearby equipotentials
      const pdx = nx - probeX;
      const pdy = ny - probeY;
      const pd = Math.sqrt(pdx * pdx + pdy * pdy + SOFTENING * SOFTENING);
      v += (PROBE_CHARGE * Math.sin(frameCount * 0.015)) / (pd * 8.0);
      potGrid[r * (FIELD_COLS + 1) + c] = v;
    }
  }
}

function interpEdge(v1, v2, iso) {
  const denom = v2 - v1;
  if (Math.abs(denom) < 0.00001) return 0.5;
  return constrain((iso - v1) / denom, 0, 1);
}

function drawContours(ox, oy, pw, ph, pal) {
  const cw = pw / FIELD_COLS;
  const ch = ph / FIELD_ROWS;
  const isPureBW = PALETTE_INDEX === 6;

  noFill();
  for (let l = 0; l < CONTOUR_LEVELS.length; l++) {
    const iso = CONTOUR_LEVELS[l];
    const hex = iso >= 0 ? pal.inkPos : pal.inkNeg;
    const col = color(INVERT_BG && isPureBW ? "#FFFFFF" : hex);
    stroke(red(col), green(col), blue(col), isPureBW ? 255 : 195);
    strokeWeight(Math.abs(iso) < 0.8 ? 1.15 : 0.78);

    beginShape(LINES);
    for (let r = 0; r < FIELD_ROWS; r++) {
      for (let c = 0; c < FIELD_COLS; c++) {
        const v0 = potGrid[r * (FIELD_COLS + 1) + c];
        const v1 = potGrid[r * (FIELD_COLS + 1) + c + 1];
        const v2 = potGrid[(r + 1) * (FIELD_COLS + 1) + c + 1];
        const v3 = potGrid[(r + 1) * (FIELD_COLS + 1) + c];

        let state = 0;
        if (v0 >= iso) state |= 8;
        if (v1 >= iso) state |= 4;
        if (v2 >= iso) state |= 2;
        if (v3 >= iso) state |= 1;
        if (state === 0 || state === 15) continue;

        const x0 = ox + c * cw;
        const y0 = oy + r * ch;

        const top = { x: x0 + interpEdge(v0, v1, iso) * cw, y: y0 };
        const right = { x: x0 + cw, y: y0 + interpEdge(v1, v2, iso) * ch };
        const bot = { x: x0 + interpEdge(v3, v2, iso) * cw, y: y0 + ch };
        const left = { x: x0, y: y0 + interpEdge(v0, v3, iso) * ch };

        if (state === 1 || state === 14) { vertex(left.x, left.y); vertex(bot.x, bot.y); }
        else if (state === 2 || state === 13) { vertex(bot.x, bot.y); vertex(right.x, right.y); }
        else if (state === 3 || state === 12) { vertex(left.x, left.y); vertex(right.x, right.y); }
        else if (state === 4 || state === 11) { vertex(top.x, top.y); vertex(right.x, right.y); }
        else if (state === 5) {
          vertex(left.x, left.y); vertex(top.x, top.y);
          vertex(bot.x, bot.y); vertex(right.x, right.y);
        }
        else if (state === 6 || state === 9) { vertex(top.x, top.y); vertex(bot.x, bot.y); }
        else if (state === 7 || state === 8) { vertex(left.x, left.y); vertex(top.x, top.y); }
        else if (state === 10) {
          vertex(left.x, left.y); vertex(bot.x, bot.y);
          vertex(top.x, top.y); vertex(right.x, right.y);
        }
      }
    }
    endShape();
  }
}

function drawCompassTicks(ox, oy, pw, ph, pal) {
  const cw = pw / FIELD_COLS;
  const ch = ph / FIELD_ROWS;
  const tCol = color(pal.tick);
  stroke(red(tCol), green(tCol), blue(tCol), PALETTE_INDEX === 6 ? 255 : 150);
  strokeWeight(0.8);

  beginShape(LINES);
  for (let r = TICK_STEP; r < FIELD_ROWS; r += TICK_STEP) {
    for (let c = TICK_STEP; c < FIELD_COLS; c += TICK_STEP) {
      const vL = potGrid[r * (FIELD_COLS + 1) + (c - 1)];
      const vR = potGrid[r * (FIELD_COLS + 1) + (c + 1)];
      const vU = potGrid[(r - 1) * (FIELD_COLS + 1) + c];
      const vD = potGrid[(r + 1) * (FIELD_COLS + 1) + c];
      const gx = -(vR - vL);
      const gy = -(vD - vU);
      const mag = Math.hypot(gx, gy);
      if (mag < 0.04) continue;

      const nx = gx / mag;
      const ny = gy / mag;
      const cx = ox + c * cw;
      const cy = oy + r * ch;
      const len = Math.min(TICK_LEN, 2.5 + mag * 3.8);
      vertex(cx - nx * len * 0.5, cy - ny * len * 0.5);
      vertex(cx + nx * len * 0.5, cy + ny * len * 0.5);
    }
  }
  endShape();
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
      link.download = "sketch1-25-coulomb-dipole-field-lines.webm";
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

  initGrain();
  initVideoRecorder();

  window.addEventListener("mobileviewchange", () => {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
  });
}

function windowResized() {
  const nextSz = getTargetSize();
  resizeCanvas(nextSz.w, nextSz.h);
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  const bgHex = INVERT_BG ? pal.tick : pal.bg;
  background(bgHex);

  const pw = width - PADDING * 2;
  const ph = height - PADDING * 2;
  const ox = PADDING;
  const oy = PADDING;

  // Drafting paper micro-grain
  if (PALETTE_INDEX !== 6) {
    const gCol = color(pal.frame);
    noStroke();
    for (let i = 0; i < grainPts.length; i++) {
      const pt = grainPts[i];
      fill(red(gCol), green(gCol), blue(gCol), pt.a);
      rect(pt.x * width, pt.y * height, 1.2, 1.2);
    }
  }

  // Probe position: snaps to pointer when dragged/hovered, otherwise orbits autonomously
  const pointerIn = mouseX >= ox && mouseX <= ox + pw && mouseY >= oy && mouseY <= oy + ph;
  const probeX = pointerIn && mouseIsPressed
    ? (mouseX - ox) / pw
    : 0.5 + Math.cos(frameCount * ORBIT_SPEED) * 0.28;
  const probeY = pointerIn && mouseIsPressed
    ? (mouseY - oy) / ph
    : 0.5 + Math.sin(frameCount * ORBIT_SPEED * 1.3) * 0.28;

  computePotential(probeX, probeY);
  drawContours(ox, oy, pw, ph, pal);
  drawCompassTicks(ox, oy, pw, ph, pal);

  // Subtle registration crosshairs (extreme negative-space manual look)
  noFill();
  stroke(pal.frame);
  strokeWeight(1);
  rect(ox, oy, pw, ph);

  if (SHOW_GRID) {
    stroke(pal.frame);
    strokeWeight(0.4);
    for (let i = 1; i < 4; i++) {
      line(ox + (pw * i) / 4, oy, ox + (pw * i) / 4, oy + ph);
      line(ox, oy + (ph * i) / 4, ox + pw, oy + (ph * i) / 4);
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-25-coulomb-dipole-field-lines-" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
      }
      noLoop();
    }
  }
}
