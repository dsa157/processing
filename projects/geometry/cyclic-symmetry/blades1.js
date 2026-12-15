/**
 * ============================================================================
 * Cyclic Symmetry — Kinetic Sculpture (David C. Roy Inspired)
 * ============================================================================
 * Version: 2026.12.15.15.07.00
 *
 * Description:
 *   Flat-graphic, bold optical moire kinetic sculpture demonstrating cyclic
 *   symmetry (Cn) with multi-layer counter-rotating sculpted blades, switchable
 *   motion dynamics (constant, oscillating reversal, spring-escapement), and
 *   three switchable boolean intersection engines (global offscreen boolean
 *   compositing, per-layer Porter-Duff boolean ops, and canvas blend modes).
 *
 * Keyboard Shortcuts:
 *   [Space]   Pause / Resume animation
 *   [1][2][3] Switch BOOLEAN_ENGINE: 1=global, 2=per_layer, 3=blend
 *   [B]       Cycle active boolean op (global) or blend mode (blend)
 *   [M]       Cycle MOTION_MODE: constant -> oscillate -> spring
 *   [P]       Cycle PALETTE_INDEX (0..6)
 *   [I]       Toggle INVERT_BG
 *   [S]       Cycle curated sculpture blade-shape presets
 *   [G]       Toggle SHOW_GRID (polar cyclic symmetry guide)
 *   [R]       Reset layer angles and spring simulation state
 *   [E]       Export single PNG frame
 *   [H]       Log current parameters & shortcuts to browser console
 *
 * Contents:
 *   1. Color Palettes (5 Adobe Kuler + 1 Grayscale + 1 Pure B&W)
 *   2. Global Configuration & Layer Parameters (CONFIG)
 *   3. Runtime State & Offscreen Buffers
 *   4. p5.js Lifecycle (setup, draw)
 *   5. Motion Dynamics Engine (constant, oscillate, spring)
 *   6. Boolean Compositing Engines (global, per_layer, blend)
 *   7. Blade Geometry Library (8 David C. Roy Inspired Shapes)
 *   8. Hub, Rim & Polar Reference Grid
 *   9. Color Helpers & Keyboard Controls
 * ============================================================================
 */

// ============================================================================
// 1. Color Palettes (5 Adobe Kuler + 1 Grayscale + 1 Pure B&W)
// ============================================================================
// Palette 0: Bauhaus Vermilion   (Adobe Kuler — bold Swiss poster contrast)
// Palette 1: Kinetic Terracotta  (Adobe Kuler — warm studio wood & cobalt)
// Palette 2: Op-Art Ultramarine  (Adobe Kuler — electric indigo & acid lime)
// Palette 3: Mid-Century Ochre   (Adobe Kuler — mustard, teal, espresso, cream)
// Palette 4: Nocturne Coral      (Adobe Kuler — deep plum, coral, mint, ivory)
// Palette 5: Architectural Gray  (Grayscale — 5-step tonal ramp)
// Palette 6: Pure Black & White  (Pure B&W — maximum optical moire contrast)
const PALETTES = [
  // 0: Bauhaus Vermilion
  ['#F4EFE6', '#E63946', '#1D3557', '#F4A261', '#111111'],
  // 1: Kinetic Terracotta
  ['#FAF3E0', '#C8553D', '#2A4D69', '#E9B44C', '#1C1B18'],
  // 2: Op-Art Ultramarine
  ['#0B1026', '#3A86FF', '#FF006E', '#CCFF00', '#F8F9FA'],
  // 3: Mid-Century Ochre
  ['#F2E9DC', '#D97706', '#0F766E', '#991B1B', '#1F2937'],
  // 4: Nocturne Coral
  ['#161224', '#FF6B6B', '#4ECDC4', '#FFE66D', '#F7F4EA'],
  // 5: Architectural Gray (Grayscale)
  ['#F2F2F2', '#1A1A1A', '#595959', '#999999', '#CCCCCC'],
  // 6: Pure Black & White
  ['#FFFFFF', '#000000', '#000000', '#FFFFFF', '#000000'],
];

const PALETTE_NAMES = [
  'Bauhaus Vermilion',
  'Kinetic Terracotta',
  'Op-Art Ultramarine',
  'Mid-Century Ochre',
  'Nocturne Coral',
  'Architectural Gray',
  'Pure Black & White',
];

