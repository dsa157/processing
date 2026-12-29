/**
 * Unending Emakimono Mist
 * Brainstorm ID: 1-4
 * Version: 2026.12.29.16.15.00
 *
 * Glacial horizontal scroll inspired by classical Japanese emakimono narrative
 * handscrolls. Three asymmetric stratigraphic ridgelines and drifting mist
 * banks layer translucent watercolor-bleed ribbons across a mulberry paper
 * substrate.
 */

// ---------------------------------------------------------------------------
// Global Configuration & Parameters
// ---------------------------------------------------------------------------
let SEED = 20270112; // Default: 20270112
let MAX_WIDTH = 800; // Default: 800
let MAX_HEIGHT = 800; // Default: 800
let MOBILE_WIDTH = 450; // Default: 450
let MOBILE_HEIGHT = 800; // Default: 800
let PADDING = 40; // Default: 40
let INVERT_BG = false; // Default: false

let MAX_FRAMES = 900; // Default: 900 (0 = unlimited)
let SAVE_FRAMES = false; // Default: false
let ANIMATION_SPEED = 30; // Default: 30
let RECORD_VIDEO = false; // Default: false

let SHOW_GRID = false; // Default: false
let PALETTE_INDEX = 0; // Default: 0

// Scroll & atmospheric layers
let SCROLL_SPEED = 0.72; // Default: 0.72
let FAR_SPEED_MULT = 0.35; // Default: 0.35
let MID_SPEED_MULT = 0.68; // Default: 0.68
let NEAR_SPEED_MULT = 1.15; // Default: 1.15
let RIDGE_STEP = 10; // Default: 10
let MIST_BAND_COUNT = 7; // Default: 7
let MIST_PUFF_STEPS = 14; // Default: 14
let PAPER_FIBER_COUNT = 900; // Default: 900
let PAPER_FIBER_ALPHA = 24; // Default: 24
let INK_WASH_ALPHA = 175; // Default: 175
let GOLD_SUN_RADIUS = 46; // Default: 46

