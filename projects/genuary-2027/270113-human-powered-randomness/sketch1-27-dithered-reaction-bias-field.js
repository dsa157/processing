/*
 * Dithered Reaction-Bias Field (Idea 1-27)
 * Prompt: "Genuary 2027 Day 13: Human Powered Randomness — triptych fluid field quantized by typing variance."
 *
 * Three-panel triptych echoing early Macintosh 1-bit dithering:
 *   - Left Panel: raw incoming human entropy vectors (mouse swipes & keystroke impulses)
 *   - Middle Panel: lightweight ink-advection fluid field perturbed by pointer swipes
 *   - Right Panel: STRICTLY 1-BIT BLACK AND WHITE Bayer dither output shuffled by typing variance
 *
 * Strict constraint: The right output panel uses ONLY pure #000000 and #FFFFFF pixels
 * with ZERO gray values and ZERO alpha.
 *
 * Controls:
 *   - Move/drag mouse anywhere: inject velocity & ink entropy into the fluid field
 *   - Click canvas: fire a turbulent swirl burst
 *   - Press any key: shuffle the Bayer dither threshold matrix from typing-interval variance
 *   - Press 'P': cycle palette (affects left & middle panels; right panel stays strictly 1-bit B&W)
 *   - Press 'G': toggle triptych guide grid / tick marks (SHOW_GRID)
 *   - Press 'I': invert right-panel 1-bit B&W polarity
 *   - Press 'R': reset seeded fluid & Bayer matrix
 *
 * Version: 2026.12.30.12.17.55
 */

// --- Global Configuration & Parameters ---
let SEED = 27011327;            // default: 27011327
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

let GRID_SIZE = 56;             // default: 56
let DIFFUSION_RATE = 0.085;     // default: 0.085
let DYE_DECAY = 0.992;          // default: 0.992
let VEL_DECAY = 0.965;          // default: 0.965
let VECTOR_TRAIL_MAX = 48;      // default: 48
let PANEL_GAP = 14;             // default: 14
let STACKED_PANEL_GAP = 30;     // default: 30 (extra clearance for readable captions in vertical layout)
let HEADER_HEIGHT = 28;         // default: 28
let SWIRL_FORCE = 2.4;          // default: 2.4

// 7 palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure Black & White
const PALETTES = [
  // 0: Classic Mac Platinum (platinum bezel, charcoal, slate ink, teal accent, white)
  ["#D8D7D2", "#1A1A1A", "#4D5560", "#2A7B88", "#FFFFFF"],
  // 1: Blueprint Triptych (ivory frame, prussian, cobalt, amber impulse, white)
  ["#EDEBE4", "#10253A", "#2B5B84", "#D98A2B", "#FFFFFF"],
  // 2: Phosphor Terminal (matte dark, graphite, sage, mint, crisp white)
  ["#1A1D1B", "#ECEEE9", "#5C7A67", "#7FC49A", "#FFFFFF"],
  // 3: Studio Graphite (warm gray, carbon, plum-gray, coral accent, white)
  ["#E6E2DC", "#1E1A1D", "#63535B", "#D95D4E", "#FFFFFF"],
  // 4: Ochre Draft (parchment, sepia ink, umber, ochre, white)
  ["#ECE6D6", "#261E16", "#6B5842", "#C98D32", "#FFFFFF"],
  // 5: Grayscale
  ["#DCDCDC", "#141414", "#5C5C5C", "#999999", "#FFFFFF"],
  // 6: Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000", "#FFFFFF"]
];

// Canonical 4x4 Bayer threshold matrix (0..15)
const BASE_BAYER = [
   0,  8,  2, 10,
  12,  4, 14,  6,
   3, 11,  1,  9,
  15,  7, 13,  5
];

// --- Runtime State ---
let isMobileView = false;
let dye;
let dyeNext;
let vx;
let vy;
let bayerMatrix = [];
let vectors = [];
let keyDeltas = [];
let lastKeyMs = 0;
let prevMouseX = 0;
let prevMouseY = 0;
let panels = [];
let ditherGraphics;
let fluidGraphics;

function getTargetSize() {
  if (isMobileView) {
    return { w: 450, h: 800 };
  }
  return {
    w: Math.min(windowWidth, MAX_WIDTH),
    h: Math.min(windowHeight, MAX_HEIGHT)
  };
}

function getPalette() {
  return PALETTES[PALETTE_INDEX % PALETTES.length];
}