// ============================================================================
// 2. Global Configuration & Layer Parameters (CONFIG)
// ============================================================================
const CONFIG = {
  // --- Determinism ---
  GLOBAL_SEED: 42,                  // default: 42

  // --- Canvas & Layout ---
  // Preset: 'desktop' (800x800) or 'mobile' (480x800)
  CANVAS_PRESET: 'desktop',         // default: 'desktop'
  DESKTOP_WIDTH: 800,               // default: 800
  DESKTOP_HEIGHT: 800,              // default: 800
  MOBILE_WIDTH: 480,                // default: 480
  MOBILE_HEIGHT: 800,               // default: 800
  PADDING: 40,                      // default: 40
  PIXEL_DENSITY: 2,                 // default: 2

  // --- Animation & Export ---
  MAX_FRAMES: 900,                  // default: 900
  SAVE_FRAMES: false,               // default: false
  ANIMATION_SPEED: 30,              // default: 30 (target FPS)
  GLOBAL_SPEED_SCALE: 1.0,          // default: 1.0 (overall time multiplier)

  // --- Palette & Background ---
  PALETTE_INDEX: 0,                 // default: 0 (0..6)
  BG_COLOR_INDEX: 0,                // default: 0 (index inside active palette)
  INVERT_BG: false,                 // default: false
  INTERSECTION_COLOR_INDEX: 3,      // default: 3 (accent color for overlaps)

  // --- Motion Dynamics ---
  // Options: 'constant' | 'oscillate' | 'spring'
  MOTION_MODE: 'oscillate',         // default: 'oscillate'

  // --- Boolean Intersection Engine ---
  // Options: 'global' | 'per_layer' | 'blend'
  BOOLEAN_ENGINE: 'global',         // default: 'global'

  // Used when BOOLEAN_ENGINE === 'global':
  // Options: 'OVERLAP_HIGHLIGHT' | 'XOR' | 'INTERSECT' | 'SUBTRACT' | 'UNION'
  GLOBAL_BOOLEAN_OP: 'XOR',         // default: 'XOR'

  // Used when BOOLEAN_ENGINE === 'global' && GLOBAL_BOOLEAN_OP === 'OVERLAP_HIGHLIGHT':
  // Options: 'accent' | 'invert_bg' | 'palette_last'
  INTERSECTION_COLOR_MODE: 'accent', // default: 'accent'

  // Used when BOOLEAN_ENGINE === 'blend':
  // Options: 'DIFFERENCE' | 'EXCLUSION' | 'MULTIPLY' | 'SCREEN' | 'HARD_LIGHT' | 'BLEND'
  GLOBAL_BLEND_MODE: 'EXCLUSION',   // default: 'EXCLUSION'
  USE_PER_LAYER_BLEND: false,       // default: false (if true, uses each layer's blendMode)

  // --- Structural Framing & Guides ---
  SHOW_HUB: true,                   // default: true
  HUB_RADIUS_RATIO: 0.065,          // default: 0.065 (fraction of max sculpture radius)
  HUB_RING_RATIO: 0.032,            // default: 0.032 (inner hub cutout)
  SHOW_OUTER_RING: false,           // default: false
  OUTER_RING_WEIGHT: 3,             // default: 3
  SHOW_GRID: false,                 // default: false (polar symmetry reference grid)
  GRID_DIVISIONS: 24,               // default: 24 (radial spokes when SHOW_GRID is true)
  GRID_RINGS: 6,                    // default: 6 (concentric rings when SHOW_GRID is true)

  // --- Geometry Resolution ---
  BLADE_CURVE_STEPS: 28,            // default: 28 (smoothness along each curved blade)

  // --- Sculptural Layers ---
  // Available bladeShape values:
  //   'crescent' | 'scurve' | 'fin' | 'ribbed_arc' |
  //   'teardrop' | 'spiral_ribbon' | 'fork' | 'chevron_vane'
  //
  // Available per-layer booleanOp values (used in BOOLEAN_ENGINE === 'per_layer'):
  //   'UNION' | 'INTERSECT' | 'SUBTRACT' | 'REVERSE_SUBTRACT' | 'XOR'
  LAYERS: [
    {
      name: 'Back Wheel',
      enabled: true,                // default: true
      bladeShape: 'crescent',       // default: 'crescent'
      bladeCount: 16,               // default: 16 (cyclic symmetry order Cn)
      direction: 1,                 // default: 1 (1 = CW, -1 = CCW)
      speed: 0.32,                  // default: 0.32 (rad/sec in constant mode)
      innerRadiusRatio: 0.10,       // default: 0.10
      outerRadiusRatio: 0.98,       // default: 0.98
      bladeWidth: 0.56,             // default: 0.56 (0.1..1.2 relative to sector angle)
      bladeCurvature: 48,           // default: 48 (degrees of sweep)
      hollowCutout: 0.38,           // default: 0.38 (0 = solid, 0.1..0.85 = inner slot)
      phaseOffsetDeg: 0,            // default: 0
      paletteColorIndex: 1,         // default: 1
      strokeOnly: false,            // default: false
      strokeWeight: 3,              // default: 3
      booleanOp: 'UNION',           // default: 'UNION' (base layer)
      blendMode: 'EXCLUSION',       // default: 'EXCLUSION'
      // Oscillate mode parameters
      oscAmplitudeDeg: 145,         // default: 145
      oscPeriodSec: 11.0,           // default: 11.0
      oscDwell: 1.6,                // default: 1.6 (higher = longer pause at reversals)
      // Spring-escapement mode parameters
      springImpulse: 1.85,          // default: 1.85 (kick impulse rad/sec)
      springDamping: 0.965,         // default: 0.965 (per-frame velocity retention)
      springRestoring: 0.85,        // default: 0.85 (torsion spring stiffness)
      escapementIntervalSec: 3.4,   // default: 3.4 (seconds between escapement ticks)
    },
    {
      name: 'Middle Wheel',
      enabled: true,                // default: true
      bladeShape: 'scurve',         // default: 'scurve'
      bladeCount: 16,               // default: 16
      direction: -1,                // default: -1
      speed: 0.44,                  // default: 0.44
      innerRadiusRatio: 0.10,       // default: 0.10
      outerRadiusRatio: 0.88,       // default: 0.88
      bladeWidth: 0.50,             // default: 0.50
      bladeCurvature: -54,          // default: -54
      hollowCutout: 0.0,            // default: 0.0
      phaseOffsetDeg: 11.25,        // default: 11.25
      paletteColorIndex: 2,         // default: 2
      strokeOnly: false,            // default: false
      strokeWeight: 3,              // default: 3
      booleanOp: 'XOR',             // default: 'XOR'
      blendMode: 'DIFFERENCE',      // default: 'DIFFERENCE'
      // Oscillate mode parameters
      oscAmplitudeDeg: 165,         // default: 165
      oscPeriodSec: 9.2,            // default: 9.2
      oscDwell: 1.4,                // default: 1.4
      // Spring-escapement mode parameters
      springImpulse: 2.15,          // default: 2.15
      springDamping: 0.962,         // default: 0.962
      springRestoring: 1.05,        // default: 1.05
      escapementIntervalSec: 2.8,   // default: 2.8
    },
    {
      name: 'Front Accent Wheel',
      enabled: true,                // default: true
      bladeShape: 'ribbed_arc',     // default: 'ribbed_arc'
      bladeCount: 8,                // default: 8
      direction: 1,                 // default: 1
      speed: 0.22,                  // default: 0.22
      innerRadiusRatio: 0.12,       // default: 0.12
      outerRadiusRatio: 0.68,       // default: 0.68
      bladeWidth: 0.46,             // default: 0.46
      bladeCurvature: 62,           // default: 62
      hollowCutout: 0.48,           // default: 0.48
      phaseOffsetDeg: 22.5,         // default: 22.5
      paletteColorIndex: 3,         // default: 3
      strokeOnly: false,            // default: false
      strokeWeight: 2.5,            // default: 2.5
      booleanOp: 'SUBTRACT',        // default: 'SUBTRACT'
      blendMode: 'EXCLUSION',       // default: 'EXCLUSION'
      // Oscillate mode parameters
      oscAmplitudeDeg: 110,         // default: 110
      oscPeriodSec: 13.5,           // default: 13.5
      oscDwell: 1.9,                // default: 1.9
      // Spring-escapement mode parameters
      springImpulse: 1.45,          // default: 1.45
      springDamping: 0.972,         // default: 0.972
      springRestoring: 0.65,        // default: 0.65
      escapementIntervalSec: 4.1,   // default: 4.1
    },
  ],
};

