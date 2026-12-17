/**
 * Sketch 1-8: Fourier Epicycle Notation
 * Fourier epicycles plotting crisp stems, bars, and circular markers at
 * inflection points like an abstract polyrhythmic musical score.
 * Version: 2026.12.17.17.07.01
 */

// --- Parameters ---
const SEED = 608; // Default: 608
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 0; // Default: 0
const SHOW_GRID = false; // Default: false

const STAVE_ROWS = 3; // Default: 6
const SAMPLE_COLS = 32; // Default: 32
const HARMONICS = 4; // Default: 4
const AUDIO_FILE = "music.mp3"; // Default: "music.mp3"
const FFT_SIZE = 2048; // Default: 2048
const AUDIO_GAIN = 2.4; // Default: 2.4
const AUDIO_SMOOTHING = 0.78; // Default: 0.78
const ONSET_BOOST = 2.8; // Default: 2.8
const SHOW_BAND_LABELS = true; // Default: true

// Tuned musical frequency bands per stave row (Hz)
// 0: Sub/Kick | 1: Bass | 2: Low-Mid/Snare | 3: Vocals/Lead | 4: Presence/Strings | 5: Hi-Hats/Air
const ROW_BANDS = [
  { label: "SUB/KICK", minHz: 20, maxHz: 90, gain: 1.0, onsetWeight: 1.4 }, // Default: 20-90 Hz
  { label: "BASS", minHz: 90, maxHz: 250, gain: 1.1, onsetWeight: 0.6 }, // Default: 90-250 Hz
  { label: "LOW-MID", minHz: 250, maxHz: 800, gain: 1.25, onsetWeight: 1.2 }, // Default: 250-800 Hz
  { label: "VOCAL", minHz: 800, maxHz: 2500, gain: 1.4, onsetWeight: 0.7 }, // Default: 800-2500 Hz
  { label: "PRESENCE", minHz: 2500, maxHz: 6000, gain: 1.65, onsetWeight: 0.9 }, // Default: 2500-6000 Hz
  { label: "AIR/HATS", minHz: 6000, maxHz: 16000, gain: 2.1, onsetWeight: 1.6 } // Default: 6000-16000 Hz
];

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Manuscript Ink | 1: Midnight Score | 2: Bauhaus Brass | 3: Sage & Slate | 4: Rose & Charcoal | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F7F3E9", "#1E1E24", "#C84B31", "#346751", "#2D4263"],
  ["#111317", "#EAECEF", "#E09F3E", "#5C80BC", "#9E2A2B"],
  ["#F2EFEA", "#222222", "#D95D39", "#F0A202", "#202C59"],
  ["#EFF2EF", "#232B2B", "#4F6D7A", "#84A98C", "#D17A22"],
  ["#FAF3F0", "#2A2426", "#B56576", "#6D597A", "#E56B6F"],
  ["#F0F0F0", "#181818", "#4E4E4E", "#808080", "#B2B2B2"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let rowConfigs = [];
let audioEl = null;
let audioCtx = null;
let analyser = null;
let freqData = null;
let prevRowEnergy = Array(STAVE_ROWS).fill(0);
let isAudioPlaying = false;
let audioError = false;

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  noiseSeed(SEED);
  initConfigs();
}

function initConfigs() {
  rowConfigs = [];
  for (let r = 0; r < STAVE_ROWS; r++) {
    const coeffs = [];
    for (let h = 1; h <= HARMONICS; h++) {
      coeffs.push({
        freq: h * random(0.8, 1.5),
        amp: random(8, 26) / h,
        phase: random(TWO_PI)
      });
    }
    rowConfigs.push({ coeffs, colIdx: 2 + (r % 3) });
  }
}

function initAudio() {
  if (audioCtx) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
    audioEl = new Audio(AUDIO_FILE);
    audioEl.loop = true;
    audioEl.crossOrigin = "anonymous";
    audioEl.addEventListener("error", () => {
      audioError = true;
      isAudioPlaying = false;
    });

    const source = audioCtx.createMediaElementSource(audioEl);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = FFT_SIZE;
    analyser.smoothingTimeConstant = AUDIO_SMOOTHING;
    source.connect(analyser);
    analyser.connect(audioCtx.destination);
    freqData = new Uint8Array(analyser.frequencyBinCount);
  } catch (err) {
    audioError = true;
  }
}

function toggleAudio() {
  initAudio();
  if (!audioCtx || !audioEl || audioError) return;
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  if (isAudioPlaying) {
    audioEl.pause();
    isAudioPlaying = false;
  } else {
    audioEl.play().then(() => {
      isAudioPlaying = true;
    }).catch(() => {
      audioError = true;
    });
  }
}

