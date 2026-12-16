/*
 * Genuary 2025 - Day 8: DLA Coral Aggregate — A Million of Something
 * Grows a Diffusion-Limited Aggregation (DLA) coral cluster by releasing
 * 1,000,000 random-walk particles onto a spatial grid until they stick to a
 * central seed or existing branches, with color and value graded by arrival order.
 *
 * Version: 2026.12.16.19.19.53
 */

// ============================================================================
// PARAMETERS (with original suggested default values in comments)
// ============================================================================

const SEED = 250108;                    // default: 250108 (global PRNG seed)

// Canvas & Layout
const MAX_WIDTH = 800;                  // default: 800 (max canvas width on desktop)
const MAX_HEIGHT = 800;                 // default: 800 (max canvas height on desktop)
const PADDING = 40;                     // default: 40 (outer margin around sketch)
const INVERT_BG = false;                // default: false (inverts background & tone polarity)

// Animation & Export
const MAX_FRAMES = 9000;                 // default: 900
const SAVE_FRAMES = false;              // default: false
const ANIMATION_SPEED = 30;             // default: 30 (frames per base cycle)
const FRAME_RATE_TARGET = 60;           // default: 60

// 1,000,000-Particle DLA Spatial Grid Parameters
const GRID_SIZE = 1000;                 // default: 1000 (1000x1000 = 1,000,000 spatial cells)
const COARSE_BLOCK = 10;                // default: 10 (10x10 block size for fast empty-space jumping)
const TOTAL_PARTICLES = 1000000;        // default: 1000000 (total random-walk particles released)
const PARTICLES_PER_FRAME = 5000;       // default: 5000 (walkers released per frame)
const MAX_WALK_STEPS = 350;             // default: 350 (step limit per walker before respawn)
const STICKINESS = 0.85;                // default: 0.85 (0-1 probability of sticking on contact)
const SPAWN_MARGIN = 12;                // default: 12 (cells outside current cluster radius)
const KILL_MARGIN = 48;                 // default: 48 (cells beyond cluster before walker resets)
const INITIAL_SEED_RADIUS = 3;          // default: 3 (central seed nucleus radius in cells)
const COARSE_JUMP_STEP = 4;             // default: 4 (step size when far from any branch)
const FULL_CIRCULAR_SHAPE = false;      // default: true (true = full circular coral, false = crescent)
const SECTOR_COUNT = 36;                // default: 36 (angular sectors for balanced circular growth)

// Value & Arrival-Order Grading
const ARRIVAL_GAMMA = 0.85;             // default: 0.85 (shapes arrival-order color progression)
const TIMELINE_PULSE_AMP = 0.48;        // default: 0.12 (post-1M luminous wave along branches)
const TIMELINE_PULSE_CYCLES = 0.35;     // default: 0.15 (wave speed relative to ANIMATION_SPEED)
const PULSE_WAVE_FREQ = 3.0;            // default: 3.0 (number of traveling wave crests along tree)
const PULSE_CREST_POWER = 2.4;          // default: 2.4 (sharpens luminous pulse crests)
const PULSE_HIGHLIGHT_MIX = 0.42;       // default: 0.42 (blends crest toward brightest accent stop)
const PULSE_CORE_MAX_ARRIVAL = 0.28;    // default: 0.28 (0-1 arrival threshold: inner core pulses with bass accents)
const PULSE_CORE_FEATHER = 0.08;        // default: 0.08 (soft transition width from core to branches)
const BRANCH_LIGHT_WAVE_FREQ = 2.0;     // default: 2.0 (light-palette wave crests traveling through branches)
const BRANCH_LIGHT_MIX = 0.75;          // default: 0.75 (max blend toward light palette colors on branches)

