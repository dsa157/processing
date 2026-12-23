/**
 * Genuary 2027 - Day 07: Dialogue (Grawlix Speech Bubbles)
 * -----------------------------------------------------------------------------
 * Layers comic speech bubbles loaded from `speechbubble.svg` at random
 * positions, scales, and slight rotations, filling each bubble with typical
 * cartoon/comic expletive symbols ("grawlixes"). Bubbles use colors from the
 * active palette, flip horizontally at random (while keeping symbols upright),
 * and animate with a subtle comic-book vibration and occasional symbol shake.
 *
 * Controls:
 *   - Click canvas: Cycle through the 7 color palettes
 *   - Press 'r' or Space: Regenerate layout with a new random seed
 *   - Press 's': Save a PNG snapshot
 *   - Press 'i': Toggle INVERT_BG
 *
 * Version: 2026.12.23.10.16.10
 *
 * Contents:
 *   1. Parameters & Configuration
 *   2. Color Palettes (7 total: 5 Adobe Kuler-inspired, 1 Grayscale, 1 B&W)
 *   3. Global State
 *   4. p5.js Lifecycle (setup, draw, windowResized)
 *   5. SVG Loading & Bubble Generation
 *   6. Rendering Helpers (Halftone BG, Speech Bubble, Grawlix Fill)
 *   7. Interaction Handlers
 */

// =============================================================================
// 1. PARAMETERS & CONFIGURATION
// =============================================================================

// Determinism
let SEED = 270107; // default: 270107

// Canvas & Layout
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 5; // default: 40
let INVERT_BG = false; // default: false

// Animation & Export
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
let RECORD_VIDEO = false; // default: false (records canvas to .webm via MediaRecorder)
const ANIMATION_SPEED = 30; // default: 30 (target FPS)

// Mobile View Preview Dimensions
const MOBILE_VIEW_WIDTH = 390; // default: 390
const MOBILE_VIEW_HEIGHT = 760; // default: 760

// Source SVGs & Geometry (both normalized so body width ≈ 100 units)
const SVG_SOURCES = [
  {
    name: "rect",
    path: "speechbubble.svg",
    nativeTailDir: "left", // tail tip at x=25.32 (< center 50)
    normScale: 1,
    centerX: 50,
    centerY: 50,
    bodyLeft: 0,
    bodyRight: 100,
    bodyTop: 5.44,
    bodyBottom: 78.28,
    tailBottom: 94.56,
    fallbackD:
      "M11.5,5.44h76.999C94.85,5.44,100,10.59,100,16.941v49.837c0,6.354-5.15,11.502-11.501,11.502H54.836  C43.396,91.63,25.32,94.56,25.32,94.56c6.38-6.416,6.891-11.987,5.358-16.279H11.5C5.149,78.28,0,73.132,0,66.778V16.941  C0,10.59,5.149,5.44,11.5,5.44z"
  },
  {
    name: "oval",
    path: "speechbubble2.svg",
    nativeTailDir: "right", // tail tip at x≈470 (> center 256)
    normScale: 100 / 490,
    centerX: 256,
    centerY: 256,
    bodyLeft: 11,
    bodyRight: 501,
    bodyTop: 78.87,
    bodyBottom: 433.14,
    tailBottom: 433.14,
    fallbackD:
      "M465.36,413a85.19,85.19,0,0,1-32.74-22.69,80.51,80.51,0,0,1-5.77-7.31C472.58,350.77,501,305.79,501,256c0-97.83-109.69-177.13-245-177.13S11,158.17,11,256,120.69,433.14,256,433.14c41.61,0,80.8-7.51,115.12-20.75a156.88,156.88,0,0,0,92.64,14.07C470.87,425.37,472,415.6,465.36,413Z"
  }
];
const NORM_BUBBLE_W = 100; // default: 100 (normalized bubble body width)
const NORM_BUBBLE_H = 89.12; // default: 89.12 (normalized max height for layout bounds)

