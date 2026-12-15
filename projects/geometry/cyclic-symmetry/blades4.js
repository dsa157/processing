/**
 * ============================================================================
 * C1 Asymmetric S-Curve, Lightning & Right-Angle Blades (David C. Roy Inspired)
 * ============================================================================
 * Version: 2026.12.15.17.40.00
 *
 * Description:
 *   Flat-graphic, bold optical moire kinetic sculpture implementing C1 Global
 *   Asymmetry: curved ribs are grouped into a single directional fan/crescent
 *   cluster per layer rather than a 360-degree ring. Counter-rotating chiral
 *   layers sweep through fluid asymmetric states and periodically pass through
 *   exact moments of bilateral (reflectional) symmetry along the vertical axis
 *   when their opposing arcs mirror each other.
 *
 * Keyboard Shortcuts:
 *   [Space]   Save current parameters to a new timestamped JSON file
 *   [O]       Open file browser to load a saved JSON parameter file
 *   [K]       Pause / Resume animation
 *   [1][2][3] Switch BOOLEAN_ENGINE: 1=global, 2=per_layer, 3=blend
 *   [B]       Cycle boolean op (global), per-layer recipe (per_layer), or blend mode (blend)
 *   [M]       Cycle MOTION_MODE: constant -> oscillate -> spring
 *   [P]       Cycle PALETTE_INDEX (0..6)
 *   [I]       Toggle INVERT_BG (invert background and blade colors)
 *   [S]       Cycle curated sculpture blade-shape presets
 *   [A]       Cycle C1 asymmetric fan/crescent arrangement presets
 *   [L]       Cycle number of active layers (1..5)
 *   [N]       Cycle number of ribs per fan cluster (3, 5, 7, 9)
 *   [T]       Cycle blade thickness scale (BLADE_THICKNESS_SCALE)
 *   [F]       Toggle blade taper direction (squared outside vs. squared inside)
 *   [U]       Toggle 12 o'clock orientation lock (LOCK_TOP_ORIENTATION)
 *   [H]       Toggle on-canvas keyboard shortcuts overlay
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
// Palette 1: Botanical Emerald   (Adobe Kuler — cool mint, deep forest, chartreuse & cyan)
// Palette 2: Op-Art Ultramarine  (Adobe Kuler — electric indigo & acid lime)
// Palette 3: Mid-Century Ochre   (Adobe Kuler — mustard, teal, espresso, cream)
// Palette 4: Nocturne Coral      (Adobe Kuler — deep plum, coral, mint, ivory)
// Palette 5: Architectural Gray  (Grayscale — 5-step tonal ramp)
// Palette 6: Pure Black & White  (Pure B&W — maximum optical moire contrast)
const PALETTES = [
  // 0: Bauhaus Vermilion
  ['#F4EFE6', '#E63946', '#1D3557', '#F4A261', '#111111'],
  // 1: Botanical Emerald
  ['#E8F3EC', '#0B6E4F', '#00B4D8', '#80ED99', '#081C15'],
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
  'Botanical Emerald',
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
  ANIMATION_SPEED: 60,              // default: 60 (target FPS for silky smooth motion)
  GLOBAL_SPEED_SCALE: 1.0,          // default: 1.0 (overall time multiplier)

  // --- Palette & Background ---
  PALETTE_INDEX: 4,                 // default: 4 (0..6; Nocturne Coral)
  BG_COLOR_INDEX: 0,                // default: 0 (index inside active palette)
  INVERT_BG: false,                 // default: false
  INTERSECTION_COLOR_INDEX: 3,      // default: 3 (accent color for overlaps)

  // --- Motion Dynamics ---
  // Options: 'constant' | 'oscillate' | 'spring'
  MOTION_MODE: 'constant',          // default: 'constant' (clean harmonic bilateral crossings)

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

  // --- Geometry Resolution, Thickness & C1 Reflection Axis ---
  BLADE_CURVE_STEPS: 28,            // default: 28 (smoothness along each curved blade)
  BLADE_THICKNESS_SCALE: 2.85,      // default: 2.85 (global multiplier for blade thickness)
  BLADE_THICK_OUTSIDE: false,       // default: false (false = thicker inside, true = thicker outside)
  RADIAL_TAPER_STRENGTH: 0.72,      // default: 0.72 (0..1 strength of inside/outside taper bias)
  ACTIVE_LAYER_COUNT: 2,            // default: 2 (1..5 layers enabled; cycled with [L])
  SYMMETRY_AXIS_DEG: -90,           // default: -90 (vertical 12-to-6 bilateral reflection axis)
  SHOW_SYMMETRY_AXIS: false,        // default: false (optional hairline vertical axis guide)
  LOCK_TOP_ORIENTATION: false,      // default: false (true = keep shapes oriented at 12 o'clock)
  LOCK_TOP_SWAY_DEG: 28,            // default: 28 (max +/- sway around 12 o'clock when locked)

  // --- Sculptural Layers (C1 Global Asymmetry — Directional Fan / Crescent Clusters) ---
  // Available bladeShape values:
  //   'scurve' | 'lightning' | 'right_angle' | 'crescent' | 'fin' |
  //   'ribbed_arc' | 'teardrop' | 'spiral_ribbon' | 'fork' | 'chevron_vane'
  //
  // Available fanProgression values (how ribs step across the directional C1 arc):
  //   'wing_sweep'    (progressive length from leading edge to trailing edge)
  //   'crescent_arch' (longest ribs at arc center, tapering toward both ends)
  //   'spiral_offset' (eccentric spiral step in both inner & outer radius)
  //   'double_swell'  (twin-peaked undulating rib lengths across the fan)
  //   'uniform'       (equal-length ribs across the offset arc)
  //
  // Chiral Mirror Pairing:
  //   Opposing layers carry opposite direction (+1 / -1), opposite bladeCurvature,
  //   and opposite fanDirection (+1 / -1) with harmonic speed ratios (e.g. 2:-3) so
  //   they rotate through asymmetric C1 compositions and periodically crystallize
  //   into exact bilateral (reflectional) symmetry along the vertical axis.
  //
  // Available per-layer booleanOp values (used in BOOLEAN_ENGINE === 'per_layer'):
  //   'UNION' | 'INTERSECT' | 'SUBTRACT' | 'REVERSE_SUBTRACT' | 'XOR'
  LAYERS: [
    {
      name: 'Primary CW Crescent Fan',
      enabled: true,                // default: true
      bladeShape: 'ribbed_arc',     // default: 'ribbed_arc'
      groupPattern: 'single_fan',   // default: 'single_fan' (C1 global asymmetry)
      fanProgression: 'uniform',    // default: 'uniform'
      fanDirection: 1,              // default: 1 (+1 or -1 chiral progression direction)
      fanRadialShift: 0.04,         // default: 0.04 (eccentric inner-radius shift across fan)
      bladesPerGroup: 9,            // default: 9 (ribs in this directional fan)
      groupSpanDeg: 94,             // default: 94 (angular arc of the crescent cluster)
      groupTaper: 0.0,              // default: 0.0 (0..0.85 rib length progression strength)
      mirrorGroupBlades: false,     // default: false (unidirectional sweep for true C1)
      bladeCount: 16,               // default: 16 (only used if groupPattern === 'full')
      direction: 1,                 // default: 1 (1 = CW, -1 = CCW)
      speed: 0.40,                  // default: 0.40 (rad/sec; 2:-3 ratio with Layer 2)
      innerRadiusRatio: 0.10,       // default: 0.10
      outerRadiusRatio: 0.96,       // default: 0.96
      bladeWidth: 0.72,             // default: 0.72 (0.1..1.2 relative to blade slot)
      bladeCurvature: 54,           // default: 54 (degrees of directional sweep)
      hollowCutout: 0.34,           // default: 0.34 (0 = solid, 0.1..0.85 = inner slot)
      phaseOffsetDeg: 35,           // default: 35 (offset from vertical axis)
      paletteColorIndex: 1,         // default: 1
      strokeOnly: false,            // default: false
      strokeWeight: 3,              // default: 3
      booleanOp: 'UNION',           // default: 'UNION' (base layer)
      blendMode: 'EXCLUSION',       // default: 'EXCLUSION'
      // Oscillate mode parameters
      oscAmplitudeDeg: 145,         // default: 145
      oscPeriodSec: 10.0,           // default: 10.0
      oscDwell: 1.5,                // default: 1.5
      // Spring-escapement mode parameters
      springImpulse: 1.85,          // default: 1.85
      springDamping: 0.965,         // default: 0.965
      springRestoring: 0.85,        // default: 0.85
      escapementIntervalSec: 3.4,   // default: 3.4
    },
    {
      name: 'Chiral CCW Mirror Fan',
      enabled: true,                // default: true
      bladeShape: 'ribbed_arc',     // default: 'ribbed_arc' (mirrors Layer 1 cleanly)
      groupPattern: 'single_fan',   // default: 'single_fan' (C1 global asymmetry)
      fanProgression: 'uniform',    // default: 'uniform'
      fanDirection: -1,             // default: -1 (exact chiral mirror of Layer 1)
      fanRadialShift: 0.04,         // default: 0.04
      bladesPerGroup: 9,            // default: 9
      groupSpanDeg: 94,             // default: 94
      groupTaper: 0.0,              // default: 0.0
      mirrorGroupBlades: false,     // default: false
      bladeCount: 16,               // default: 16
      direction: -1,                // default: -1 (counter-rotating)
      speed: 0.60,                  // default: 0.60 (2:-3 harmonic ratio -> periodic reflection)
      innerRadiusRatio: 0.10,       // default: 0.10
      outerRadiusRatio: 0.96,       // default: 0.96
      bladeWidth: 0.72,             // default: 0.72
      bladeCurvature: -54,          // default: -54 (exact mirror curvature of Layer 1)
      hollowCutout: 0.34,           // default: 0.34
      phaseOffsetDeg: -35,          // default: -35 (mirrored offset across vertical axis)
      paletteColorIndex: 2,         // default: 2
      strokeOnly: false,            // default: false
      strokeWeight: 3,              // default: 3
      booleanOp: 'XOR',             // default: 'XOR'
      blendMode: 'DIFFERENCE',      // default: 'DIFFERENCE'
      // Oscillate mode parameters
      oscAmplitudeDeg: 145,         // default: 145
      oscPeriodSec: 15.0,           // default: 15.0 (2:3 harmonic ratio with Layer 1)
      oscDwell: 1.5,                // default: 1.5
      // Spring-escapement mode parameters
      springImpulse: 2.15,          // default: 2.15
      springDamping: 0.962,         // default: 0.962
      springRestoring: 1.05,        // default: 1.05
      escapementIntervalSec: 2.8,   // default: 2.8
    },
    {
      name: 'Inner CW Accent Crescent',
      enabled: false,               // default: false (enabled when ACTIVE_LAYER_COUNT >= 3)
      bladeShape: 'teardrop',       // default: 'teardrop'
      groupPattern: 'single_fan',   // default: 'single_fan'
      fanProgression: 'uniform',    // default: 'uniform'
      fanDirection: 1,              // default: 1
      fanRadialShift: 0.04,         // default: 0.04
      bladesPerGroup: 9,            // default: 9
      groupSpanDeg: 94,             // default: 94
      groupTaper: 0.0,              // default: 0.0
      mirrorGroupBlades: false,     // default: false
      bladeCount: 12,               // default: 12
      direction: 1,                 // default: 1
      speed: 0.80,                  // default: 0.80 (harmonic with Layers 1-2)
      innerRadiusRatio: 0.12,       // default: 0.12
      outerRadiusRatio: 0.76,       // default: 0.76
      bladeWidth: 0.66,             // default: 0.66
      bladeCurvature: 48,           // default: 48
      hollowCutout: 0.0,            // default: 0.0
      phaseOffsetDeg: 60,           // default: 60
      paletteColorIndex: 3,         // default: 3
      strokeOnly: false,            // default: false
      strokeWeight: 2.5,            // default: 2.5
      booleanOp: 'SUBTRACT',        // default: 'SUBTRACT'
      blendMode: 'EXCLUSION',       // default: 'EXCLUSION'
      // Oscillate mode parameters
      oscAmplitudeDeg: 160,         // default: 160
      oscPeriodSec: 12.0,           // default: 12.0
      oscDwell: 1.7,                // default: 1.7
      // Spring-escapement mode parameters
      springImpulse: 1.55,          // default: 1.55
      springDamping: 0.970,         // default: 0.970
      springRestoring: 0.70,        // default: 0.70
      escapementIntervalSec: 3.9,   // default: 3.9
    },
    {
      name: 'Inner CCW Mirror Crescent',
      enabled: false,               // default: false (enabled when ACTIVE_LAYER_COUNT >= 4)
      bladeShape: 'teardrop',       // default: 'teardrop'
      groupPattern: 'single_fan',   // default: 'single_fan'
      fanProgression: 'uniform',    // default: 'uniform'
      fanDirection: -1,             // default: -1
      fanRadialShift: 0.04,         // default: 0.04
      bladesPerGroup: 9,            // default: 9
      groupSpanDeg: 94,             // default: 94
      groupTaper: 0.0,              // default: 0.0
      mirrorGroupBlades: false,     // default: false
      bladeCount: 12,               // default: 12
      direction: -1,                // default: -1
      speed: 0.80,                  // default: 0.80
      innerRadiusRatio: 0.12,       // default: 0.12
      outerRadiusRatio: 0.76,       // default: 0.76
      bladeWidth: 0.66,             // default: 0.66
      bladeCurvature: -48,          // default: -48
      hollowCutout: 0.0,            // default: 0.0
      phaseOffsetDeg: -60,          // default: -60
      paletteColorIndex: 4,         // default: 4
      strokeOnly: false,            // default: false
      strokeWeight: 2.5,            // default: 2.5
      booleanOp: 'XOR',             // default: 'XOR'
      blendMode: 'DIFFERENCE',      // default: 'DIFFERENCE'
      // Oscillate mode parameters
      oscAmplitudeDeg: 160,         // default: 160
      oscPeriodSec: 12.0,           // default: 12.0
      oscDwell: 1.7,                // default: 1.7
      // Spring-escapement mode parameters
      springImpulse: 2.25,          // default: 2.25
      springDamping: 0.960,         // default: 0.960
      springRestoring: 1.10,        // default: 1.10
      escapementIntervalSec: 2.6,   // default: 2.6
    },
    {
      name: 'Outer Counterweight Plume',
      enabled: false,               // default: false (enabled when ACTIVE_LAYER_COUNT >= 5)
      bladeShape: 'chevron_vane',   // default: 'chevron_vane'
      groupPattern: 'single_fan',   // default: 'single_fan'
      fanProgression: 'uniform',    // default: 'uniform'
      fanDirection: 1,              // default: 1
      fanRadialShift: 0.04,         // default: 0.04
      bladesPerGroup: 9,            // default: 9
      groupSpanDeg: 94,             // default: 94
      groupTaper: 0.0,              // default: 0.0
      mirrorGroupBlades: false,     // default: false
      bladeCount: 12,               // default: 12
      direction: 1,                 // default: 1
      speed: 0.20,                  // default: 0.20
      innerRadiusRatio: 0.20,       // default: 0.20
      outerRadiusRatio: 0.98,       // default: 0.98
      bladeWidth: 0.58,             // default: 0.58
      bladeCurvature: 68,           // default: 68
      hollowCutout: 0.0,            // default: 0.0
      phaseOffsetDeg: 180,          // default: 180
      paletteColorIndex: 1,         // default: 1
      strokeOnly: false,            // default: false
      strokeWeight: 2.5,            // default: 2.5
      booleanOp: 'INTERSECT',       // default: 'INTERSECT'
      blendMode: 'EXCLUSION',       // default: 'EXCLUSION'
      // Oscillate mode parameters
      oscAmplitudeDeg: 180,         // default: 180
      oscPeriodSec: 18.0,           // default: 18.0
      oscDwell: 1.8,                // default: 1.8
      // Spring-escapement mode parameters
      springImpulse: 1.65,          // default: 1.65
      springDamping: 0.970,         // default: 0.970
      springRestoring: 0.72,        // default: 0.72
      escapementIntervalSec: 3.8,   // default: 3.8
    },
  ],
};

// Curated shape presets cycled with [S] (paired chiral twins share shapes for exact mirror symmetry)
const SHAPE_PRESETS = [
  ['scurve', 'scurve', 'lightning', 'lightning', 'right_angle'],
  ['lightning', 'lightning', 'right_angle', 'right_angle', 'scurve'],
  ['right_angle', 'right_angle', 'scurve', 'scurve', 'lightning'],
  ['crescent', 'crescent', 'scurve', 'scurve', 'spiral_ribbon'],
  ['ribbed_arc', 'ribbed_arc', 'teardrop', 'teardrop', 'chevron_vane'],
];

// Curated C1 asymmetric fan/crescent presets cycled with [A]
const ARRANGEMENT_PRESETS = [
  // 0: Sweeping Wing Crescent (progressive asymmetric bird-wing fans)
  { fanProgression: 'wing_sweep', groupSpanDeg: 148, groupTaper: 0.42, fanRadialShift: 0.14 },
  // 1: Wide Horizon Crescent (broad 190-deg arched crescent fans)
  { fanProgression: 'crescent_arch', groupSpanDeg: 190, groupTaper: 0.46, fanRadialShift: 0.08 },
  // 2: Tight Nautilus Spiral (eccentric stepped spiral rib cluster)
  { fanProgression: 'spiral_offset', groupSpanDeg: 118, groupTaper: 0.48, fanRadialShift: 0.24 },
  // 3: Twin-Swell Plume (undulating double-crested directional fan)
  { fanProgression: 'double_swell', groupSpanDeg: 168, groupTaper: 0.38, fanRadialShift: 0.10 },
  // 4: Compact Offset Counterweight (tight uniform directional arc)
  { fanProgression: 'uniform', groupSpanDeg: 94, groupTaper: 0.0, fanRadialShift: 0.04 },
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
let activeShapePresetIndex = 4;
let activeArrangementPresetIndex = 4;
let activeThicknessPresetIndex = 6;
let activeBladesPerGroupIndex = 3;
let activePerLayerRecipeIndex = 0;
let jsonSaveCounter = 0;
let presetFileInput = null;
let showHelpOverlay = false;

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
  initPresetFileInput();
}

function initPresetFileInput() {
  presetFileInput = document.createElement('input');
  presetFileInput.type = 'file';
  presetFileInput.accept = '.json,application/json';
  presetFileInput.style.display = 'none';
  presetFileInput.addEventListener('change', (evt) => {
    const file = evt.target.files && evt.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        applyLoadedParameters(parsed, file.name);
      } catch (err) {
        console.error('[C1Asymmetry] Failed to load JSON preset:', err);
      }
      presetFileInput.value = '';
    };
    reader.readAsText(file);
  });
  document.body.appendChild(presetFileInput);
}

function saveParametersToJson() {
  jsonSaveCounter += 1;
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const seq = String(jsonSaveCounter).padStart(2, '0');
  const filename = `blades4-params-${stamp}-${seq}.json`;

  const payload = {
    sketch: 'blades4',
    savedAt: now.toISOString(),
    config: JSON.parse(JSON.stringify(CONFIG)),
    presetIndices: {
      activeShapePresetIndex,
      activeArrangementPresetIndex,
      activeThicknessPresetIndex,
      activeBladesPerGroupIndex,
      activePerLayerRecipeIndex,
    },
  };

  saveJSON(payload, filename);
}

function applyLoadedParameters(data, filename) {
  const incoming = data && data.config ? data.config : data;
  if (!incoming || typeof incoming !== 'object') {
    console.warn('[C1Asymmetry] Invalid parameter file format.');
    return;
  }

  for (const keyName of Object.keys(incoming)) {
    if (keyName === 'LAYERS') continue;
    if (Object.prototype.hasOwnProperty.call(CONFIG, keyName)) {
      CONFIG[keyName] = incoming[keyName];
    }
  }

  if (Array.isArray(incoming.LAYERS)) {
    for (let i = 0; i < CONFIG.LAYERS.length && i < incoming.LAYERS.length; i++) {
      Object.assign(CONFIG.LAYERS[i], incoming.LAYERS[i]);
    }
  }

  if (data.presetIndices) {
    if (typeof data.presetIndices.activeShapePresetIndex === 'number') {
      activeShapePresetIndex = data.presetIndices.activeShapePresetIndex;
    }
    if (typeof data.presetIndices.activeArrangementPresetIndex === 'number') {
      activeArrangementPresetIndex = data.presetIndices.activeArrangementPresetIndex;
    }
    if (typeof data.presetIndices.activeThicknessPresetIndex === 'number') {
      activeThicknessPresetIndex = data.presetIndices.activeThicknessPresetIndex;
    }
    if (typeof data.presetIndices.activeBladesPerGroupIndex === 'number') {
      activeBladesPerGroupIndex = data.presetIndices.activeBladesPerGroupIndex;
    }
    if (typeof data.presetIndices.activePerLayerRecipeIndex === 'number') {
      activePerLayerRecipeIndex = data.presetIndices.activePerLayerRecipeIndex;
    }
  }

  applyActiveLayerCount();
  initLayerStates();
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
  const axisRad = radians(CONFIG.SYMMETRY_AXIS_DEG);
  layerStates = CONFIG.LAYERS.map((layerCfg, idx) => ({
    angle: axisRad + radians(layerCfg.phaseOffsetDeg),
    angularVel: layerCfg.direction * layerCfg.speed,
    springTarget: axisRad + radians(layerCfg.phaseOffsetDeg),
    nextEscapementTime: (idx + 1) * 0.65,
    escapementSign: layerCfg.direction,
  }));
}

function draw() {
  // Use clamped real deltaTime for jitter-free motion; fixed step when exporting frames
  const rawDt = CONFIG.SAVE_FRAMES
    ? 1.0 / CONFIG.ANIMATION_SPEED
    : Math.min(deltaTime, 50) / 1000.0;
  const dt = rawDt * CONFIG.GLOBAL_SPEED_SCALE;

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
  if (CONFIG.SHOW_SYMMETRY_AXIS) {
    drawVerticalSymmetryAxis(bgHex);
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
  if (showHelpOverlay) {
    drawHelpOverlay();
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
  const axisRad = radians(CONFIG.SYMMETRY_AXIS_DEG);
  const topSwayRad = radians(CONFIG.LOCK_TOP_SWAY_DEG);

  for (let i = 0; i < CONFIG.LAYERS.length; i++) {
    const cfg = CONFIG.LAYERS[i];
    const st = layerStates[i];
    if (!cfg.enabled) continue;

    if (CONFIG.LOCK_TOP_ORIENTATION) {
      // Keep fan clusters oriented upward at 12 o'clock with smooth opposing sway
      const swayRate = Math.max(0.15, cfg.speed * 1.4);
      const sway = Math.sin(simTimeSec * swayRate);
      st.angle = axisRad + cfg.direction * topSwayRad * sway;
      continue;
    }

    if (CONFIG.MOTION_MODE === 'constant') {
      st.angle += cfg.direction * cfg.speed * dt;
    } else if (CONFIG.MOTION_MODE === 'oscillate') {
      // C-infinity smooth periodic reversal with gentle dwell at extrema (no zero-crossing jerk)
      const phase = simTimeSec * (TWO_PI / Math.max(0.5, cfg.oscPeriodSec));
      const dwellMix = constrain((cfg.oscDwell - 1.0) * 0.16, 0, 0.22);
      const shaped = (Math.sin(phase) + dwellMix * Math.sin(3 * phase)) / (1.0 + dwellMix);
      const ampRad = radians(cfg.oscAmplitudeDeg);
      st.angle =
        radians(CONFIG.SYMMETRY_AXIS_DEG + cfg.phaseOffsetDeg) +
        cfg.direction * ampRad * shaped;
    } else if (CONFIG.MOTION_MODE === 'spring') {
      // Smooth continuous torsion-spring drive with gentle harmonic escapement torque
      const driveOmega = TWO_PI / Math.max(1.2, cfg.escapementIntervalSec * 2.0);
      const smoothTorque = cfg.direction * cfg.springImpulse * Math.sin(simTimeSec * driveOmega);
      const displacement = st.angle - st.springTarget;
      const accel = smoothTorque - cfg.springRestoring * displacement;
      st.angularVel += accel * dt;
      // Frame-rate independent exponential damping
      st.angularVel *= Math.pow(cfg.springDamping, dt * 60.0);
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
  const progression = layerCfg.fanProgression || 'crescent_arch';
  const fanDir = layerCfg.fanDirection === -1 ? -1 : 1;
  const radialShift = constrain(layerCfg.fanRadialShift || 0, 0, 0.45);

  // Angular slot allotted to each blade inside a group
  const bladeSlotAngle = bladesPerGroup === 1 ? spanRad : spanRad / bladesPerGroup;

  for (let g = 0; g < groupCount; g++) {
    const groupCenterAngle = g * groupSpacing;

    for (let b = 0; b < bladesPerGroup; b++) {
      // Normalized position u in [-1, 1] across the group arc (0 when single blade)
      const u = bladesPerGroup === 1 ? 0 : (b / (bladesPerGroup - 1)) * 2 - 1;
      // Chiral normalized progression p in [0, 1] respecting fanDirection (+1 or -1)
      const p = (u * fanDir + 1) * 0.5;
      const bladeAngle = groupCenterAngle + u * (spanRad * 0.5);

      // Compute directional rib length & eccentric inner-radius shift for C1 asymmetry
      let lengthFactor = 1.0;
      let innerShift = 0.0;

      if (progression === 'wing_sweep') {
        // Progressive sweep from leading edge (p=0) to trailing edge (p=1)
        lengthFactor = 1.0 - taperAmt * (1.0 - Math.pow(p, 0.85));
        innerShift = radialShift * (1.0 - p);
      } else if (progression === 'spiral_offset') {
        // Eccentric nautilus spiral stepping both inner and outer radii across the fan
        lengthFactor = 1.0 - taperAmt * (1.0 - p);
        innerShift = radialShift * p;
      } else if (progression === 'double_swell') {
        // Twin-peaked undulating rib lengths across the directional fan
        const wave = 0.5 + 0.5 * Math.cos(u * TWO_PI);
        lengthFactor = 1.0 - taperAmt * (1.0 - wave);
        innerShift = radialShift * 0.5 * Math.abs(u);
      } else if (progression === 'uniform') {
        lengthFactor = 1.0;
        innerShift = 0.0;
      } else {
        // 'crescent_arch': longest ribs at center, tapering symmetrically toward fan tips
        lengthFactor = 1.0 - taperAmt * Math.abs(u);
        innerShift = radialShift * Math.abs(u);
      }

      const rInEff = lerp(rInner, rOuter, innerShift * 0.55);
      const rOutEff = Math.max(rInEff + 12, lerp(rInner, rOuter, Math.max(0.25, lengthFactor)));

      // Optional bilateral mirroring of curvature across each group's symmetry axis
      const effCurveRad =
        layerCfg.mirrorGroupBlades && u < 0 ? -curveRad : curveRad;

      placements.push({
        angle: bladeAngle,
        rIn: rInEff,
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
    case 'lightning':
      drawLightningBlade(pg, rIn, rOut, halfAng, curveRad);
      break;
    case 'right_angle':
      drawRightAngleBlade(pg, rIn, rOut, halfAng, curveRad);
      break;
    default:
      drawSCurveBlade(pg, rIn, rOut, halfAng, curveRad, steps);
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
  const taperExp = Math.max(0.25, basePower * (0.5 + constrain(CONFIG.RADIAL_TAPER_STRENGTH, 0, 1)));
  return Math.pow(u, taperExp);
}

/**
 * 1. Crescent — Pronounced S-inflected sweeping sickle arc
 */
function drawCrescentBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * 0.85 * Math.sin(t * TWO_PI * 0.82) + curveRad * 0.45 * t;
    const w = halfAng * getSquareTaperProfile(t, 0.72);
    const a = centerA + w;
    pg.vertex(r * Math.cos(a), r * Math.sin(a));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * 0.85 * Math.sin(t * TWO_PI * 0.82) + curveRad * 0.45 * t;
    const w = halfAng * 0.42 * getSquareTaperProfile(t, 0.90);
    const a = centerA - w;
    pg.vertex(r * Math.cos(a), r * Math.sin(a));
  }
  pg.endShape(CLOSE);
}

/**
 * 2. S-Curve — Deep, sinuous double-inflection S-ribbon blade
 */
function drawSCurveBlade(pg, rIn, rOut, halfAng, curveRad, steps) {
  pg.beginShape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * 1.15 * Math.sin(t * TWO_PI * 0.95) + curveRad * 0.25 * t;
    const w = halfAng * getSquareTaperProfile(t, 0.68);
    const a = centerA + w;
    pg.vertex(r * Math.cos(a), r * Math.sin(a));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = lerp(rIn, rOut, t);
    const centerA = curveRad * 1.15 * Math.sin(t * TWO_PI * 0.95) + curveRad * 0.25 * t;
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

/**
 * 9. Lightning — Sharp straight-angled zigzag lightning bolt blade
 */
function drawLightningBlade(pg, rIn, rOut, halfAng, curveRad) {
  const stations = [
    { t: 0.00, dir: 0.0 },
    { t: 0.24, dir: 0.68 },
    { t: 0.50, dir: -0.78 },
    { t: 0.76, dir: 0.72 },
    { t: 1.00, dir: -0.25 },
  ];

  pg.beginShape();
  for (let i = 0; i < stations.length; i++) {
    const st = stations[i];
    const r = lerp(rIn, rOut, st.t);
    const centerA = curveRad * st.dir;
    const w = halfAng * 0.82 * getSquareTaperProfile(st.t, 0.65);
    pg.vertex(r * Math.cos(centerA + w), r * Math.sin(centerA + w));
  }
  for (let i = stations.length - 1; i >= 0; i--) {
    const st = stations[i];
    const r = lerp(rIn, rOut, st.t);
    const centerA = curveRad * st.dir;
    const w = halfAng * 0.82 * getSquareTaperProfile(st.t, 0.65);
    pg.vertex(r * Math.cos(centerA - w), r * Math.sin(centerA - w));
  }
  pg.endShape(CLOSE);
}

/**
 * 10. Right Angle — Crisp orthogonal 90-degree stepped architectural blade
 */
function drawRightAngleBlade(pg, rIn, rOut, halfAng, curveRad) {
  const curveSign = curveRad >= 0 ? 1 : -1;
  const len = rOut - rIn;
  const stepY = curveSign * Math.min(len * 0.28, rOut * Math.abs(curveRad) * 0.35);

  // Orthogonal centerline waypoints in local blade (x = radial, y = tangential) coordinates
  const pts = [
    { x: rIn,              y: 0,           t: 0.00 },
    { x: rIn + len * 0.34, y: 0,           t: 0.34 },
    { x: rIn + len * 0.34, y: stepY,       t: 0.48 },
    { x: rIn + len * 0.68, y: stepY,       t: 0.68 },
    { x: rIn + len * 0.68, y: -stepY * 0.5, t: 0.82 },
    { x: rOut,             y: -stepY * 0.5, t: 1.00 },
  ];

  const baseHalfW = Math.max(4, (rIn + rOut) * 0.5 * halfAng * 0.65);

  const upper = [];
  const lower = [];

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const hw = Math.max(1.5, baseHalfW * getSquareTaperProfile(p.t, 0.65));
    // Compute clean mitered 90-degree corner offsets
    const prev = i > 0 ? pts[i - 1] : null;
    const next = i < pts.length - 1 ? pts[i + 1] : null;

    let nx = 0;
    let ny = 1;
    if (prev && next) {
      const dx1 = Math.sign(p.x - prev.x);
      const dy1 = Math.sign(p.y - prev.y);
      const dx2 = Math.sign(next.x - p.x);
      const dy2 = Math.sign(next.y - p.y);
      // Perpendicular to incoming + outgoing orthogonal segments
      nx = -(dy1 + dy2);
      ny = dx1 + dx2;
    } else if (next) {
      const dx = Math.sign(next.x - p.x);
      const dy = Math.sign(next.y - p.y);
      nx = -dy;
      ny = dx;
    } else if (prev) {
      const dx = Math.sign(p.x - prev.x);
      const dy = Math.sign(p.y - prev.y);
      nx = -dy;
      ny = dx;
    }

    upper.push({ x: p.x + nx * hw, y: p.y + ny * hw });
    lower.push({ x: p.x - nx * hw, y: p.y - ny * hw });
  }

  pg.beginShape();
  for (let i = 0; i < upper.length; i++) {
    pg.vertex(upper[i].x, upper[i].y);
  }
  for (let i = lower.length - 1; i >= 0; i--) {
    pg.vertex(lower[i].x, lower[i].y);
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

function drawHelpOverlay() {
  const rows = [
    ['Space', 'Save parameters to new JSON'],
    ['O', 'Load saved JSON file'],
    ['K', 'Pause / Resume'],
    ['1 / 2 / 3', 'Boolean Engine (global / per-layer / blend)'],
    ['B', 'Cycle Boolean Op / Recipe / Blend'],
    ['M', 'Cycle Motion Mode (constant / oscillate / spring)'],
    ['P', 'Cycle Color Palette (0-6)'],
    ['I', 'Invert Colors (BG + blades)'],
    ['S', 'Cycle Blade Shape Presets'],
    ['A', 'Cycle Fan Arrangement Presets'],
    ['L', 'Cycle Active Layers (1-5)'],
    ['N', 'Cycle Blades / Group (3, 5, 7, 9)'],
    ['T', 'Cycle Blade Thickness'],
    ['F', 'Toggle Taper (squared in / out)'],
    ['U', 'Toggle 12 o\'clock Lock'],
    ['R', 'Reset Angles & Simulation'],
    ['H', 'Show / Hide Shortcuts'],
  ];

  const cardW = Math.min(canvasW - 48, 460);
  const lineH = 22;
  const padX = 24;
  const padY = 22;
  const titleH = 32;
  const cardH = padY * 2 + titleH + rows.length * lineH;
  const x0 = (canvasW - cardW) * 0.5;
  const y0 = (canvasH - cardH) * 0.5;

  push();
  noStroke();
  fill(14, 14, 18, 228);
  rect(x0, y0, cardW, cardH, 10);

  stroke(255, 255, 255, 40);
  strokeWeight(1);
  noFill();
  rect(x0, y0, cardW, cardH, 10);

  noStroke();
  textFont('monospace');
  textAlign(LEFT, TOP);

  fill(255);
  textSize(14);
  text('KEYBOARD SHORTCUTS  (press H to close)', x0 + padX, y0 + padY);

  textSize(12);
  for (let i = 0; i < rows.length; i++) {
    const ry = y0 + padY + titleH + i * lineH;
    fill(140, 220, 255);
    text(rows[i][0], x0 + padX, ry);
    fill(230);
    text(rows[i][1], x0 + padX + 92, ry);
  }
  pop();
}

function drawVerticalSymmetryAxis(bgHex) {
  push();
  translate(canvasW * 0.5, canvasH * 0.5);
  rotate(radians(CONFIG.SYMMETRY_AXIS_DEG + 90));
  const axisCol = color(invertHexColor(bgHex));
  axisCol.setAlpha(55);
  stroke(axisCol);
  strokeWeight(1);
  line(0, -sculptureRadius, 0, sculptureRadius);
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
    saveParametersToJson();
    return false;
  }

  if (key === 'o' || key === 'O') {
    if (presetFileInput) {
      presetFileInput.click();
    }
    return false;
  }

  if (key === 'k' || key === 'K') {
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
      CONFIG.LAYERS[i].fanProgression = arrPreset.fanProgression;
      CONFIG.LAYERS[i].groupSpanDeg = arrPreset.groupSpanDeg;
      CONFIG.LAYERS[i].groupTaper = arrPreset.groupTaper;
      CONFIG.LAYERS[i].fanRadialShift = arrPreset.fanRadialShift;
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
  } else if (key === 'u' || key === 'U') {
    CONFIG.LOCK_TOP_ORIENTATION = !CONFIG.LOCK_TOP_ORIENTATION;
    logState();
  } else if (key === 'h' || key === 'H') {
    showHelpOverlay = !showHelpOverlay;
  } else if (key === 'r' || key === 'R') {
    randomSeed(CONFIG.GLOBAL_SEED);
    noiseSeed(CONFIG.GLOBAL_SEED);
    initLayerStates();
    logState();
  }
}

function logState() {
  // Console output disabled so OpenProcessing does not auto-open the console drawer.
}