// Curated shape presets cycled with [S]
const SHAPE_PRESETS = [
  ['crescent', 'scurve', 'ribbed_arc'],
  ['spiral_ribbon', 'spiral_ribbon', 'teardrop'],
  ['fin', 'fork', 'chevron_vane'],
  ['ribbed_arc', 'crescent', 'fork'],
  ['teardrop', 'scurve', 'spiral_ribbon'],
];

const GLOBAL_BOOLEAN_OPS = ['XOR', 'OVERLAP_HIGHLIGHT', 'INTERSECT', 'SUBTRACT', 'UNION'];
const GLOBAL_BLEND_MODES = ['EXCLUSION', 'DIFFERENCE', 'MULTIPLY', 'SCREEN', 'HARD_LIGHT', 'BLEND'];
const MOTION_MODES = ['constant', 'oscillate', 'spring'];

// ============================================================================
// 3. Runtime State & Offscreen Buffers
// ============================================================================
let canvasW = CONFIG.DESKTOP_WIDTH;
let canvasH = CONFIG.DESKTOP_HEIGHT;
let sculptureRadius = 360;

let isPaused = false;
let simTimeSec = 0;
let activeShapePresetIndex = 0;

let layerStates = [];
let layerBuffers = [];
let compositeBuffer = null;
let scratchBuffer = null;
let overlapBuffer = null;

// ============================================================================
// 4. p5.js Lifecycle (setup, draw)
// ============================================================================
function setup() {
  randomSeed(CONFIG.GLOBAL_SEED);
  noiseSeed(CONFIG.GLOBAL_SEED);

  if (CONFIG.CANVAS_PRESET === 'mobile') {
    canvasW = CONFIG.MOBILE_WIDTH;
    canvasH = CONFIG.MOBILE_HEIGHT;
  } else {
    canvasW = CONFIG.DESKTOP_WIDTH;
    canvasH = CONFIG.DESKTOP_HEIGHT;
  }

  pixelDensity(CONFIG.PIXEL_DENSITY);

  const cnv = createCanvas(canvasW, canvasH);
  const holder = document.getElementById('sketch-holder');
  if (holder) {
    cnv.parent(holder);
  }

  frameRate(CONFIG.ANIMATION_SPEED);
  sculptureRadius = Math.min(canvasW, canvasH) * 0.5 - CONFIG.PADDING;

  initBuffers();
  initLayerStates();
  logControlsToConsole();
}

function initBuffers() {
  layerBuffers = [];
  for (let i = 0; i < CONFIG.LAYERS.length; i++) {
    const pg = createGraphics(canvasW, canvasH);
    pg.pixelDensity(CONFIG.PIXEL_DENSITY);
    layerBuffers.push(pg);
  }

  compositeBuffer = createGraphics(canvasW, canvasH);
  compositeBuffer.pixelDensity(CONFIG.PIXEL_DENSITY);

  scratchBuffer = createGraphics(canvasW, canvasH);
  scratchBuffer.pixelDensity(CONFIG.PIXEL_DENSITY);

  overlapBuffer = createGraphics(canvasW, canvasH);
  overlapBuffer.pixelDensity(CONFIG.PIXEL_DENSITY);
}

function initLayerStates() {
  simTimeSec = 0;
  layerStates = CONFIG.LAYERS.map((layerCfg, idx) => ({
    angle: radians(layerCfg.phaseOffsetDeg),
    angularVel: layerCfg.direction * layerCfg.speed,
    springTarget: radians(layerCfg.phaseOffsetDeg),
    nextEscapementTime: (idx + 1) * 0.65,
    escapementSign: layerCfg.direction,
  }));
}