// Audio Responsiveness (Native Web Audio API)
const AUDIO_FILE = "Havana-Memories.mp3";  // default: "glitch-blues.mp3"
const AUDIO_FFT_SIZE = 512;             // default: 512 (power of 2; ~86 Hz per bin at 44.1 kHz)
const DEEP_BASS_BINS = 3;               // default: 3 (bins 0-2 = ~0-258 Hz deep bass)
const INCLUDE_MIDTONES = false;         // default: false (false = ignore midtones, use bass & highest range only)
const TREBLE_START_RATIO = 0.65;        // default: 0.65 (starts highest sound range at top 35% of bins)
const AUDIO_SMOOTHING = 0.72;           // default: 0.72 (0-0.99 analyser smoothing)
const AUDIO_GROWTH_BOOST = 2.5;         // default: 2.5 (bass multiplier on PARTICLES_PER_FRAME)
const AUDIO_STICKINESS_MOD = 0.35;      // default: 0.35 (treble reduction on stickiness for sharper tips)
const AUDIO_PULSE_BOOST = 0.85;         // default: 0.85 (mid/bass boost on pulse highlight & speed)
const AUDIO_BRANCH_PULSE = 1.8;         // default: 1.8 (overall multiplier for music-driven branch pulsing)
const AUDIO_SCALE_PULSE = 0.035;        // default: 0.035 (radial breathing scale on bass hits, 0 to disable)
const BASS_PULSE_THRESHOLD = 0.52;      // default: 0.52 (deep bass threshold to trigger accent flash)
const BASS_PULSE_DECAY = 0.84;          // default: 0.84 (envelope decay per frame for bass flash)
const BASS_COLOR_BLEND = 0.78;          // default: 0.78 (max blend into deep-bass accent colors)
const BASS_ACCENT_COLORS = [            // default: ["#FF2A85", "#00F5D4", "#FFD166"]
  "#FF2A85",
  "#00F5D4",
  "#FFD166"
];

// Color Palettes
// 0: Nocturne Silk (Adobe Kuler-inspired)
// 1: Terracotta Dusk (Adobe Kuler-inspired)
// 2: Bioluminescent Abyss (Adobe Kuler-inspired)
// 3: Sakura Ink (Adobe Kuler-inspired)
// 4: Nordic Copper (Adobe Kuler-inspired)
// 5: Studio Grayscale
// 6: Pure Black & White
const PALETTE_INDEX = 0;                // default: 1 (0-6)
const BG_COLOR_INDEX = 0;               // default: 0 (index within active palette for background)

const PALETTES = [
  // 0: Nocturne Silk
  ["#0B0D17", "#232B47", "#4E6E8E", "#9BC1BC", "#F4F1DE"],
  // 1: Terracotta Dusk
  ["#1A1417", "#4A252B", "#8C3F38", "#D97A54", "#F2D5B3"],
  // 2: Bioluminescent Abyss
  ["#061214", "#0C353D", "#176B73", "#4ECDC4", "#E6FFFA"],
  // 3: Sakura Ink
  ["#161014", "#472836", "#8F4A62", "#D98FA3", "#FCEEF2"],
  // 4: Nordic Copper
  ["#121619", "#2D3B42", "#5C6F73", "#C47D56", "#F0DEC8"],
  // 5: Studio Grayscale
  ["#121212", "#3A3A3A", "#737373", "#B5B5B5", "#F2F2F2"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// ============================================================================
// GLOBAL STATE
// ============================================================================

let canvasW = 0;
let canvasH = 0;
let renderX = 0;
let renderY = 0;
let renderSize = 0;

let cellCount = GRID_SIZE * GRID_SIZE;
let coarseSize = Math.ceil(GRID_SIZE / COARSE_BLOCK);
let arrivalGrid = null;
let coarseGrid = null;
let dlaImage = null;

let releasedCount = 0;
let stuckCount = 0;
let maxClusterRadius = INITIAL_SEED_RADIUS + 2;
let sectorRadii = null;
let centerCell = Math.floor(GRID_SIZE * 0.5);

let activePaletteIndex = PALETTE_INDEX;
let activePalette = [];
let bgHex = "#000000";
let bgRgb = [0, 0, 0];
let fgStopsRgb = [];
let bassAccentRgb = [];

let audioEl = null;
let audioCtx = null;
let analyserNode = null;
let freqData = null;
let audioPlaying = false;
let bassLevel = 0.0;
let midLevel = 0.0;
let trebleLevel = 0.0;
let deepBassPulse = 0.0;
let bassColorIndex = 0;
let prevDeepBass = 0.0;
let audioPhaseAccum = 0.0;

// ============================================================================
// LIFECYCLE
// ============================================================================

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);

  canvasW = Math.min(windowWidth, MAX_WIDTH);
  canvasH = Math.min(windowHeight, MAX_HEIGHT);

  createCanvas(canvasW, canvasH);
  pixelDensity(1);
  frameRate(FRAME_RATE_TARGET);

  initPalette(activePaletteIndex);
  updateViewportLayout();
  initSpatialGrid();
  initAudio();

  background(bgHex);
}

