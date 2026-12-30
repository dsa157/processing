/*
 * Pointer-Speed Woodcut Hatcher
 * Genuary 2027 — Day 13: Human Powered Randomness (Idea 1-18)
 *
 * Concept:
 * An asymmetric, corner-weighted composition styled after Dadaist woodcuts.
 * Every pointer trajectory lays down parallel burin-hatched strokes
 * perpendicular to movement. Instantaneous speed variance controls gouge
 * spacing, stroke length, and rough ink-bite texture, weaving chaotic
 * directional cross-hatching into sculptural tonal form on a palimpsest.
 *
 * Controls:
 * - Move / drag mouse : Carve fresh woodcut hatch passes from pointer speed
 * - Click canvas      : Cycle color palette
 * - Key 'r' / 'R'     : Re-seed asymmetric starter gestures
 * - Key 'c' / 'C'     : Clear canvas and start fresh
 * - Key 'g' / 'G'     : Toggle faint composition guide grid
 * - Key 'i' / 'I'     : Invert background value
 *
 * Version: 2026.12.30.12.17.41
 */

// === CONFIGURATION & PARAMETERS ===
let SEED = 131801;              // default: 131801
let MAX_WIDTH = 800;            // default: 800
let MAX_HEIGHT = 800;           // default: 800
let PADDING = 40;               // default: 40
let INVERT_BG = false;          // default: false
let MAX_FRAMES = 900;           // default: 900
let SAVE_FRAMES = false;        // default: false
let ANIMATION_SPEED = 30;       // default: 30
let RECORD_VIDEO = false;       // default: false
let PALETTE_INDEX = 0;          // default: 0
let SHOW_GRID = false;          // default: false

let HATCH_MIN_SPACING = 3.2;    // default: 3.2
let HATCH_MAX_SPACING = 11.5;   // default: 11.5
let HATCH_MIN_LEN = 18;         // default: 18
let HATCH_MAX_LEN = 96;         // default: 96
let HATCH_WEIGHT_MIN = 1.0;     // default: 1.0
let HATCH_WEIGHT_MAX = 4.6;     // default: 4.6
let INK_BITE_PROB = 0.24;       // default: 0.24
let GRAIN_COUNT = 2600;         // default: 2600
let SPEED_SMOOTHING = 0.35;     // default: 0.35
let MAX_STORED_GOUGES = 4800;   // default: 4800

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure Black & White
const PALETTES = [
  // 0: Dada Ochre & Relief Ink
  { name: "Dada Ochre", bg: "#EFE8D8", inks: ["#171512", "#3B3126", "#9E3B28", "#C88E2B", "#6D6557"] },
  // 1: Prussian Woodblock
  { name: "Prussian Woodblock", bg: "#EAE6DC", inks: ["#112333", "#264B63", "#B54D32", "#557A82", "#1A1917"] },
  // 2: Terracotta Press
  { name: "Terracotta Press", bg: "#F4EDE2", inks: ["#231918", "#A63D2F", "#D97F3A", "#4A615B", "#6E5245"] },
  // 3: Nocturne Engraving
  { name: "Nocturne Engraving", bg: "#141619", inks: ["#EFE9DA", "#D49B54", "#8FA3A6", "#B84E3E", "#5A656B"] },
  // 4: Bauhaus Vermilion
  { name: "Bauhaus Vermilion", bg: "#F2EFE9", inks: ["#121212", "#C93529", "#24547A", "#D69E2E", "#4A4A48"] },
  // 5: Grayscale
  { name: "Grayscale", bg: "#E8E8E8", inks: ["#141414", "#363636", "#5E5E5E", "#888888", "#222222"] },
  // 6: Pure Black & White
  { name: "Pure Black & White", bg: "#FFFFFF", inks: ["#000000", "#000000", "#000000", "#000000", "#000000"] }
];

// === STATE ===
let gouges = [];
let grainSeeds = [];
let prevPtrX = null;
let prevPtrY = null;
let smoothSpeed = 0;
let prevSpeed = 0;
let travelAccum = 0;
let activeInkSlot = 0;
let needsFullRedraw = true;
let bgLayer = null;
let pointerActiveInCanvas = false;
let pressStartX = 0;
let pressStartY = 0;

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
  if (!INVERT_BG) {
    return { bg: p.bg, inks: p.inks };
  }
  return { bg: p.inks[0], inks: [p.bg, p.inks[2] || p.bg, p.inks[3] || p.bg, p.inks[1] || p.bg, p.bg] };
}

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  frameRate(ANIMATION_SPEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  const sz = getTargetSize();
  createCanvas(sz.w, sz.h);
  pixelDensity(1);

  window.addEventListener("mobileviewchange", handleViewportResize);

  initGrainSeeds();
  seedInitialGestures();
  rebuildBgLayer();
  needsFullRedraw = true;
}

