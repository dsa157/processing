/**
 * 1-4: Polarized Anaglyph Tapestry
 * Genuary 2029 - Day 11: A pattern with a hidden secret.
 *
 * Swiss diptych-style structured grid inspired by brutalist zine risograph
 * proofs. Three semi-transparent ink plates (cyan, magenta, ochre) layer in
 * MULTIPLY blend mode where complementary interference camouflages a hidden
 * silhouette embedded inside the middle/green-luminance channel difference.
 * The three plates continuously drift in tiny counter-rotating harmonic
 * offsets. Click cycles palettes; hold keys '1', '2', or '3' to snap and
 * isolate individual ink plates like colored acetate filters.
 *
 * Version: 2026.12.28.14.45.00
 */

// --- Top-Level Parameters (with original defaults) ---
const SKETCH_ID = "sketch1-4-polarized-anaglyph-tapestry"; // default: "sketch1-4-polarized-anaglyph-tapestry"
const SEED = 11044; // default: 11044
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const MOBILE_WIDTH = 480; // default: 480
const MOBILE_HEIGHT = 800; // default: 800
const MIN_CANVAS_DIM = 240; // default: 240
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const RECORD_VIDEO = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
const PALETTE_INDEX = 0; // default: 0
const SHOW_GRID = false; // default: false

// --- Risograph & Anaglyph Parameters ---
const DIPTYCH_GAP = 22; // default: 22
const GRID_COLS = 8; // default: 8
const GRID_ROWS = 12; // default: 12
const PLATE_DRIFT_PX = 8.5; // default: 8.5
const PLATE_ROT_MAX_DEG = 1.6; // default: 1.6
const PLATE_DRIFT_SPEED_A = 0.014; // default: 0.014
const PLATE_DRIFT_SPEED_B = 0.019; // default: 0.019
const PLATE_DRIFT_SPEED_C = 0.011; // default: 0.011
const PLATE_ALPHA = 215; // default: 215
const CAMOUFLAGE_NOISE_DENSITY = 0.52; // default: 0.52
const SECRET_GLYPH_PAD = 0.14; // default: 0.14
const REGISTRATION_MARK_R = 6; // default: 6
const DEG_TO_RAD_VAL = 0.01745329; // default: PI / 180

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure Black & White
// Order: [paperBg, plateCyan, plateMagenta, plateOchre, keyInk]
const PALETTES = [
  // 0: Kuler - Classic Risograph CMY
  ["#F4EFE6", "#0095B6", "#D93B75", "#E5B43C", "#242220"],
  // 1: Kuler - Anaglyph Brutalist
  ["#F5F2EC", "#1A8CA8", "#D64045", "#96B458", "#1E1D1B"],
  // 2: Kuler - Zine Proof Coral & Teal
  ["#F2EDE2", "#2A7F8A", "#E05A47", "#D9A84E", "#262322"],
  // 3: Kuler - Swiss Print Cobalt & Rose
  ["#EFECE6", "#2B5B9E", "#C94A7C", "#C7A754", "#1D1F24"],
  // 4: Kuler - Botanical Ochre Plate
  ["#F3EFE4", "#3E7A72", "#C45B5B", "#CFA349", "#252925"],
  // 5: Grayscale
  ["#F2F2F2", "#787878", "#9E9E9E", "#525252", "#1A1A1A"],
  // 6: Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#FFFFFF", "#000000"],
];

// --- Runtime State ---
let activePaletteIndex = PALETTE_INDEX;
let plateA = null;
let plateB = null;
let plateC = null;
let innerW = 720;
let innerH = 720;
let isolatedPlate = 0; // 0 = all, 1 = cyan/A, 2 = magenta/B, 3 = ochre/C
let mediaRecorder = null;
let recordedChunks = [];
let rngState = SEED;