// Bubble Composition
const BUBBLE_COUNT = 100; // default: 24
const BUBBLE_MIN_SCALE = 1.25; // default: 1.25 (multiplied by SVG_VIEW_W)
const BUBBLE_MAX_SCALE = 3.1; // default: 3.1
const FLIP_PROBABILITY = 0.5; // default: 0.5 (used only if TAIL_POINTS_TO_EDGE is false)
const TAIL_POINTS_TO_EDGE = true; // default: true (left-half tails point left, right-half tails point right)
const MAX_ROTATION_DEG = 10; // default: 10 (max +/- tilt in degrees)
const BUBBLE_STROKE_WEIGHT = 3.0; // default: 3.0
const BUBBLE_SHADOW_OFFSET = 6; // default: 6 (comic offset drop shadow in px)
const BUBBLE_BLEED_FACTOR = 0.25; // default: 0.25 (allow slight edge overlap within inner frame)

// Typography & Expletive Symbols (Grawlixes) - single bold line per bubble
const FONT_FAMILY = "Impact, 'Arial Black', 'Trebuchet MS', sans-serif"; // default: "Impact, 'Arial Black', 'Trebuchet MS', sans-serif"
const FONT_WEIGHT = "900"; // default: "900"
const FONT_SIZE_RATIO = 0.44; // default: 0.44 (relative to normalized body height)
const FONT_SIZE_JITTER = 0.14; // default: 0.14 (per-glyph +/- size variance)
const SYMBOL_ROTATION_DEG = 14; // default: 14 (per-glyph +/- tilt)
const SYMBOL_PAD_X = 11; // default: 11 (inner horizontal margin in normalized coords)
const SYMBOL_CHAR_SPACING = 0.72; // default: 0.72 (relative to font size)
const LINE_MIN_SYMBOLS = 3; // default: 3 (min body expletive symbols before ending cap)
const LINE_MAX_SYMBOLS = 5; // default: 5 (max body expletive symbols before ending cap)
const ANGRY_QUESTION_PROBABILITY = 0.3; // default: 0.3 (chance to cap with "?!" instead of "!")
const GRAWLIX_SYMBOLS = ["@", "#", "$", "%", "&", "*"]; // default: classic comic expletive symbols

// Lucide icon grawlixes (24x24 viewBox): spiral (shell), skull, lightning bolt (zap), bomb
const ICON_PROBABILITY = 0.28; // default: 0.28 (chance a body glyph uses a Lucide icon)
const LUCIDE_ICON_SCALE = 0.86; // default: 0.86 (icon visual size relative to font size)
const LUCIDE_STROKE_WIDTH = 2.6; // default: 2.6 (stroke weight in 24x24 icon units)
const LUCIDE_ICONS = {
  // spiral (Lucide: shell)
  shell: {
    paths: [
      "M14 11a2 2 0 1 1-4 0 4 4 0 0 1 8 0 6 6 0 0 1-12 0 8 8 0 0 1 16 0 10 10 0 1 1-20 0 11.93 11.93 0 0 1 2.42-7.22 2 2 0 1 1 3.16 2.44"
    ],
    circles: []
  },
  // skull (Lucide: skull)
  skull: {
    paths: [
      "m12.5 17-.5-1-.5 1h1z",
      "M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z"
    ],
    circles: [
      { cx: 15, cy: 12, r: 1, fill: true },
      { cx: 9, cy: 12, r: 1, fill: true }
    ]
  },
  // lightning bolt (Lucide: zap)
  zap: {
    paths: ["M13 2 3 14h9l-1 8 10-12h-9l1-8z"],
    circles: []
  },
  // bomb (Lucide: bomb)
  bomb: {
    paths: [
      "M14.35 4.65 16.3 2.7a2.41 2.41 0 0 1 3.4 0l1.6 1.6a2.4 2.4 0 0 1 0 3.4l-1.95 1.95",
      "m22 2-1.5 1.5"
    ],
    circles: [{ cx: 11, cy: 13, r: 9, fill: false }]
  }
};
const LUCIDE_ICON_KEYS = Object.keys(LUCIDE_ICONS);