function handleViewportResize() {
  const sz = getTargetSize();
  if (sz.w !== width || sz.h !== height) {
    resizeCanvas(sz.w, sz.h);
    rebuildBgLayer();
    needsFullRedraw = true;
  }
}

function windowResized() {
  handleViewportResize();
}

function initGrainSeeds() {
  grainSeeds = [];
  for (let i = 0; i < GRAIN_COUNT; i++) {
    grainSeeds.push({
      nx: random(1),
      ny: random(1),
      len: random(1.5, 9),
      ang: random(-0.22, 0.22),
      alpha: random(8, 26),
      dark: random(1) < 0.72
    });
  }
}

function rebuildBgLayer() {
  const pal = getActivePalette();
  bgLayer = createGraphics(width, height);
  bgLayer.pixelDensity(1);
  bgLayer.background(pal.bg);

  // Subtle vertical wood-grain fibers on the print block paper
  const isLight = brightness(color(pal.bg)) > 50;
  for (let i = 0; i < grainSeeds.length; i++) {
    const g = grainSeeds[i];
    const gx = g.nx * width;
    const gy = g.ny * height;
    const tone = g.dark ? (isLight ? 30 : 230) : (isLight ? 255 : 0);
    bgLayer.stroke(tone, g.alpha * 0.55);
    bgLayer.strokeWeight(0.8);
    bgLayer.line(gx, gy, gx + cos(g.ang) * g.len, gy + sin(g.ang) * g.len);
  }

  // Asymmetric Dadaist press margin frame
  bgLayer.noFill();
  bgLayer.stroke(isLight ? 25 : 225, 38);
  bgLayer.strokeWeight(1);
  bgLayer.rect(PADDING * 0.65, PADDING * 0.65, width - PADDING * 1.3, height - PADDING * 1.3);
}

function pushGouge(nx, ny, dirX, dirY, speedVal, varianceVal, inkSlot) {
  // Perpendicular to movement
  const perpX = -dirY;
  const perpY = dirX;
  const speedNorm = constrain(speedVal / 42, 0, 1);
  const varNorm = constrain(varianceVal / 18, 0, 1);

  const halfLen = lerp(HATCH_MAX_LEN, HATCH_MIN_LEN, speedNorm * 0.72) * (0.55 + random(0.65));
  const weight = lerp(HATCH_WEIGHT_MAX, HATCH_WEIGHT_MIN, speedNorm * 0.68) * (0.75 + varNorm * 0.6);
  const nibCount = random(1) < INK_BITE_PROB + varNorm * 0.25 ? 2 : 1;
  const angleJitter = (random(-1, 1) * (0.04 + varNorm * 0.16));

  const ca = cos(angleJitter);
  const sa = sin(angleJitter);
  const jx = perpX * ca - perpY * sa;
  const jy = perpX * sa + perpY * ca;

  // Compute chips / ink-bite gaps along the burin cut
  const chips = [];
  const chipTotal = Math.floor(random(1, 3 + varNorm * 2));
  for (let c = 0; c < chipTotal; c++) {
    chips.push({
      t: random(0.12, 0.88),
      span: random(0.03, 0.11 + varNorm * 0.08)
    });
  }

  gouges.push({
    nx,
    ny,
    dx: jx,
    dy: jy,
    len: halfLen,
    w: weight,
    inkSlot,
    nibCount,
    chips,
    taperA: random(0.6, 1.0),
    taperB: random(0.6, 1.0),
    roughSeed: random(1000)
  });

  if (gouges.length > MAX_STORED_GOUGES) {
    gouges.shift();
  }
}