function mulberry32Next() {
  rngState = (rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function getColors() {
  const pal = PALETTES[activePaletteIndex];
  return INVERT_BG ? pal.slice().reverse() : pal;
}

function computeCanvasSize(forceMobile) {
  const isMobile =
    typeof forceMobile === "boolean"
      ? forceMobile
      : typeof localStorage !== "undefined" &&
        localStorage.getItem("cc_mobile_view") === "true";
  if (isMobile) {
    return { w: MOBILE_WIDTH, h: MOBILE_HEIGHT };
  }
  const w = Math.max(MIN_CANVAS_DIM, Math.min(MAX_WIDTH, windowWidth));
  const h = Math.max(MIN_CANVAS_DIM, Math.min(MAX_HEIGHT, windowHeight));
  return { w: Math.floor(w), h: Math.floor(h) };
}

function isInsideSecretSilhouette(nx, ny) {
  // Hidden architectural arch / hourglass glyph spanning the diptych
  const dx = Math.abs(nx - 0.5);
  const dy = ny - 0.5;
  if (nx < SECRET_GLYPH_PAD || nx > 1 - SECRET_GLYPH_PAD) return false;
  if (ny < SECRET_GLYPH_PAD || ny > 1 - SECRET_GLYPH_PAD) return false;
  const ring = Math.abs(Math.hypot(dx, dy) - 0.24) < 0.055;
  const arch = dx < 0.12 && dy > -0.26 && dy < 0.26;
  const cut = Math.hypot(dx, dy + 0.06) < 0.075;
  return (ring || arch) && !cut;
}

function buildPlateGraphics() {
  innerW = Math.max(MIN_CANVAS_DIM - PADDING * 2, width - PADDING * 2);
  innerH = Math.max(MIN_CANVAS_DIM - PADDING * 2, height - PADDING * 2);

  plateA = createGraphics(innerW, innerH);
  plateB = createGraphics(innerW, innerH);
  plateC = createGraphics(innerW, innerH);
  paintPlates();
}

function paintPlates() {
  const pal = getColors();
  const cA = color(pal[1]);
  const cB = color(pal[2]);
  const cC = color(pal[3]);
  cA.setAlpha(PLATE_ALPHA);
  cB.setAlpha(PLATE_ALPHA);
  cC.setAlpha(PLATE_ALPHA);

  plateA.clear();
  plateB.clear();
  plateC.clear();
  plateA.noStroke();
  plateB.noStroke();
  plateC.noStroke();

  const panelW = (innerW - DIPTYCH_GAP) * 0.5;
  const cellW = panelW / GRID_COLS;
  const cellH = innerH / GRID_ROWS;

  rngState = SEED;

  for (let panel = 0; panel < 2; panel++) {
    const ox = panel === 0 ? 0 : panelW + DIPTYCH_GAP;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const px = ox + c * cellW;
        const py = r * cellH;
        const nx = (px + cellW * 0.5) / innerW;
        const ny = (py + cellH * 0.5) / innerH;
        const secret = isInsideSecretSilhouette(nx, ny);
        const shapeType = Math.floor(mulberry32Next() * 4);
        const noiseA = mulberry32Next();
        const noiseB = mulberry32Next();
        const pad = Math.min(cellW, cellH) * 0.1;

        // Plate A (Cyan): uniform camouflage rhythm
        if (noiseA < CAMOUFLAGE_NOISE_DENSITY) {
          plateA.fill(cA);
          drawCellShape(plateA, px + pad, py + pad, cellW - pad * 2, cellH - pad * 2, shapeType);
        }

        // Plate B (Magenta): complementary camouflage
        if (noiseB < CAMOUFLAGE_NOISE_DENSITY) {
          plateB.fill(cB);
          drawCellShape(
            plateB,
            px + pad,
            py + pad,
            cellW - pad * 2,
            cellH - pad * 2,
            (shapeType + 1) % 4
          );
        }

        // Plate C (Ochre / Green-luminance channel difference): carries hidden secret!
        if (secret) {
          plateC.fill(cC);
          plateC.rect(px + 1, py + 1, cellW - 2, cellH - 2);
        } else if (mulberry32Next() < 0.18) {
          plateC.fill(cC);
          drawCellShape(plateC, px + pad, py + pad, cellW - pad * 2, cellH - pad * 2, shapeType);
        }
      }
    }
  }
}

function drawCellShape(pg, x, y, w, h, kind) {
  if (kind === 0) {
    pg.rect(x, y, w, h);
  } else if (kind === 1) {
    pg.ellipse(x + w * 0.5, y + h * 0.5, w * 0.9, h * 0.9);
  } else if (kind === 2) {
    pg.triangle(x, y + h, x + w, y + h, x + w * 0.5, y);
  } else {
    pg.rect(x, y + h * 0.25, w, h * 0.5);
  }
}

