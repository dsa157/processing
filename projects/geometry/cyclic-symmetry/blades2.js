/**
 * ============================================================================
 * Cyclic Symmetry — Grouped Kinetic Blades (David C. Roy Inspired)
 * ============================================================================
 * Version: 2026.12.15.15.55.00
 *
 * Description:
 *   Flat-graphic, bold optical moire kinetic sculpture demonstrating cyclic
 *   symmetry with partial-arc grouped blade sets (bilateral airplane-propeller
 *   pairs, triangular 3-wing rotors, square 4-wing crosses, single fans, etc.),
 *   switchable motion dynamics (constant, oscillating reversal, spring-escapement),
 *   and three switchable boolean intersection engines.
 *
 * Keyboard Shortcuts:
 *   [Space]   Pause / Resume animation
 *   [1][2][3] Switch BOOLEAN_ENGINE: 1=global, 2=per_layer, 3=blend
 *   [B]       Cycle boolean op (global), per-layer recipe (per_layer), or blend mode (blend)
 *   [M]       Cycle MOTION_MODE: constant -> oscillate -> spring
 *   [P]       Cycle PALETTE_INDEX (0..6)
 *   [I]       Toggle INVERT_BG (invert background and blade colors)
 *   [S]       Cycle curated sculpture blade-shape presets
 *   [A]       Cycle grouped arrangement presets (bilateral, triangle, square, etc.)
 *   [L]       Cycle number of active layers (1..5)
 *   [N]       Cycle number of blades per group (3, 5, 7, 9)
 *   [T]       Cycle blade thickness scale (BLADE_THICKNESS_SCALE)
 *   [F]       Toggle blade taper direction (thicker outside vs. thicker inside)
 *   [R]       Reset layer angles and spring simulation state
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

  // --- Geometry Resolution & Thickness ---
  BLADE_CURVE_STEPS: 28,            // default: 28 (smoothness along each curved blade)
  BLADE_THICKNESS_SCALE: 1.0,       // default: 1.0 (global multiplier for blade thickness)
  BLADE_THICK_OUTSIDE: false,       // default: false (false = thicker inside, true = thicker outside)
  RADIAL_TAPER_STRENGTH: 0.72,      // default: 0.72 (0..1 strength of inside/outside taper bias)
  ACTIVE_LAYER_COUNT: 3,            // default: 3 (1..5 layers enabled; cycled with [L])

  // --- Sculptural Layers ---
  // Available bladeShape values:
  //   'crescent' | 'scurve' | 'fin' | 'ribbed_arc' |
  //   'teardrop' | 'spiral_ribbon' | 'fork' | 'chevron_vane'
  //
  // Available groupPattern values (partial-arc cyclic clusters):
  //   'bilateral'  (2 opposing groups, 180 deg apart — airplane propeller)
  //   'triangle'   (3 groups, 120 deg apart — tri-wing rotor)
  //   'square'     (4 groups, 90 deg apart — quad-wing cross)
  //   'pentagon'   (5 groups, 72 deg apart)
  //   'hexagon'    (6 groups, 60 deg apart)
  //   'single_fan' (1 partial-arc fan cluster)
  //   'full'       (full 360 deg distribution using bladeCount)
  //
  // Available per-layer booleanOp values (used in BOOLEAN_ENGINE === 'per_layer'):
  //   'UNION' | 'INTERSECT' | 'SUBTRACT' | 'REVERSE_SUBTRACT' | 'XOR'
  LAYERS: [
    {
      name: 'Back Bilateral Propeller',
      enabled: true,                // default: true
      bladeShape: 'crescent',       // default: 'crescent'
      groupPattern: 'bilateral',    // default: 'bilateral'
      bladesPerGroup: 4,            // default: 4 (blades clustered per wing/arm)
      groupSpanDeg: 64,             // default: 64 (angular arc of each cluster in deg)
      groupTaper: 0.26,             // default: 0.26 (0..0.85 outer-blade length taper)
      mirrorGroupBlades: false,     // default: false (mirror curve across group axis)
      bladeCount: 16,               // default: 16 (only used when groupPattern === 'full')
      direction: 1,                 // default: 1 (1 = CW, -1 = CCW)
      speed: 0.36,                  // default: 0.36 (rad/sec in constant mode)
      innerRadiusRatio: 0.10,       // default: 0.10
      outerRadiusRatio: 0.98,       // default: 0.98
      bladeWidth: 0.72,             // default: 0.72 (0.1..1.2 relative to blade slot)
      bladeCurvature: 42,           // default: 42 (degrees of sweep)
      hollowCutout: 0.36,           // default: 0.36 (0 = solid, 0.1..0.85 = inner slot)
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
      name: 'Middle Triangle Rotor',
      enabled: true,                // default: true
      bladeShape: 'scurve',         // default: 'scurve'
      groupPattern: 'triangle',     // default: 'triangle'
      bladesPerGroup: 3,            // default: 3
      groupSpanDeg: 46,             // default: 46
      groupTaper: 0.22,             // default: 0.22
      mirrorGroupBlades: true,      // default: true
      bladeCount: 16,               // default: 16 (only used when groupPattern === 'full')
      direction: -1,                // default: -1
      speed: 0.48,                  // default: 0.48
      innerRadiusRatio: 0.10,       // default: 0.10
      outerRadiusRatio: 0.88,       // default: 0.88
      bladeWidth: 0.68,             // default: 0.68
      bladeCurvature: -48,          // default: -48
      hollowCutout: 0.0,            // default: 0.0
      phaseOffsetDeg: 30,           // default: 30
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
      name: 'Front Square Cross',
      enabled: true,                // default: true
      bladeShape: 'ribbed_arc',     // default: 'ribbed_arc'
      groupPattern: 'square',       // default: 'square'
      bladesPerGroup: 2,            // default: 2
      groupSpanDeg: 26,             // default: 26
      groupTaper: 0.0,              // default: 0.0
      mirrorGroupBlades: true,      // default: true
      bladeCount: 8,                // default: 8 (only used when groupPattern === 'full')
      direction: 1,                 // default: 1
      speed: 0.26,                  // default: 0.26
      innerRadiusRatio: 0.12,       // default: 0.12
      outerRadiusRatio: 0.72,       // default: 0.72
      bladeWidth: 0.64,             // default: 0.64
      bladeCurvature: 52,           // default: 52
      hollowCutout: 0.44,           // default: 0.44
      phaseOffsetDeg: 45,           // default: 45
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
    {
      name: 'Inner Pentagon Fan',
      enabled: false,               // default: false (enabled when ACTIVE_LAYER_COUNT >= 4)
      bladeShape: 'fin',            // default: 'fin'
      groupPattern: 'pentagon',     // default: 'pentagon'
      bladesPerGroup: 3,            // default: 3
      groupSpanDeg: 34,             // default: 34
      groupTaper: 0.20,             // default: 0.20
      mirrorGroupBlades: false,     // default: false
      bladeCount: 15,               // default: 15
      direction: -1,                // default: -1
      speed: 0.58,                  // default: 0.58
      innerRadiusRatio: 0.14,       // default: 0.14
      outerRadiusRatio: 0.62,       // default: 0.62
      bladeWidth: 0.62,             // default: 0.62
      bladeCurvature: -38,          // default: -38
      hollowCutout: 0.30,           // default: 0.30
      phaseOffsetDeg: 18,           // default: 18
      paletteColorIndex: 4,         // default: 4
      strokeOnly: false,            // default: false
      strokeWeight: 2.5,            // default: 2.5
      booleanOp: 'XOR',             // default: 'XOR'
      blendMode: 'DIFFERENCE',      // default: 'DIFFERENCE'
      // Oscillate mode parameters
      oscAmplitudeDeg: 130,         // default: 130
      oscPeriodSec: 7.8,            // default: 7.8
      oscDwell: 1.5,                // default: 1.5
      // Spring-escapement mode parameters
      springImpulse: 2.35,          // default: 2.35
      springDamping: 0.958,         // default: 0.958
      springRestoring: 1.15,        // default: 1.15
      escapementIntervalSec: 2.4,   // default: 2.4
    },
    {
      name: 'Outer Spiral Halo',
      enabled: false,               // default: false (enabled when ACTIVE_LAYER_COUNT >= 5)
      bladeShape: 'spiral_ribbon',  // default: 'spiral_ribbon'
      groupPattern: 'bilateral',    // default: 'bilateral'
      bladesPerGroup: 3,            // default: 3
      groupSpanDeg: 52,             // default: 52
      groupTaper: 0.30,             // default: 0.30
      mirrorGroupBlades: true,      // default: true
      bladeCount: 12,               // default: 12
      direction: 1,                 // default: 1
      speed: 0.20,                  // default: 0.20
      innerRadiusRatio: 0.22,       // default: 0.22
      outerRadiusRatio: 0.94,       // default: 0.94
      bladeWidth: 0.54,             // default: 0.54
      bladeCurvature: 68,           // default: 68
      hollowCutout: 0.0,            // default: 0.0
      phaseOffsetDeg: 90,           // default: 90
      paletteColorIndex: 1,         // default: 1
      strokeOnly: false,            // default: false
      strokeWeight: 2.5,            // default: 2.5
      booleanOp: 'INTERSECT',       // default: 'INTERSECT'
      blendMode: 'EXCLUSION',       // default: 'EXCLUSION'
      // Oscillate mode parameters
      oscAmplitudeDeg: 180,         // default: 180
      oscPeriodSec: 15.0,           // default: 15.0
      oscDwell: 1.8,                // default: 1.8
      // Spring-escapement mode parameters
      springImpulse: 1.65,          // default: 1.65
      springDamping: 0.970,         // default: 0.970
      springRestoring: 0.72,        // default: 0.72
      escapementIntervalSec: 3.8,   // default: 3.8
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

// Curated group-arrangement presets cycled with [A]
const ARRANGEMENT_PRESETS = [
  // 0: Mixed bilateral + triangle + square clusters
  [
    { groupPattern: 'bilateral', bladesPerGroup: 4, groupSpanDeg: 64, groupTaper: 0.26, mirrorGroupBlades: false },
    { groupPattern: 'triangle', bladesPerGroup: 3, groupSpanDeg: 46, groupTaper: 0.22, mirrorGroupBlades: true },
    { groupPattern: 'square', bladesPerGroup: 2, groupSpanDeg: 26, groupTaper: 0.0, mirrorGroupBlades: true },
  ],
  // 1: Pure airplane propellers (single bold blades per arm: 2-blade, 3-blade, 4-blade)
  [
    { groupPattern: 'bilateral', bladesPerGroup: 1, groupSpanDeg: 28, groupTaper: 0.0, mirrorGroupBlades: false },
    { groupPattern: 'triangle', bladesPerGroup: 1, groupSpanDeg: 24, groupTaper: 0.0, mirrorGroupBlades: false },
    { groupPattern: 'square', bladesPerGroup: 1, groupSpanDeg: 20, groupTaper: 0.0, mirrorGroupBlades: false },
  ],
  // 2: Opposing bilateral fan wings (all 3 layers bilateral with staggered spans)
  [
    { groupPattern: 'bilateral', bladesPerGroup: 5, groupSpanDeg: 78, groupTaper: 0.34, mirrorGroupBlades: true },
    { groupPattern: 'bilateral', bladesPerGroup: 3, groupSpanDeg: 50, groupTaper: 0.20, mirrorGroupBlades: false },
    { groupPattern: 'bilateral', bladesPerGroup: 1, groupSpanDeg: 24, groupTaper: 0.0, mirrorGroupBlades: false },
  ],
  // 3: Triangular trefoil kinetic fans
  [
    { groupPattern: 'triangle', bladesPerGroup: 4, groupSpanDeg: 58, groupTaper: 0.30, mirrorGroupBlades: true },
    { groupPattern: 'triangle', bladesPerGroup: 3, groupSpanDeg: 42, groupTaper: 0.18, mirrorGroupBlades: false },
    { groupPattern: 'triangle', bladesPerGroup: 1, groupSpanDeg: 22, groupTaper: 0.0, mirrorGroupBlades: false },
  ],
  // 4: Square quad-cross & asymmetric single-fan counterweight
  [
    { groupPattern: 'square', bladesPerGroup: 3, groupSpanDeg: 40, groupTaper: 0.25, mirrorGroupBlades: true },
    { groupPattern: 'square', bladesPerGroup: 2, groupSpanDeg: 26, groupTaper: 0.0, mirrorGroupBlades: false },
    { groupPattern: 'single_fan', bladesPerGroup: 5, groupSpanDeg: 95, groupTaper: 0.35, mirrorGroupBlades: true },
  ],
];

const GLOBAL_BOOLEAN_OPS = ['XOR', 'OVERLAP_HIGHLIGHT', 'INTERSECT', 'SUBTRACT', 'UNION'];
const PER_LAYER_BOOLEAN_RECIPES = [
  ['UNION', 'XOR', 'SUBTRACT', 'XOR', 'INTERSECT'],
  ['UNION', 'SUBTRACT', 'UNION', 'SUBTRACT', 'UNION'],
  ['UNION', 'INTERSECT', 'UNION', 'XOR', 'SUBTRACT'],
  ['UNION', 'REVERSE_SUBTRACT', 'XOR', 'UNION', 'SUBTRACT'],
  ['UNION', 'XOR', 'INTERSECT', 'UNION', 'XOR'],
  ['UNION', 'UNION', 'SUBTRACT', 'SUBTRACT', 'XOR'],
];
const GLOBAL_BLEND_MODES = ['EXCLUSION', 'DIFFERENCE', 'MULTIPLY', 'SCREEN', 'HARD_LIGHT', 'BLEND'];
const MOTION_MODES = ['constant', 'oscillate', 'spring'];
const THICKNESS_PRESETS = [0.35, 0.65, 1.0, 1.35, 1.75, 2.25, 2.85, 3.6];
const BLADES_PER_GROUP_PRESETS = [3, 5, 7, 9];

// ============================================================================
// 3. Runtime State & Offscreen Buffers
// ============================================================================
let canvasW = CONFIG.DESKTOP_WIDTH;
let canvasH = CONFIG.DESKTOP_HEIGHT;
let sculptureRadius = 360;

let isPaused = false;
let simTimeSec = 0;
let activeShapePresetIndex = 0;
let activeArrangementPresetIndex = 0;
let activeThicknessPresetIndex = 2;
let activeBladesPerGroupIndex = 0;
let activePerLayerRecipeIndex = 0;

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
  applyActiveLayerCount();
  initLayerStates();
  logControlsToConsole();
}

function applyActiveLayerCount() {
  const targetCount = constrain(CONFIG.ACTIVE_LAYER_COUNT, 1, CONFIG.LAYERS.length);
  CONFIG.ACTIVE_LAYER_COUNT = targetCount;
  for (let i = 0; i < CONFIG.LAYERS.length; i++) {
    CONFIG.LAYERS[i].enabled = i < targetCount;
  }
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
// 7. Blade Geometry Library (8 David C. Roy Inspired Shapes + Group Clusters)
// ============================================================================
function getGroupCount(pattern, fallbackBladeCount) {
  switch (pattern) {
    case 'single_fan':
      return 1;
    case 'bilateral':
      return 2;
    case 'triangle':
      return 3;
    case 'square':
      return 4;
    case 'pentagon':
      return 5;
    case 'hexagon':
      return 6;
    case 'full':
    default:
      return Math.max(2, Math.floor(fallbackBladeCount));
  }
}

function buildLayerBladePlacements(layerCfg, rInner, rOuter, curveRad) {
  const placements = [];
  const pattern = layerCfg.groupPattern || 'full';

  if (pattern === 'full') {
    const count = Math.max(2, Math.floor(layerCfg.bladeCount));
    const sectorAngle = TWO_PI / count;
    for (let i = 0; i < count; i++) {
      placements.push({
        angle: i * sectorAngle,
        rIn: rInner,
        rOut: rOuter,
        sectorAngle: sectorAngle,
        curveRad: curveRad,
      });
    }
    return placements;
  }

  const groupCount = getGroupCount(pattern, layerCfg.bladeCount);
  const groupSpacing = TWO_PI / groupCount;
  const bladesPerGroup = Math.max(1, Math.floor(layerCfg.bladesPerGroup || 1));
  const spanRad = radians(Math.max(4, layerCfg.groupSpanDeg || 30));
  const taperAmt = constrain(layerCfg.groupTaper || 0, 0, 0.85);

  // Angular slot allotted to each blade inside a group
  const bladeSlotAngle = bladesPerGroup === 1 ? spanRad : spanRad / bladesPerGroup;

  for (let g = 0; g < groupCount; g++) {
    const groupCenterAngle = g * groupSpacing;

    for (let b = 0; b < bladesPerGroup; b++) {
      // Normalized position u in [-1, 1] across the group arc (0 when single blade)
      const u = bladesPerGroup === 1 ? 0 : (b / (bladesPerGroup - 1)) * 2 - 1;
      const bladeAngle = groupCenterAngle + u * (spanRad * 0.5);

      // Optional feathering: outer blades of the fan taper shorter than center blade
      const lengthFactor = Math.max(0.25, 1.0 - taperAmt * Math.abs(u));
      const rOutEff = lerp(rInner, rOuter, lengthFactor);

      // Optional bilateral mirroring of curvature across each group's symmetry axis
      const effCurveRad =
        layerCfg.mirrorGroupBlades && u < 0 ? -curveRad : curveRad;

      placements.push({
        angle: bladeAngle,
        rIn: rInner,
        rOut: rOutEff,
        sectorAngle: bladeSlotAngle,
        curveRad: effCurveRad,
      });
    }
  }

  return placements;
}

function renderLayerToBuffer(pg, layerCfg, rotationRad) {
  pg.clear();
  pg.push();
  pg.translate(canvasW * 0.5, canvasH * 0.5);
  pg.rotate(rotationRad);

  const fillHex = getPaletteHex(layerCfg.paletteColorIndex);
  if (layerCfg.strokeOnly) {
    pg.noFill();
    pg.stroke(fillHex);
    pg.strokeWeight(layerCfg.strokeWeight * CONFIG.BLADE_THICKNESS_SCALE);
  } else {
    pg.fill(fillHex);
    pg.noStroke();
  }

  const rInner = sculptureRadius * layerCfg.innerRadiusRatio;
  const rOuter = sculptureRadius * layerCfg.outerRadiusRatio;
  const curveRad = radians(layerCfg.bladeCurvature);

  const placements = buildLayerBladePlacements(layerCfg, rInner, rOuter, curveRad);

  for (let i = 0; i < placements.length; i++) {
    const p = placements[i];
    pg.push();
    pg.rotate(p.angle);
    drawBladeShape(pg, layerCfg, p.rIn, p.rOut, p.sectorAngle, p.curveRad);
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

    for (let i = 0; i < placements.length; i++) {
      const p = placements[i];
      const rCutInner = lerp(p.rIn, p.rOut, 0.14);
      const rCutOuter = lerp(p.rIn, p.rOut, 0.88);
      pg.push();
      pg.rotate(p.angle);
      drawBladeShape(pg, cutoutCfg, rCutInner, rCutOuter, p.sectorAngle, p.curveRad);
      pg.pop();
    }
    ctx.restore();
  }

  pg.pop();
}

function drawBladeShape(pg, cfg, rIn, rOut, sectorAngle, curveRad) {
  const halfAng = sectorAngle * 0.5 * cfg.bladeWidth * CONFIG.BLADE_THICKNESS_SCALE;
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
 * Asymmetric squared-off vs. tapered radial width profile:
 *   BLADE_THICK_OUTSIDE === false -> squared-off full width at inside/hub (t=0),
 *                                    tapering to a sharp point at outside (t=1).
 *   BLADE_THICK_OUTSIDE === true  -> tapering to a sharp point at inside/hub (t=0),
 *                                    squared-off full width at outside (t=1).
 */