function seedInitialGestures() {
  gouges = [];
  // Weighted toward bottom-left and sweeping diagonally upward-right for Dadaist tension
  const paths = [
    { x0: 0.11, y0: 0.86, x1: 0.56, y1: 0.34, cx: 0.22, cy: 0.42, steps: 95, ink: 0, speedBase: 14 },
    { x0: 0.18, y0: 0.72, x1: 0.84, y1: 0.79, cx: 0.46, cy: 0.91, steps: 88, ink: 1, speedBase: 22 },
    { x0: 0.62, y0: 0.18, x1: 0.86, y1: 0.62, cx: 0.92, cy: 0.30, steps: 64, ink: 2, speedBase: 10 },
    { x0: 0.08, y0: 0.52, x1: 0.44, y1: 0.88, cx: 0.15, cy: 0.82, steps: 68, ink: 3, speedBase: 28 },
    { x0: 0.35, y0: 0.22, x1: 0.72, y1: 0.55, cx: 0.62, cy: 0.14, steps: 58, ink: 4, speedBase: 18 }
  ];

  for (let pIdx = 0; pIdx < paths.length; pIdx++) {
    const path = paths[pIdx];
    let lx = path.x0;
    let ly = path.y0;
    let lastSpd = path.speedBase;
    let acc = 0;

    for (let i = 1; i <= path.steps; i++) {
      const t = i / path.steps;
      const omt = 1 - t;
      const wobble = (noise(pIdx * 13.7 + t * 5.2) - 0.5) * 0.032;
      const px = omt * omt * path.x0 + 2 * omt * t * path.cx + t * t * path.x1 + wobble;
      const py = omt * omt * path.y0 + 2 * omt * t * path.cy + t * t * path.y1 - wobble * 0.8;

      const ddx = (px - lx) * MAX_WIDTH;
      const ddy = (py - ly) * MAX_HEIGHT;
      const seg = Math.hypot(ddx, ddy);
      if (seg > 0.001) {
        const fakeSpd = path.speedBase * (0.45 + 1.45 * Math.abs(sin(t * PI * 3.1 + pIdx)));
        const spdVar = Math.abs(fakeSpd - lastSpd);
        lastSpd = fakeSpd;
        acc += seg;

        const targetGap = lerp(HATCH_MIN_SPACING, HATCH_MAX_SPACING, constrain(fakeSpd / 40, 0, 1));
        if (acc >= targetGap) {
          pushGouge(px, py, ddx / seg, ddy / seg, fakeSpd, spdVar, path.ink);
          acc = 0;
        }
      }
      lx = px;
      ly = py;
    }
  }
}

function drawSingleGouge(g, pal) {
  const cx = g.nx * width;
  const cy = g.ny * height;
  const scaleRef = Math.min(width, height) / MAX_WIDTH;
  const half = g.len * 0.5 * scaleRef;
  const inkHex = pal.inks[g.inkSlot % pal.inks.length];

  stroke(inkHex);
  strokeCap(SQUARE);

  for (let n = 0; n < g.nibCount; n++) {
    const offset = n === 0 ? 0 : (g.w * 1.45);
    const ox = -g.dy * offset;
    const oy = g.dx * offset;

    strokeWeight(Math.max(0.7, g.w * (n === 0 ? 1.0 : 0.45)));

    // Sort chips along [0, 1] to draw broken woodcut burin scars
    const segments = [];
    let cursor = 0;
    const sorted = g.chips.slice().sort((a, b) => a.t - b.t);
    for (let c = 0; c < sorted.length; c++) {
      const s0 = sorted[c].t - sorted[c].span * 0.5;
      const s1 = sorted[c].t + sorted[c].span * 0.5;
      if (s0 > cursor + 0.02) {
        segments.push([cursor, Math.min(1, s0)]);
      }
      cursor = Math.max(cursor, s1);
    }
    if (cursor < 0.98) {
      segments.push([cursor, 1]);
    }

    for (let s = 0; s < segments.length; s++) {
      const u0 = lerp(-half * g.taperA, half * g.taperB, segments[s][0]);
      const u1 = lerp(-half * g.taperA, half * g.taperB, segments[s][1]);
      line(
        cx + ox + g.dx * u0,
        cy + oy + g.dy * u0,
        cx + ox + g.dx * u1,
        cy + oy + g.dy * u1
      );
    }
  }
}

function drawGuideGrid(pal) {
  const isLight = brightness(color(pal.bg)) > 50;
  stroke(isLight ? 40 : 220, 40);
  strokeWeight(1);
  const cols = 6;
  const rows = 6;
  for (let i = 1; i < cols; i++) {
    const x = (width / cols) * i;
    line(x, 0, x, height);
  }
  for (let j = 1; j < rows; j++) {
    const y = (height / rows) * j;
    line(0, y, width, y);
  }
}