function draw() {
  const dt = (1.0 / CONFIG.ANIMATION_SPEED) * CONFIG.GLOBAL_SPEED_SCALE;

  if (!isPaused) {
    simTimeSec += dt;
    updateLayerMotions(dt);
  }

  // Background
  const bgHex = getBackgroundHex();
  background(bgHex);

  // Optional polar symmetry grid (behind sculpture)
  if (CONFIG.SHOW_GRID) {
    drawPolarGrid(bgHex);
  }

  // Render active layers into individual offscreen buffers
  const activeIndices = [];
  for (let i = 0; i < CONFIG.LAYERS.length; i++) {
    if (CONFIG.LAYERS[i].enabled) {
      renderLayerToBuffer(layerBuffers[i], CONFIG.LAYERS[i], layerStates[i].angle);
      activeIndices.push(i);
    }
  }

  // Composite according to selected boolean engine
  if (activeIndices.length > 0) {
    if (CONFIG.BOOLEAN_ENGINE === 'global') {
      composeGlobalBoolean(activeIndices);
    } else if (CONFIG.BOOLEAN_ENGINE === 'per_layer') {
      composePerLayerBoolean(activeIndices);
    } else {
      composeBlendModes(activeIndices);
    }
  }

  // Central kinetic hub & optional outer rim
  if (CONFIG.SHOW_OUTER_RING) {
    drawOuterRing();
  }
  if (CONFIG.SHOW_HUB) {
    drawCentralHub(bgHex);
  }

  // Frame Export Handling (strictly adheres to creative-coding rule)
  if (CONFIG.SAVE_FRAMES) {
    const padded = String(frameCount).padStart(4, '0');
    saveCanvas(`cyclic-symmetry-${padded}`, 'png');
    if (frameCount >= CONFIG.MAX_FRAMES) {
      noLoop();
    }
  }
}

// ============================================================================
// 5. Motion Dynamics Engine (constant, oscillate, spring)
// ============================================================================
function updateLayerMotions(dt) {
  for (let i = 0; i < CONFIG.LAYERS.length; i++) {
    const cfg = CONFIG.LAYERS[i];
    const st = layerStates[i];
    if (!cfg.enabled) continue;

    if (CONFIG.MOTION_MODE === 'constant') {
      st.angle += cfg.direction * cfg.speed * dt;
    } else if (CONFIG.MOTION_MODE === 'oscillate') {
      // Smooth periodic reversal with configurable dwell at extrema
      const omega = TWO_PI / Math.max(0.5, cfg.oscPeriodSec);
      const rawSin = Math.sin(simTimeSec * omega);
      // Shaped dwell curve: sign(s) * |s|^(1 / oscDwell) flattens peaks for hypnotic pauses
      const dwellExp = 1.0 / Math.max(0.4, cfg.oscDwell);
      const shaped = Math.sign(rawSin) * Math.pow(Math.abs(rawSin), dwellExp);
      const ampRad = radians(cfg.oscAmplitudeDeg);
      st.angle = radians(cfg.phaseOffsetDeg) + cfg.direction * ampRad * shaped;
    } else if (CONFIG.MOTION_MODE === 'spring') {
      // Torsion-spring + periodic escapement kick (David C. Roy constant-force feel)
      if (simTimeSec >= st.nextEscapementTime) {
        st.escapementSign *= -1;
        st.angularVel += st.escapementSign * cfg.springImpulse;
        st.nextEscapementTime = simTimeSec + Math.max(0.6, cfg.escapementIntervalSec);
      }

      const displacement = st.angle - st.springTarget;
      const accel = -cfg.springRestoring * displacement;
      st.angularVel += accel * dt;
      st.angularVel *= cfg.springDamping;
      st.angle += st.angularVel * dt;
    }
  }
}

// ============================================================================
// 6. Boolean Compositing Engines (global, per_layer, blend)
// ============================================================================

/**
 * Engine 1: True Offscreen-Buffer Global Boolean Compositing
 */