function mousePressed() {
  startAudioNow();
  activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
  initPalette(activePaletteIndex);
  recolorEntireCluster();
  background(bgHex);
}

function windowResized() {
  canvasW = Math.min(windowWidth, MAX_WIDTH);
  canvasH = Math.min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
  updateViewportLayout();
  background(bgHex);
}

function draw() {
  updateAudioLevels();

  if (releasedCount < TOTAL_PARTICLES) {
    stepDLABatch();
  }
  if (TIMELINE_PULSE_AMP > 0 || audioPlaying) {
    renderPulseToImage();
  }

  const pulseScale = 1.0 + AUDIO_SCALE_PULSE * AUDIO_BRANCH_PULSE * (bassLevel * 0.4 + deepBassPulse * 0.6);
  const drawSize = renderSize * pulseScale;
  const drawX = (canvasW - drawSize) * 0.5;
  const drawY = (canvasH - drawSize) * 0.5;

  background(bgHex);
  image(dlaImage, drawX, drawY, drawSize, drawSize);

  if (SAVE_FRAMES) {
    saveCanvas("dla_coral_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

// ============================================================================
// INITIALIZATION HELPERS
// ============================================================================

function updateViewportLayout() {
  const availW = max(1, canvasW - PADDING * 2);
  const availH = max(1, canvasH - PADDING * 2);
  renderSize = Math.min(availW, availH);
  renderX = (canvasW - renderSize) * 0.5;
  renderY = (canvasH - renderSize) * 0.5;
}

function initPalette(paletteIdx) {
  const safeIndex = ((paletteIdx % PALETTES.length) + PALETTES.length) % PALETTES.length;
  activePalette = PALETTES[safeIndex];

  const safeBgIndex = ((BG_COLOR_INDEX % activePalette.length) + activePalette.length) % activePalette.length;
  let rawBg = hexToRgbArray(activePalette[safeBgIndex]);
  if (INVERT_BG) {
    rawBg = [255 - rawBg[0], 255 - rawBg[1], 255 - rawBg[2]];
  }
  bgRgb = rawBg;
  bgHex = rgbArrayToHex(bgRgb);

  fgStopsRgb = [];
  for (let i = 0; i < activePalette.length; i++) {
    if (i === safeBgIndex && activePalette.length > 2) {
      continue;
    }
    let stopRgb = hexToRgbArray(activePalette[i]);
    if (INVERT_BG) {
      stopRgb = [255 - stopRgb[0], 255 - stopRgb[1], 255 - stopRgb[2]];
    }
    fgStopsRgb.push(stopRgb);
  }

  if (fgStopsRgb.length === 0) {
    fgStopsRgb.push([255 - bgRgb[0], 255 - bgRgb[1], 255 - bgRgb[2]]);
  }

  bassAccentRgb = BASS_ACCENT_COLORS.map((hexStr) => hexToRgbArray(hexStr));
}

function initSpatialGrid() {
  arrivalGrid = new Float32Array(cellCount);
  arrivalGrid.fill(-1.0);

  coarseGrid = new Uint8Array(coarseSize * coarseSize);
  sectorRadii = new Float32Array(SECTOR_COUNT);
  sectorRadii.fill(INITIAL_SEED_RADIUS + 2);
  dlaImage = createImage(GRID_SIZE, GRID_SIZE);

  dlaImage.loadPixels();
  const pix = dlaImage.pixels;
  for (let i = 0; i < cellCount; i++) {
    const pIdx = i * 4;
    pix[pIdx] = bgRgb[0];
    pix[pIdx + 1] = bgRgb[1];
    pix[pIdx + 2] = bgRgb[2];
    pix[pIdx + 3] = 255;
  }
  dlaImage.updatePixels();

  // Seed central coral nucleus
  const radSq = INITIAL_SEED_RADIUS * INITIAL_SEED_RADIUS;
  for (let dy = -INITIAL_SEED_RADIUS; dy <= INITIAL_SEED_RADIUS; dy++) {
    for (let dx = -INITIAL_SEED_RADIUS; dx <= INITIAL_SEED_RADIUS; dx++) {
      if (dx * dx + dy * dy <= radSq) {
        markCellOccupied(centerCell + dx, centerCell + dy, 0.0);
      }
    }
  }
}

function markCellOccupied(gx, gy, arrivalNorm) {
  const idx = gy * GRID_SIZE + gx;
  arrivalGrid[idx] = arrivalNorm;
  stuckCount += 1;

  const cx = Math.floor(gx / COARSE_BLOCK);
  const cy = Math.floor(gy / COARSE_BLOCK);
  coarseGrid[cy * coarseSize + cx] = 1;

  const dx = gx - centerCell;
  const dy = gy - centerCell;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > maxClusterRadius) {
    maxClusterRadius = dist;
  }

  let ang = Math.atan2(dy, dx);
  if (ang < 0) ang += TWO_PI;
  const sIdx = Math.floor((ang / TWO_PI) * SECTOR_COUNT) % SECTOR_COUNT;
  if (dist > sectorRadii[sIdx]) {
    sectorRadii[sIdx] = dist;
  }
}

// ============================================================================
// DLA RANDOM WALK & SPATIAL HASHING
// ============================================================================

function hasOccupiedCoarseNeighbor(gx, gy) {
  const cx = Math.floor(gx / COARSE_BLOCK);
  const cy = Math.floor(gy / COARSE_BLOCK);

  for (let dy = -1; dy <= 1; dy++) {
    const ny = cy + dy;
    if (ny < 0 || ny >= coarseSize) continue;
    const rowOff = ny * coarseSize;
    for (let dx = -1; dx <= 1; dx++) {
      const nx = cx + dx;
      if (nx < 0 || nx >= coarseSize) continue;
      if (coarseGrid[rowOff + nx] === 1) {
        return true;
      }
    }
  }
  return false;
}

function hasOccupiedCellNeighbor(gx, gy) {
  for (let dy = -1; dy <= 1; dy++) {
    const ny = gy + dy;
    if (ny < 0 || ny >= GRID_SIZE) continue;
    const rowOff = ny * GRID_SIZE;
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = gx + dx;
      if (nx < 0 || nx >= GRID_SIZE) continue;
      if (arrivalGrid[rowOff + nx] >= 0.0) {
        return true;
      }
    }
  }
  return false;
}

function stepDLABatch() {
  // Keep geometry deterministic from SEED on every reload (independent of audio timing)
  const batch = Math.min(PARTICLES_PER_FRAME, TOTAL_PARTICLES - releasedCount);
  const halfBound = centerCell - 2;
  const spawnRadius = Math.min(halfBound, maxClusterRadius + SPAWN_MARGIN);
  const killRadius = Math.min(halfBound + 1, maxClusterRadius + KILL_MARGIN);
  const killRadiusSq = killRadius * killRadius;

  dlaImage.loadPixels();
  const pix = dlaImage.pixels;

  for (let p = 0; p < batch; p++) {
    releasedCount += 1;
    const angle = random(TWO_PI);
    let activeSpawnRadius = spawnRadius;
    if (FULL_CIRCULAR_SHAPE) {
      const sIdx = Math.floor((angle / TWO_PI) * SECTOR_COUNT) % SECTOR_COUNT;
      activeSpawnRadius = Math.min(halfBound, sectorRadii[sIdx] + SPAWN_MARGIN);
    }
    let wx = Math.round(centerCell + Math.cos(angle) * activeSpawnRadius);
    let wy = Math.round(centerCell + Math.sin(angle) * activeSpawnRadius);

    for (let step = 0; step < MAX_WALK_STEPS; step++) {
      if (wx < 1 || wx >= GRID_SIZE - 1 || wy < 1 || wy >= GRID_SIZE - 1) {
        break;
      }

      const dcx = wx - centerCell;
      const dcy = wy - centerCell;
      if (dcx * dcx + dcy * dcy > killRadiusSq) {
        break;
      }

      const nearCluster = hasOccupiedCoarseNeighbor(wx, wy);
      const stepSize = nearCluster ? 1 : COARSE_JUMP_STEP;
      const dir = Math.floor(random(4));

      if (dir === 0) wx += stepSize;
      else if (dir === 1) wx -= stepSize;
      else if (dir === 2) wy += stepSize;
      else wy -= stepSize;

      if (wx < 1 || wx >= GRID_SIZE - 1 || wy < 1 || wy >= GRID_SIZE - 1) {
        break;
      }

      if (nearCluster && arrivalGrid[wy * GRID_SIZE + wx] < 0.0) {
        if (hasOccupiedCellNeighbor(wx, wy) && random() <= STICKINESS) {
          const arrivalNorm = Math.pow(releasedCount / TOTAL_PARTICLES, ARRIVAL_GAMMA);
          markCellOccupied(wx, wy, arrivalNorm);

          const sampled = sampleFgGradient(arrivalNorm);
          const pIdx = (wy * GRID_SIZE + wx) * 4;
          pix[pIdx] = Math.round(sampled[0]);
          pix[pIdx + 1] = Math.round(sampled[1]);
          pix[pIdx + 2] = Math.round(sampled[2]);
          pix[pIdx + 3] = 255;
          break;
        }
      }
    }
  }

  dlaImage.updatePixels();
}

function recolorEntireCluster() {
  if (!dlaImage || !arrivalGrid) return;
  dlaImage.loadPixels();
  const pix = dlaImage.pixels;

  for (let i = 0; i < cellCount; i++) {
    const arrival = arrivalGrid[i];
    const pIdx = i * 4;
    if (arrival < 0.0) {
      pix[pIdx] = bgRgb[0];
      pix[pIdx + 1] = bgRgb[1];
      pix[pIdx + 2] = bgRgb[2];
      pix[pIdx + 3] = 255;
    } else {
      const sampled = sampleFgGradient(arrival);
      pix[pIdx] = Math.round(sampled[0]);
      pix[pIdx + 1] = Math.round(sampled[1]);
      pix[pIdx + 2] = Math.round(sampled[2]);
      pix[pIdx + 3] = 255;
    }
  }

  dlaImage.updatePixels();
}

function renderGrowthToImage() {
  // Pixels are stamped incrementally inside stepDLABatch()
}

function renderPulseToImage() {
  const musicDrive = (midLevel * AUDIO_PULSE_BOOST * 2.5 + deepBassPulse * 2.0) * AUDIO_BRANCH_PULSE;
  audioPhaseAccum += (TWO_PI * TIMELINE_PULSE_CYCLES) / ANIMATION_SPEED * (1.0 + musicDrive);
  const phase = audioPhaseAccum;
  const highlightStop = fgStopsRgb[fgStopsRgb.length - 1];
  const warmLightStop = fgStopsRgb[Math.max(0, fgStopsRgb.length - 2)];
  const activeBassAccent = bassAccentRgb[bassColorIndex % bassAccentRgb.length];
  const dynamicAmp = constrain(TIMELINE_PULSE_AMP + bassLevel * AUDIO_PULSE_BOOST * 0.5 * AUDIO_BRANCH_PULSE, 0.0, 0.98);
  const dynamicHighlight = constrain(PULSE_HIGHLIGHT_MIX + trebleLevel * AUDIO_PULSE_BOOST * AUDIO_BRANCH_PULSE, 0.0, 0.98);
  const bassFlashMix = constrain(deepBassPulse * BASS_COLOR_BLEND * AUDIO_BRANCH_PULSE, 0.0, 1.0);
  const audioEnergy = constrain((bassLevel * 0.55 + deepBassPulse * 0.45 + trebleLevel * 0.5) * AUDIO_BRANCH_PULSE, 0.0, 1.25);

  // Build 256-entry frame LUT so 1M cells update without per-pixel lerp overhead
  const pulseLut = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const arrival = i / 255.0;
    const baseSampled = sampleFgGradient(arrival);

    let coreMask = 0.0;
    if (arrival <= PULSE_CORE_MAX_ARRIVAL) {
      coreMask = 1.0;
    } else if (arrival < PULSE_CORE_MAX_ARRIVAL + PULSE_CORE_FEATHER) {
      const t = (arrival - PULSE_CORE_MAX_ARRIVAL) / PULSE_CORE_FEATHER;
      coreMask = 1.0 - t * t * (3.0 - 2.0 * t);
    }
    const branchMask = 1.0 - coreMask;

    let r = baseSampled[0];
    let g = baseSampled[1];
    let b = baseSampled[2];

    if (branchMask > 0.001 && audioEnergy > 0.005) {
      const branchWave = Math.pow(0.5 + 0.5 * Math.sin(arrival * TWO_PI * BRANCH_LIGHT_WAVE_FREQ - phase * 1.15), 2.0);
      const lightAmt = constrain(branchWave * BRANCH_LIGHT_MIX * audioEnergy, 0.0, 1.0);
      const lightTargetR = lerp(warmLightStop[0], highlightStop[0], branchWave);
      const lightTargetG = lerp(warmLightStop[1], highlightStop[1], branchWave);
      const lightTargetB = lerp(warmLightStop[2], highlightStop[2], branchWave);
      r = lerp(r, lightTargetR, lightAmt * branchMask);
      g = lerp(g, lightTargetG, lightAmt * branchMask);
      b = lerp(b, lightTargetB, lightAmt * branchMask);
    }

    if (coreMask > 0.001) {
      const rawSine = Math.sin(arrival * TWO_PI * PULSE_WAVE_FREQ - phase);
      const crest = Math.pow(0.5 + 0.5 * rawSine, PULSE_CREST_POWER);
      const shifted = constrain(arrival + rawSine * dynamicAmp, 0.0, 1.0);
      const sampled = sampleFgGradient(shifted);

      const mixAmt = crest * dynamicHighlight;
      let pr = lerp(sampled[0], highlightStop[0], mixAmt);
      let pg = lerp(sampled[1], highlightStop[1], mixAmt);
      let pb = lerp(sampled[2], highlightStop[2], mixAmt);

      if (bassFlashMix > 0.005) {
        const bassWave = Math.pow(0.5 + 0.5 * Math.cos(arrival * TWO_PI * 2.0 - phase * 1.4), 1.6);
        const accentAmt = bassFlashMix * (0.35 + 0.65 * bassWave);
        pr = lerp(pr, activeBassAccent[0], accentAmt);
        pg = lerp(pg, activeBassAccent[1], accentAmt);
        pb = lerp(pb, activeBassAccent[2], accentAmt);
      }

      r = lerp(r, pr, coreMask);
      g = lerp(g, pg, coreMask);
      b = lerp(b, pb, coreMask);
    }

    const base = i * 3;
    pulseLut[base] = Math.round(r);
    pulseLut[base + 1] = Math.round(g);
    pulseLut[base + 2] = Math.round(b);
  }

  dlaImage.loadPixels();
  const pix = dlaImage.pixels;

  for (let i = 0; i < cellCount; i++) {
    const arrival = arrivalGrid[i];
    if (arrival < 0.0) continue;

    const lutIdx = ((arrival * 255.0) | 0) * 3;
    const pIdx = i * 4;
    pix[pIdx] = pulseLut[lutIdx];
    pix[pIdx + 1] = pulseLut[lutIdx + 1];
    pix[pIdx + 2] = pulseLut[lutIdx + 2];
    pix[pIdx + 3] = 255;
  }

  dlaImage.updatePixels();
}