// Visual Polish & Motion
const SHOW_HALFTONE_BG = true; // default: true
const HALFTONE_SPACING = 18; // default: 18
const HALFTONE_MAX_RADIUS = 2.6; // default: 2.6
const BUZZ_AMPLITUDE = 1.6; // default: 1.6 (subtle live vibration px)
const GLYPH_JITTER_RATE = 10; // default: 10 (frames between comic symbol ticks)
const GLYPH_JITTER_PX = 0.9; // default: 0.9
const POP_IN_FRAMES = 6; // default: 6 (staggered entrance per bubble)
const POP_STAGGER = 2; // default: 2 (frame delay between consecutive bubbles)
const USE_GRID_ORDER = false; // default: false (kept for layout experimentation)
const SHOW_GRID = false; // default: false
const GRID_COLS = 4; // default: 4
const GRID_ROWS = 4; // default: 4

// =============================================================================
// 2. COLOR PALETTES
// =============================================================================

let PALETTE_INDEX = 0; // default: 0

const PALETTES = [
  // 0: Pop Art Sunday Funnies (Adobe Kuler-inspired)
  ["#FAF3E0", "#FF3B3F", "#FFD23F", "#00A8E8", "#1B1B1E", "#FF7F11"],
  // 1: Retro Pulp Magazine (Adobe Kuler-inspired)
  ["#F4EAD5", "#D64045", "#E9D985", "#1D3354", "#467599", "#22181C"],
  // 2: Bubblegum Risograph (Adobe Kuler-inspired)
  ["#FFF8F0", "#FF4D8D", "#3A86FF", "#FFBE0B", "#8338EC", "#1A1A2E"],
  // 3: Vintage Diner Comic (Adobe Kuler-inspired)
  ["#F6F1D1", "#0B2027", "#40798C", "#70A9A1", "#C5283D", "#E9724C"],
  // 4: Sunset Zine Overprint (Adobe Kuler-inspired)
  ["#FFF1E6", "#F72585", "#7209B7", "#3A0CA3", "#4CC9F0", "#2B2D42"],
  // 5: Grayscale Newsprint
  ["#F2F2F2", "#D9D9D9", "#BFBFBF", "#8C8C8C", "#4D4D4D", "#1A1A1A"],
  // 6: Pure Black & White
  ["#FFFFFF", "#000000", "#FFFFFF", "#000000", "#FFFFFF", "#000000"]
];

const PALETTE_NAMES = [
  "Pop Art Sunday Funnies",
  "Retro Pulp Magazine",
  "Bubblegum Risograph",
  "Vintage Diner Comic",
  "Sunset Zine Overprint",
  "Grayscale Newsprint",
  "Pure Black & White"
];

// =============================================================================
// 3. GLOBAL STATE
// =============================================================================

let bubblePaths = [];
let lucideIconPaths = {};
let bubbles = [];
let sketchWidth = MAX_WIDTH;
let sketchHeight = MAX_HEIGHT;
let bgHex = "#FAF3E0";
let inkHex = "#1B1B1E";
let animStartFrame = 0;
let mobileViewEnabled = false;
let canvasEl = null;
let mediaRecorder = null;
let recordedChunks = [];
let lastRecordedBlob = null;
let lastRecordedFilename = "";
let isRecordingVideo = false;

// =============================================================================
// 4. p5.js LIFECYCLE
// =============================================================================