function evalFourier(coeffs, xNorm, t, ampScale) {
  let y = 0;
  let dy = 0;
  for (let c of coeffs) {
    const arg = xNorm * TWO_PI * c.freq + c.phase + t;
    const scaledAmp = c.amp * ampScale;
    y += sin(arg) * scaledAmp;
    dy += cos(arg) * scaledAmp * c.freq;
  }
  return { y, dy };
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const rowH = innerH / STAVE_ROWS;
  const t = (frameCount / ANIMATION_SPEED) * 0.45;

  if (analyser && freqData && isAudioPlaying) {
    analyser.getByteFrequencyData(freqData);
  }

  push();
  translate(PADDING, PADDING);

  for (let r = 0; r < STAVE_ROWS; r++) {
    const cy = (r + 0.5) * rowH;
    const cfg = rowConfigs[r];

    const sr = audioCtx ? audioCtx.sampleRate : 44100;
    const binHz = sr / FFT_SIZE;

    // Sample tuned Hz band + spectral-flux onset for this stave row
    const band = ROW_BANDS[r % ROW_BANDS.length];
    let startBin = 0;
    let endBin = 0;
    let bandEnergy = 0;
    let onset = 0;

    if (freqData && isAudioPlaying) {
      startBin = constrain(floor(band.minHz / binHz), 0, freqData.length - 1);
      endBin = constrain(ceil(band.maxHz / binHz), startBin + 1, freqData.length);
      let sum = 0;
      for (let b = startBin; b < endBin; b++) {
        sum += freqData[b];
      }
      const rawEnergy = (sum / ((endBin - startBin) * 255)) * band.gain;
      onset = max(0, rawEnergy - prevRowEnergy[r]) * band.onsetWeight * ONSET_BOOST;
      prevRowEnergy[r] = rawEnergy;
      bandEnergy = constrain(rawEnergy + onset, 0, 1.8);
    } else {
      prevRowEnergy[r] = 0;
    }

    const rowAmpScale = 1.0 + bandEnergy * AUDIO_GAIN;

    if (SHOW_BAND_LABELS) {
      noStroke();
      const lblCol = color(fg);
      lblCol.setAlpha(135);
      fill(lblCol);
      textSize(8);
      textAlign(LEFT, BOTTOM);
      text(band.label, 0, cy - 6);
    }

    if (SHOW_GRID) {
      stroke(fg);
      strokeWeight(0.25);
      line(0, cy - rowH * 0.35, innerW, cy - rowH * 0.35);
      line(0, cy + rowH * 0.35, innerW, cy + rowH * 0.35);
    }

    // Double stave baseline
    stroke(fg);
    strokeWeight(0.6 + bandEnergy * 1.2);
    line(0, cy - 2, innerW, cy - 2);
    line(0, cy + 2, innerW, cy + 2);

    for (let c = 0; c < SAMPLE_COLS; c++) {
      const xNorm = c / (SAMPLE_COLS - 1);
      const px = xNorm * innerW;

      let colBoost = 0;
      if (freqData && isAudioPlaying) {
        const binIdx = floor(map(c, 0, SAMPLE_COLS - 1, startBin, endBin - 1));
        colBoost = (freqData[binIdx] / 255) * 0.65 * band.gain;
      }

      const val = evalFourier(cfg.coeffs, xNorm, t, rowAmpScale + colBoost);
      const py = cy + val.y;

      // Stem
      stroke(fg);
      strokeWeight(1.1);
      line(px, cy, px, py);

      // Note-head or bar at inflection/extremum
      if (abs(val.dy) < 12) {
        fill(pal[cfg.colIdx]);
        noStroke();
        circle(px, py, 9 + bandEnergy * 8);
      } else {
        stroke(pal[cfg.colIdx]);
        strokeWeight(2.0 + bandEnergy * 1.5);
        const halfBar = 6 + colBoost * 6;
        line(px - halfBar, py, px + halfBar, py);
      }
    }
  }
  pop();

  // Subtle audio status indicator in bottom margin
  noStroke();
  const statusCol = color(fg);
  statusCol.setAlpha(150);
  fill(statusCol);
  textSize(10);
  textAlign(LEFT, BOTTOM);
  let statusText = "CLICK OR SPACE: PLAY " + AUDIO_FILE;
  if (audioError) statusText = "AUDIO FILE NOT FOUND: " + AUDIO_FILE;
  else if (isAudioPlaying) statusText = "PLAYING " + AUDIO_FILE + " (SPACE TO PAUSE)";
  text(statusText, PADDING, height - 12);

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-8-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
    if (!isAudioPlaying) toggleAudio();
  }
}

function keyPressed() {
  if (key === " ") {
    toggleAudio();
    return false;
  }
}

function windowResized() {
  resizeCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
}