function drawStampMark(pal) {
  // Subtle Dadaist block registration stamp in lower-right corner
  const rx = width - PADDING * 0.9;
  const ry = height - PADDING * 0.9;
  stroke(pal.inks[0]);
  strokeWeight(1.2);
  noFill();
  line(rx - 10, ry, rx + 4, ry);
  line(rx, ry - 10, rx, ry + 4);
  noStroke();
  fill(pal.inks[activeInkSlot % pal.inks.length]);
  rect(rx - 14, ry - 14, 5, 5);
}

function samplePointerEntropy() {
  const inBounds = mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  if (!inBounds) {
    prevPtrX = null;
    prevPtrY = null;
    pointerActiveInCanvas = false;
    return;
  }

  if (prevPtrX === null || prevPtrY === null) {
    prevPtrX = mouseX;
    prevPtrY = mouseY;
    pointerActiveInCanvas = true;
    return;
  }

  const dx = mouseX - prevPtrX;
  const dy = mouseY - prevPtrY;
  const distMoved = Math.hypot(dx, dy);

  if (distMoved > 1.2) {
    smoothSpeed = lerp(smoothSpeed, distMoved, SPEED_SMOOTHING);
    const speedVariance = Math.abs(distMoved - prevSpeed);
    prevSpeed = distMoved;
    travelAccum += distMoved;

    const spacing = lerp(HATCH_MIN_SPACING, HATCH_MAX_SPACING, constrain(smoothSpeed / 40, 0, 1));
    if (travelAccum >= spacing) {
      const steps = Math.min(4, Math.floor(travelAccum / spacing));
      for (let s = 0; s < steps; s++) {
        const frac = (s + 1) / steps;
        const gx = lerp(prevPtrX, mouseX, frac);
        const gy = lerp(prevPtrY, mouseY, frac);
        const slot = mouseIsPressed ? ((activeInkSlot + 1) % 5) : activeInkSlot;
        pushGouge(gx / width, gy / height, dx / distMoved, dy / distMoved, smoothSpeed, speedVariance, slot);
        drawSingleGouge(gouges[gouges.length - 1], getActivePalette());
      }
      travelAccum = 0;
    }

    prevPtrX = mouseX;
    prevPtrY = mouseY;
  } else {
    smoothSpeed *= 0.88;
  }
}

function draw() {
  const pal = getActivePalette();

  if (needsFullRedraw) {
    image(bgLayer, 0, 0);
    for (let i = 0; i < gouges.length; i++) {
      drawSingleGouge(gouges[i], pal);
    }
    if (SHOW_GRID) {
      drawGuideGrid(pal);
    }
    drawStampMark(pal);
    needsFullRedraw = false;
  }

  samplePointerEntropy();

  if (SAVE_FRAMES) {
    saveCanvas(`woodcut-hatcher-${nf(frameCount, 4)}`, "png");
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
  pressStartX = mouseX;
  pressStartY = mouseY;
  activeInkSlot = (activeInkSlot + 1) % 5;
}

function mouseReleased(event) {
  if (!event || !event.target || event.target.tagName !== "CANVAS") {
    return;
  }
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) {
    return;
  }
  // Short click (not a long drag) cycles the palette and re-prints the block
  if (dist(pressStartX, pressStartY, mouseX, mouseY) < 6) {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    rebuildBgLayer();
    needsFullRedraw = true;
  }
}

function keyPressed() {
  if (key === "r" || key === "R") {
    SEED = (SEED + 7919) % 999999;
    randomSeed(SEED);
    noiseSeed(SEED);
    seedInitialGestures();
    rebuildBgLayer();
    needsFullRedraw = true;
  } else if (key === "c" || key === "C") {
    gouges = [];
    rebuildBgLayer();
    needsFullRedraw = true;
  } else if (key === "b" || key === "B") {
    const pal = getActivePalette();
    activeInkSlot = (activeInkSlot + 1) % pal.inks.length;
    needsFullRedraw = true;
  } else if (key >= "1" && key <= "5") {
    const pal = getActivePalette();
    activeInkSlot = Math.min(pal.inks.length - 1, parseInt(key, 10) - 1);
    needsFullRedraw = true;
  } else if (key === "g" || key === "G") {
    SHOW_GRID = !SHOW_GRID;
    needsFullRedraw = true;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
    rebuildBgLayer();
    needsFullRedraw = true;
  }
}
