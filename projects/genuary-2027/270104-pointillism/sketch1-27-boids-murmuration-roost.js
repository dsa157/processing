/**
 * Sketch 1-27: Boids Murmuration Pigmented Roost Settling
 * Genuary 2027 - Day 4: Pointillism
 * Version: 2026.12.23.11.18.00
 * Purpose: 25,000 autonomous flocking agents swooping in aerial murmuration ribbons before homing onto exact stipple roost coordinates of image.png in cyclical burst-and-settle episodes.
 * Controls: Move mouse to startle roosting dots; Click to cycle 7 palettes & trigger aerial burst; 'I' invert sky; 'G' toggle roost frame.
 *
 * Contents:
 * 1. Configuration & Color Palettes
 * 2. State & Roost Target Extraction
 * 3. Cyclical Flocking / Homing Steering Physics
 * 4. Rendering & Event Handlers
 */

// === 1. Configuration & Color Palettes ===
const SEED = 10427; // default: 10427
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const MOBILE_WIDTH = 480; // default: 480
const MOBILE_HEIGHT = 800; // default: 800
const PADDING = 0; // default: 40
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
let INVERT_BG = false; // default: false
let SHOW_GRID = false; // default: false
let PALETTE_INDEX = 0; // default: 0
let USE_IMAGE_COLORS = true; // default: true
const BG_COLOR_INDEX = 0; // default: 0
const IMAGE_FILE = "image.png"; // default: "image.png"
const ZOOM_IMAGE = 1.3; // default: 1.0 (1.0 = fit, >1.0 = zoom/crop to fill frame)

const BOID_COUNT = 25000; // default: 4800
const CYCLE_FRAMES = 300; // default: 300 (110 frames murmuration -> 190 frames roost focus)
const MAX_SPEED = 6.2; // default: 6.2
const STARTLE_RADIUS = 85; // default: 85
const BUF_RES = 180; // default: 180

const PALETTES = [
  // 0: Starling Dusk Estuary (Adobe Kuler inspired)
  ["#F3EDE2", "#1B222C", "#C85A3B", "#3E6B7E", "#D9A443"],
  // 1: Autumn Migration Sky (Adobe Kuler inspired)
  ["#141A26", "#F4EFE6", "#E76F51", "#E9C46A", "#5FA8D3"],
  // 2: Origami Crane Flock (Adobe Kuler inspired)
  ["#FAF7F0", "#22223B", "#D1495B", "#4A8FE7", "#F4A261"],
  // 3: Flamingo Salt Marsh (Adobe Kuler inspired)
  ["#11181C", "#FCEFB4", "#FF758F", "#72EFDD", "#FF9E00"],
  // 4: Ink & Reed Marsh (Adobe Kuler inspired)
  ["#F2F0E8", "#181C19", "#6B7F6E", "#B85D3B", "#9A8F7E"],
  // 5: Silver Wing Grayscale
  ["#F4F4F4", "#161616", "#4D4D4D", "#828282", "#B5B5B5"],
  // 6: Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

// === 2. State & Roost Target Extraction ===
let srcImg;
let bx, by, bvx, bvy, homeX, homeY, bSz, bCol, bRgb;
let burstOffsetFrame = 0;
let drawRect = { x: 0, y: 0, w: 0, h: 0 };

function getCanvasSize() {
  const isMobile = document.body.classList.contains("mobile-view");
  return isMobile ? [MOBILE_WIDTH, MOBILE_HEIGHT] : [min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT)];
}

function setup() {
  const [cw, ch] = getCanvasSize();
  const cnv = createCanvas(cw, ch);
  const container = document.getElementById("canvas-container");
  if (container) cnv.parent(container);
  pixelDensity(min(window.devicePixelRatio || 1, 2));
  frameRate(ANIMATION_SPEED);
  loadImage(IMAGE_FILE, (img) => {
    srcImg = img;
    initFlock();
  });
}