function setup() {
  const dims = computeCanvasSize();
  sketchWidth = dims.w;
  sketchHeight = dims.h;

  const cnv = createCanvas(sketchWidth, sketchHeight);
  const stageEl = document.getElementById("sketch-stage") || document.body;
  cnv.parent(stageEl);
  canvasEl = cnv.elt;
  pixelDensity(min(window.devicePixelRatio || 1, 2));
  frameRate(ANIMATION_SPEED);
  angleMode(DEGREES);

  // Initialize Path2D objects immediately with fallbacks so frame 1 is always valid
  bubblePaths = SVG_SOURCES.map(function (src) {
    return new Path2D(src.fallbackD);
  });

  // Pre-compile Lucide icon Path2D objects for fast crisp vector rendering
  LUCIDE_ICON_KEYS.forEach(function (key) {
    lucideIconPaths[key] = LUCIDE_ICONS[key].paths.map(function (d) {
      return new Path2D(d);
    });
  });

  // Attempt to load speechbubble.svg & speechbubble2.svg dynamically
  loadSpeechBubbleSVGs();

  applyPalette();
  generateBubbles();

  // Expose controls for index.html footer (mobile view & video recording)
  window.setMobileView = setMobileView;
  window.dialogueRecorder = {
    start: startVideoRecording,
    stop: stopVideoRecording,
    isRecording: function () {
      return isRecordingVideo;
    },
    getLastBlob: function () {
      return lastRecordedBlob;
    },
    getLastFilename: function () {
      return lastRecordedFilename;
    }
  };

  if (RECORD_VIDEO) {
    startVideoRecording();
  }
}

function draw() {
  applyPalette();
  background(bgHex);

  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;

  push();
  translate(PADDING, PADDING);

  // Clip composition cleanly inside padded frame
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(0, 0, innerW, innerH);
  drawingContext.clip();

  if (SHOW_HALFTONE_BG) {
    drawHalftoneBackground(innerW, innerH);
  }

  if (SHOW_GRID) {
    drawDebugGrid(innerW, innerH);
  }

  for (let i = 0; i < bubbles.length; i++) {
    drawSpeechBubble(bubbles[i], i, innerW, innerH);
  }

  drawingContext.restore();

  // Crisp frame border in ink color
  noFill();
  stroke(inkHex);
  strokeWeight(2);
  rect(0, 0, innerW, innerH);

  pop();

  if (SAVE_FRAMES) {
    saveCanvas("frames/dialogue_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function windowResized() {
  const dims = computeCanvasSize();
  if (dims.w !== width || dims.h !== height) {
    sketchWidth = dims.w;
    sketchHeight = dims.h;
    resizeCanvas(sketchWidth, sketchHeight);
    generateBubbles();
  }
}

function computeCanvasSize() {
  const footerH = 56;
  const availH = max(280, windowHeight - footerH);
  if (mobileViewEnabled) {
    const scaleFit = min(1, windowWidth / MOBILE_VIEW_WIDTH, availH / MOBILE_VIEW_HEIGHT);
    return {
      w: round(MOBILE_VIEW_WIDTH * scaleFit),
      h: round(MOBILE_VIEW_HEIGHT * scaleFit)
    };
  }
  const w = min(windowWidth, MAX_WIDTH);
  const h = min(availH, MAX_HEIGHT);
  return { w: max(w, 280), h: max(h, 280) };
}

function setMobileView(enabled) {
  mobileViewEnabled = Boolean(enabled);
  const dims = computeCanvasSize();
  sketchWidth = dims.w;
  sketchHeight = dims.h;
  resizeCanvas(sketchWidth, sketchHeight);
  generateBubbles();
}

function pickSupportedWebmMime() {
  const candidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm"
  ];
  for (let i = 0; i < candidates.length; i++) {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported(candidates[i])) {
      return candidates[i];
    }
  }
  return "";
}

function startVideoRecording() {
  if (!canvasEl || isRecordingVideo) return false;
  if (!window.MediaRecorder || typeof canvasEl.captureStream !== "function") {
    console.warn("MediaRecorder / captureStream not supported in this browser.");
    return false;
  }

  const stream = canvasEl.captureStream(ANIMATION_SPEED);
  const mimeType = pickSupportedWebmMime();
  const options = mimeType ? { mimeType: mimeType } : undefined;

  recordedChunks = [];
  mediaRecorder = new MediaRecorder(stream, options);

  mediaRecorder.ondataavailable = function (event) {
    if (event.data && event.data.size > 0) {
      recordedChunks.push(event.data);
    }
  };

  mediaRecorder.onstop = function () {
    const blobType = mimeType || "video/webm";
    lastRecordedBlob = new Blob(recordedChunks, { type: blobType });
    lastRecordedFilename = "dialogue_" + SEED + ".webm";
    isRecordingVideo = false;
    RECORD_VIDEO = false;

    const url = URL.createObjectURL(lastRecordedBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = lastRecordedFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);

    if (typeof window.onDialogueRecordingStateChange === "function") {
      window.onDialogueRecordingStateChange(false, lastRecordedFilename);
    }
  };

  mediaRecorder.start();
  isRecordingVideo = true;
  RECORD_VIDEO = true;

  if (typeof window.onDialogueRecordingStateChange === "function") {
    window.onDialogueRecordingStateChange(true, "");
  }
  return true;
}