function getSquareTaperProfile(t, basePower) {
  const u = CONFIG.BLADE_THICK_OUTSIDE ? t : 1.0 - t;
  const exp = Math.max(0.25, basePower * (0.5 + constrain(CONFIG.RADIAL_TAPER_STRENGTH, 0, 1)));
  return Math.pow(u, exp);
}

/**
 * 1. Crescent — Sweeping sickle arc (squared at thick end, tapered at opposite end)
 */
function drawCrescentBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * Math.pow(t, 1.35);
    const w = halfAng * getSquareTaperProfile(t, 0.72);
    const a = centerA + w;
    pg.vertex(r * Math.cos(a), r * Math.sin(a));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * Math.pow(t, 1.35);
    const w = halfAng * 0.42 * getSquareTaperProfile(t, 0.90);
    const a = centerA - w;
    pg.vertex(r * Math.cos(a), r * Math.sin(a));
  }
  pg.endShape(CLOSE);
}

/**
 * 2. S-Curve — Double-inflection flame / ogee blade (squared thick end, tapered tip)
 */
function drawSCurveBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * 0.65 * Math.sin(t * TWO_PI * 0.72) + curveRad * 0.35 * t;
    const w = halfAng * getSquareTaperProfile(t, 0.68);
    const a = centerA + w;
    pg.vertex(r * Math.cos(a), r * Math.sin(a));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * 0.65 * Math.sin(t * TWO_PI * 0.72) + curveRad * 0.35 * t;
    const w = halfAng * getSquareTaperProfile(t, 0.68);
    const a = centerA - w;
    pg.vertex(r * Math.cos(a), r * Math.sin(a));
  }
  pg.endShape(CLOSE);
}

