/*
 * Spectral Mouse-Shake Diffractor
 * Genuary 2027 — Day 13: Human Powered Randomness (Idea 1-21)
 *
 * Concept:
 * Continuously computes a 64-point Discrete Fourier Transform (DFT) over the
 * most recent 64 pointer delta samples and feeds the live dominant frequencies
 * directly into a 2D optical diffraction grating. Zoomed into a macro field of
 * shimmering interference fringes inspired by vintage scientific oscillography,
 * layered spectral channel separation reacts instantly to hand tremor and shake.
 *
 * Controls:
 * - Move / shake mouse : Drive live 64-sample DFT diffraction modes
 * - Click canvas       : Cycle color palette
 * - Key 'r' / 'R'      : Re-seed harmonic hand-tremor buffer
 * - Key 'g' / 'G'      : Toggle oscillograph reticle & FFT spectrum overlay
 * - Key 'i' / 'I'      : Invert background value
 * - Key ']' / '+' / Up : Tighten diffraction pattern
 * - Key '[' / '-' / Dn : Loosen diffraction pattern
 *
 * Version: 2026.12.30.12.59.16
 */

// === CONFIGURATION & PARAMETERS ===
let SEED = 132104;              // default: 132104
let MAX_WIDTH = 800;            // default: 800
let MAX_HEIGHT = 800;           // default: 800
let PADDING = 40;               // default: 40
let INVERT_BG = false;          // default: false
let MAX_FRAMES = 900;           // default: 900
let SAVE_FRAMES = false;        // default: false
let ANIMATION_SPEED = 30;       // default: 30
let RECORD_VIDEO = false;       // default: false
let PALETTE_INDEX = 0;          // default: 0
let SHOW_GRID = true;           // default: true

let DFT_WINDOW = 64;            // default: 64
let FIELD_RES = 180;            // default: 180 (internal buffer scaled smoothly)
let DOMINANT_MODES = 4;         // default: 4
let SPECTRAL_SPREAD = 0.28;     // default: 0.28
let PATTERN_SCALE = 3.1;        // default: 3.1 (higher = tighter fringes, lower = looser)
let PATTERN_SCALE_MIN = 0.8;    // default: 0.8
let PATTERN_SCALE_MAX = 10.0;   // default: 10.0
let PATTERN_SCALE_STEP = 0.35;  // default: 0.35
let DRIFT_SPEED = 0.032;        // default: 0.032
let SHAKE_GAIN = 0.85;          // default: 0.85
let DECAY_FACTOR = 0.992;       // default: 0.992

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure Black & White
const PALETTES = [
  // 0: Oscillograph Cyan-Amber
  { name: "Oscillograph", bg: [8, 14, 18], chA: [48, 224, 212], chB: [242, 178, 66], chC: [214, 82, 108] },
  // 1: Prism Ultraviolet
  { name: "Prism UV", bg: [12, 10, 24], chA: [118, 92, 245], chB: [74, 212, 240], chC: [245, 118, 168] },
  // 2: Vintage Phosphor
  { name: "Vintage Phosphor", bg: [10, 16, 12], chA: [90, 240, 130], chB: [195, 245, 135], chC: [42, 165, 118] },
  // 3: Solar Interferometer
  { name: "Solar Interferometer", bg: [24, 12, 10], chA: [250, 198, 72], chB: [232, 96, 52], chC: [168, 48, 78] },
  // 4: Paper Diffraction
  { name: "Paper Diffraction", bg: [242, 238, 228], chA: [32, 74, 112], chB: [186, 72, 48], chC: [204, 148, 42] },
  // 5: Grayscale
  { name: "Grayscale", bg: [18, 18, 18], chA: [220, 220, 220], chB: [150, 150, 150], chC: [90, 90, 90] },
  // 6: Pure Black & White
  { name: "Pure Black & White", bg: [0, 0, 0], chA: [255, 255, 255], chB: [255, 255, 255], chC: [255, 255, 255] }
];

// === STATE ===
let dxBuf = [];
let dyBuf = [];
let writeIdx = 0;
let specX = [];
let specY = [];
let topModes = [];
let fieldImg = null;
let lastMouseX = null;
let lastMouseY = null;
let phaseTime = 0;