function stopVideoRecording() {
  if (mediaRecorder && isRecordingVideo) {
    mediaRecorder.stop();
    return true;
  }
  return false;
}

// =============================================================================
// 5. SVG LOADING & BUBBLE GENERATION
// =============================================================================

function loadSpeechBubbleSVGs() {
  SVG_SOURCES.forEach(function (src, idx) {
    fetch(src.path + "?v=" + Date.now(), { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("SVG fetch failed: " + res.status);
        return res.text();
      })
      .then(function (svgText) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(svgText, "image/svg+xml");
        const pathEl = doc.querySelector("path");
        if (pathEl && pathEl.getAttribute("d")) {
          bubblePaths[idx] = new Path2D(pathEl.getAttribute("d"));
        }
      })
      .catch(function () {
        // Falls back silently to src.fallbackD (e.g. under file:// protocol)
        bubblePaths[idx] = new Path2D(src.fallbackD);
      });
  });
}

function applyPalette() {
  const pal = PALETTES[PALETTE_INDEX];
  if (INVERT_BG) {
    bgHex = pal[pal.length - 1];
    inkHex = pal[0];
  } else {
    bgHex = pal[0];
    inkHex = pal[pal.length - 1];
  }
}

function pickContrastColor(fillHex, pal) {
  // Choose a color from the palette with highest perceived luminance contrast
  const fillLum = hexLuminance(fillHex);
  let best = inkHex;
  let bestDiff = abs(fillLum - hexLuminance(inkHex));

  for (let i = 0; i < pal.length; i++) {
    const lum = hexLuminance(pal[i]);
    const diff = abs(fillLum - lum);
    if (diff > bestDiff) {
      bestDiff = diff;
      best = pal[i];
    }
  }
  return best;
}

function hexLuminance(hexStr) {
  const c = color(hexStr);
  return 0.2126 * red(c) + 0.7152 * green(c) + 0.0722 * blue(c);
}