/**
 * 3. Fin — Asymmetric curved turbine vane (squared thick end, sharp tapered end)
 */
function drawFinBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const leadA = curveRad * Math.pow(t, 1.7) + halfAng * getSquareTaperProfile(t, 0.50);
    pg.vertex(r * Math.cos(leadA), r * Math.sin(leadA));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const trailA = curveRad * Math.pow(t, 1.2) - halfAng * 0.30 * getSquareTaperProfile(t, 0.85);
    pg.vertex(r * Math.cos(trailA), r * Math.sin(trailA));
  }
  pg.endShape(CLOSE);
}

/**
 * 4. Ribbed Arc — Bold arched vane (squared at thick end, tapered at opposite end)
 */
function drawRibbedArcBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * Math.sin(t * HALF_PI);
    const w = halfAng * getSquareTaperProfile(t, 0.58);
    pg.vertex(r * Math.cos(centerA + w), r * Math.sin(centerA + w));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * Math.sin(t * HALF_PI);
    const w = halfAng * getSquareTaperProfile(t, 0.58);
    pg.vertex(r * Math.cos(centerA - w), r * Math.sin(centerA - w));
  }
  pg.endShape(CLOSE);
}

/**
 * 5. Teardrop — Curved botanical paddle (squared full end, tapered point at opposite end)
 */
function drawTeardropBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = CONFIG.BLADE_THICK_OUTSIDE ? t : 1.0 - t;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * t * t;
    const w = halfAng * Math.sin(u * HALF_PI);
    pg.vertex(r * Math.cos(centerA + w), r * Math.sin(centerA + w));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const u = CONFIG.BLADE_THICK_OUTSIDE ? t : 1.0 - t;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * t * t;
    const w = halfAng * Math.sin(u * HALF_PI);
    pg.vertex(r * Math.cos(centerA - w), r * Math.sin(centerA - w));
  }
  pg.endShape(CLOSE);
}

/**
 * 6. Spiral Ribbon — Logarithmic sweeping arm (squared thick end, tapered opposite end)
 */
function drawSpiralRibbonBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  const baseHalfThickness = Math.max(4, (rOut - rIn) * 0.055 * (halfAng / 0.12));
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * 1.45 * Math.pow(t, 1.15);
    const taper = getSquareTaperProfile(t, 0.78);
    const angularOffset = (baseHalfThickness * taper) / Math.max(12, r);
    pg.vertex(r * Math.cos(centerA + angularOffset), r * Math.sin(centerA + angularOffset));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * 1.45 * Math.pow(t, 1.15);
    const taper = getSquareTaperProfile(t, 0.78);
    const angularOffset = (baseHalfThickness * taper) / Math.max(12, r);
    pg.vertex(r * Math.cos(centerA - angularOffset), r * Math.sin(centerA - angularOffset));
  }
  pg.endShape(CLOSE);
}