// ============================================================================
// AUDIO HELPERS (NATIVE WEB AUDIO API)
// ============================================================================

function initAudio() {
  audioEl = new Audio(AUDIO_FILE);
  audioEl.preload = "auto";
  audioEl.loop = true;
  if (window.location.protocol !== "file:") {
    audioEl.crossOrigin = "anonymous";
  }
  audioEl.load();

  const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtxClass) return;

  audioCtx = new AudioCtxClass();
  const sourceNode = audioCtx.createMediaElementSource(audioEl);
  analyserNode = audioCtx.createAnalyser();
  analyserNode.fftSize = AUDIO_FFT_SIZE;
  analyserNode.smoothingTimeConstant = AUDIO_SMOOTHING;
  sourceNode.connect(analyserNode);
  analyserNode.connect(audioCtx.destination);
  freqData = new Uint8Array(analyserNode.frequencyBinCount);

  startAudioNow();

  // Fallback for browsers that suspend autoplay until first gesture
  const unlock = () => {
    startAudioNow();
  };
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });
}

function startAudioNow() {
  if (!audioEl || !audioCtx) return;
  const playElement = () => {
    if (audioEl.paused) {
      audioEl.play().then(() => {
        audioPlaying = true;
      }).catch(() => {
        audioPlaying = false;
      });
    } else {
      audioPlaying = true;
    }
  };

  if (audioCtx.state === "suspended") {
    audioCtx.resume().then(playElement).catch(playElement);
  } else {
    playElement();
  }
}

