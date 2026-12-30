/*
 * Cam-Driven Ribbon Stamp (1-25)
 * Horizontal scrolling mechanical drafting machine on a roll of vellum.
 * Rotating eccentric cams and articulated linkage arms sit on the left edge,
 * stamping overlapping multi-nib ink ribbons onto a rightward-scrolling
 * palimpsest buffer that never clears previous marks.
 * Version: 2026.12.30.10.39.00
 */

// --- Determinism ---
let SEED = 250127; // Default: 250127 | Fixed PRNG seed for reproducible cam sizes, phases, and speeds

// --- Canvas & Layout ---
let MAX_WIDTH = 800; // Default: 800 | Maximum desktop canvas width in px
let MAX_HEIGHT = 800; // Default: 800 | Maximum desktop canvas height in px
let MOBILE_WIDTH = 450; // Default: 450 | Canvas width when Mobile View is enabled in index.html
let MOBILE_HEIGHT = 800; // Default: 800 | Canvas height when Mobile View is enabled in index.html
let PADDING = 0; // Default: 40 | Outer margin (px) between canvas edge and scrolling vellum area
let SHOW_PADDING_BORDER = false; // Default: true | Toggle hairline border around the padded vellum area
let INVERT_BG = false; // Default: false | Swap palette background and primary ink colors
let SHOW_MECHANISM = true; // Default: true | Show/hide the rotating cams, linkage arms, and nib overlay
let SHOW_VELLUM_RULES = false; // Default: false | Show/hide the faint horizontal ruling lines across the scrolling vellum
let SHOW_HELP = false; // Default: false | Toggle keyboard shortcut help menu overlay (press H)

// --- Animation & Export ---
let MAX_FRAMES = 900; // Default: 900 | Stop frame-saving / recording after N frames (0 = unlimited)
let SAVE_FRAMES = false; // Default: false | When true, saves each rendered frame as PNG to frames/
let ANIMATION_SPEED = 30; // Default: 30 | Target frame rate (FPS) passed to frameRate()
let RECORD_VIDEO = false; // Default: false | Auto-start WebM recording on page load when true

// --- Sketch Parameters ---
let FEED_SPEED = 2; // Default: 2 | Horizontal paper scroll speed in px/frame (shifts buffer rightward)
let SUB_STEPS = 5; // Default: 5 | Ink interpolation steps per frame (higher = smoother curves, slower)
let CAM_BASE_X_RATIO = 0.14; // Default: 0.14 | Horizontal anchor of the cam mounting rail (0.0–1.0 of inner width)
let CAM_PAIR_COUNT = 3; // Default: 3 (original: 1) | Number of vertically stacked eccentric cam pairs
let CAM_SPEED_MIN = 0.035; // Default: 0.035 | Minimum angular speed magnitude assigned to each cam
let CAM_SPEED_MAX = 0.115; // Default: 0.115 | Maximum angular speed magnitude assigned to each cam
let CAM_A_RADIUS = 58; // Default: 58 | Base radius (px) of upper cam in each pair before band auto-scaling
let CAM_B_RADIUS = 46; // Default: 46 | Base radius (px) of lower cam in each pair before band auto-scaling
let CAM_A_ECCENTRIC = 0.72; // Default: 0.72 | Pin offset ratio (0–1) from Cam A center (higher = wider swing)
let CAM_B_ECCENTRIC = 0.68; // Default: 0.68 | Pin offset ratio (0–1) from Cam B center (higher = wider swing)
let CAM_SPEED_MIN_DIFF = 0.008; // Default: 0.008 | Minimum absolute speed gap between any two cams to prevent sync
let NIB_COUNT = 5; // Default: 4 | Number of ink nibs attached to each linkage head
let NIB_WEIGHT = 2.6; // Default: 2.6 | Base stroke thickness (px) before pressure modulation
let NIB_SPREAD = 14; // Default: 14 | Vertical spacing (px) between adjacent nibs before auto-scaling
let PATTERN_MARGIN_Y = 18; // Default: 18 | Top/bottom safety clearance (px) inside vellum to prevent clipping
let INK_ALPHA = 175; // Default: 175 | Ink opacity (0–255) for colored palettes (forced 255 in Pure B&W)
let PREFILL_COLS = 220; // Default: 220 | Scroll steps pre-rendered on init so frame 1 is already populated
let FRAME_RULE_ALPHA = 95; // Default: 95 | Opacity (0–255) of the hairline border when SHOW_PADDING_BORDER is true