function computePanelRects() {
  panels = [];
  const innerX = PADDING;
  const innerY = PADDING + HEADER_HEIGHT;
  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2 - HEADER_HEIGHT;

  if (isMobileView || width < 560) {
    // Stack 3 crisp panels vertically on narrow / mobile portrait view with room for captions
    const gap = STACKED_PANEL_GAP;
    const ph = Math.floor((innerH - gap * 2) / 3);
    for (let i = 0; i < 3; i++) {
      panels.push({ x: innerX, y: innerY + i * (ph + gap), w: innerW, h: ph });
    }
  } else {
    // Side-by-side classic horizontal triptych
    const pw = Math.floor((innerW - PANEL_GAP * 2) / 3);
    for (let i = 0; i < 3; i++) {
      panels.push({ x: innerX + i * (pw + PANEL_GAP), y: innerY, w: pw, h: innerH });
    }
  }
}

function applyCanvasSize() {
  const sz = getTargetSize();
  if (width !== sz.w || height !== sz.h) {
    resizeCanvas(sz.w, sz.h);
  }
  computePanelRects();
}

function idx(x, y) {
  const cx = constrain(x, 0, GRID_SIZE - 1);
  const cy = constrain(y, 0, GRID_SIZE - 1);
  return cy * GRID_SIZE + cx;
}

function shuffleBayerByVariance(seedInt) {
  bayerMatrix = BASE_BAYER.slice();
  let s = (seedInt ^ SEED) >>> 0;
  for (let i = bayerMatrix.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = bayerMatrix[i];
    bayerMatrix[i] = bayerMatrix[j];
    bayerMatrix[j] = tmp;
  }
}

function seedInitialField() {
  randomSeed(SEED);
  noiseSeed(SEED);
  const count = GRID_SIZE * GRID_SIZE;
  dye = new Float32Array(count);
  dyeNext = new Float32Array(count);
  vx = new Float32Array(count);
  vy = new Float32Array(count);
  bayerMatrix = BASE_BAYER.slice();
  vectors = [];
  keyDeltas = [];
  lastKeyMs = millis();

  // Seed rich swirling ink plumes & velocity vectors immediately on load
  const cx = GRID_SIZE * 0.5;
  const cy = GRID_SIZE * 0.5;
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const k = idx(x, y);
      const dx = (x - cx) / GRID_SIZE;
      const dy = (y - cy) / GRID_SIZE;
      const r = sqrt(dx * dx + dy * dy);
      const ang = atan2(dy, dx);
      const swirl = noise(x * 0.11, y * 0.11) * 0.9 + exp(-r * r * 14.0) * 0.7;
      dye[k] = constrain(swirl * 0.78 + 0.18 * sin(ang * 3.0 + r * 18.0), 0, 1);
      vx[k] = -sin(ang) * exp(-r * 3.2) * 1.6 + (noise(x * 0.09 + 2, y * 0.09) - 0.5) * 1.4;
      vy[k] =  cos(ang) * exp(-r * 3.2) * 1.6 + (noise(x * 0.09, y * 0.09 + 5) - 0.5) * 1.4;
    }
  }

  for (let i = 0; i < 24; i++) {
    const a = map(i, 0, 24, 0, TWO_PI);
    vectors.push({
      nx: 0.5 + cos(a) * random(0.10, 0.36),
      ny: 0.5 + sin(a) * random(0.10, 0.36),
      dx: -sin(a) * random(0.05, 0.16),
      dy:  cos(a) * random(0.05, 0.16),
      age: i
    });
  }
}

function injectImpulse(nx, ny, fx, fy, strength) {
  const gx = Math.floor(constrain(nx, 0.05, 0.95) * (GRID_SIZE - 1));
  const gy = Math.floor(constrain(ny, 0.05, 0.95) * (GRID_SIZE - 1));
  const rad = 4;
  for (let oy = -rad; oy <= rad; oy++) {
    for (let ox = -rad; ox <= rad; ox++) {
      const d2 = ox * ox + oy * oy;
      if (d2 > rad * rad) continue;
      const w = exp(-d2 / (rad * 1.8));
      const k = idx(gx + ox, gy + oy);
      vx[k] += fx * w;
      vy[k] += fy * w;
      dye[k] = constrain(dye[k] + strength * w, 0, 1);
    }
  }
  vectors.push({
    nx: constrain(nx, 0.06, 0.94),
    ny: constrain(ny, 0.06, 0.94),
    dx: constrain(fx * 0.04, -0.22, 0.22),
    dy: constrain(fy * 0.04, -0.22, 0.22),
    age: 0
  });
  if (vectors.length > VECTOR_TRAIL_MAX) vectors.shift();
}