function updateAudioLevels() {
  if (!analyserNode || !audioPlaying) {
    bassLevel *= AUDIO_SMOOTHING;
    midLevel *= AUDIO_SMOOTHING;
    trebleLevel *= AUDIO_SMOOTHING;
    deepBassPulse *= BASS_PULSE_DECAY;
    return;
  }

  analyserNode.getByteFrequencyData(freqData);
  const bins = freqData.length;
  const bassEnd = Math.min(bins, Math.max(1, DEEP_BASS_BINS));
  const trebleStart = Math.max(bassEnd + 1, Math.floor(bins * TREBLE_START_RATIO));

  let bassSum = 0;
  for (let i = 0; i < bassEnd; i++) bassSum += freqData[i];

  let trebleSum = 0;
  for (let i = trebleStart; i < bins; i++) trebleSum += freqData[i];

  const rawDeepBass = bassSum / (bassEnd * 255.0);
  const rawTreble = trebleSum / (Math.max(1, bins - trebleStart) * 255.0);

  let rawMid = 0.0;
  if (INCLUDE_MIDTONES) {
    let midSum = 0;
    for (let i = bassEnd; i < trebleStart; i++) midSum += freqData[i];
    rawMid = midSum / (Math.max(1, trebleStart - bassEnd) * 255.0);
  }

  if (rawDeepBass >= BASS_PULSE_THRESHOLD && rawDeepBass > prevDeepBass + 0.04) {
    deepBassPulse = 1.0;
    bassColorIndex = (bassColorIndex + 1) % bassAccentRgb.length;
  } else {
    deepBassPulse = Math.max(deepBassPulse * BASS_PULSE_DECAY, rawDeepBass * 0.85);
  }
  prevDeepBass = rawDeepBass;

  bassLevel = lerp(rawDeepBass, bassLevel, 0.35);
  midLevel = INCLUDE_MIDTONES ? lerp(rawMid, midLevel, 0.4) : 0.0;
  trebleLevel = lerp(rawTreble, trebleLevel, 0.4);
}

// ============================================================================
// COLOR & DRAWING HELPERS
// ============================================================================

function sampleFgGradient(t) {
  if (fgStopsRgb.length === 1) {
    return fgStopsRgb[0];
  }
  const scaled = constrain(t, 0, 1) * (fgStopsRgb.length - 1);
  const lowIdx = Math.floor(scaled);
  const highIdx = Math.min(fgStopsRgb.length - 1, lowIdx + 1);
  const frac = scaled - lowIdx;

  const stopA = fgStopsRgb[lowIdx];
  const stopB = fgStopsRgb[highIdx];
  return [
    lerp(stopA[0], stopB[0], frac),
    lerp(stopA[1], stopB[1], frac),
    lerp(stopA[2], stopB[2], frac)
  ];
}

function hexToRgbArray(hexStr) {
  const clean = hexStr.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbArrayToHex(rgbArr) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return "#" + toHex(rgbArr[0]) + toHex(rgbArr[1]) + toHex(rgbArr[2]);
}