// Color Palettes: [washiPaper, farMist, midRidge, nearInk, accentStamp]
const PALETTES = [
  // 1. Ukiyo-e Mulberry (Warm Washi, Prussian Indigo, Vermilion)
  ["#F3EDE0", "#B8C4CC", "#536C7E", "#1E2B36", "#BC4B36"],
  // 2. Autumn Kyoto (Cream, Sage Mist, Pine, Persimmon)
  ["#F2ECE2", "#C8CCC2", "#6A7B6D", "#253028", "#C86A3B"],
  // 3. Twilight Scroll (Dusk Linen, Lavender Slate, Charcoal)
  ["#EDE8E4", "#C2BFC8", "#656073", "#23202B", "#B55D5C"],
  // 4. Sumi-e Gold (Ivory, Warm Ash, Raw Umber, Ochre)
  ["#F5F0E4", "#CFC7B8", "#7A7061", "#241F1A", "#B88A3E"],
  // 5. Moonlit Indigo (Deep Slate, Steel, Moonlight Cream)
  ["#192028", "#2B3746", "#46586D", "#DCE1E6", "#C85A44"],
  // 6. Grayscale
  ["#ECECEC", "#C8C8C8", "#737373", "#1F1F1F", "#555555"],
  // 7. Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

// Internal state
let viewX = 0;
let viewY = 0;
let viewW = 0;
let viewH = 0;
let scrollDist = 0;
let mistBands = [];
let paperTexture = null;

// ---------------------------------------------------------------------------
// Helpers & Responsive Sizing
// ---------------------------------------------------------------------------
function computeCanvasSize() {
  if (localStorage.getItem("cc_mobile_view") === "true") {
    return { w: MOBILE_WIDTH, h: MOBILE_HEIGHT };
  }
  return { w: Math.min(windowWidth, MAX_WIDTH), h: Math.min(windowHeight, MAX_HEIGHT) };
}

function getActiveColors() {
  let pal = PALETTES[PALETTE_INDEX];
  let paperHex = INVERT_BG ? pal[3] : pal[0];
  let farHex = pal[1];
  let midHex = pal[2];
  let nearHex = INVERT_BG ? pal[0] : pal[3];
  let accHex = pal[4];
  return { paperHex, farHex, midHex, nearHex, accHex };
}

function buildPaperTexture() {
  let g = createGraphics(viewW, viewH);
  g.pixelDensity(1);
  g.clear();
  if (PALETTE_INDEX === PALETTES.length - 1) return g;

  let cols = getActiveColors();
  let c = g.color(cols.midHex);
  let r = g.red(c);
  let gr = g.green(c);
  let b = g.blue(c);

  g.noFill();
  for (let i = 0; i < PAPER_FIBER_COUNT; i++) {
    let x = random(viewW);
    let y = random(viewH);
    let len = random(6, 22);
    let ang = random(TWO_PI);
    g.stroke(r, gr, b, random(PAPER_FIBER_ALPHA * 0.25, PAPER_FIBER_ALPHA));
    g.strokeWeight(random(0.4, 1.1));
    g.line(x, y, x + cos(ang) * len, y + sin(ang) * len);
  }
  return g;
}

function initMistBands() {
  mistBands = [];
  for (let i = 0; i < MIST_BAND_COUNT; i++) {
    mistBands.push({
      baseX: random(viewW + 300),
      yNorm: random(0.30, 0.86),
      w: random(180, 380),
      h: random(20, 52),
      speed: random(0.28, 0.88),
      alpha: random(68, 138),
      seedOffset: random(1000)
    });
  }
}

function drawRidgeLayer(baseY, amp, noiseScale, speedMult, fillHex, alphaVal, isBW) {
  let c = color(fillHex);
  let r = red(c);
  let g = green(c);
  let b = blue(c);

  noStroke();
  fill(r, g, b, isBW ? 255 : alphaVal);
  beginShape();
  vertex(viewX, viewY + viewH);
  for (let lx = 0; lx <= viewW + RIDGE_STEP; lx += RIDGE_STEP) {
    let worldX = lx + scrollDist * speedMult;
    let n1 = noise(worldX * noiseScale, baseY * 0.01);
    let n2 = noise(worldX * noiseScale * 2.4 + 41.2, baseY * 0.02);
    let h = (n1 * 0.72 + n2 * 0.28 - 0.5) * amp;
    vertex(viewX + lx, baseY + h);
  }
  vertex(viewX + viewW, viewY + viewH);
  endShape(CLOSE);

  // Subtle wet-edge pigment crest line
  if (!isBW) {
    noFill();
    stroke(r, g, b, min(255, alphaVal + 55));
    strokeWeight(1.4);
    beginShape();
    for (let lx = 0; lx <= viewW + RIDGE_STEP; lx += RIDGE_STEP) {
      let worldX = lx + scrollDist * speedMult;
      let n1 = noise(worldX * noiseScale, baseY * 0.01);
      let n2 = noise(worldX * noiseScale * 2.4 + 41.2, baseY * 0.02);
      let h = (n1 * 0.72 + n2 * 0.28 - 0.5) * amp;
      vertex(viewX + lx, baseY + h);
    }
    endShape();
  } else {
    noFill();
    stroke(fillHex);
    strokeWeight(2);
    beginShape();
    for (let lx = 0; lx <= viewW + RIDGE_STEP; lx += RIDGE_STEP) {
      let worldX = lx + scrollDist * speedMult;
      let n1 = noise(worldX * noiseScale, baseY * 0.01);
      let n2 = noise(worldX * noiseScale * 2.4 + 41.2, baseY * 0.02);
      let h = (n1 * 0.72 + n2 * 0.28 - 0.5) * amp;
      vertex(viewX + lx, baseY + h);
    }
    endShape();
  }
}

function drawMistRibbon(band, paperHex, isBW) {
  let span = viewW + band.w * 2;
  let px = viewX + (((band.baseX - scrollDist * band.speed) % span) + span) % span - band.w;
  let py = viewY + viewH * band.yNorm;

  if (isBW) {
    noFill();
    stroke(0);
    strokeWeight(1);
    line(px, py, px + band.w, py);
    return;
  }

  let pc = color(paperHex);
  let r = red(pc);
  let g = green(pc);
  let b = blue(pc);

  noStroke();
  // Soft layered cloud ribbon approximating emakimono suyari-gasumi bands
  for (let p = 0; p < MIST_PUFF_STEPS; p++) {
    let t = p / max(1, MIST_PUFF_STEPS - 1);
    let ox = px + t * band.w;
    let oy = py + sin(t * TWO_PI + band.seedOffset) * (band.h * 0.14);
    let pw = (band.w / MIST_PUFF_STEPS) * 2.2;
    let ph = band.h * (0.65 + 0.35 * sin(t * PI));
    fill(r, g, b, band.alpha * 0.42);
    ellipse(ox, oy, pw, ph);
  }
}

function initSketch() {
  randomSeed(SEED);
  noiseSeed(SEED);

  viewX = PADDING;
  viewY = PADDING;
  viewW = max(240, width - PADDING * 2);
  viewH = max(240, height - PADDING * 2);
  scrollDist = 0;

  initMistBands();
  paperTexture = buildPaperTexture();
}

function onPaletteChange() {
  paperTexture = buildPaperTexture();
}

// ---------------------------------------------------------------------------
// p5.js Lifecycle
// ---------------------------------------------------------------------------
function setup() {
  let sz = computeCanvasSize();
  createCanvas(sz.w, sz.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);

  window.__CC_MAX_FRAMES = MAX_FRAMES;
  window.__CC_RECORD_VIDEO = RECORD_VIDEO;

  if (!window.__CC_MOBILE_LISTENER) {
    window.__CC_MOBILE_LISTENER = true;
    window.addEventListener("mobileviewchange", () => {
      const nsz = computeCanvasSize();
      resizeCanvas(nsz.w, nsz.h);
      initSketch();
    });
  }

  initSketch();
}

function windowResized() {
  const sz = computeCanvasSize();
  resizeCanvas(sz.w, sz.h);
  initSketch();
}

function draw() {
  let cols = getActiveColors();
  let isBW = PALETTE_INDEX === PALETTES.length - 1;
  background(cols.paperHex);

  scrollDist += SCROLL_SPEED;

  push();
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(viewX, viewY, viewW, viewH);
  drawingContext.clip();

  // Base washi paper ground
  noStroke();
  fill(cols.paperHex);
  rect(viewX, viewY, viewW, viewH);

  // Subtle sun disc anchored asymmetrically in open sky negative space
  let sunX = viewX + viewW * 0.74;
  let sunY = viewY + viewH * 0.23;
  if (!isBW) {
    let sc = color(cols.accHex);
    fill(red(sc), green(sc), blue(sc), 185);
    ellipse(sunX, sunY, GOLD_SUN_RADIUS * 2, GOLD_SUN_RADIUS * 2);
  } else {
    noFill();
    stroke(cols.nearHex);
    strokeWeight(1.5);
    ellipse(sunX, sunY, GOLD_SUN_RADIUS * 2, GOLD_SUN_RADIUS * 2);
  }

  // Optional subtle horizontal strata guides
  if (SHOW_GRID) {
    stroke(cols.farHex);
    strokeWeight(0.6);
    line(viewX, viewY + viewH * 0.48, viewX + viewW, viewY + viewH * 0.48);
    line(viewX, viewY + viewH * 0.68, viewX + viewW, viewY + viewH * 0.68);
    line(viewX, viewY + viewH * 0.84, viewX + viewW, viewY + viewH * 0.84);
  }

  // Three asymmetric stratigraphic ridgelines separated by drifting mist
  drawRidgeLayer(viewY + viewH * 0.56, viewH * 0.28, 0.0022, FAR_SPEED_MULT, cols.farHex, INK_WASH_ALPHA * 0.65, isBW);
  for (let i = 0; i < 3; i++) {
    drawMistRibbon(mistBands[i], cols.paperHex, isBW);
  }

  drawRidgeLayer(viewY + viewH * 0.72, viewH * 0.30, 0.0036, MID_SPEED_MULT, cols.midHex, INK_WASH_ALPHA * 0.85, isBW);
  for (let i = 3; i < 5; i++) {
    drawMistRibbon(mistBands[i], cols.paperHex, isBW);
  }

  drawRidgeLayer(viewY + viewH * 0.86, viewH * 0.22, 0.0054, NEAR_SPEED_MULT, cols.nearHex, INK_WASH_ALPHA + 45, isBW);
  for (let i = 5; i < MIST_BAND_COUNT; i++) {
    drawMistRibbon(mistBands[i], cols.paperHex, isBW);
  }

  // Mulberry paper texture overlay
  if (!isBW && paperTexture) {
    image(paperTexture, viewX, viewY);
  }

  // Minimalist red hanko-like seal stamp anchored lower-right
  let stampSize = 20;
  let sx = viewX + viewW - stampSize - 14;
  let sy = viewY + viewH - stampSize - 14;
  fill(cols.accHex);
  noStroke();
  rect(sx, sy, stampSize, stampSize, 2);
  noFill();
  stroke(cols.paperHex);
  strokeWeight(1.2);
  line(sx + 5, sy + 6, sx + stampSize - 5, sy + 6);
  line(sx + stampSize * 0.5, sy + 6, sx + stampSize * 0.5, sy + stampSize - 5);
  line(sx + 6, sy + stampSize - 6, sx + stampSize - 6, sy + stampSize - 6);

  drawingContext.restore();
  pop();

  // Handscroll border frame
  noFill();
  stroke(cols.midHex);
  strokeWeight(1.1);
  rect(viewX, viewY, viewW, viewH);

  // Caption
  noStroke();
  fill(cols.midHex);
  textFont("monospace");
  textSize(10);
  textAlign(LEFT, BOTTOM);
  text("EMAKIMONO MIST // 1-4", viewX, viewY - 10);
  textAlign(RIGHT, BOTTOM);
  text("D=" + floor(scrollDist), viewX + viewW, viewY - 10);

  if (SAVE_FRAMES) {
    saveCanvas("frames/" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  if (typeof onPaletteChange === "function") onPaletteChange();
}