function generateBubbles() {
  randomSeed(SEED);
  noiseSeed(SEED);
  animStartFrame = frameCount;

  const pal = PALETTES[PALETTE_INDEX];
  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;

  bubbles = [];

  for (let i = 0; i < BUBBLE_COUNT; i++) {
    const depthT = i / max(1, BUBBLE_COUNT - 1);
    const scaleVal = lerp(
      BUBBLE_MAX_SCALE,
      BUBBLE_MIN_SCALE,
      pow(depthT, 0.7) * random(0.45, 1.0)
    );
    const scaledW = NORM_BUBBLE_W * scaleVal;
    const scaledH = NORM_BUBBLE_H * scaleVal;

    let cx;
    let cy;
    if (USE_GRID_ORDER) {
      const col = i % GRID_COLS;
      const row = floor(i / GRID_COLS) % GRID_ROWS;
      cx = ((col + 0.5) / GRID_COLS) * innerW + random(-18, 18);
      cy = ((row + 0.5) / GRID_ROWS) * innerH + random(-18, 18);
    } else {
      const bleedX = scaledW * BUBBLE_BLEED_FACTOR;
      const bleedY = scaledH * BUBBLE_BLEED_FACTOR;
      cx = random(scaledW * 0.5 - bleedX, innerW - scaledW * 0.5 + bleedX);
      cy = random(scaledH * 0.5 - bleedY, innerH - scaledH * 0.5 + bleedY);
    }

    const svgIdx = floor(random(SVG_SOURCES.length));
    const src = SVG_SOURCES[svgIdx];
    const onRightHalf = cx >= innerW * 0.5;
    const flipped = TAIL_POINTS_TO_EDGE
      ? src.nativeTailDir === "left"
        ? onRightHalf
        : !onRightHalf
      : random() < FLIP_PROBABILITY;
    const rotDeg = random(-MAX_ROTATION_DEG, MAX_ROTATION_DEG);

    // Pick bubble fill color from active palette
    const fillIdx = floor(random(pal.length));
    const fillHex = pal[fillIdx];
    const glyphHex = pickContrastColor(fillHex, pal);

    // Optional bright comic accent color for exclamation/star glyphs
    const accentCandidates = pal.filter(function (hex) {
      return hex !== fillHex && abs(hexLuminance(hex) - hexLuminance(fillHex)) > 45;
    });
    const accentHex =
      accentCandidates.length > 0
        ? accentCandidates[floor(random(accentCandidates.length))]
        : glyphHex;

    const normBodyH = (src.bodyBottom - src.bodyTop) * src.normScale;
    const normBodyW = (src.bodyRight - src.bodyLeft) * src.normScale;
    // Vertical offset of bubble body center relative to overall SVG center (in normalized units)
    const bodyMidSvgY = (src.bodyTop + src.bodyBottom) * 0.5;
    const textOffsetY = (bodyMidSvgY - src.centerY) * src.normScale;

    const glyphs = generateGlyphLayout(normBodyW, normBodyH, textOffsetY, glyphHex, accentHex);

    bubbles.push({
      cx: cx,
      cy: cy,
      scale: scaleVal,
      svgIdx: svgIdx,
      flipped: flipped,
      rotDeg: rotDeg,
      fillIdx: fillIdx,
      fillHex: fillHex,
      glyphHex: glyphHex,
      accentHex: accentHex,
      phase: random(1000),
      buzzSpeed: random(0.8, 1.6),
      appearFrame: i * POP_STAGGER,
      glyphs: glyphs
    });
  }
}

function generateGlyphLayout(normBodyW, normBodyH, textOffsetY, baseGlyphHex, accentHex) {
  const glyphs = [];
  const bodyCount = floor(random(LINE_MIN_SYMBOLS, LINE_MAX_SYMBOLS + 1));
  const capSymbols = random() < ANGRY_QUESTION_PROBABILITY ? ["?", "!"] : ["!"];
  const lineSymbols = [];

  for (let i = 0; i < bodyCount; i++) {
    if (random() < ICON_PROBABILITY) {
      const iconKey = LUCIDE_ICON_KEYS[floor(random(LUCIDE_ICON_KEYS.length))];
      lineSymbols.push({ type: "icon", iconKey: iconKey });
    } else {
      lineSymbols.push({
        type: "char",
        sym: GRAWLIX_SYMBOLS[floor(random(GRAWLIX_SYMBOLS.length))]
      });
    }
  }
  for (let i = 0; i < capSymbols.length; i++) {
    lineSymbols.push({ type: "char", sym: capSymbols[i] });
  }

  const count = lineSymbols.length;
  const usableW = normBodyW - SYMBOL_PAD_X * 2;
  const maxFontForWidth = usableW / max(1, count * SYMBOL_CHAR_SPACING);
  const baseFontSize = min(normBodyH * FONT_SIZE_RATIO, maxFontForWidth);
  const colStep = baseFontSize * SYMBOL_CHAR_SPACING;
  const totalW = (count - 1) * colStep;
  const startX = -totalW * 0.5;

  for (let i = 0; i < count; i++) {
    const item = lineSymbols[i];
    const isCap = i >= bodyCount;
    const sizeScale = 1 + random(-FONT_SIZE_JITTER, FONT_SIZE_JITTER) + (isCap ? 0.08 : 0);
    const jitterX = random(-colStep * 0.06, colStep * 0.06);
    const jitterY = random(-normBodyH * 0.05, normBodyH * 0.05);
    const rot = random(-SYMBOL_ROTATION_DEG, SYMBOL_ROTATION_DEG);
    const isAccent = isCap || item.type === "icon" || random() < 0.24;

    glyphs.push({
      type: item.type,
      sym: item.sym || "",
      iconKey: item.iconKey || "",
      x: startX + i * colStep + jitterX,
      y: textOffsetY + jitterY,
      size: baseFontSize * sizeScale,
      rot: rot,
      useAccent: isAccent,
      hex: isAccent ? accentHex : baseGlyphHex,
      seed: floor(random(10000))
    });
  }

  return glyphs;
}