function getTargetSize() {
  const isMobile = (typeof localStorage !== "undefined") && localStorage.getItem("cc_mobile_view") === "true";
  if (isMobile) {
    return { w: 450, h: 800 };
  }
  return {
    w: Math.max(200, Math.min(windowWidth, MAX_WIDTH)),
    h: Math.max(200, Math.min(windowHeight, MAX_HEIGHT))
  };
}

function getActivePalette() {
  const p = PALETTES[((PALETTE_INDEX % PALETTES.length) + PALETTES.length) % PALETTES.length];
  if (!INVERT_BG) return p;
  return {
    name: p.name,
    bg: [255 - p.bg[0], 255 - p.bg[1], 255 - p.bg[2]],
    chA: [255 - p.chA[0], 255 - p.chA[1], 255 - p.chA[2]],
    chB: [255 - p.chB[0], 255 - p.chB[1], 255 - p.chB[2]],
    chC: [255 - p.chC[0], 255 - p.chC[1], 255 - p.chC[2]]
  };
}

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  frameRate(ANIMATION_SPEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  const sz = getTargetSize();
  createCanvas(sz.w, sz.h);
  pixelDensity(1);

  fieldImg = createImage(FIELD_RES, FIELD_RES);
  window.addEventListener("mobileviewchange", handleViewportResize);

  seedTremorBuffer();
  computeDFT();
}

function handleViewportResize() {
  const sz = getTargetSize();
  if (sz.w !== width || sz.h !== height) {
    resizeCanvas(sz.w, sz.h);
  }
}

function windowResized() {
  handleViewportResize();
}

function seedTremorBuffer() {
  dxBuf = new Array(DFT_WINDOW).fill(0);
  dyBuf = new Array(DFT_WINDOW).fill(0);
  const f1 = random(3, 6);
  const f2 = random(9, 15);
  const f3 = random(19, 27);
  for (let n = 0; n < DFT_WINDOW; n++) {
    const t = (TWO_PI * n) / DFT_WINDOW;
    dxBuf[n] = Math.sin(t * f1) * 5.2 + Math.cos(t * f2) * 3.1 + Math.sin(t * f3) * 1.4;
    dyBuf[n] = Math.cos(t * f1 * 1.05) * 4.8 + Math.sin(t * f2 * 0.92) * 2.9 + Math.cos(t * (f3 - 2)) * 1.8;
  }
  writeIdx = 0;
}

function recordPointerSample() {
  const inside = mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  if (!inside) {
    lastMouseX = null;
    lastMouseY = null;
    return;
  }
  if (lastMouseX === null || lastMouseY === null) {
    lastMouseX = mouseX;
    lastMouseY = mouseY;
    return;
  }
  const mdx = (mouseX - lastMouseX) * SHAKE_GAIN;
  const mdy = (mouseY - lastMouseY) * SHAKE_GAIN;
  lastMouseX = mouseX;
  lastMouseY = mouseY;

  if (Math.hypot(mdx, mdy) > 0.25) {
    dxBuf[writeIdx] = constrain(mdx, -48, 48);
    dyBuf[writeIdx] = constrain(mdy, -48, 48);
    writeIdx = (writeIdx + 1) % DFT_WINDOW;
  } else {
    // Gentle energy decay when hand hovers still
    for (let i = 0; i < DFT_WINDOW; i++) {
      dxBuf[i] *= DECAY_FACTOR;
      dyBuf[i] *= DECAY_FACTOR;
    }
  }
}