function stepFluid() {
  // Semi-Lagrangian advection + light diffusion on GRID_SIZE x GRID_SIZE
  for (let y = 1; y < GRID_SIZE - 1; y++) {
    for (let x = 1; x < GRID_SIZE - 1; x++) {
      const k = idx(x, y);
      const sx = constrain(x - vx[k] * 0.85, 0.5, GRID_SIZE - 1.5);
      const sy = constrain(y - vy[k] * 0.85, 0.5, GRID_SIZE - 1.5);
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const fx = sx - x0;
      const fy = sy - y0;

      const d00 = dye[idx(x0, y0)];
      const d10 = dye[idx(x0 + 1, y0)];
      const d01 = dye[idx(x0, y0 + 1)];
      const d11 = dye[idx(x0 + 1, y0 + 1)];
      const adv = lerp(lerp(d00, d10, fx), lerp(d01, d11, fx), fy);

      const lap = (
        dye[idx(x - 1, y)] +
        dye[idx(x + 1, y)] +
        dye[idx(x, y - 1)] +
        dye[idx(x, y + 1)]
      ) * 0.25;

      // Smooth slow breathing current without high-frequency threshold flicker
      dyeNext[k] = constrain(lerp(adv, lap, DIFFUSION_RATE) * DYE_DECAY + 0.0012, 0, 1);
      vx[k] = vx[k] * VEL_DECAY + (noise(x * 0.1 + frameCount * 0.004, y * 0.1) - 0.5) * 0.02;
      vy[k] = vy[k] * VEL_DECAY + (noise(x * 0.1, y * 0.1 + frameCount * 0.004) - 0.5) * 0.02;
    }
  }

  // Copy interior values to border cells so swapping buffers never causes edge flickering
  for (let i = 0; i < GRID_SIZE; i++) {
    dyeNext[idx(i, 0)] = dyeNext[idx(i, 1)];
    dyeNext[idx(i, GRID_SIZE - 1)] = dyeNext[idx(i, GRID_SIZE - 2)];
    dyeNext[idx(0, i)] = dyeNext[idx(1, i)];
    dyeNext[idx(GRID_SIZE - 1, i)] = dyeNext[idx(GRID_SIZE - 2, i)];
  }

  const tmp = dye;
  dye = dyeNext;
  dyeNext = tmp;
}