/**
 * 7. Fork — Bifurcated Y-shaped curved prong blade (squared thick end, tapered opposite end)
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
    const w = widthAng * getSquareTaperProfile(t, 0.70);
    pg.vertex(r * Math.cos(centerA + w), r * Math.sin(centerA + w));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const branchBlend = r > rMid ? Math.pow((r - rMid) / (rOut - rMid), 1.15) : 0;
    const centerA = curveRad * t + branchOffset * branchBlend;
    const w = widthAng * getSquareTaperProfile(t, 0.70);
    pg.vertex(r * Math.cos(centerA - w), r * Math.sin(centerA - w));
  }
  pg.endShape(CLOSE);
}

/**
 * 8. Chevron Vane — Sharp faceted geometric blade (squared thick end, pointed opposite end)
 */
function drawChevronVaneBlade(pg, rIn, rOut, halfAng, curveRad) {
  const r1 = lerp(rIn, rOut, 0.35);
  const r2 = lerp(rIn, rOut, 0.72);
  const a0 = 0;
  const a1 = curveRad * 0.35;
  const a2 = curveRad * 0.78;
  const a3 = curveRad;

  const w0 = halfAng * getSquareTaperProfile(0, 0.65);
  const w1Pos = halfAng * 0.95 * getSquareTaperProfile(0.35, 0.65);
  const w1Neg = halfAng * 0.65 * getSquareTaperProfile(0.35, 0.65);
  const w2Pos = halfAng * 0.95 * getSquareTaperProfile(0.72, 0.65);
  const w2Neg = halfAng * 0.65 * getSquareTaperProfile(0.72, 0.65);
  const w3 = halfAng * getSquareTaperProfile(1, 0.65);

  pg.beginShape();
  if (w0 > 0) {
    pg.vertex(rIn * Math.cos(a0 + w0), rIn * Math.sin(a0 + w0));
  } else {
    pg.vertex(rIn * Math.cos(a0), rIn * Math.sin(a0));
  }
  pg.vertex(r1 * Math.cos(a1 + w1Pos), r1 * Math.sin(a1 + w1Pos));
  pg.vertex(r2 * Math.cos(a2 + w2Pos), r2 * Math.sin(a2 + w2Pos));
  if (w3 > 0) {
    pg.vertex(rOut * Math.cos(a3 + w3), rOut * Math.sin(a3 + w3));
    pg.vertex(rOut * Math.cos(a3 - w3), rOut * Math.sin(a3 - w3));
  } else {
    pg.vertex(rOut * Math.cos(a3), rOut * Math.sin(a3));
  }
  pg.vertex(r2 * Math.cos(a2 - w2Neg), r2 * Math.sin(a2 - w2Neg));
  pg.vertex(r1 * Math.cos(a1 - w1Neg), r1 * Math.sin(a1 - w1Neg));
  if (w0 > 0) {
    pg.vertex(rIn * Math.cos(a0 - w0), rIn * Math.sin(a0 - w0));
  }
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
  const baseHex = pal[safeIdx];
  return CONFIG.INVERT_BG ? invertHexColor(baseHex) : baseHex;
}