function computeDFT() {
  const N = DFT_WINDOW;
  const halfN = N >> 1;
  specX = new Array(halfN).fill(0);
  specY = new Array(halfN).fill(0);
  const modes = [];

  for (let k = 1; k < halfN; k++) {
    let reX = 0;
    let imX = 0;
    let reY = 0;
    let imY = 0;
    for (let n = 0; n < N; n++) {
      const idx = (writeIdx + n) % N;
      const ang = (TWO_PI * k * n) / N;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      reX += dxBuf[idx] * c;
      imX -= dxBuf[idx] * s;
      reY += dyBuf[idx] * c;
      imY -= dyBuf[idx] * s;
    }
    const magX = Math.hypot(reX, imX) / N;
    const magY = Math.hypot(reY, imY) / N;
    specX[k] = magX;
    specY[k] = magY;
    const combined = magX + magY;
    modes.push({
      k,
      mag: combined,
      kx: (reX >= 0 ? 1 : -1) * (1 + k * 0.42),
      ky: (reY >= 0 ? 1 : -1) * (1 + k * 0.38),
      phase: Math.atan2(imX + imY, reX + reY)
    });
  }

  modes.sort((a, b) => b.mag - a.mag);
  topModes = modes.slice(0, DOMINANT_MODES);

  // Ensure non-zero baseline shimmer even if completely decayed
  const totalEnergy = topModes.reduce((acc, m) => acc + m.mag, 0);
  if (totalEnergy < 0.35) {
    topModes = [
      { k: 3, mag: 0.42, kx: 2.3, ky: -1.8, phase: 0.4 },
      { k: 7, mag: 0.28, kx: -3.9, ky: 2.7, phase: 1.6 },
      { k: 11, mag: 0.19, kx: 5.1, ky: 3.4, phase: 2.8 },
      { k: 15, mag: 0.14, kx: -6.2, ky: -4.1, phase: 0.9 }
    ];
  }
}

function renderDiffractionField(pal) {
  fieldImg.loadPixels();
  const px = fieldImg.pixels;
  const isBW = pal.name === "Pure Black & White";
  const isLightBg = (pal.bg[0] + pal.bg[1] + pal.bg[2]) > 380;

  let weightSum = 0;
  for (let m = 0; m < topModes.length; m++) {
    weightSum += topModes[m].mag + 0.05;
  }

  for (let y = 0; y < FIELD_RES; y++) {
    const ny = (y / FIELD_RES - 0.5) * 2;
    for (let x = 0; x < FIELD_RES; x++) {
      const nx = (x / FIELD_RES - 0.5) * 2;
      const rad = Math.hypot(nx, ny);

      let wA = 0;
      let wB = 0;
      let wC = 0;

      for (let m = 0; m < topModes.length; m++) {
        const md = topModes[m];
        const w = (md.mag + 0.05) / weightSum;
        const base = (nx * md.kx + ny * md.ky + rad * (md.k * 0.22)) * PATTERN_SCALE + md.phase + phaseTime * (0.6 + m * 0.28);
        wA += Math.sin(base) * w;
        wB += Math.sin(base + SPECTRAL_SPREAD * (m + 1) * 1.15) * w;
        wC += Math.sin(base - SPECTRAL_SPREAD * (m + 1) * 1.15) * w;
      }

      // Square-intensity optical fringe envelope
      const iA = 0.5 + 0.5 * Math.sin(wA * PI * 1.45);
      const iB = 0.5 + 0.5 * Math.sin(wB * PI * 1.45);
      const iC = 0.5 + 0.5 * Math.sin(wC * PI * 1.45);

      const idx = (y * FIELD_RES + x) * 4;
      if (isBW) {
        const v = iA > 0.52 ? 255 : 0;
        px[idx] = v;
        px[idx + 1] = v;
        px[idx + 2] = v;
        px[idx + 3] = 255;
      } else if (isLightBg) {
        const dA = Math.pow(iA, 2.2);
        const dB = Math.pow(iB, 2.2);
        const dC = Math.pow(iC, 2.2);
        px[idx] = constrain(pal.bg[0] - dA * (pal.bg[0] - pal.chA[0]) * 0.55 - dB * (pal.bg[0] - pal.chB[0]) * 0.35 - dC * (pal.bg[0] - pal.chC[0]) * 0.35, 0, 255);
        px[idx + 1] = constrain(pal.bg[1] - dA * (pal.bg[1] - pal.chA[1]) * 0.55 - dB * (pal.bg[1] - pal.chB[1]) * 0.35 - dC * (pal.bg[1] - pal.chC[1]) * 0.35, 0, 255);
        px[idx + 2] = constrain(pal.bg[2] - dA * (pal.bg[2] - pal.chA[2]) * 0.55 - dB * (pal.bg[2] - pal.chB[2]) * 0.35 - dC * (pal.bg[2] - pal.chC[2]) * 0.35, 0, 255);
        px[idx + 3] = 255;
      } else {
        const pA = Math.pow(iA, 2.4);
        const pB = Math.pow(iB, 2.4);
        const pC = Math.pow(iC, 2.4);
        px[idx] = constrain(pal.bg[0] + pA * pal.chA[0] * 0.72 + pB * pal.chB[0] * 0.58 + pC * pal.chC[0] * 0.58, 0, 255);
        px[idx + 1] = constrain(pal.bg[1] + pA * pal.chA[1] * 0.72 + pB * pal.chB[1] * 0.58 + pC * pal.chC[1] * 0.58, 0, 255);
        px[idx + 2] = constrain(pal.bg[2] + pA * pal.chA[2] * 0.72 + pB * pal.chB[2] * 0.58 + pC * pal.chC[2] * 0.58, 0, 255);
        px[idx + 3] = 255;
      }
    }
  }
  fieldImg.updatePixels();
}