function composeGlobalBoolean(activeIndices) {
  const ctx = compositeBuffer.drawingContext;
  compositeBuffer.clear();

  const op = CONFIG.GLOBAL_BOOLEAN_OP;

  if (op === 'UNION') {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    for (let k = 0; k < activeIndices.length; k++) {
      compositeBuffer.image(layerBuffers[activeIndices[k]], 0, 0);
    }
    ctx.restore();
    image(compositeBuffer, 0, 0);
    return;
  }

  if (op === 'XOR') {
    ctx.save();
    compositeBuffer.image(layerBuffers[activeIndices[0]], 0, 0);
    ctx.globalCompositeOperation = 'xor';
    for (let k = 1; k < activeIndices.length; k++) {
      compositeBuffer.image(layerBuffers[activeIndices[k]], 0, 0);
    }
    ctx.restore();
    image(compositeBuffer, 0, 0);
    return;
  }

  if (op === 'INTERSECT') {
    ctx.save();
    compositeBuffer.image(layerBuffers[activeIndices[0]], 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    for (let k = 1; k < activeIndices.length; k++) {
      compositeBuffer.image(layerBuffers[activeIndices[k]], 0, 0);
    }
    // Tint final intersection with customizable accent color
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = getIntersectionHex();
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.restore();
    image(compositeBuffer, 0, 0);
    return;
  }

  if (op === 'SUBTRACT') {
    ctx.save();
    compositeBuffer.image(layerBuffers[activeIndices[0]], 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    for (let k = 1; k < activeIndices.length; k++) {
      compositeBuffer.image(layerBuffers[activeIndices[k]], 0, 0);
    }
    ctx.restore();
    image(compositeBuffer, 0, 0);
    return;
  }

  if (op === 'OVERLAP_HIGHLIGHT') {
    // 1. Draw full union into compositeBuffer
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    for (let k = 0; k < activeIndices.length; k++) {
      compositeBuffer.image(layerBuffers[activeIndices[k]], 0, 0);
    }
    ctx.restore();

    // 2. Accumulate all pairwise intersections into overlapBuffer
    const oCtx = overlapBuffer.drawingContext;
    const sCtx = scratchBuffer.drawingContext;
    overlapBuffer.clear();

    for (let a = 0; a < activeIndices.length; a++) {
      for (let b = a + 1; b < activeIndices.length; b++) {
        scratchBuffer.clear();
        sCtx.save();
        sCtx.globalCompositeOperation = 'source-over';
        scratchBuffer.image(layerBuffers[activeIndices[a]], 0, 0);
        sCtx.globalCompositeOperation = 'source-in';
        scratchBuffer.image(layerBuffers[activeIndices[b]], 0, 0);
        sCtx.restore();

        oCtx.save();
        oCtx.globalCompositeOperation = 'source-over';
        overlapBuffer.image(scratchBuffer, 0, 0);
        oCtx.restore();
      }
    }

    // 3. Paint accumulated overlap mask with intersection highlight color
    oCtx.save();
    oCtx.globalCompositeOperation = 'source-in';
    oCtx.fillStyle = getIntersectionHex();
    oCtx.fillRect(0, 0, canvasW, canvasH);
    oCtx.restore();

    // 4. Composite union + highlighted intersections onto main canvas
    image(compositeBuffer, 0, 0);
    image(overlapBuffer, 0, 0);
  }
}

/**
 * Engine 2: Per-Layer Boolean Ops (each layer defines how it combines beneath)
 */
function composePerLayerBoolean(activeIndices) {
  const ctx = compositeBuffer.drawingContext;
  compositeBuffer.clear();

  // Start with the first active layer
  compositeBuffer.image(layerBuffers[activeIndices[0]], 0, 0);

  for (let k = 1; k < activeIndices.length; k++) {
    const idx = activeIndices[k];
    const layerOp = CONFIG.LAYERS[idx].booleanOp;

    ctx.save();
    if (layerOp === 'UNION') {
      ctx.globalCompositeOperation = 'source-over';
    } else if (layerOp === 'INTERSECT') {
      ctx.globalCompositeOperation = 'source-in';
    } else if (layerOp === 'SUBTRACT') {
      ctx.globalCompositeOperation = 'destination-out';
    } else if (layerOp === 'REVERSE_SUBTRACT') {
      ctx.globalCompositeOperation = 'source-out';
    } else if (layerOp === 'XOR') {
      ctx.globalCompositeOperation = 'xor';
    } else {
      ctx.globalCompositeOperation = 'source-over';
    }

    compositeBuffer.image(layerBuffers[idx], 0, 0);
    ctx.restore();
  }

  image(compositeBuffer, 0, 0);
}

/**
 * Engine 3: Native Canvas / p5 Blend Modes
 */
function composeBlendModes(activeIndices) {
  push();
  for (let k = 0; k < activeIndices.length; k++) {
    const idx = activeIndices[k];
    const modeName = CONFIG.USE_PER_LAYER_BLEND
      ? CONFIG.LAYERS[idx].blendMode
      : CONFIG.GLOBAL_BLEND_MODE;

    applyP5BlendMode(modeName);
    image(layerBuffers[idx], 0, 0);
  }
  blendMode(BLEND);
  pop();
}

function applyP5BlendMode(modeName) {
  switch (modeName) {
    case 'DIFFERENCE':
      blendMode(DIFFERENCE);
      break;
    case 'EXCLUSION':
      blendMode(EXCLUSION);
      break;
    case 'MULTIPLY':
      blendMode(MULTIPLY);
      break;
    case 'SCREEN':
      blendMode(SCREEN);
      break;
    case 'HARD_LIGHT':
      blendMode(HARD_LIGHT);
      break;
    case 'LIGHTEST':
      blendMode(LIGHTEST);
      break;
    case 'DARKEST':
      blendMode(DARKEST);
      break;
    default:
      blendMode(BLEND);
      break;
  }
}

// ============================================================================
// 7. Blade Geometry Library (8 David C. Roy Inspired Shapes)
// ============================================================================
function renderLayerToBuffer(pg, layerCfg, rotationRad) {
  pg.clear();
  pg.push();
  pg.translate(canvasW * 0.5, canvasH * 0.5);
  pg.rotate(rotationRad);

  const fillHex = getPaletteHex(layerCfg.paletteColorIndex);
  if (layerCfg.strokeOnly) {
    pg.noFill();
    pg.stroke(fillHex);
    pg.strokeWeight(layerCfg.strokeWeight);
  } else {
    pg.fill(fillHex);
    pg.noStroke();
  }

  const count = Math.max(2, Math.floor(layerCfg.bladeCount));
  const sectorAngle = TWO_PI / count;
  const rInner = sculptureRadius * layerCfg.innerRadiusRatio;
  const rOuter = sculptureRadius * layerCfg.outerRadiusRatio;
  const curveRad = radians(layerCfg.bladeCurvature);

  for (let i = 0; i < count; i++) {
    pg.push();
    pg.rotate(i * sectorAngle);
    drawBladeShape(pg, layerCfg, rInner, rOuter, sectorAngle, curveRad);
    pg.pop();
  }

  // Optional inner cutout slots (carved cleanly with destination-out)
  if (!layerCfg.strokeOnly && layerCfg.hollowCutout > 0.02) {
    const ctx = pg.drawingContext;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    pg.fill('#000000');
    pg.noStroke();

    const cutoutCfg = {
      ...layerCfg,
      bladeWidth: layerCfg.bladeWidth * layerCfg.hollowCutout,
    };
    const rCutInner = lerp(rInner, rOuter, 0.14);
    const rCutOuter = lerp(rInner, rOuter, 0.88);

    for (let i = 0; i < count; i++) {
      pg.push();
      pg.rotate(i * sectorAngle);
      drawBladeShape(pg, cutoutCfg, rCutInner, rCutOuter, sectorAngle, curveRad);
      pg.pop();
    }
    ctx.restore();
  }

  pg.pop();
}

function drawBladeShape(pg, cfg, rIn, rOut, sectorAngle, curveRad) {
  const halfAng = sectorAngle * 0.5 * cfg.bladeWidth;
  const steps = CONFIG.BLADE_CURVE_STEPS;

  switch (cfg.bladeShape) {
    case 'crescent':
      drawCrescentBlade(pg, rIn, rOut, halfAng, curveRad, steps);
      break;
    case 'scurve':
      drawSCurveBlade(pg, rIn, rOut, halfAng, curveRad, steps);
      break;
    case 'fin':
      drawFinBlade(pg, rIn, rOut, halfAng, curveRad, steps);
      break;
    case 'ribbed_arc':
      drawRibbedArcBlade(pg, rIn, rOut, halfAng, curveRad, steps);
      break;
    case 'teardrop':
      drawTeardropBlade(pg, rIn, rOut, halfAng, curveRad, steps);
      break;
    case 'spiral_ribbon':
      drawSpiralRibbonBlade(pg, rIn, rOut, halfAng, curveRad, steps);
      break;
    case 'fork':
      drawForkBlade(pg, rIn, rOut, halfAng, curveRad, steps);
      break;
    case 'chevron_vane':
      drawChevronVaneBlade(pg, rIn, rOut, halfAng, curveRad);
      break;
    default:
      drawCrescentBlade(pg, rIn, rOut, halfAng, curveRad, steps);
      break;
  }
}

/**
 * 1. Crescent — Sweeping tapered sickle / moon arc
 */
function drawCrescentBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * Math.pow(t, 1.35);
    const w = halfAng * Math.sin(t * PI) * (1.0 - 0.15 * t);
    const a = centerA + w;
    pg.vertex(r * Math.cos(a), r * Math.sin(a));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * Math.pow(t, 1.35);
    const w = halfAng * Math.sin(t * PI) * 0.42;
    const a = centerA - w;
    pg.vertex(r * Math.cos(a), r * Math.sin(a));
  }
  pg.endShape(CLOSE);
}