function getBackgroundHex() {
  return getPaletteHex(CONFIG.BG_COLOR_INDEX);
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
    } else if (CONFIG.BOOLEAN_ENGINE === 'per_layer') {
      activePerLayerRecipeIndex =
        (activePerLayerRecipeIndex + 1) % PER_LAYER_BOOLEAN_RECIPES.length;
      const recipe = PER_LAYER_BOOLEAN_RECIPES[activePerLayerRecipeIndex];
      for (let i = 0; i < CONFIG.LAYERS.length; i++) {
        CONFIG.LAYERS[i].booleanOp = recipe[i % recipe.length];
      }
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
  } else if (key === 'a' || key === 'A') {
    activeArrangementPresetIndex =
      (activeArrangementPresetIndex + 1) % ARRANGEMENT_PRESETS.length;
    const arrPreset = ARRANGEMENT_PRESETS[activeArrangementPresetIndex];
    for (let i = 0; i < CONFIG.LAYERS.length; i++) {
      Object.assign(CONFIG.LAYERS[i], arrPreset[i % arrPreset.length]);
    }
    logState();
  } else if (key === 'l' || key === 'L') {
    CONFIG.ACTIVE_LAYER_COUNT =
      (CONFIG.ACTIVE_LAYER_COUNT % CONFIG.LAYERS.length) + 1;
    applyActiveLayerCount();
    logState();
  } else if (key === 'n' || key === 'N') {
    activeBladesPerGroupIndex =
      (activeBladesPerGroupIndex + 1) % BLADES_PER_GROUP_PRESETS.length;
    const countPerGroup = BLADES_PER_GROUP_PRESETS[activeBladesPerGroupIndex];
    for (let i = 0; i < CONFIG.LAYERS.length; i++) {
      CONFIG.LAYERS[i].bladesPerGroup = countPerGroup;
    }
    logState();
  } else if (key === 't' || key === 'T') {
    activeThicknessPresetIndex =
      (activeThicknessPresetIndex + 1) % THICKNESS_PRESETS.length;
    CONFIG.BLADE_THICKNESS_SCALE = THICKNESS_PRESETS[activeThicknessPresetIndex];
    logState();
  } else if (key === 'f' || key === 'F') {
    CONFIG.BLADE_THICK_OUTSIDE = !CONFIG.BLADE_THICK_OUTSIDE;
    logState();
  } else if (key === 'r' || key === 'R') {
    randomSeed(CONFIG.GLOBAL_SEED);
    noiseSeed(CONFIG.GLOBAL_SEED);
    initLayerStates();
    logState();
  }
}