function startVideoRecordingIfEnabled() {
  if (!RECORD_VIDEO || mediaRecorder) return;
  try {
    const cnv = document.querySelector("canvas");
    if (
      !cnv ||
      typeof cnv.captureStream !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      return;
    }
    const stream = cnv.captureStream(ANIMATION_SPEED);
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    mediaRecorder = new MediaRecorder(stream, { mimeType });
    recordedChunks = [];
    mediaRecorder.ondataavailable = (evt) => {
      if (evt.data && evt.data.size > 0) recordedChunks.push(evt.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${SKETCH_ID}.webm`;
      link.click();
      URL.revokeObjectURL(url);
    };
    mediaRecorder.start();
  } catch (err) {
    mediaRecorder = null;
  }
}

function stopVideoRecordingIfNeeded() {
  if (
    RECORD_VIDEO &&
    mediaRecorder &&
    mediaRecorder.state === "recording" &&
    MAX_FRAMES > 0 &&
    frameCount >= MAX_FRAMES
  ) {
    try {
      mediaRecorder.stop();
    } catch (err) {
      // Ignore stop errors
    }
  }
}

function setup() {
  const dims = computeCanvasSize();
  createCanvas(dims.w, dims.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;
  buildPlateGraphics();
  startVideoRecordingIfEnabled();

  window.addEventListener("mobileviewchange", (evt) => {
    const isMobile =
      evt && evt.detail && typeof evt.detail.mobile === "boolean"
        ? evt.detail.mobile
        : undefined;
    const next = computeCanvasSize(isMobile);
    resizeCanvas(next.w, next.h);
    buildPlateGraphics();
  });
}

function windowResized() {
  const isMobile =
    typeof localStorage !== "undefined" &&
    localStorage.getItem("cc_mobile_view") === "true";
  if (isMobile) return;
  const next = computeCanvasSize(false);
  resizeCanvas(next.w, next.h);
  buildPlateGraphics();
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
  paintPlates();
}

function keyPressed() {
  if (key === "1") isolatedPlate = 1;
  else if (key === "2") isolatedPlate = 2;
  else if (key === "3") isolatedPlate = 3;
}

function keyReleased() {
  if (key === "1" || key === "2" || key === "3") isolatedPlate = 0;
}

function drawRegistrationMark(x, y, col) {
  stroke(col);
  strokeWeight(1);
  noFill();
  circle(x, y, REGISTRATION_MARK_R * 2);
  line(x - REGISTRATION_MARK_R * 1.4, y, x + REGISTRATION_MARK_R * 1.4, y);
  line(x, y - REGISTRATION_MARK_R * 1.4, x, y + REGISTRATION_MARK_R * 1.4);
}

function draw() {
  const pal = getColors();
  background(pal[0]);

  const t = frameCount;
  const cx = width * 0.5;
  const cy = height * 0.5;

  const useMultiply = activePaletteIndex !== 6 && !INVERT_BG;
  push();
  blendMode(useMultiply ? MULTIPLY : BLEND);

  if (isolatedPlate === 0 || isolatedPlate === 1) {
    push();
    translate(
      cx + Math.cos(t * PLATE_DRIFT_SPEED_A) * PLATE_DRIFT_PX,
      cy + Math.sin(t * PLATE_DRIFT_SPEED_A * 0.8) * PLATE_DRIFT_PX * 0.7
    );
    rotate(Math.sin(t * PLATE_DRIFT_SPEED_A * 0.6) * PLATE_ROT_MAX_DEG * DEG_TO_RAD_VAL);
    image(plateA, -innerW * 0.5, -innerH * 0.5);
    pop();
  }

  if (isolatedPlate === 0 || isolatedPlate === 2) {
    push();
    translate(
      cx + Math.sin(t * PLATE_DRIFT_SPEED_B) * PLATE_DRIFT_PX,
      cy + Math.cos(t * PLATE_DRIFT_SPEED_B * 0.9) * PLATE_DRIFT_PX * 0.7
    );
    rotate(-Math.cos(t * PLATE_DRIFT_SPEED_B * 0.5) * PLATE_ROT_MAX_DEG * DEG_TO_RAD_VAL);
    image(plateB, -innerW * 0.5, -innerH * 0.5);
    pop();
  }

  if (isolatedPlate === 0 || isolatedPlate === 3) {
    push();
    translate(
      cx + Math.cos(t * PLATE_DRIFT_SPEED_C + 1.2) * PLATE_DRIFT_PX * 0.5,
      cy + Math.sin(t * PLATE_DRIFT_SPEED_C + 0.4) * PLATE_DRIFT_PX * 0.5
    );
    rotate(Math.sin(t * PLATE_DRIFT_SPEED_C * 0.4) * PLATE_ROT_MAX_DEG * 0.5 * DEG_TO_RAD_VAL);
    image(plateC, -innerW * 0.5, -innerH * 0.5);
    pop();
  }
  pop();

  // Diptych gutter hairline & proof registration crosshairs
  const keyInk = pal[4];
  stroke(keyInk);
  strokeWeight(1);
  noFill();
  rect(PADDING, PADDING, innerW, innerH);
  line(cx, PADDING, cx, PADDING + innerH);

  drawRegistrationMark(PADDING * 0.5, PADDING * 0.5, keyInk);
  drawRegistrationMark(width - PADDING * 0.5, PADDING * 0.5, keyInk);
  drawRegistrationMark(PADDING * 0.5, height - PADDING * 0.5, keyInk);
  drawRegistrationMark(width - PADDING * 0.5, height - PADDING * 0.5, keyInk);

  if (SHOW_GRID) {
    stroke(keyInk);
    strokeWeight(0.5);
    for (let i = 1; i < GRID_COLS; i++) {
      const gx = PADDING + (innerW / GRID_COLS) * i;
      line(gx, PADDING, gx, PADDING + innerH);
    }
    for (let j = 1; j < GRID_ROWS; j++) {
      const gy = PADDING + (innerH / GRID_ROWS) * j;
      line(PADDING, gy, PADDING + innerW, gy);
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas(`${SKETCH_ID}-${nf(frameCount, 4)}`, "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
  stopVideoRecordingIfNeeded();
}