function drawReticleAndSpectrum(pal) {
  const isLightBg = (pal.bg[0] + pal.bg[1] + pal.bg[2]) > 380;
  const lineRgb = isLightBg ? 24 : 236;

  // Vintage oscillograph crosshairs
  stroke(lineRgb, 68);
  strokeWeight(1);
  line(width * 0.5, PADDING * 0.6, width * 0.5, height - PADDING * 0.6);
  line(PADDING * 0.6, height * 0.5, width - PADDING * 0.6, height * 0.5);

  noFill();
  stroke(lineRgb, 48);
  ellipse(width * 0.5, height * 0.5, Math.min(width, height) * 0.52);

  // Subtle DFT bin spectrum bars along bottom margin
  const bins = specX.length;
  const barAreaW = width - PADDING * 2;
  const barW = barAreaW / bins;
  const baseY = height - PADDING * 0.55;
  noStroke();
  for (let k = 1; k < bins; k++) {
    const h = Math.min(44, (specX[k] + specY[k]) * 18);
    fill(pal.chA[0], pal.chA[1], pal.chA[2], 145);
    rect(PADDING + k * barW, baseY - h, Math.max(1.5, barW - 2), h);
  }

  // Border frame ticks
  stroke(lineRgb, 110);
  strokeWeight(1.2);
  noFill();
  rect(PADDING * 0.5, PADDING * 0.5, width - PADDING, height - PADDING);
}

function draw() {
  recordPointerSample();
  computeDFT();

  phaseTime += DRIFT_SPEED;
  const pal = getActivePalette();
  renderDiffractionField(pal);

  background(pal.bg[0], pal.bg[1], pal.bg[2]);
  image(fieldImg, 0, 0, width, height);

  if (SHOW_GRID) {
    drawReticleAndSpectrum(pal);
  }

  if (SAVE_FRAMES) {
    saveCanvas(`spectral-diffractor-${nf(frameCount, 4)}`, "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mousePressed(event) {
  if (!event || !event.target || event.target.tagName !== "CANVAS") {
    return;
  }
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) {
    return;
  }
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}

function keyPressed() {
  if (key === "r" || key === "R") {
    SEED = (SEED + 7331) % 999999;
    randomSeed(SEED);
    noiseSeed(SEED);
    seedTremorBuffer();
  } else if (key === "g" || key === "G") {
    SHOW_GRID = !SHOW_GRID;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "]" || key === "+" || key === "=" || keyCode === UP_ARROW) {
    PATTERN_SCALE = Math.min(PATTERN_SCALE_MAX, PATTERN_SCALE + PATTERN_SCALE_STEP);
  } else if (key === "[" || key === "-" || key === "_" || keyCode === DOWN_ARROW) {
    PATTERN_SCALE = Math.max(PATTERN_SCALE_MIN, PATTERN_SCALE - PATTERN_SCALE_STEP);
  }
}