function initFlock() {
  randomSeed(SEED);
  noiseSeed(SEED);
  const availW = width - PADDING * 2;
  const availH = height - PADDING * 2;
  const imgW = (srcImg && srcImg.width > 0) ? srcImg.width : 800;
  const imgH = (srcImg && srcImg.height > 0) ? srcImg.height : 1000;
  const zoom = max(0.1, ZOOM_IMAGE);
  const effScale = min(availW / imgW, availH / imgH) * zoom;
  const w = min(availW, imgW * effScale);
  const h = min(availH, imgH * effScale);
  const cropW = w / effScale;
  const cropH = h / effScale;
  const cropX = (imgW - cropW) * 0.5;
  const cropY = (imgH - cropH) * 0.5;
  drawRect = { x: (width - w) * 0.5, y: (height - h) * 0.5, w, h };

  bx = new Float32Array(BOID_COUNT);
  by = new Float32Array(BOID_COUNT);
  bvx = new Float32Array(BOID_COUNT);
  bvy = new Float32Array(BOID_COUNT);
  homeX = new Float32Array(BOID_COUNT);
  homeY = new Float32Array(BOID_COUNT);
  bSz = new Float32Array(BOID_COUNT);
  bCol = new Uint8Array(BOID_COUNT);
  bRgb = new Uint8Array(BOID_COUNT * 3);

  const gw = BUF_RES;
  const gh = max(16, floor(BUF_RES * (drawRect.h / drawRect.w)));
  let pg = null;
  if (srcImg && srcImg.width > 0) {
    pg = createGraphics(gw, gh);
    pg.pixelDensity(1);
    pg.image(srcImg, 0, 0, gw, gh, cropX, cropY, cropW, cropH);
    pg.loadPixels();
  }

  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  const isLightBg = brightness(color(pal[BG_COLOR_INDEX])) > 55;

  let count = 0;
  let guard = 0;
  while (count < BOID_COUNT && guard < BOID_COUNT * 40) {
    guard++;
    const u = random();
    const v = random();
    let lum = 0.3;
    let r = 80, g = 80, b = 80;
    if (pg) {
      const ix = floor(u * gw);
      const iy = floor(v * gh);
      const idx = (iy * gw + ix) * 4;
      r = pg.pixels[idx];
      g = pg.pixels[idx + 1];
      b = pg.pixels[idx + 2];
      lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    }
    const signal = isLightBg ? (1.0 - lum) : lum;
    if (random() < pow(signal, 1.35) + 0.02) {
      homeX[count] = drawRect.x + u * drawRect.w;
      homeY[count] = drawRect.y + v * drawRect.h;
      const startAng = random(TWO_PI);
      bx[count] = width * 0.5 + cos(startAng) * random(60, width * 0.45);
      by[count] = height * 0.5 + sin(startAng) * random(60, height * 0.45);
      bvx[count] = random(-3, 3);
      bvy[count] = random(-3, 3);
      bSz[count] = lerp(1.6, 4.2, signal);
      let cIdx = 1;
      if (r - b > 36) cIdx = 2;
      else if (b - r > 18) cIdx = 3;
      else if (signal < 0.5) cIdx = 4;
      bCol[count] = cIdx;
      bRgb[count * 3] = r;
      bRgb[count * 3 + 1] = g;
      bRgb[count * 3 + 2] = b;
      count++;
    }
  }
  if (pg) pg.remove();
}