/**
 * 2. S-Curve — Double-inflection flame / ogee blade
 */
function drawSCurveBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * 0.65 * Math.sin(t * TWO_PI * 0.72) + curveRad * 0.35 * t;
    const w = halfAng * Math.pow(Math.sin(t * PI), 0.75);
    const a = centerA + w;
    pg.vertex(r * Math.cos(a), r * Math.sin(a));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * 0.65 * Math.sin(t * TWO_PI * 0.72) + curveRad * 0.35 * t;
    const w = halfAng * Math.pow(Math.sin(t * PI), 0.75);
    const a = centerA - w;
    pg.vertex(r * Math.cos(a), r * Math.sin(a));
  }
  pg.endShape(CLOSE);
}

/**
 * 3. Fin — Asymmetric curved turbine vane with sharp tip
 */
function drawFinBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const leadA = curveRad * Math.pow(t, 1.7) + halfAng * Math.pow(1 - t, 0.45);
    pg.vertex(r * Math.cos(leadA), r * Math.sin(leadA));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const trailA = curveRad * Math.pow(t, 1.2) - halfAng * 0.25 * (1 - t);
    pg.vertex(r * Math.cos(trailA), r * Math.sin(trailA));
  }
  pg.endShape(CLOSE);
}

/**
 * 4. Ribbed Arc — Bold arched vane widening toward the outer perimeter
 */
function drawRibbedArcBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * Math.sin(t * HALF_PI);
    const w = halfAng * (0.28 + 0.72 * Math.sin(t * PI * 0.88));
    pg.vertex(r * Math.cos(centerA + w), r * Math.sin(centerA + w));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * Math.sin(t * HALF_PI);
    const w = halfAng * (0.28 + 0.72 * Math.sin(t * PI * 0.88));
    pg.vertex(r * Math.cos(centerA - w), r * Math.sin(centerA - w));
  }
  pg.endShape(CLOSE);
}

/**
 * 5. Teardrop — Curved botanical petal widening toward the tip
 */
function drawTeardropBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * t * t;
    const profile = Math.pow(t, 0.65) * Math.pow(1 - t, 0.35) * 2.15;
    const w = halfAng * profile;
    pg.vertex(r * Math.cos(centerA + w), r * Math.sin(centerA + w));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * t * t;
    const profile = Math.pow(t, 0.65) * Math.pow(1 - t, 0.35) * 2.15;
    const w = halfAng * profile;
    pg.vertex(r * Math.cos(centerA - w), r * Math.sin(centerA - w));
  }
  pg.endShape(CLOSE);
}