// =============================================================================
// 6. RENDERING HELPERS
// =============================================================================

function drawHalftoneBackground(innerW, innerH) {
  const ctx = drawingContext;
  ctx.save();
  ctx.fillStyle = inkHex;
  ctx.globalAlpha = PALETTE_INDEX === 6 ? 0.12 : 0.1;

  for (let y = HALFTONE_SPACING * 0.5; y < innerH; y += HALFTONE_SPACING) {
    for (let x = HALFTONE_SPACING * 0.5; x < innerW; x += HALFTONE_SPACING) {
      const n = noise(x * 0.006, y * 0.006, SEED * 0.01);
      const r = map(n, 0.2, 0.8, 0.5, HALFTONE_MAX_RADIUS, true);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TWO_PI);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawDebugGrid(innerW, innerH) {
  push();
  stroke(inkHex);
  strokeWeight(0.5);
  for (let c = 1; c < GRID_COLS; c++) {
    const x = (c / GRID_COLS) * innerW;
    line(x, 0, x, innerH);
  }
  for (let r = 1; r < GRID_ROWS; r++) {
    const y = (r / GRID_ROWS) * innerH;
    line(0, y, innerW, y);
  }
  pop();
}

function drawSpeechBubble(b) {
  // Staggered comic pop-in animation (replays whenever bubbles are regenerated)
  const localFrame = frameCount - animStartFrame - b.appearFrame;
  if (localFrame < 0) return;

  let popScale = 1;
  if (localFrame < POP_IN_FRAMES) {
    const t = localFrame / POP_IN_FRAMES;
    // Slight comic overshoot
    popScale = 1 + sin(t * 180) * 0.12 * (1 - t) - pow(1 - t, 3);
  }

  const src = SVG_SOURCES[b.svgIdx];
  const path2D = bubblePaths[b.svgIdx];
  if (!path2D) return;

  // Re-sync colors with active palette in case palette cycled on click
  const pal = PALETTES[PALETTE_INDEX];
  const fillHex = pal[b.fillIdx % pal.length];
  const glyphHex = pickContrastColor(fillHex, pal);
  const accentHex = PALETTE_INDEX >= 5 ? glyphHex : b.accentHex;

  // Subtle live comic vibration
  const tick = floor(frameCount / max(1, GLYPH_JITTER_RATE));
  const buzzX = (noise(b.phase, frameCount * 0.06 * b.buzzSpeed) - 0.5) * 2 * BUZZ_AMPLITUDE;
  const buzzY = (noise(b.phase + 40, frameCount * 0.06 * b.buzzSpeed) - 0.5) * 2 * BUZZ_AMPLITUDE;

  const ctx = drawingContext;
  const totalScale = b.scale * popScale;
  const svgStrokeW = BUBBLE_STROKE_WEIGHT / (totalScale * src.normScale);
  const shadowDirX = BUBBLE_SHADOW_OFFSET / totalScale;
  const shadowDirY = BUBBLE_SHADOW_OFFSET / totalScale;

  push();
  translate(b.cx + buzzX, b.cy + buzzY);
  rotate(b.rotDeg);
  scale(totalScale);

  // 1. Draw shadow & fill with optional horizontal flip on ONLY the bubble shape
  ctx.save();
  if (b.flipped) {
    ctx.scale(-1, 1);
  }
  ctx.scale(src.normScale, src.normScale);
  ctx.translate(-src.centerX, -src.centerY);

  // Shadow pass (always offset down-right in unflipped bubble space)
  ctx.save();
  ctx.translate(
    (b.flipped ? -shadowDirX : shadowDirX) / src.normScale,
    shadowDirY / src.normScale
  );
  ctx.fillStyle = inkHex;
  ctx.fill(path2D);
  ctx.restore();

  // Fill pass
  ctx.fillStyle = fillHex;
  ctx.fill(path2D);
  ctx.restore();

  // 2. Draw single-line grawlix text strictly UPRIGHT (outside any flip transform)
  drawGrawlixGlyphs(ctx, b.glyphs, glyphHex, accentHex, tick);

  // 3. Draw crisp comic outline on top (flipped identically to the bubble)
  ctx.save();
  if (b.flipped) {
    ctx.scale(-1, 1);
  }
  ctx.scale(src.normScale, src.normScale);
  ctx.translate(-src.centerX, -src.centerY);
  ctx.strokeStyle = inkHex;
  ctx.lineWidth = svgStrokeW;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke(path2D);
  ctx.restore();

  pop();
}

function drawGrawlixGlyphs(ctx, glyphs, glyphHex, accentHex, tick) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let i = 0; i < glyphs.length; i++) {
    const g = glyphs[i];
    // Discrete staccato tick jitter for lively animated comic rage
    const jx = (sin(g.seed + tick * 73) * GLYPH_JITTER_PX) * 0.5;
    const jy = (cos(g.seed * 1.3 + tick * 59) * GLYPH_JITTER_PX) * 0.5;
    const colHex = g.useAccent ? accentHex : glyphHex;

    ctx.save();
    ctx.translate(g.x + jx, g.y + jy);
    ctx.rotate((g.rot * Math.PI) / 180);

    if (g.type === "icon" && LUCIDE_ICONS[g.iconKey]) {
      drawLucideIcon(ctx, g.iconKey, g.size * LUCIDE_ICON_SCALE, colHex);
    } else {
      ctx.font = FONT_WEIGHT + " " + g.size.toFixed(2) + "px " + FONT_FAMILY;
      ctx.fillStyle = colHex;
      ctx.fillText(g.sym, 0, 0);
    }

    ctx.restore();
  }
}