// --- Keyboard Shortcut Bounds & Steps ---
let CAM_PAIR_MIN = 1; // Default: 1 | Minimum cam pair count via keyboard shortcuts
let CAM_PAIR_MAX = 8; // Default: 8 | Maximum cam pair count via keyboard shortcuts
let NIB_MIN = 1; // Default: 1 | Minimum ink nib count via keyboard shortcuts
let NIB_MAX = 10; // Default: 10 | Maximum ink nib count via keyboard shortcuts
let FEED_SPEED_MIN = 1; // Default: 1 | Minimum paper scroll speed (px/frame)
let FEED_SPEED_MAX = 10; // Default: 10 | Maximum paper scroll speed (px/frame)
let CAM_SPEED_STEP = 0.01; // Default: 0.01 | Increment applied to CAM_SPEED_MIN/MAX per keypress
let CAM_SPEED_FLOOR = 0.01; // Default: 0.01 | Lowest allowed CAM_SPEED_MIN via shortcut
let CAM_SPEED_CEIL = 0.30; // Default: 0.30 | Highest allowed CAM_SPEED_MAX via shortcut
let ECCENTRIC_STEP = 0.05; // Default: 0.05 | Increment applied to CAM_A/B_ECCENTRIC per keypress
let ECCENTRIC_MIN = 0.10; // Default: 0.10 | Minimum eccentricity ratio via shortcut
let ECCENTRIC_MAX = 1.00; // Default: 1.00 | Maximum eccentricity ratio via shortcut

// --- Palettes (5 Kuler-inspired, 1 Grayscale, 1 Pure B&W) ---
const PALETTES = [
  // 0: Kuler - Drafting Vellum & Vermilion
  { bg: "#F4EFE2", ink: "#222428", accents: ["#C83E2B", "#1F5F8B", "#3B7A57", "#D49A2A", "#5B4A75"] },
  // 1: Kuler - Brass & Cyanotype
  { bg: "#EFE8D8", ink: "#1B2A38", accents: ["#205B7A", "#C48A2C", "#9E3B33", "#3D7068", "#4A4E69"] },
  // 2: Kuler - Studio Risograph
  { bg: "#F7F3EB", ink: "#1A1817", accents: ["#FF4D6D", "#0081A7", "#F7B801", "#2A9D8F", "#6C63FF"] },
  // 3: Kuler - Charcoal Workshop
  { bg: "#17191C", ink: "#ECE8DF", accents: ["#E07A5F", "#81B29A", "#F2CC8F", "#56CFE1", "#C084FC"] },
  // 4: Kuler - Botanical Plotter
  { bg: "#F1ECE1", ink: "#232B24", accents: ["#2D6A4F", "#BC6C25", "#606C38", "#9B2226", "#3D5A80"] },
  // 5: Grayscale
  { bg: "#F0F0F0", ink: "#181818", accents: ["#222222", "#4D4D4D", "#787878", "#A3A3A3", "#383838"] },
  // 6: Pure Black & White
  { bg: "#FFFFFF", ink: "#000000", accents: ["#000000", "#000000", "#000000", "#000000", "#000000"] }
];
let PALETTE_INDEX = 0; // Default: 0 | Active palette index (0–6); click canvas to cycle at runtime

// --- Internal State ---
const DEFAULT_PARAMS = {
  CAM_PAIR_COUNT,
  NIB_COUNT,
  PALETTE_INDEX,
  CAM_SPEED_MIN,
  CAM_SPEED_MAX,
  FEED_SPEED,
  CAM_A_ECCENTRIC,
  CAM_B_ECCENTRIC
};
let paperBuffer;
let innerW = 0;
let innerH = 0;
let theta = 0;
let camPairs = [];
let prevPairNibs = [];