/**
 * 6. Spiral Ribbon — Constant-visual-width logarithmic sweeping arm
 */
function drawSpiralRibbonBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  const baseHalfThickness = Math.max(4, (rOut - rIn) * 0.045 * (halfAng / 0.12));
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * 1.45 * Math.pow(t, 1.15);
    const taper = 1.0 - 0.65 * Math.pow(t, 2.2);
    const angularOffset = (baseHalfThickness * taper) / Math.max(12, r);
    pg.vertex(r * Math.cos(centerA + angularOffset), r * Math.sin(centerA + angularOffset));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * 1.45 * Math.pow(t, 1.15);
    const taper = 1.0 - 0.65 * Math.pow(t, 2.2);
    const angularOffset = (baseHalfThickness * taper) / Math.max(12, r);
    pg.vertex(r * Math.cos(centerA - angularOffset), r * Math.sin(centerA - angularOffset));
  }
  pg.endShape(CLOSE);
}

/**
 * 7. Fork — Bifurcated Y-shaped curved prong blade
 */
function drawForkBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  const rMid = lerp(rIn, rOut, 0.48);
  const splitHalf = halfAng * 0.55;
  // Draw two diverging curved tines sharing a base stem
  drawTine(pg, rIn, rOut, rMid, halfAng * 0.35, curveRad, splitHalf, steps);
  drawTine(pg, rIn, rOut, rMid, halfAng * 0.35, curveRad, -splitHalf, steps);
}

function drawTine(pg, rIn, rOut, rMid, widthAng, curveRad, branchOffset, steps) {
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const branchBlend = r > rMid ? Math.pow((r - rMid) / (rOut - rMid), 1.15) : 0;
    const centerA = curveRad * t + branchOffset * branchBlend;
    const w = widthAng * (1.0 - 0.65 * t);
    pg.vertex(r * Math.cos(centerA + w), r * Math.sin(centerA + w));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const branchBlend = r > rMid ? Math.pow((r - rMid) / (rOut - rMid), 1.15) : 0;
    const centerA = curveRad * t + branchOffset * branchBlend;
    const w = widthAng * (1.0 - 0.65 * t);
    pg.vertex(r * Math.cos(centerA - w), r * Math.sin(centerA - w));
  }
  pg.endShape(CLOSE);
}

/**
 * 8. Chevron Vane — Sharp faceted geometric blade for op-art interference
 */
function drawChevronVaneBlade(pg, rIn, rOut, halfAng, curveRad) {
  const r1 = lerp(rIn, rOut, 0.35);
  const r2 = lerp(rIn, rOut, 0.72);
  const a0 = 0;
  const a1 = curveRad * 0.35;
  const a2 = curveRad * 0.78;
  const a3 = curveRad;

  pg.beginShape();
  pg.vertex(rIn * Math.cos(a0 + halfAng * 0.4), rIn * Math.sin(a0 + halfAng * 0.4));
  pg.vertex(r1 * Math.cos(a1 + halfAng * 0.95), r1 * Math.sin(a1 + halfAng * 0.95));
  pg.vertex(r2 * Math.cos(a2 + halfAng * 0.65), r2 * Math.sin(a2 + halfAng * 0.65));
  pg.vertex(rOut * Math.cos(a3), rOut * Math.sin(a3));
  pg.vertex(r2 * Math.cos(a2 - halfAng * 0.35), r2 * Math.sin(a2 - halfAng * 0.35));
  pg.vertex(r1 * Math.cos(a1 - halfAng * 0.55), r1 * Math.sin(a1 - halfAng * 0.55));
  pg.vertex(rIn * Math.cos(a0 - halfAng * 0.4), rIn * Math.sin(a0 - halfAng * 0.4));
  pg.endShape(CLOSE);
}

// ============================================================================
// 8. Hub, Rim & Polar Reference Grid
// ============================================================================
function drawCentralHub(bgHex) {
  push();
  translate(canvasW * 0.5, canvasH * 0.5);
  const outerD = sculptureRadius * CONFIG.HUB_RADIUS_RATIO * 2;
  const innerD = sculptureRadius * CONFIG.HUB_RING_RATIO * 2;

  noStroke();
  fill(getPaletteHex(4));
  circle(0, 0, outerD);

  fill(bgHex);
  circle(0, 0, innerD);
  pop();
}

function drawOuterRing() {
  push();
  translate(canvasW * 0.5, canvasH * 0.5);
  noFill();
  stroke(getPaletteHex(4));
  strokeWeight(CONFIG.OUTER_RING_WEIGHT);
  circle(0, 0, sculptureRadius * 2);
  pop();
}

function drawPolarGrid(bgHex) {
  push();
  translate(canvasW * 0.5, canvasH * 0.5);
  const gridCol = color(invertHexColor(bgHex));
  gridCol.setAlpha(45);
  stroke(gridCol);
  strokeWeight(1);
  noFill();

  for (let rIdx = 1; rIdx <= CONFIG.GRID_RINGS; rIdx++) {
    const diam = (sculptureRadius * 2 * rIdx) / CONFIG.GRID_RINGS;
    circle(0, 0, diam);
  }

  for (let d = 0; d < CONFIG.GRID_DIVISIONS; d++) {
    const ang = (TWO_PI * d) / CONFIG.GRID_DIVISIONS;
    line(0, 0, sculptureRadius * Math.cos(ang), sculptureRadius * Math.sin(ang));
  }
  pop();
}