function drawLucideIcon(ctx, iconKey, iconSize, colHex) {
  const def = LUCIDE_ICONS[iconKey];
  const paths = lucideIconPaths[iconKey];
  if (!def || !paths) return;

  const s = iconSize / 24;
  ctx.save();
  ctx.scale(s, s);
  ctx.translate(-12, -12);
  ctx.strokeStyle = colHex;
  ctx.fillStyle = colHex;
  ctx.lineWidth = LUCIDE_STROKE_WIDTH;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (let i = 0; i < paths.length; i++) {
    ctx.stroke(paths[i]);
  }
  for (let i = 0; i < def.circles.length; i++) {
    const c = def.circles[i];
    ctx.beginPath();
    ctx.arc(c.cx, c.cy, c.r, 0, TWO_PI);
    if (c.fill) {
      ctx.fill();
    } else {
      ctx.stroke();
    }
  }
  ctx.restore();
}

// =============================================================================
// 7. INTERACTION HANDLERS
// =============================================================================

function mousePressed() {
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  applyPalette();
  generateBubbles();

  // Expose controls for index.html footer (mobile view & video recording)
  window.setMobileView = setMobileView;
  window.dialogueRecorder = {
    start: startVideoRecording,
    stop: stopVideoRecording,
    isRecording: function () {
      return isRecordingVideo;
    },
    getLastBlob: function () {
      return lastRecordedBlob;
    },
    getLastFilename: function () {
      return lastRecordedFilename;
    }
  };

  if (RECORD_VIDEO) {
    startVideoRecording();
  }
}

function keyPressed() {
  if (key === "r" || key === "R" || key === " ") {
    SEED = floor(random(1, 9999999));
    generateBubbles();
  } else if (key === "s" || key === "S") {
    saveCanvas("dialogue_" + SEED, "png");
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
    applyPalette();
  }
}