function logState() {
  const activeLayers = CONFIG.LAYERS.filter((l) => l.enabled);
  const shapes = activeLayers.map((l) => l.bladeShape).join(', ');
  const groups = activeLayers.map((l) => `${l.groupPattern}(${l.bladesPerGroup})`).join(', ');
  const layerOps = activeLayers.map((l) => l.booleanOp).join('→');
  console.log(
    `[CyclicSymmetry] Layers=${CONFIG.ACTIVE_LAYER_COUNT}/${CONFIG.LAYERS.length} | Engine=${CONFIG.BOOLEAN_ENGINE} | GlobalOp=${CONFIG.GLOBAL_BOOLEAN_OP} | LayerOps=[${layerOps}] | Blend=${CONFIG.GLOBAL_BLEND_MODE} | Motion=${CONFIG.MOTION_MODE} | Palette=${CONFIG.PALETTE_INDEX} (${PALETTE_NAMES[CONFIG.PALETTE_INDEX]}) | InvertBG=${CONFIG.INVERT_BG} | Thickness=${CONFIG.BLADE_THICKNESS_SCALE} | Taper=${CONFIG.BLADE_THICK_OUTSIDE ? 'outside' : 'inside'} | Groups=[${groups}] | Shapes=[${shapes}]`
  );
}

function logControlsToConsole() {
  console.log(
    'Cyclic Symmetry Controls: [Space] Pause | [1/2/3] Boolean Engine (global/per_layer/blend) | [B] Cycle Op/Blend | [M] Motion Mode | [P] Palette | [I] Invert BG | [S] Shape Preset | [A] Group Arrangement | [L] Layer Count | [N] Blades/Group (3,5,7,9) | [T] Blade Thickness | [F] Flip Taper (In/Out) | [R] Reset'
  );
  logState();
}