function computeCanvasSize() {
  if (localStorage.getItem("cc_mobile_view") === "true") {
    return { w: MOBILE_WIDTH, h: MOBILE_HEIGHT };
  }
  return { w: Math.min(windowWidth, MAX_WIDTH), h: Math.min(windowHeight, MAX_HEIGHT) };
}

function getPaletteColors() {
  const pal = PALETTES[PALETTE_INDEX];
  if (INVERT_BG) {
    return { bg: pal.ink, ink: pal.bg, accents: pal.accents };
  }
  return pal;
}

function setup() {
  const sz = computeCanvasSize();
  createCanvas(sz.w, sz.h);
  frameRate(ANIMATION_SPEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;
  window.__CC_RECORD_VIDEO = RECORD_VIDEO;

  if (!window.__CC_MOBILE_LISTENER) {
    window.__CC_MOBILE_LISTENER = true;
    window.addEventListener("mobileviewchange", () => {
      const nextSize = computeCanvasSize();
      resizeCanvas(nextSize.w, nextSize.h);
      initSketch();
    });
  }

  initSketch();
}

function windowResized() {
  const sz = computeCanvasSize();
  if (sz.w !== width || sz.h !== height) {
    resizeCanvas(sz.w, sz.h);
    initSketch();
  }
}

function onPaletteChange() {
  initSketch();
}

function pickDistinctCamSpeed(usedSpeeds, sign) {
  let candidate = sign * random(CAM_SPEED_MIN, CAM_SPEED_MAX);
  for (let tries = 0; tries < 40; tries++) {
    const absC = abs(candidate);
    let tooClose = false;
    for (let i = 0; i < usedSpeeds.length; i++) {
      if (abs(absC - abs(usedSpeeds[i])) < CAM_SPEED_MIN_DIFF) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) break;
    candidate = sign * random(CAM_SPEED_MIN, CAM_SPEED_MAX);
  }
  usedSpeeds.push(candidate);
  return candidate;
}

function initCamPairs() {
  camPairs = [];
  prevPairNibs = [];
  const count = max(1, floor(CAM_PAIR_COUNT));
  const usedSpeeds = [];
  const bandH = innerH / count;
  const scale = min(1.0, bandH / 220.0);

  for (let p = 0; p < count; p++) {
    const centerY = bandH * (p + 0.5);
    const camOffset = bandH * 0.22;
    let radiusA = max(14, CAM_A_RADIUS * scale * random(0.86, 1.12));
    let radiusB = max(12, CAM_B_RADIUS * scale * random(0.86, 1.12));
    const eccA = CAM_A_ECCENTRIC * random(0.88, 1.08);
    const eccB = CAM_B_ECCENTRIC * random(0.88, 1.08);
    const signA = p % 2 === 0 ? 1 : -1;
    const signB = -signA;

    // Fit both cams and worst-case linkage/nib amplitude inside the pair's band
    // and clear of the left/top/bottom edges of the padded vellum area.
    const camX = innerW * CAM_BASE_X_RATIO;
    const availHalfSpan = max(16, bandH * 0.5 - PATTERN_MARGIN_Y);
    const availLeft = max(12, camX - PATTERN_MARGIN_Y);
    const baseNibScale = max(0.55, scale);
    let nibSpread = NIB_SPREAD * baseNibScale;
    let wobbleAmpA = 14 * baseNibScale;
    let wobbleAmpB = 10 * baseNibScale;

    const headGainA = 1.65;
    const headGainB = 1.25;
    const maxHeadAmp = radiusA * eccA * headGainA + radiusB * eccB * headGainB;
    const maxNibHalf = (NIB_COUNT - 1) * 0.5 * nibSpread + wobbleAmpA + wobbleAmpB;
    const totalReach = maxHeadAmp + maxNibHalf;

    // Ensure physical cam circles fit vertically in the band and horizontally inside left padding
    const maxCamRadius = max(radiusA, radiusB);
    const maxCamHalf = camOffset + maxCamRadius;
    const fitByPattern = totalReach > availHalfSpan ? availHalfSpan / totalReach : 1.0;
    const fitByCam = maxCamHalf > availHalfSpan ? availHalfSpan / maxCamHalf : 1.0;
    const fitByLeftEdge = maxCamRadius > availLeft ? availLeft / maxCamRadius : 1.0;
    const fitScale = min(fitByPattern, fitByCam, fitByLeftEdge);

    radiusA *= fitScale;
    radiusB *= fitScale;
    nibSpread *= fitScale;
    wobbleAmpA *= fitScale;
    wobbleAmpB *= fitScale;

    camPairs.push({
      index: p,
      centerY,
      camAY: centerY - camOffset * fitScale,
      camBY: centerY + camOffset * fitScale,
      radiusA,
      radiusB,
      eccA,
      eccB,
      headGainA,
      headGainB,
      nibSpread,
      wobbleAmpA,
      wobbleAmpB,
      speedA: pickDistinctCamSpeed(usedSpeeds, signA),
      speedB: pickDistinctCamSpeed(usedSpeeds, signB),
      phaseA: random(TWO_PI),
      phaseB: random(TWO_PI),
      armReach: 95 + scale * 32 + p * 8,
      scale: scale * fitScale,
      colorOffset: p * 2
    });
    prevPairNibs.push([]);
  }
}

function initSketch() {
  randomSeed(SEED);
  noiseSeed(SEED);
  theta = 0;

  innerW = max(120, width - PADDING * 2);
  innerH = max(120, height - PADDING * 2);

  initCamPairs();

  if (paperBuffer) {
    paperBuffer.remove();
  }
  paperBuffer = createGraphics(innerW, innerH);
  paperBuffer.pixelDensity(1);

  const pal = getPaletteColors();
  paperBuffer.background(pal.bg);
  drawVellumRules(paperBuffer, pal);

  // Pre-seed rightward scroll palimpsest so frame 1 is populated
  const steps = min(PREFILL_COLS, floor((innerW * 0.72) / FEED_SPEED));
  for (let i = 0; i < steps; i++) {
    stepPaperAndStamp(pal);
  }
}

function drawVellumRules(pg, pal) {
  if (!SHOW_VELLUM_RULES) return;
  const inkC = color(pal.ink);
  pg.stroke(red(inkC), green(inkC), blue(inkC), 16);
  pg.strokeWeight(1);
  for (let y = 40; y < pg.height; y += 60) {
    pg.line(0, y, pg.width, y);
  }
}

function evalCamPair(pair, t) {
  const camX = innerW * CAM_BASE_X_RATIO;
  const camAY = pair.camAY;
  const camBY = pair.camBY;

  const angA = pair.phaseA + t * pair.speedA * 18.0;
  const angB = pair.phaseB + t * pair.speedB * 18.0;

  const pinAX = camX + cos(angA) * pair.radiusA * pair.eccA;
  const pinAY = camAY + sin(angA) * pair.radiusA * pair.eccA;

  const pinBX = camX + cos(angB) * pair.radiusB * pair.eccB;
  const pinBY = camBY + sin(angB) * pair.radiusB * pair.eccB;

  // Articulated linkage head position on right side of cam pair
  const headX = camX + pair.armReach + (pinAX - camX) * 0.45 + (pinBX - camX) * 0.45;
  const headY = pair.centerY + (pinAY - camAY) * pair.headGainA + (pinBY - camBY) * pair.headGainB;

  const nibs = [];
  for (let i = 0; i < NIB_COUNT; i++) {
    const off = (i - (NIB_COUNT - 1) * 0.5) * pair.nibSpread;
    const wobble =
      sin(angA * 1.3 + i * 0.9) * pair.wobbleAmpA +
      cos(angB * 0.7 - i * 0.6) * pair.wobbleAmpB;
    nibs.push({
      x: headX + cos(angB + i * 0.5) * 10,
      y: constrain(headY + off + wobble, PATTERN_MARGIN_Y, innerH - PATTERN_MARGIN_Y),
      pressure: 0.45 + 0.55 * abs(sin(angA + i * 0.8))
    });
  }

  return { camX, camAY, camBY, pinAX, pinAY, pinBX, pinBY, headX, headY, nibs };
}

function stepPaperAndStamp(pal) {
  // Shift palimpsest vellum buffer rightward by FEED_SPEED
  const keepW = innerW - FEED_SPEED;
  paperBuffer.copy(paperBuffer, 0, 0, keepW, innerH, FEED_SPEED, 0, keepW, innerH);

  // Clear fresh incoming strip on left edge
  const bgC = color(pal.bg);
  paperBuffer.noStroke();
  paperBuffer.fill(red(bgC), green(bgC), blue(bgC), 255);
  paperBuffer.rect(0, 0, FEED_SPEED, innerH);

  // Faint horizontal vellum ruling lines on new strip
  if (SHOW_VELLUM_RULES) {
    const inkC = color(pal.ink);
    paperBuffer.stroke(red(inkC), green(inkC), blue(inkC), 16);
    paperBuffer.strokeWeight(1);
    for (let y = 40; y < innerH; y += 60) {
      paperBuffer.line(0, y, FEED_SPEED, y);
    }
  }

  // Stamp multi-nib ribbon strokes for every cam pair without clearing previous ink
  const isMono = PALETTE_INDEX === 6;
  for (let s = 0; s < SUB_STEPS; s++) {
    theta += 0.045;
    for (let p = 0; p < camPairs.length; p++) {
      const pair = camPairs[p];
      const asm = evalCamPair(pair, theta);
      const prevNibs = prevPairNibs[p];

      if (prevNibs && prevNibs.length === NIB_COUNT) {
        for (let i = 0; i < NIB_COUNT; i++) {
          const p0 = prevNibs[i];
          const p1 = asm.nibs[i];
          const ac = color(pal.accents[(i + pair.colorOffset) % pal.accents.length]);
          paperBuffer.stroke(red(ac), green(ac), blue(ac), isMono ? 255 : INK_ALPHA);
          paperBuffer.strokeWeight(NIB_WEIGHT * (0.6 + p1.pressure));
          paperBuffer.line(p0.x + FEED_SPEED, p0.y, p1.x, p1.y);
        }
      }
      prevPairNibs[p] = asm.nibs;
    }
  }
}

function drawMechanismOverlay(pal) {
  const inkC = color(pal.ink);
  const railX = innerW * CAM_BASE_X_RATIO;

  push();
  translate(PADDING, PADDING);

  // Vertical mounting rail on the left
  stroke(red(inkC), green(inkC), blue(inkC), 120);
  strokeWeight(2);
  line(railX, 0, railX, innerH);

  for (let p = 0; p < camPairs.length; p++) {
    const pair = camPairs[p];
    const asm = evalCamPair(pair, theta);

    // Eccentric Cam A
    noFill();
    stroke(pal.ink);
    strokeWeight(1.8);
    circle(asm.camX, asm.camAY, pair.radiusA * 2);
    fill(pal.accents[pair.colorOffset % pal.accents.length]);
    circle(asm.pinAX, asm.pinAY, 8);

    // Eccentric Cam B
    noFill();
    stroke(pal.ink);
    strokeWeight(1.8);
    circle(asm.camX, asm.camBY, pair.radiusB * 2);
    fill(pal.accents[(pair.colorOffset + 1) % pal.accents.length]);
    circle(asm.pinBX, asm.pinBY, 8);

    // Articulated linkage arms
    stroke(pal.ink);
    strokeWeight(2.1);
    line(asm.pinAX, asm.pinAY, asm.headX, asm.headY);
    line(asm.pinBX, asm.pinBY, asm.headX, asm.headY);

    // Pivot caps
    fill(pal.bg);
    stroke(pal.ink);
    strokeWeight(1.6);
    circle(asm.headX, asm.headY, 10);

    // Multi-nib tips
    for (let i = 0; i < asm.nibs.length; i++) {
      const nib = asm.nibs[i];
      stroke(red(inkC), green(inkC), blue(inkC), 130);
      strokeWeight(1.0);
      line(asm.headX, asm.headY, nib.x, nib.y);

      fill(pal.accents[(i + pair.colorOffset) % pal.accents.length]);
      noStroke();
      circle(nib.x, nib.y, 6);
    }
  }

  pop();
}

function drawHelpOverlay(pal) {
  const inkC = color(pal.ink);
  const bgC = color(pal.bg);

  push();
  textFont("monospace");
  textAlign(LEFT, TOP);

  if (!SHOW_HELP) {
    const hint = "H: Help";
    textSize(11);
    const padX = 8;
    const tw = textWidth(hint);
    const bx = width - tw - padX * 2 - 12;
    const by = height - 28;
    noStroke();
    fill(red(bgC), green(bgC), blue(bgC), 190);
    rect(bx, by, tw + padX * 2, 20, 4);
    fill(red(inkC), green(inkC), blue(inkC), 170);
    text(hint, bx + padX, by + 5);
    pop();
    return;
  }

  const rows = [
    ["H", "Toggle this help menu"],
    ["[ / ]  or  1–6", "Cam pairs: " + CAM_PAIR_COUNT],
    ["n / N", "Nib count (- / +): " + NIB_COUNT],
    ["p / P", "Palette (next / prev): " + PALETTE_INDEX],
    ["s / S", "Cam speed (- / +): " + nf(CAM_SPEED_MIN, 1, 3) + "–" + nf(CAM_SPEED_MAX, 1, 3)],
    ["f / F", "Feed speed (- / +): " + FEED_SPEED + " px/f"],
    ["e / E", "Eccentricity (- / +): " + nf(CAM_A_ECCENTRIC, 1, 2) + " / " + nf(CAM_B_ECCENTRIC, 1, 2)],
    ["r / R", "Reset to default params"]
  ];

  const boxW = min(width - 32, 392);
  const lineH = 20;
  const headerH = 28;
  const padX = 14;
  const padY = 12;
  const boxH = headerH + rows.length * lineH + padY * 2;
  const bx = (width - boxW) * 0.5;
  const by = (height - boxH) * 0.5;

  // Translucent card matching active palette
  fill(red(bgC), green(bgC), blue(bgC), 235);
  stroke(red(inkC), green(inkC), blue(inkC), 150);
  strokeWeight(1.2);
  rect(bx, by, boxW, boxH, 6);

  // Title
  noStroke();
  fill(pal.ink);
  textSize(13);
  textStyle(BOLD);
  text("Keyboard Shortcuts  (H to close)", bx + padX, by + padY);

  // Divider
  stroke(red(inkC), green(inkC), blue(inkC), 70);
  strokeWeight(1);
  line(bx + padX, by + padY + 20, bx + boxW - padX, by + padY + 20);

  // Shortcut rows
  noStroke();
  textSize(11.5);
  const keyColW = 112;
  for (let i = 0; i < rows.length; i++) {
    const ry = by + padY + headerH + i * lineH;
    fill(pal.accents[i % pal.accents.length]);
    textStyle(BOLD);
    text(rows[i][0], bx + padX, ry);

    fill(pal.ink);
    textStyle(NORMAL);
    text(rows[i][1], bx + padX + keyColW, ry);
  }

  pop();
}

function draw() {
  const pal = getPaletteColors();
  background(pal.bg);

  stepPaperAndStamp(pal);

  // Draw scrolling palimpsest paper
  image(paperBuffer, PADDING, PADDING, innerW, innerH);

  // Optional mechanical cam overlay
  if (SHOW_MECHANISM) {
    drawMechanismOverlay(pal);
  }

  // Optional padding border hairline
  if (SHOW_PADDING_BORDER) {
    const inkC = color(pal.ink);
    noFill();
    stroke(red(inkC), green(inkC), blue(inkC), FRAME_RULE_ALPHA);
    strokeWeight(1);
    rect(PADDING, PADDING, innerW, innerH);
  }

  // Help menu overlay (or subtle corner hint)
  drawHelpOverlay(pal);

  if (SAVE_FRAMES) {
    saveCanvas("frames/" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function keyPressed(event) {
  if (event && event.target) {
    const tag = event.target.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
  }

  if (key === "h" || key === "H") {
    SHOW_HELP = !SHOW_HELP;
    return false;
  }

  // Cam pairs: [ / ] or direct 1–6
  if (key === "[") {
    CAM_PAIR_COUNT = max(CAM_PAIR_MIN, CAM_PAIR_COUNT - 1);
    initSketch();
    return false;
  }
  if (key === "]") {
    CAM_PAIR_COUNT = min(CAM_PAIR_MAX, CAM_PAIR_COUNT + 1);
    initSketch();
    return false;
  }
  if (key >= "1" && key <= "6") {
    CAM_PAIR_COUNT = constrain(int(key), CAM_PAIR_MIN, CAM_PAIR_MAX);
    initSketch();
    return false;
  }

  // Nib count: n (-1) / N (+1)
  if (key === "n") {
    NIB_COUNT = max(NIB_MIN, NIB_COUNT - 1);
    initSketch();
    return false;
  }
  if (key === "N") {
    NIB_COUNT = min(NIB_MAX, NIB_COUNT + 1);
    initSketch();
    return false;
  }

  // Color palette: p (next) / P (prev)
  if (key === "p") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    onPaletteChange();
    return false;
  }
  if (key === "P") {
    PALETTE_INDEX = (PALETTE_INDEX - 1 + PALETTES.length) % PALETTES.length;
    onPaletteChange();
    return false;
  }

  // Cam angular speed range: s (slower) / S (faster)
  if (key === "s") {
    CAM_SPEED_MIN = max(CAM_SPEED_FLOOR, round((CAM_SPEED_MIN - CAM_SPEED_STEP) * 1000) / 1000);
    CAM_SPEED_MAX = max(CAM_SPEED_MIN + CAM_SPEED_MIN_DIFF, round((CAM_SPEED_MAX - CAM_SPEED_STEP) * 1000) / 1000);
    initSketch();
    return false;
  }
  if (key === "S") {
    CAM_SPEED_MAX = min(CAM_SPEED_CEIL, round((CAM_SPEED_MAX + CAM_SPEED_STEP) * 1000) / 1000);
    CAM_SPEED_MIN = min(CAM_SPEED_MAX - CAM_SPEED_MIN_DIFF, round((CAM_SPEED_MIN + CAM_SPEED_STEP) * 1000) / 1000);
    initSketch();
    return false;
  }

  // Paper feed scroll speed: f (slower) / F (faster)
  if (key === "f") {
    FEED_SPEED = max(FEED_SPEED_MIN, FEED_SPEED - 1);
    return false;
  }
  if (key === "F") {
    FEED_SPEED = min(FEED_SPEED_MAX, FEED_SPEED + 1);
    return false;
  }

  // Eccentricity: e (decrease) / E (increase)
  if (key === "e") {
    CAM_A_ECCENTRIC = max(ECCENTRIC_MIN, round((CAM_A_ECCENTRIC - ECCENTRIC_STEP) * 100) / 100);
    CAM_B_ECCENTRIC = max(ECCENTRIC_MIN, round((CAM_B_ECCENTRIC - ECCENTRIC_STEP) * 100) / 100);
    initSketch();
    return false;
  }
  if (key === "E") {
    CAM_A_ECCENTRIC = min(ECCENTRIC_MAX, round((CAM_A_ECCENTRIC + ECCENTRIC_STEP) * 100) / 100);
    CAM_B_ECCENTRIC = min(ECCENTRIC_MAX, round((CAM_B_ECCENTRIC + ECCENTRIC_STEP) * 100) / 100);
    initSketch();
    return false;
  }

  // Reset shortcut-adjustable params to defaults
  if (key === "r" || key === "R") {
    CAM_PAIR_COUNT = DEFAULT_PARAMS.CAM_PAIR_COUNT;
    NIB_COUNT = DEFAULT_PARAMS.NIB_COUNT;
    PALETTE_INDEX = DEFAULT_PARAMS.PALETTE_INDEX;
    CAM_SPEED_MIN = DEFAULT_PARAMS.CAM_SPEED_MIN;
    CAM_SPEED_MAX = DEFAULT_PARAMS.CAM_SPEED_MAX;
    FEED_SPEED = DEFAULT_PARAMS.FEED_SPEED;
    CAM_A_ECCENTRIC = DEFAULT_PARAMS.CAM_A_ECCENTRIC;
    CAM_B_ECCENTRIC = DEFAULT_PARAMS.CAM_B_ECCENTRIC;
    initSketch();
    return false;
  }
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  if (typeof onPaletteChange === "function") onPaletteChange();
}