// ============================================================================
// 9. Color Helpers & Keyboard Controls
// ============================================================================
function getActivePalette() {
  const idx = ((CONFIG.PALETTE_INDEX % PALETTES.length) + PALETTES.length) % PALETTES.length;
  return PALETTES[idx];
}

function getPaletteHex(colorIdx) {
  const pal = getActivePalette();
  const safeIdx = ((colorIdx % pal.length) + pal.length) % pal.length;
  return pal[safeIdx];
}

function getBackgroundHex() {
  const baseHex = getPaletteHex(CONFIG.BG_COLOR_INDEX);
  return CONFIG.INVERT_BG ? invertHexColor(baseHex) : baseHex;
}

function getIntersectionHex() {
  if (CONFIG.INTERSECTION_COLOR_MODE === 'invert_bg') {
    return invertHexColor(getBackgroundHex());
  }
  if (CONFIG.INTERSECTION_COLOR_MODE === 'palette_last') {
    return getPaletteHex(4);
  }
  return getPaletteHex(CONFIG.INTERSECTION_COLOR_INDEX);
}

function invertHexColor(hexStr) {
  const clean = hexStr.replace('#', '');
  const r = 255 - parseInt(clean.substring(0, 2), 16);
  const g = 255 - parseInt(clean.substring(2, 4), 16);
  const b = 255 - parseInt(clean.substring(4, 6), 16);
  const toHex = (n) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function keyPressed() {
  if (key === ' ') {
    isPaused = !isPaused;
    return false;
  }

  if (key === '1') {
    CONFIG.BOOLEAN_ENGINE = 'global';
    logState();
  } else if (key === '2') {
    CONFIG.BOOLEAN_ENGINE = 'per_layer';
    logState();
  } else if (key === '3') {
    CONFIG.BOOLEAN_ENGINE = 'blend';
    logState();
  } else if (key === 'b' || key === 'B') {
    if (CONFIG.BOOLEAN_ENGINE === 'global') {
      const idx = GLOBAL_BOOLEAN_OPS.indexOf(CONFIG.GLOBAL_BOOLEAN_OP);
      CONFIG.GLOBAL_BOOLEAN_OP = GLOBAL_BOOLEAN_OPS[(idx + 1) % GLOBAL_BOOLEAN_OPS.length];
    } else if (CONFIG.BOOLEAN_ENGINE === 'blend') {
      const idx = GLOBAL_BLEND_MODES.indexOf(CONFIG.GLOBAL_BLEND_MODE);
      CONFIG.GLOBAL_BLEND_MODE = GLOBAL_BLEND_MODES[(idx + 1) % GLOBAL_BLEND_MODES.length];
    }
    logState();
  } else if (key === 'm' || key === 'M') {
    const idx = MOTION_MODES.indexOf(CONFIG.MOTION_MODE);
    CONFIG.MOTION_MODE = MOTION_MODES[(idx + 1) % MOTION_MODES.length];
    logState();
  } else if (key === 'p' || key === 'P') {
    CONFIG.PALETTE_INDEX = (CONFIG.PALETTE_INDEX + 1) % PALETTES.length;
    logState();
  } else if (key === 'i' || key === 'I') {
    CONFIG.INVERT_BG = !CONFIG.INVERT_BG;
    logState();
  } else if (key === 's' || key === 'S') {
    activeShapePresetIndex = (activeShapePresetIndex + 1) % SHAPE_PRESETS.length;
    const preset = SHAPE_PRESETS[activeShapePresetIndex];
    for (let i = 0; i < CONFIG.LAYERS.length; i++) {
      CONFIG.LAYERS[i].bladeShape = preset[i % preset.length];
    }
    logState();
  } else if (key === 'g' || key === 'G') {
    CONFIG.SHOW_GRID = !CONFIG.SHOW_GRID;
    logState();
  } else if (key === 'r' || key === 'R') {
    randomSeed(CONFIG.GLOBAL_SEED);
    noiseSeed(CONFIG.GLOBAL_SEED);
    initLayerStates();
    logState();
  } else if (key === 'e' || key === 'E') {
    saveCanvas(`cyclic-symmetry-snap-${frameCount}`, 'png');
  } else if (key === 'h' || key === 'H') {
    logControlsToConsole();
  }
}

function logState() {
  const shapes = CONFIG.LAYERS.map((l) => l.bladeShape).join(', ');
  console.log(
    `[CyclicSymmetry] Engine=${CONFIG.BOOLEAN_ENGINE} | GlobalOp=${CONFIG.GLOBAL_BOOLEAN_OP} | Blend=${CONFIG.GLOBAL_BLEND_MODE} | Motion=${CONFIG.MOTION_MODE} | Palette=${CONFIG.PALETTE_INDEX} (${PALETTE_NAMES[CONFIG.PALETTE_INDEX]}) | InvertBG=${CONFIG.INVERT_BG} | Shapes=[${shapes}]`
  );
}

function logControlsToConsole() {
  console.log(
    'Cyclic Symmetry Controls: [Space] Pause | [1/2/3] Boolean Engine (global/per_layer/blend) | [B] Cycle Op/Blend | [M] Motion Mode | [P] Palette | [I] Invert BG | [S] Shape Preset | [G] Polar Grid | [R] Reset | [E] Save PNG'
  );
  logState();
}