// === 3. Cyclical Flocking / Homing Steering Physics ===
function updateFlock() {
  const phaseFrame = (frameCount - burstOffsetFrame) % CYCLE_FRAMES;
  const settling = phaseFrame >= 95;
  const t = frameCount * 0.022;

  // Dual sweeping murmuration attractors during flight phase
  const attX = width * 0.5 + cos(t * 1.3) * (drawRect.w * 0.36);
  const attY = height * 0.5 + sin(t * 1.9) * (drawRect.h * 0.34);
  const mouseIn = mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height;

  for (let i = 0; i < BOID_COUNT; i++) {
    let x = bx[i];
    let y = by[i];
    let vx = bvx[i];
    let vy = bvy[i];

    if (!settling) {
      // Sweeping vortex murmuration + curl alignment with local flockmates
      const dx = attX - x;
      const dy = attY - y;
      const attDist = max(12, sqrt(dx * dx + dy * dy));
      const swirlAng = noise(x * 0.004, y * 0.004, t * 0.5) * TWO_PI * 2.0;
      vx += (dx / attDist) * 0.22 - (dy / attDist) * 0.34 + cos(swirlAng) * 0.28;
      vy += (dy / attDist) * 0.22 + (dx / attDist) * 0.34 + sin(swirlAng) * 0.28;

      const spd = sqrt(vx * vx + vy * vy);
      if (spd > MAX_SPEED) {
        vx = (vx / spd) * MAX_SPEED;
        vy = (vy / spd) * MAX_SPEED;
      }
    } else {
      // Arrival homing onto exact image.png stipple roost
      const hx = homeX[i] - x;
      const hy = homeY[i] - y;
      vx = vx * 0.76 + hx * 0.12;
      vy = vy * 0.76 + hy * 0.12;
    }

    if (mouseIn) {
      const mx = x - mouseX;
      const my = y - mouseY;
      const dSq = mx * mx + my * my;
      if (dSq < STARTLE_RADIUS * STARTLE_RADIUS && dSq > 0.5) {
        const d = sqrt(dSq);
        const f = (1.0 - d / STARTLE_RADIUS) * 3.8;
        vx += (mx / d) * f;
        vy += (my / d) * f;
      }
    }

    bx[i] = x + vx;
    by[i] = y + vy;
    bvx[i] = vx;
    bvy[i] = vy;
  }
}

// === 4. Rendering & Event Handlers ===
function draw() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  const bgHex = INVERT_BG ? pal[1] : pal[BG_COLOR_INDEX];
  background(bgHex);
  if (!bx) return;

  updateFlock();

  noStroke();
  if (USE_IMAGE_COLORS) {
    for (let i = 0; i < BOID_COUNT; i++) {
      fill(bRgb[i * 3], bRgb[i * 3 + 1], bRgb[i * 3 + 2]);
      circle(bx[i], by[i], bSz[i]);
    }
  } else {
    for (let c = 1; c <= 4; c++) {
      let hex = pal[c];
      if (INVERT_BG && c === 1) hex = pal[0];
      fill(hex);
      for (let i = 0; i < BOID_COUNT; i++) {
        if (bCol[i] === c) {
          circle(bx[i], by[i], bSz[i]);
        }
      }
    }
  }

  if (SHOW_GRID) {
    stroke(INVERT_BG ? 235 : 30, 55);
    strokeWeight(0.75);
    noFill();
    rect(drawRect.x, drawRect.y, drawRect.w, drawRect.h);
  }

  if (SAVE_FRAMES) {
    saveCanvas("frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  if (USE_IMAGE_COLORS) {
    USE_IMAGE_COLORS = false;
    PALETTE_INDEX = 0;
  } else if (PALETTE_INDEX + 1 >= PALETTES.length) {
    USE_IMAGE_COLORS = true;
    PALETTE_INDEX = 0;
  } else {
    PALETTE_INDEX = PALETTE_INDEX + 1;
  }
  burstOffsetFrame = frameCount;
  for (let i = 0; i < BOID_COUNT; i++) {
    const a = random(TWO_PI);
    bvx[i] = cos(a) * random(2, 6);
    bvy[i] = sin(a) * random(2, 6);
  }
}

function keyPressed() {
  if (key === "i" || key === "I") INVERT_BG = !INVERT_BG;
  if (key === "g" || key === "G") SHOW_GRID = !SHOW_GRID;
}

function windowResized() {
  const [cw, ch] = getCanvasSize();
  resizeCanvas(cw, ch);
  initFlock();
}