function setup() {
  isMobileView = localStorage.getItem("cc_mobile_view") === "true";
  const sz = getTargetSize();
  createCanvas(sz.w, sz.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  window.addEventListener("mobileviewchange", () => {
    isMobileView = localStorage.getItem("cc_mobile_view") === "true";
    applyCanvasSize();
  });

  fluidGraphics = createGraphics(GRID_SIZE, GRID_SIZE);
  fluidGraphics.pixelDensity(1);
  ditherGraphics = createGraphics(GRID_SIZE, GRID_SIZE);
  ditherGraphics.pixelDensity(1);

  prevMouseX = width * 0.5;
  prevMouseY = height * 0.5;
  computePanelRects();
  seedInitialField();
}

function windowResized() {
  applyCanvasSize();
}

function mapPointerToPanelNorm(px, py) {
  for (let i = 0; i < panels.length; i++) {
    const p = panels[i];
    if (px >= p.x && px <= p.x + p.w && py >= p.y && py <= p.y + p.h) {
      return {
        nx: constrain((px - p.x) / p.w, 0.04, 0.96),
        ny: constrain((py - p.y) / p.h, 0.04, 0.96)
      };
    }
  }
  return {
    nx: constrain(px / width, 0.04, 0.96),
    ny: constrain(py / height, 0.04, 0.96)
  };
}

function draw() {
  // Inject live pointer motion into fluid & vector log using local panel coordinates
  const mdx = mouseX - prevMouseX;
  const mdy = mouseY - prevMouseY;
  prevMouseX = mouseX;
  prevMouseY = mouseY;
  if ((abs(mdx) > 1.2 || abs(mdy) > 1.2) && mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    const mapped = mapPointerToPanelNorm(mouseX, mouseY);
    injectImpulse(mapped.nx, mapped.ny, constrain(mdx * 0.12, -3.5, 3.5), constrain(mdy * 0.12, -3.5, 3.5), 0.24);
  }

  stepFluid();

  const pal = getPalette();
  const bgHex = pal[0];
  const inkHex = pal[1];
  const midHex = pal[2];
  const accentHex = pal[3];
  const whiteHex = pal[4];

  background(bgHex);

  // Clear, high-contrast panel captions aligned right above each panel
  textFont("monospace");
  textStyle(BOLD);
  textSize(12);
  textAlign(LEFT, BOTTOM);
  fill(inkHex);
  noStroke();
  const labels = ["01 ENTROPY VECTORS", "02 ADVECTION FIELD", "03 1-BIT BAYER OUTPUT"];
  for (let i = 0; i < 3; i++) {
    const p = panels[i];
    text(labels[i], p.x, p.y - 6);
  }
  textStyle(NORMAL);

  // --- PANEL 0: Raw incoming human entropy vectors ---
  const p0 = panels[0];
  fill(whiteHex);
  stroke(inkHex);
  strokeWeight(2);
  rect(p0.x, p0.y, p0.w, p0.h);

  if (SHOW_GRID) {
    const gc = color(midHex);
    stroke(red(gc), green(gc), blue(gc), 55);
    strokeWeight(1);
    for (let k = 1; k < 4; k++) {
      line(p0.x + (p0.w * k) / 4, p0.y, p0.x + (p0.w * k) / 4, p0.y + p0.h);
      line(p0.x, p0.y + (p0.h * k) / 4, p0.x + p0.w, p0.y + (p0.h * k) / 4);
    }
  }

  for (let i = 0; i < vectors.length; i++) {
    const v = vectors[i];
    v.age++;
    const x1 = p0.x + v.nx * p0.w;
    const y1 = p0.y + v.ny * p0.h;
    const x2 = constrain(x1 + v.dx * p0.w, p0.x + 4, p0.x + p0.w - 4);
    const y2 = constrain(y1 + v.dy * p0.h, p0.y + 4, p0.y + p0.h - 4);
    stroke(i === vectors.length - 1 ? accentHex : inkHex);
    strokeWeight(i === vectors.length - 1 ? 2.2 : 1.2);
    line(x1, y1, x2, y2);
    fill(i === vectors.length - 1 ? accentHex : inkHex);
    noStroke();
    circle(x1, y1, 3.6);
  }

  // --- PANEL 1: Lightweight ink-advection fluid field ---
  const p1 = panels[1];
  const lowC = color(whiteHex);
  const midC = color(midHex);
  const highC = color(inkHex);
  fluidGraphics.loadPixels();
  const fp = fluidGraphics.pixels;
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const val = dye[idx(x, y)];
      const col = val < 0.5 ? lerpColor(lowC, midC, val * 2.0) : lerpColor(midC, highC, (val - 0.5) * 2.0);
      const pi = (y * GRID_SIZE + x) * 4;
      fp[pi] = red(col);
      fp[pi + 1] = green(col);
      fp[pi + 2] = blue(col);
      fp[pi + 3] = 255;
    }
  }
  fluidGraphics.updatePixels();
  image(fluidGraphics, p1.x, p1.y, p1.w, p1.h);
  noFill();
  stroke(inkHex);
  strokeWeight(2);
  rect(p1.x, p1.y, p1.w, p1.h);

  // --- PANEL 2: STRICTLY 1-BIT BLACK & WHITE BAYER DITHER OUTPUT (ZERO gray, ZERO alpha!) ---
  const p2 = panels[2];
  ditherGraphics.loadPixels();
  const dp = ditherGraphics.pixels;
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const val = dye[idx(x, y)];
      const threshold = (bayerMatrix[(y & 3) * 4 + (x & 3)] + 0.5) / 16.0;
      let bit = val > threshold ? 0 : 255;
      if (INVERT_BG) bit = 255 - bit;
      const pi = (y * GRID_SIZE + x) * 4;
      dp[pi] = bit;
      dp[pi + 1] = bit;
      dp[pi + 2] = bit;
      dp[pi + 3] = 255;
    }
  }
  ditherGraphics.updatePixels();

  // Disable smoothing for crisp razor-sharp early-Macintosh 1-bit pixel blocks
  const ctx = drawingContext;
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  image(ditherGraphics, p2.x, p2.y, p2.w, p2.h);
  ctx.imageSmoothingEnabled = prevSmooth;

  noFill();
  stroke("#000000");
  strokeWeight(2);
  rect(p2.x, p2.y, p2.w, p2.h);

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-27-dithered-reaction-bias-field-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

function mousePressed(event) {
  if (!event || !event.target || event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  if (mouseButton === RIGHT) {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    return;
  }
  const mapped = mapPointerToPanelNorm(mouseX, mouseY);
  // Fire rotational swirl burst into fluid
  const ang = (frameCount * 0.37) % TWO_PI;
  injectImpulse(mapped.nx, mapped.ny, cos(ang) * SWIRL_FORCE, sin(ang) * SWIRL_FORCE, 0.85);
}

function keyPressed() {
  const now = millis();
  const dt = max(1, now - lastKeyMs);
  lastKeyMs = now;
  keyDeltas.push(dt);
  if (keyDeltas.length > 12) keyDeltas.shift();

  // Compute typing-interval variance to shuffle the Bayer dither matrix
  let mean = 0;
  for (let i = 0; i < keyDeltas.length; i++) mean += keyDeltas[i];
  mean /= max(1, keyDeltas.length);
  let variance = 0;
  for (let i = 0; i < keyDeltas.length; i++) {
    const d = keyDeltas[i] - mean;
    variance += d * d;
  }
  variance = Math.floor(variance / max(1, keyDeltas.length));
  shuffleBayerByVariance(variance ^ Math.floor(dt) ^ keyCode);

  if (key === "p" || key === "P") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "g" || key === "G") {
    SHOW_GRID = !SHOW_GRID;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    seedInitialField();
  }
}
