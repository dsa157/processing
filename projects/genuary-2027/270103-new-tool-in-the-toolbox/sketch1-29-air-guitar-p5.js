/**
 * Glowing Air Guitar (Full-Body Pose Detection + Chord Synth)
 * Genuary 2027 Day 9: "Make an instrument" — p5.js + MediaPipe Pose Landmarker
 * Detects full/upper body pose to project a luminous electric guitar across your torso.
 * Sweeping your strumming hand across the 6 glowing strings plucks chords with 
 * Web Audio synthesis, vibrating string physics, and spark bursts.
 * Version: 2026.12.28.08.45.25
 */

// === Parameters (with original suggested defaults) ===
const SEED = 27010329;                  // default: 27010329
const MAX_WIDTH = 800;                  // default: 800
const MAX_HEIGHT = 800;                 // default: 800
const PADDING = 40;                     // default: 40
const INVERT_BG = false;                // default: false
const MAX_FRAMES = 900;                 // default: 900
const SAVE_FRAMES = false;              // default: false
const ANIMATION_SPEED = 30;             // default: 30
const RECORD_VIDEO = false;             // default: false
const SHOW_GRID = false;                // default: false
const AUTO_START_CAM = true;            // default: true
const VIDEO_OPACITY = 195;              // default: 195 (0..255)
const MIN_POSE_CONF = 0.55;             // default: 0.55 MediaPipe Pose detection/tracking confidence
const POSE_DETECT_INTERVAL_MS = 40;     // default: 40 ms throttle between pose inferences (~25 Hz)
const POSE_DELEGATE = 'CPU';            // default: 'CPU' (avoids WebGL video texture stalls on macOS/mobile)
const POSE_SMOOTH = 0.45;               // default: 0.45 EMA smoothing on pose landmarks
const LEFT_HANDED = false;              // default: false (false = right hand strums, left hand frets)
const GUITAR_SCALE = 1.05;              // default: 1.05 guitar scale relative to shoulder width
const STRUM_MIN_SPEED = 5.5;            // default: 5.5 px/pose-update min vertical strum speed
const DOWNSTROKE_ONLY = false;          // default: false (false = both downstrokes & upstrokes play)
const WAVE_MIN_DX = 8;                  // default: 8 px horizontal movement to count a wave swing
const WAVE_REVERSALS = 3;               // default: 3 left/right flips while hand is raised = reset riff
const WAVE_WINDOW_MS = 1200;            // default: 1200 ms time window for wave reversals
const STRUM_COOLDOWN_MS = 110;          // default: 110 ms min time between re-plucks of same string
const RIFF_MODE = true;                 // default: true (plays "Smoke on the Water" riff step-by-step on each strum)
const RIFF_STRUM_GAP_MS = 180;          // default: 180 ms gap or direction reversal advances to next riff chord
const STRING_VIB_DECAY = 0.9;           // default: 0.9 per-frame vibration decay
const SPARK_COUNT_PER_PLUCK = 1000;       // default: 10 sparks spawned per plucked string
const MASTER_VOLUME = 0.36;             // default: 0.36 Web Audio master output gain (0..1)
const DELAY_TIME = 0.08;                // default: 0.08 s slapback echo time (was 0.14; 0 = off)
const DELAY_GAIN = 0.10;                // default: 0.10 slapback echo wet level (was 0.18; 0 = dry)
const STRUM_STAGGER_MS = 10;            // default: 10 ms between strings per strum (was 16)
let OVERDRIVE_AMOUNT = 28;              // default: 28 crunchy classic-rock overdrive (0..100, controlled by Distortion knob)
let ACTIVE_VOICE_KEY = 'heavy_metal';  // default: 'classic_rock'
const AUTO_SOUND_ON = true;             // default: true attempt to enable sound on load
const SANDBOX_MODE = true;             // default: false (auto-guards localStorage for sandboxed sites like OpenProcessing)
const MOBILE_VIEW_FALLBACK = false;     // default: false (force 480x800 when localStorage is blocked/standalone)
const SHOW_BODY_AURA = false;            // default: true draw subtle glowing torso/arm guides
const SHOW_CHORD_HUD = false;            // default: true display active chord badge near headstock

// 7 Hex Color Palettes (5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W)
const PALETTES = [
  ['#0d1018', '#eef8ff', '#48cae4', '#f77f00', '#23354d'], // 0: Electric Cyan & Amp Amber
  ['#130d18', '#fff0f6', '#ff4d8d', '#72efdd', '#331d40'], // 1: Synthwave Stage
  ['#0e1714', '#e9fff4', '#52e5a8', '#ffd166', '#1f3d33'], // 2: Neon Acoustic
  ['#18110e', '#fff4e0', '#f4a261', '#e76f51', '#3d281e'], // 3: Sunburst Glow
  ['#0f1420', '#edf2f4', '#8ecae6', '#ffb703', '#233142'], // 4: Stadium Blue
  ['#141414', '#f2f2f2', '#bdbdbd', '#787878', '#333333'], // 5: Grayscale
  ['#000000', '#ffffff', '#ffffff', '#000000', '#ffffff'], // 6: Pure Black & White
];
let PALETTE_INDEX = 0;                  // default: 0

// "Smoke on the Water" (Deep Purple) iconic G-minor fourths / power-chord voicings
// Fret positions: 0 (G), 3 (Bb), 5 (C), 6 (Db)
const SMOKE_CHORDS = {
  G: { name: 'G5', fret: 0, freqs: [98.00, 146.83, 196.00, 261.63, 293.66, 392.00] },
  Bb: { name: 'Bb5', fret: 3, freqs: [116.54, 174.61, 233.08, 311.13, 349.23, 466.16] },
  C: { name: 'C5', fret: 5, freqs: [130.81, 196.00, 261.63, 349.23, 392.00, 523.25] },
  Db: { name: 'Db5', fret: 6, freqs: [138.59, 207.65, 277.18, 369.99, 415.30, 554.37] },
};
// Iconic 12-chord riff sequence: 0-3-5, 0-3-6-5, 0-3-5-3-0
const SMOKE_RIFF = [
  SMOKE_CHORDS.G, SMOKE_CHORDS.Bb, SMOKE_CHORDS.C,
  SMOKE_CHORDS.G, SMOKE_CHORDS.Bb, SMOKE_CHORDS.Db, SMOKE_CHORDS.C,
  SMOKE_CHORDS.G, SMOKE_CHORDS.Bb, SMOKE_CHORDS.C, SMOKE_CHORDS.Bb, SMOKE_CHORDS.G,
];

// Fallback fret-hand chord bank when RIFF_MODE = false
const CHORD_BANK = [
  SMOKE_CHORDS.G, SMOKE_CHORDS.Bb, SMOKE_CHORDS.C, SMOKE_CHORDS.Db,
  { name: 'Am', fret: 2, freqs: [82.41, 110.00, 164.81, 220.00, 261.63, 329.63] },
  { name: 'E5', fret: 1, freqs: [82.41, 123.47, 164.81, 246.94, 329.63, 493.88] },
];

const MEDIAPIPE_WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const POSE_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

let videoEl = null;
let mediaStream = null;
let poseLandmarker = null;
let isLive = false;
let isLoading = false;
let lastVideoTime = -1;
let lastPoseMs = 0;
let cachedPose = null;
let smoothPose = null;
let videoCrop = { x0: 0, y0: 0, w: 1, h: 1 };
let camBtn = null;
let soundBtn = null;

// Guitar state
let activeChordIdx = 0;
let riffStep = 0;
let lastStrumEventMs = -1000;
let lastStrumDir = 0;
let resetFlashMs = -2000;
let wavePrevX = null;
let wavePrevDir = 0;
let waveFlips = [];

function resetRiff() {
  riffStep = 0;
  lastStrumEventMs = -1000;
  lastStrumDir = 0;
  waveFlips = [];
  resetFlashMs = performance.now();
}
window.__ccResetRiff = resetRiff;
let stringStates = Array.from({ length: 6 }, () => ({ amp: 0, phase: 0, lastPluckMs: -1000, flash: 0 }));
let prevStrumLocal = null;
let prevStrumScreenY = null;
let sparks = [];
let lastMillis = 0;

// Selectable Guitar Voices (mapped to FluidR3_GM Soundfont banks + Karplus tuning)
const SOUNDFONT_BASE = 'https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/FluidR3_GM';
const LOCAL_SAMPLE_BASE = 'samples'; // drop G5.mp3, Bb5.mp3, C5.mp3, Db5.mp3 here for Option 2
let AUDIO_ENGINE = SANDBOX_MODE ? 'karplus' : 'karplus'; // default: 'karplus' | 'soundfont' | 'samples' (forced 'karplus' in SANDBOX_MODE)

const GUITAR_VOICES = {
  classic_rock: { label: 'Classic Rock', sf: 'overdriven_guitar', cutoff: 2600, q: 1.2, driveMult: 0.75, dur: 1.75 },
  heavy_metal: { label: 'Heavy Metal', sf: 'distortion_guitar', cutoff: 3800, q: 2.2, driveMult: 1.35, dur: 1.95 },
  clean_strat: { label: 'Clean Strat', sf: 'electric_guitar_clean', cutoff: 4200, q: 0.9, driveMult: 0.12, dur: 1.65 },
  acoustic: { label: 'Acoustic', sf: 'acoustic_guitar_steel', cutoff: 2100, q: 0.7, driveMult: 0.04, dur: 1.55 },
  fuzz_synth: { label: 'Fuzz Synth', sf: 'electric_guitar_muted', cutoff: 2400, q: 3.2, driveMult: 1.85, dur: 1.85 },
};

const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
function freqToNoteName(freq) {
  const midi = Math.round(69 + 12 * Math.log2(freq / 440));
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const oct = Math.floor(midi / 12) - 1;
  return `${name}${oct}`;
}

// Web Audio Electric Guitar Synthesizer + Sample Caches
let audioCtx = null;
let masterGain = null;
let toneFilter = null;
let driveNode = null;
let audioUnlocked = false;
let soundMuted = false;
let loadStatusEl = null;
const sfCache = {};          // sfBank -> { noteName: AudioBuffer }
const sfLoading = {};        // sfBank -> Promise
const localChordCache = {};  // chordName -> AudioBuffer
let localSamplesChecked = false;
let localSamplesLoadedCount = 0;

function setLoadStatus(msg) {
  if (loadStatusEl) loadStatusEl.textContent = msg;
}

function isMobileViewEnabled() {
  if (SANDBOX_MODE) return MOBILE_VIEW_FALLBACK;
  try {
    return window.localStorage && window.localStorage.getItem('cc_mobile_view') === 'true';
  } catch {
    return MOBILE_VIEW_FALLBACK;
  }
}

function computeSize() {
  if (isMobileViewEnabled()) {
    return { w: 480, h: 800 };
  }
  const vw = (window.visualViewport && window.visualViewport.width) || window.innerWidth;
  const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
  const pad = (vw < 600 || vh < 600) ? Math.min(PADDING, 8) : PADDING;
  return {
    w: Math.min(MAX_WIDTH, Math.max(200, vw - pad * 2)),
    h: Math.min(MAX_HEIGHT, Math.max(200, vh - pad * 2)),
  };
}

function makeDriveCurve(amount) {
  const n = 256;
  const curve = new Float32Array(n);
  const k = Math.max(0, amount);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = k === 0 ? x : ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

function applyVoiceAndDrive() {
  const voice = GUITAR_VOICES[ACTIVE_VOICE_KEY] || GUITAR_VOICES.classic_rock;
  if (driveNode) driveNode.curve = makeDriveCurve(OVERDRIVE_AMOUNT * voice.driveMult);
  if (toneFilter) {
    toneFilter.frequency.value = voice.cutoff;
    toneFilter.Q.value = voice.q;
  }
}

function initAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    audioCtx = new Ctx();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = soundMuted ? 0 : MASTER_VOLUME;

    driveNode = audioCtx.createWaveShaper();
    driveNode.oversample = '2x';

    toneFilter = audioCtx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    applyVoiceAndDrive();

    // Subtle slapback delay for stage ambience
    const delay = audioCtx.createDelay(0.5);
    delay.delayTime.value = DELAY_TIME;
    const delayGain = audioCtx.createGain();
    delayGain.gain.value = DELAY_GAIN;

    driveNode.connect(toneFilter);
    toneFilter.connect(masterGain);
    toneFilter.connect(delay);
    delay.connect(delayGain);
    delayGain.connect(masterGain);

    masterGain.connect(audioCtx.destination);
    // Expose MediaStreamDestination so index-air-guitar-p5.html can record audio into WebM
    const recDest = audioCtx.createMediaStreamDestination();
    masterGain.connect(recDest);
    window.__ccAudioDest = recDest;
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => { });
  }
  audioUnlocked = true;
  if (soundBtn) soundBtn.textContent = soundMuted ? 'Sound: OFF' : 'Sound: ON';
  return true;
}

function collectNeededNotes() {
  const noteSet = new Set();
  for (const ch of SMOKE_RIFF) for (const f of ch.freqs) noteSet.add(freqToNoteName(f));
  for (const ch of CHORD_BANK) for (const f of ch.freqs) noteSet.add(freqToNoteName(f));
  return Array.from(noteSet);
}

async function loadSoundfontBank(sfName) {
  if (!audioCtx) return;
  if (sfCache[sfName] && Object.keys(sfCache[sfName]).length > 0) {
    setLoadStatus(`SF Ready (${sfName.replace(/_/g, ' ')})`);
    return;
  }
  if (sfLoading[sfName]) return sfLoading[sfName];

  const notes = collectNeededNotes();
  sfCache[sfName] = {};
  let loaded = 0;
  let failed = 0;
  setLoadStatus(`Loading ${sfName.replace(/_/g, ' ')} (0/${notes.length})...`);

  sfLoading[sfName] = Promise.all(
    notes.map(async (note) => {
      try {
        const res = await fetch(`${SOUNDFONT_BASE}/${sfName}-mp3/${note}.mp3`);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const arr = await res.arrayBuffer();
        sfCache[sfName][note] = await audioCtx.decodeAudioData(arr);
        loaded++;
      } catch {
        failed++;
      }
      if (AUDIO_ENGINE === 'soundfont' && (GUITAR_VOICES[ACTIVE_VOICE_KEY]?.sf === sfName)) {
        setLoadStatus(`Loading ${sfName.replace(/_/g, ' ')} (${loaded + failed}/${notes.length})...`);
      }
    })
  ).then(() => {
    delete sfLoading[sfName];
    if (AUDIO_ENGINE === 'soundfont' && (GUITAR_VOICES[ACTIVE_VOICE_KEY]?.sf === sfName)) {
      setLoadStatus(loaded > 0 ? `SF Ready (${loaded}/${notes.length})` : 'SF Offline → Karplus');
    }
  });
  return sfLoading[sfName];
}

async function loadLocalChordSamples() {
  if (!audioCtx || localSamplesChecked) {
    if (AUDIO_ENGINE === 'samples') {
      setLoadStatus(localSamplesLoadedCount > 0 ? `Samples Ready (${localSamplesLoadedCount})` : 'No local samples → Karplus');
    }
    return;
  }
  localSamplesChecked = true;
  const chordNames = Object.keys(SMOKE_CHORDS).map((k) => SMOKE_CHORDS[k].name);
  setLoadStatus(`Loading local samples (0/${chordNames.length})...`);
  let done = 0;
  await Promise.all(
    chordNames.map(async (name) => {
      try {
        const res = await fetch(`${LOCAL_SAMPLE_BASE}/${name}.mp3`);
        if (!res.ok) throw new Error('missing');
        const arr = await res.arrayBuffer();
        localChordCache[name] = await audioCtx.decodeAudioData(arr);
        localSamplesLoadedCount++;
      } catch { }
      done++;
      if (AUDIO_ENGINE === 'samples') setLoadStatus(`Loading local samples (${done}/${chordNames.length})...`);
    })
  );
  if (AUDIO_ENGINE === 'samples') {
    setLoadStatus(localSamplesLoadedCount > 0 ? `Samples Ready (${localSamplesLoadedCount})` : 'No local samples → Karplus');
  }
}

function playKarplusString(freq, velocityNorm) {
  const voice = GUITAR_VOICES[ACTIVE_VOICE_KEY] || GUITAR_VOICES.classic_rock;
  const now = audioCtx.currentTime;
  const dur = voice.dur;
  const vel = constrain(velocityNorm, 0.28, 1.0);
  const sampleRate = audioCtx.sampleRate;
  const totalSamples = Math.floor(sampleRate * dur);
  const period = Math.max(2, Math.round(sampleRate / freq));

  const buf = audioCtx.createBuffer(1, totalSamples, sampleRate);
  const out = buf.getChannelData(0);
  const ring = new Float32Array(period);

  const brightness = ACTIVE_VOICE_KEY === 'acoustic' ? 0.55 : (ACTIVE_VOICE_KEY === 'clean_strat' ? 0.72 : 0.92);
  let prevNoise = 0;
  for (let i = 0; i < period; i++) {
    const white = Math.random() * 2 - 1;
    prevNoise = prevNoise * (1 - brightness) + white * brightness;
    ring[i] = prevNoise * vel;
  }

  const damp = ACTIVE_VOICE_KEY === 'acoustic' ? 0.992 : (ACTIVE_VOICE_KEY === 'heavy_metal' ? 0.9965 : 0.995);
  let idx = 0;
  for (let n = 0; n < totalSamples; n++) {
    const curr = ring[idx];
    const nextIdx = (idx + 1) % period;
    const filtered = 0.5 * (curr + ring[nextIdx]) * damp;
    out[n] = curr;
    ring[idx] = filtered;
    idx = nextIdx;
  }

  const src = audioCtx.createBufferSource();
  src.buffer = buf;

  const env = audioCtx.createGain();
  env.gain.setValueAtTime(0.001, now);
  env.gain.linearRampToValueAtTime(0.95 * vel, now + 0.004);
  env.gain.setValueAtTime(0.95 * vel, now + dur * 0.65);
  env.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(env);
  env.connect(driveNode);
  src.start(now);
}

function pluckStringAudio(freq, velocityNorm) {
  if (soundMuted || !audioUnlocked || !audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => { });
  if (audioCtx.state !== 'running') return;

  // Option 1: Real CDN Soundfont sample
  if (AUDIO_ENGINE === 'soundfont') {
    const voice = GUITAR_VOICES[ACTIVE_VOICE_KEY] || GUITAR_VOICES.classic_rock;
    const bank = sfCache[voice.sf];
    const note = freqToNoteName(freq);
    const buf = bank && bank[note];
    if (buf) {
      const now = audioCtx.currentTime;
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(constrain(velocityNorm, 0.3, 1.0) * 0.95, now);
      src.connect(g);
      g.connect(driveNode);
      src.start(now);
      return;
    }
  }
  // Option 3 (or automatic fallback while loading / offline): Karplus-Strong physical model
  playKarplusString(freq, velocityNorm);
}

function triggerChordSample(chordName, velocityNorm) {
  if (soundMuted || !audioUnlocked || !audioCtx || AUDIO_ENGINE !== 'samples') return false;
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => { });
  const buf = localChordCache[chordName];
  if (!buf) return false;
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const g = audioCtx.createGain();
  g.gain.value = constrain(velocityNorm, 0.35, 1.0) * 1.1;
  src.connect(g);
  g.connect(driveNode);
  src.start(audioCtx.currentTime);
  return true;
}

async function enableCamera() {
  if (isLive || isLoading) return isLive;
  isLoading = true;
  if (camBtn) camBtn.textContent = 'Loading...';
  try {
    if (!videoEl) {
      videoEl = document.createElement('video');
      videoEl.playsInline = true;
      videoEl.muted = true;
      videoEl.autoplay = true;
      videoEl.width = 640;
      videoEl.height = 480;
      // Keep video attached in DOM so browsers never throttle/freeze decoding
      videoEl.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0.001;pointer-events:none;';
      document.body.appendChild(videoEl);
    }
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      throw new Error('getUserMedia blocked or unavailable in this sandbox');
    }
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      audio: false,
    });
    videoEl.srcObject = mediaStream;
    await videoEl.play();
    isLive = true;

    try {
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14');
      const fileset = await vision.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
      poseLandmarker = await vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: POSE_MODEL_URL, delegate: POSE_DELEGATE },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: MIN_POSE_CONF,
        minPosePresenceConfidence: MIN_POSE_CONF,
        minTrackingConfidence: MIN_POSE_CONF,
      });
    } catch (mpErr) {
      console.warn('MediaPipe Pose fallback (video active, synthetic pose):', mpErr);
    }
  } catch (err) {
    console.warn('Camera unavailable, staying in synthetic mode:', err);
    isLive = false;
    const isBlocked = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError' || /sandbox|blocked/i.test(err.message || ''));
    setLoadStatus(isBlocked ? 'Cam blocked by sandbox → synthetic' : 'Cam unavailable → synthetic');
  } finally {
    isLoading = false;
    if (camBtn) camBtn.textContent = isLive ? 'Disable Live Cam' : 'Retry Live Cam';
  }
  return isLive;
}

function disableCamera() {
  if (mediaStream) {
    mediaStream.getTracks().forEach((tr) => tr.stop());
    mediaStream = null;
  }
  if (videoEl) videoEl.srcObject = null;
  isLive = false;
  if (camBtn) camBtn.textContent = 'Enable Live Cam';
}

function createHeaderButtons() {
  const header = document.getElementById('ccHeader');
  const style = 'padding:4px 10px;font:12px/1.2 monospace;background:rgba(24,24,24,0.88);color:#f0ebe1;border:1px solid rgba(255,255,255,0.28);cursor:pointer;white-space:nowrap;';

  soundBtn = document.createElement('button');
  soundBtn.textContent = AUTO_SOUND_ON ? 'Sound: ON' : 'Sound: OFF';
  soundBtn.style.cssText = style;
  soundBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (!audioUnlocked) {
      soundMuted = false;
      initAudio();
    } else {
      soundMuted = !soundMuted;
      if (masterGain) masterGain.gain.value = soundMuted ? 0 : MASTER_VOLUME;
      soundBtn.textContent = soundMuted ? 'Sound: OFF' : 'Sound: ON';
    }
  });

  // Audio Source dropdown (1: Soundfont default, 2: Local Samples, 3: Karplus Synth)
  const srcSelect = document.createElement('select');
  srcSelect.title = 'Audio Engine';
  srcSelect.style.cssText = 'padding:4px 6px;font:12px/1.2 monospace;background:#1e1e1e;color:#f0ebe1;border:1px solid rgba(255,255,255,0.28);cursor:pointer;';
  [
    ['soundfont', 'Soundfont (Real)'],
    ['samples', 'Local Samples'],
    ['karplus', 'Karplus Synth'],
  ].forEach(([val, lbl]) => {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = lbl;
    if (val === AUDIO_ENGINE) opt.selected = true;
    srcSelect.appendChild(opt);
  });
  srcSelect.addEventListener('change', (ev) => {
    ev.stopPropagation();
    AUDIO_ENGINE = srcSelect.value;
    if (AUDIO_ENGINE === 'soundfont') loadSoundfontBank(GUITAR_VOICES[ACTIVE_VOICE_KEY].sf);
    else if (AUDIO_ENGINE === 'samples') loadLocalChordSamples();
    else setLoadStatus('Karplus Ready');
  });

  // Sound loading indicator pill
  loadStatusEl = document.createElement('span');
  loadStatusEl.style.cssText = 'padding:4px 8px;font:11px/1.2 monospace;background:rgba(18,22,28,0.85);color:#9be7c4;border:1px solid rgba(255,255,255,0.18);white-space:nowrap;';
  loadStatusEl.textContent = AUDIO_ENGINE === 'karplus' ? 'Karplus Ready' : 'Sounds: Ready';

  // Guitar Voice dropdown
  const voiceSelect = document.createElement('select');
  voiceSelect.title = 'Guitar Voice';
  voiceSelect.style.cssText = 'padding:4px 6px;font:12px/1.2 monospace;background:#1e1e1e;color:#f0ebe1;border:1px solid rgba(255,255,255,0.28);cursor:pointer;';
  for (const [key, cfg] of Object.entries(GUITAR_VOICES)) {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = cfg.label;
    if (key === ACTIVE_VOICE_KEY) opt.selected = true;
    voiceSelect.appendChild(opt);
  }
  voiceSelect.addEventListener('change', (ev) => {
    ev.stopPropagation();
    ACTIVE_VOICE_KEY = voiceSelect.value;
    applyVoiceAndDrive();
    if (AUDIO_ENGINE === 'soundfont') loadSoundfontBank(GUITAR_VOICES[ACTIVE_VOICE_KEY].sf);
  });

  // Distortion knob (range slider + live readout)
  const distWrap = document.createElement('label');
  distWrap.style.cssText = 'display:inline-flex;align-items:center;gap:5px;padding:3px 8px;font:12px/1.2 monospace;background:rgba(24,24,24,0.88);color:#f0ebe1;border:1px solid rgba(255,255,255,0.28);white-space:nowrap;';
  const distText = document.createElement('span');
  distText.textContent = `Dist ${OVERDRIVE_AMOUNT}`;
  const distSlider = document.createElement('input');
  distSlider.type = 'range';
  distSlider.min = '0';
  distSlider.max = '100';
  distSlider.step = '1';
  distSlider.value = String(OVERDRIVE_AMOUNT);
  distSlider.style.cssText = 'width:76px;accent-color:#f77f00;cursor:pointer;';
  distSlider.addEventListener('input', (ev) => {
    ev.stopPropagation();
    OVERDRIVE_AMOUNT = Number(distSlider.value);
    distText.textContent = `Dist ${OVERDRIVE_AMOUNT}`;
    applyVoiceAndDrive();
  });
  distWrap.appendChild(distText);
  distWrap.appendChild(distSlider);

  camBtn = document.createElement('button');
  camBtn.textContent = AUTO_START_CAM ? 'Starting Cam...' : 'Enable Live Cam';
  camBtn.style.cssText = style;
  camBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (!isLive) enableCamera();
    else disableCamera();
  });

  let target = header;
  if (!target) {
    target = document.createElement('div');
    target.style.cssText = 'position:fixed;top:10px;left:10px;right:10px;z-index:999;display:flex;flex-wrap:wrap;gap:6px;align-items:center;pointer-events:auto;';
    target.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    document.body.appendChild(target);
  }
  if (SANDBOX_MODE) {
    AUDIO_ENGINE = 'karplus';
    target.appendChild(soundBtn);
    target.appendChild(voiceSelect);
    target.appendChild(distWrap);
    target.appendChild(loadStatusEl);
    target.appendChild(camBtn);
    setLoadStatus('Karplus Ready');
  } else {
    target.appendChild(soundBtn);
    target.appendChild(srcSelect);
    target.appendChild(voiceSelect);
    target.appendChild(distWrap);
    target.appendChild(loadStatusEl);
    target.appendChild(camBtn);
  }

  // Auto-enable sound on load and preload default Soundfont bank (unless SANDBOX_MODE forces Karplus)
  if (AUTO_SOUND_ON) {
    initAudio();
    if (!SANDBOX_MODE && AUDIO_ENGINE === 'soundfont') loadSoundfontBank(GUITAR_VOICES[ACTIVE_VOICE_KEY].sf);
  }
  const unlock = () => {
    if (!soundMuted) initAudio();
  };
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
}

// Synthetic rockstar pose fallback when camera is off/loading
function generateSyntheticPose(t) {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.95 }));
  const sway = 0.03 * Math.sin(t * 1.4);
  // MediaPipe Pose indices: 0 nose, 11 L shoulder, 12 R shoulder, 13/14 elbows, 15/16 wrists, 23/24 hips
  lm[0] = { x: 0.5 + sway, y: 0.24, z: 0 };
  lm[11] = { x: 0.37 + sway, y: 0.40, z: 0 };
  lm[12] = { x: 0.63 + sway, y: 0.40, z: 0 };
  lm[23] = { x: 0.41 + sway, y: 0.72, z: 0 };
  lm[24] = { x: 0.59 + sway, y: 0.72, z: 0 };

  // Fret hand slides along neck (viewer's LEFT -> raw x ~0.62..0.82 because video is mirrored)
  const fretSlide = 0.5 + 0.5 * Math.sin(t * 0.55);
  lm[13] = { x: 0.72 + sway, y: 0.54, z: 0 };
  lm[15] = { x: lerp(0.64, 0.82, fretSlide) + sway, y: lerp(0.50, 0.42, fretSlide), z: 0 };
  lm[17] = { x: lm[15].x + 0.02, y: lm[15].y + 0.01, z: 0 };
  lm[19] = { x: lm[15].x + 0.03, y: lm[15].y - 0.01, z: 0 };

  // Strum hand sweeps rhythmically across the 6 strings near torso center
  const strumOsc = Math.sin(t * 3.8);
  lm[14] = { x: 0.33 + sway, y: 0.55, z: 0 };
  lm[16] = { x: 0.46 + sway, y: 0.56 + strumOsc * 0.11, z: 0 };
  lm[18] = { x: lm[16].x - 0.02, y: lm[16].y + 0.01, z: 0 };
  lm[20] = { x: lm[16].x - 0.03, y: lm[16].y - 0.01, z: 0 };
  return lm;
}

function lmToCanvas(lm) {
  const cx = (lm.x - videoCrop.x0) / videoCrop.w;
  const cy = (lm.y - videoCrop.y0) / videoCrop.h;
  return { x: (1 - cx) * width, y: cy * height };
}

function smoothPoseLandmarks(raw) {
  if (!raw) return null;
  if (!smoothPose || smoothPose.length !== raw.length) {
    smoothPose = raw.map((p) => ({ x: p.x, y: p.y, z: p.z || 0 }));
    return smoothPose;
  }
  for (let i = 0; i < raw.length; i++) {
    smoothPose[i].x = lerp(smoothPose[i].x, raw[i].x, POSE_SMOOTH);
    smoothPose[i].y = lerp(smoothPose[i].y, raw[i].y, POSE_SMOOTH);
    smoothPose[i].z = lerp(smoothPose[i].z, raw[i].z || 0, POSE_SMOOTH);
  }
  return smoothPose;
}

function spawnSparks(wx, wy, colHex) {
  for (let i = 0; i < SPARK_COUNT_PER_PLUCK; i++) {
    const a = random(TWO_PI);
    const spd = random(45, 190);
    sparks.push({
      x: wx, y: wy,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 25,
      age: 0,
      life: random(0.25, 0.6),
      sz: random(2.5, 5.5),
      col: colHex,
    });
  }
  if (sparks.length > 260) sparks.splice(0, sparks.length - 260);
}

function drawGlowPath(pts, col, weight, alpha, closePath = false) {
  noFill();
  stroke(red(col), green(col), blue(col), alpha * 0.28);
  strokeWeight(weight * 3.4);
  beginShape();
  for (const p of pts) vertex(p[0], p[1]);
  endShape(closePath ? CLOSE : undefined);

  stroke(red(col), green(col), blue(col), alpha);
  strokeWeight(weight);
  beginShape();
  for (const p of pts) vertex(p[0], p[1]);
  endShape(closePath ? CLOSE : undefined);
}

// Iconic Fender Stratocaster offset double-cutaway silhouette (+X = neck, -Y = upper horn)
function getGuitarBodyContour(s) {
  return [
    [-86 * s, -4 * s], [-84 * s, -28 * s], [-72 * s, -48 * s], [-48 * s, -58 * s],
    [-22 * s, -54 * s], [0 * s, -40 * s], [18 * s, -42 * s], [40 * s, -56 * s],
    [66 * s, -52 * s], [78 * s, -42 * s], [74 * s, -30 * s], [56 * s, -28 * s],
    [46 * s, -18 * s], [46 * s, 16 * s], [56 * s, 26 * s], [68 * s, 32 * s],
    [64 * s, 44 * s], [48 * s, 50 * s], [26 * s, 42 * s], [6 * s, 38 * s],
    [-16 * s, 56 * s], [-46 * s, 62 * s], [-70 * s, 50 * s], [-84 * s, 26 * s],
  ];
}

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  const s = computeSize();
  const cnv = createCanvas(s.w, s.h);
  cnv.style('display', 'block');
  cnv.style('margin', 'auto');
  cnv.style('position', 'absolute');
  cnv.style('inset', '0');

  frameRate(ANIMATION_SPEED);
  createHeaderButtons();
  if (AUTO_START_CAM) enableCamera();
  lastMillis = millis();

  window.addEventListener('orientationchange', () => setTimeout(windowResized, 120));
  window.addEventListener('mobileviewchange', windowResized);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', windowResized);
  // Expose audio initializer for recording button
  window.__ccInitAirGuitarAudio = initAudio;
}

function windowResized() {
  const s = computeSize();
  resizeCanvas(s.w, s.h);
}

function mousePressed(ev) {
  if (ev && ev.target && ev.target.tagName !== 'CANVAS') return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  initAudio();
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}

function draw() {
  const nowMs = millis();
  const dt = constrain((nowMs - lastMillis) * 0.001, 0.001, 0.05);
  lastMillis = nowMs;
  const t = nowMs * 0.001;

  const pal = PALETTES[PALETTE_INDEX];
  const bgHex = INVERT_BG ? pal[1] : pal[0];
  const lineCol = color(INVERT_BG ? pal[0] : pal[1]);
  const glowCol = color(pal[2]);
  const accentCol = color(pal[3]);

  document.body.style.background = bgHex;
  background(bgHex);

  const videoReady = isLive && videoEl && videoEl.readyState >= 2;
  if (videoReady) {
    const vW = videoEl.videoWidth || 640;
    const vH = videoEl.videoHeight || 480;
    const vAspect = vW / vH;
    const cAspect = width / Math.max(1, height);
    let sx = 0, sy = 0, sw = vW, sh = vH;
    if (vAspect > cAspect) {
      sw = vH * cAspect;
      sx = (vW - sw) * 0.5;
    } else {
      sh = vW / cAspect;
      sy = (vH - sh) * 0.5;
    }
    videoCrop.x0 = sx / vW;
    videoCrop.y0 = sy / vH;
    videoCrop.w = sw / vW;
    videoCrop.h = sh / vH;

    // Draw live video first so camera playback never stalls behind inference
    push();
    translate(width, 0);
    scale(-1, 1);
    tint(255, VIDEO_OPACITY);
    drawingContext.drawImage(videoEl, sx, sy, sw, sh, 0, 0, width, height);
    noTint();
    pop();

    let poseUpdated = false;
    const perfNow = performance.now();
    if (videoEl.currentTime !== lastVideoTime && perfNow - lastPoseMs >= POSE_DETECT_INTERVAL_MS) {
      lastVideoTime = videoEl.currentTime;
      lastPoseMs = perfNow;
      poseUpdated = true;
      if (poseLandmarker) {
        try {
          const res = poseLandmarker.detectForVideo(videoEl, perfNow);
          cachedPose = (res.landmarks && res.landmarks[0]) ? res.landmarks[0] : null;
        } catch {
          cachedPose = null;
        }
      }
    }
    window.__ccPoseUpdated = poseUpdated;
  } else {
    videoCrop.x0 = 0; videoCrop.y0 = 0; videoCrop.w = 1; videoCrop.h = 1;
  }

  if (SHOW_GRID) {
    stroke(120, 45);
    strokeWeight(1);
    for (let x = 0; x <= width; x += width / 8) line(x, 0, x, height);
    for (let y = 0; y <= height; y += height / 8) line(0, y, width, y);
  }

  const usingLive = isLive && poseLandmarker && cachedPose;
  const rawPose = usingLive ? cachedPose : (!isLive ? generateSyntheticPose(t) : null);
  const pose = smoothPoseLandmarks(rawPose);
  if (!pose) {
    prevStrumLocal = null;
    return;
  }

  const lShoulder = lmToCanvas(pose[11]);
  const rShoulder = lmToCanvas(pose[12]);
  const lElbow = lmToCanvas(pose[13]);
  const rElbow = lmToCanvas(pose[14]);
  const lWrist = lmToCanvas(pose[15]);
  const rWrist = lmToCanvas(pose[16]);
  const lPinky = lmToCanvas(pose[17] || pose[15]);
  const rPinky = lmToCanvas(pose[18] || pose[16]);
  const lIndex = lmToCanvas(pose[19] || pose[15]);
  const rIndex = lmToCanvas(pose[20] || pose[16]);
  const lHip = lmToCanvas(pose[23]);
  const rHip = lmToCanvas(pose[24]);

  // Fingertip targets extrapolated slightly past index/pinky knuckles so the neck sits right in your fingertips
  const fingertipFrom = (wrist, idx, pnk) => {
    const midX = (idx.x + pnk.x) * 0.5;
    const midY = (idx.y + pnk.y) * 0.5;
    return {
      x: wrist.x + (midX - wrist.x) * 1.35,
      y: wrist.y + (midY - wrist.y) * 1.35,
    };
  };
  const lHand = fingertipFrom(lWrist, lIndex, lPinky);
  const rHand = fingertipFrom(rWrist, rIndex, rPinky);

  const shoulderMid = { x: (lShoulder.x + rShoulder.x) * 0.5, y: (lShoulder.y + rShoulder.y) * 0.5 };
  const hipMid = { x: (lHip.x + rHip.x) * 0.5, y: (lHip.y + rHip.y) * 0.5 };
  const shoulderSpan = Math.max(70, Math.hypot(rShoulder.x - lShoulder.x, rShoulder.y - lShoulder.y));

  // Right hand raised above shoulder and waved left-right resets the riff to step 1
  if (usingLive) {
    if (rWrist.y < rShoulder.y) {
      if (wavePrevX !== null && window.__ccPoseUpdated) {
        const dx = rWrist.x - wavePrevX;
        if (Math.abs(dx) >= WAVE_MIN_DX) {
          const dir = Math.sign(dx);
          if (wavePrevDir !== 0 && dir !== wavePrevDir) {
            waveFlips.push(nowMs);
            waveFlips = waveFlips.filter((ts) => nowMs - ts <= WAVE_WINDOW_MS);
            if (waveFlips.length >= WAVE_REVERSALS && nowMs - resetFlashMs > 1200) {
              resetRiff();
            }
          }
          wavePrevDir = dir;
        }
      }
      if (window.__ccPoseUpdated) wavePrevX = rWrist.x;
    } else {
      wavePrevX = null;
      wavePrevDir = 0;
      waveFlips = [];
    }
  }

  // Right-handed player on mirrored selfie video:
  // physical left hand (viewer LEFT) holds & frets the neck; physical right hand (viewer RIGHT) strums.
  const strumHand = LEFT_HANDED ? lHand : rHand;
  const fretHand = LEFT_HANDED ? rHand : lHand;

  // Guitar body sits across lower chest, shifted slightly toward strum side
  const neckPointsLeft = !LEFT_HANDED;
  const strumSideShift = (neckPointsLeft ? 0.14 : -0.14) * shoulderSpan;
  const bodyCenter = {
    x: lerp(shoulderMid.x, hipMid.x, 0.52) + strumSideShift,
    y: lerp(shoulderMid.y, hipMid.y, 0.52),
  };
  const gScale = (shoulderSpan / 155) * GUITAR_SCALE;

  // Aim neck centerline straight through the fretting fingertips (generous angle so it never drifts off your fingers)
  const rawAngle = Math.atan2(fretHand.y - bodyCenter.y, fretHand.x - bodyCenter.x);
  let guitarAngle;
  if (neckPointsLeft) {
    const wrapped = rawAngle < 0 ? rawAngle + TWO_PI : rawAngle;
    guitarAngle = constrain(wrapped, PI - 1.15, PI + 1.35);
  } else {
    guitarAngle = constrain(rawAngle, -1.35, 1.15);
  }

  const cosA = Math.cos(guitarAngle);
  const sinA = Math.sin(guitarAngle);
  const ySign = neckPointsLeft ? -1 : 1;
  const worldToLocal = (pt) => {
    const dx = pt.x - bodyCenter.x;
    const dy = pt.y - bodyCenter.y;
    return { x: dx * cosA + dy * sinA, y: (-dx * sinA + dy * cosA) * ySign };
  };
  const localToWorld = (lx, ly) => {
    const sy = ly * ySign;
    return {
      x: bodyCenter.x + lx * cosA - sy * sinA,
      y: bodyCenter.y + lx * sinA + sy * cosA,
    };
  };

  // Guitar local dimensions — extend neck dynamically if fret hand reaches further out so it always grips the fretboard
  const bridgeX = -46 * gScale;
  const neckStartX = 52 * gScale;
  const fretLocal = worldToLocal(fretHand);
  const nutX = Math.max(188 * gScale, Math.min(280 * gScale, fretLocal.x + 36 * gScale));
  const headstockEndX = nutX + 40 * gScale;
  const stringHalfSpread = 16 * gScale;
  const stringYs = Array.from({ length: 6 }, (_, i) => lerp(-stringHalfSpread, stringHalfSpread, i / 5));

  // Active chord: Smoke on the Water riff sequence (RIFF_MODE) or fret-hand position
  const neckFrac = constrain((fretLocal.x - neckStartX) / Math.max(1, nutX - neckStartX), 0, 1);
  if (!RIFF_MODE) {
    activeChordIdx = constrain(Math.floor((1 - neckFrac) * CHORD_BANK.length), 0, CHORD_BANK.length - 1);
  }
  let activeChord = RIFF_MODE ? SMOKE_RIFF[riffStep] : CHORD_BANK[activeChordIdx];

  // Whole-band strum detection updated ONLY on fresh pose inference frames (prevents dropped strokes)
  const strumLocal = worldToLocal(strumHand);
  if (usingLive && window.__ccPoseUpdated) {
    if (prevStrumLocal) {
      const inStrumZone = strumLocal.x > bridgeX - 36 * gScale && strumLocal.x < neckStartX + 56 * gScale;
      const vx = strumLocal.x - prevStrumLocal.x;
      const vy = strumLocal.y - prevStrumLocal.y;
      const absVy = Math.abs(vy);
      const crossedCenter = (prevStrumLocal.y <= 0 && strumLocal.y >= 0) || (prevStrumLocal.y >= 0 && strumLocal.y <= 0);
      const isDownstroke = prevStrumScreenY === null || strumHand.y > prevStrumScreenY;
      const dirOk = !DOWNSTROKE_ONLY || isDownstroke;
      const isStrum = dirOk && absVy >= STRUM_MIN_SPEED && absVy > Math.abs(vx) * 0.55;
      if (inStrumZone && crossedCenter && isStrum && nowMs - lastStrumEventMs > RIFF_STRUM_GAP_MS) {
        const dir = Math.sign(vy) || 1;
        if (RIFF_MODE && lastStrumEventMs > 0) {
          riffStep = (riffStep + 1) % SMOKE_RIFF.length;
          activeChord = SMOKE_RIFF[riffStep];
        }
        lastStrumEventMs = nowMs;
        lastStrumDir = dir;
        const velNorm = constrain(absVy / 22, 0.38, 1.0);
        const playedLocalChord = triggerChordSample(activeChord.name, velNorm);
        // Stagger 6 string plucks (16 ms apart) across the chord like a real guitar pick sweep
        for (let step = 0; step < 6; step++) {
          const i = dir > 0 ? step : 5 - step;
          const st = stringStates[i];
          st.lastPluckMs = nowMs;
          st.amp = Math.min(14 * gScale, 6 * gScale + absVy * 0.42);
          st.flash = 1.0;
          if (!playedLocalChord) {
            const freq = activeChord.freqs[i];
            setTimeout(() => pluckStringAudio(freq, velNorm), step * STRUM_STAGGER_MS);
          }
          const hitW = localToWorld(strumLocal.x, stringYs[i]);
          spawnSparks(hitW.x, hitW.y, i % 2 === 0 ? pal[2] : pal[3]);
        }
      }
    }
    prevStrumLocal = strumLocal;
    prevStrumScreenY = strumHand.y;
  } else if (!usingLive) {
    prevStrumLocal = strumLocal;
    prevStrumScreenY = strumHand.y;
  }

  // === Render Glowing Air Guitar & Effects ===
  const useAdd = !INVERT_BG && PALETTE_INDEX !== 6;
  blendMode(useAdd ? ADD : BLEND);

  // Subtle glowing torso & arm aura lines
  if (SHOW_BODY_AURA) {
    stroke(red(glowCol), green(glowCol), blue(glowCol), 55);
    strokeWeight(2);
    line(lShoulder.x, lShoulder.y, rShoulder.x, rShoulder.y);
    line(lShoulder.x, lShoulder.y, lElbow.x, lElbow.y);
    line(lElbow.x, lElbow.y, lWrist.x, lWrist.y);
    line(rShoulder.x, rShoulder.y, rElbow.x, rElbow.y);
    line(rElbow.x, rElbow.y, rWrist.x, rWrist.y);
  }

  push();
  translate(bodyCenter.x, bodyCenter.y);
  rotate(guitarAngle);
  if (neckPointsLeft) scale(1, -1);

  // 1. Glowing guitar body double-cutaway contour
  const contour = getGuitarBodyContour(gScale);
  drawGlowPath(contour, glowCol, 2.2, 225, true);

  // Stratocaster tremolo bridge, 3 single-coil pickups (angled bridge), 5-way switch & 3 knobs
  noFill();
  stroke(red(lineCol), green(lineCol), blue(lineCol), 145);
  strokeWeight(1.2);
  rectMode(CENTER);
  rect(bridgeX, 0, 14 * gScale, 42 * gScale, 3); // Tremolo bridge
  push();
  translate(-18 * gScale, 0);
  rotate(-0.2);
  rect(0, 0, 8 * gScale, 44 * gScale, 3);       // Angled Strat bridge pickup
  pop();
  rect(6 * gScale, 0, 8 * gScale, 44 * gScale, 3);   // Middle pickup
  rect(30 * gScale, 0, 8 * gScale, 44 * gScale, 3);  // Neck pickup
  // 5-way selector switch & 3 Vol/Tone knobs
  line(-34 * gScale, 28 * gScale, -20 * gScale, 32 * gScale);
  circle(-50 * gScale, 26 * gScale, 8 * gScale);
  circle(-40 * gScale, 38 * gScale, 8 * gScale);
  circle(-26 * gScale, 44 * gScale, 8 * gScale);

  // 2. Glowing fretboard & chord fret zones
  const neckW = 19 * gScale;
  drawGlowPath([
    [neckStartX, -neckW], [nutX, -neckW * 0.78],
    [nutX, neckW * 0.78], [neckStartX, neckW],
  ], glowCol, 1.8, 210, true);

  // Highlight active chord zone on fretboard (mapped to fret 0..6 in RIFF_MODE)
  const zoneCount = 7;
  const zoneW = (nutX - neckStartX) / zoneCount;
  const activeFret = RIFF_MODE ? activeChord.fret : activeChordIdx;
  const activeZoneIdx = constrain(zoneCount - 1 - activeFret, 0, zoneCount - 1);
  const zx0 = neckStartX + activeZoneIdx * zoneW;
  noStroke();
  fill(red(accentCol), green(accentCol), blue(accentCol), 80);
  rectMode(CORNER);
  rect(zx0, -neckW * 0.85, zoneW, neckW * 1.7);

  // Fret bars
  stroke(red(lineCol), green(lineCol), blue(lineCol), 160);
  strokeWeight(1.1);
  for (let f = 1; f < zoneCount; f++) {
    const fx = neckStartX + f * zoneW;
    const hw = lerp(neckW, neckW * 0.78, f / zoneCount);
    line(fx, -hw, fx, hw);
  }

  // 3. Headstock & 6 tuning pegs
  drawGlowPath([
    [nutX, -neckW * 0.78], [headstockEndX, -neckW * 1.35],
    [headstockEndX + 10 * gScale, -neckW * 0.3], [headstockEndX, neckW * 0.95],
    [nutX, neckW * 0.78],
  ], accentCol, 1.8, 215, true);

  // 4. 6 Vibrating Glowing Strings
  for (let i = 0; i < 6; i++) {
    const st = stringStates[i];
    st.amp *= STRING_VIB_DECAY;
    st.flash *= 0.88;
    st.phase += (18 + i * 3.5) * dt * 2.4;

    const y0 = stringYs[i];
    const yNut = y0 * 0.72;
    const strCol = lerpColor(lineCol, accentCol, st.flash);
    const strAlpha = 145 + st.flash * 110;

    // Outer glow pass
    noFill();
    stroke(red(strCol), green(strCol), blue(strCol), strAlpha * 0.32);
    strokeWeight((2.6 - i * 0.2) * (1 + st.flash * 0.8));
    beginShape();
    const steps = 20;
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      const sx = lerp(bridgeX, nutX, u);
      const env = Math.sin(u * PI);
      const vib = Math.sin(u * PI * 3 + st.phase) * st.amp * env;
      vertex(sx, lerp(y0, yNut, u) + vib);
    }
    endShape();

    // Crisp inner core string
    stroke(red(strCol), green(strCol), blue(strCol), strAlpha);
    strokeWeight(1.15 - i * 0.08 + st.flash * 0.7);
    beginShape();
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      const sx = lerp(bridgeX, nutX, u);
      const env = Math.sin(u * PI);
      const vib = Math.sin(u * PI * 3 + st.phase) * st.amp * env;
      vertex(sx, lerp(y0, yNut, u) + vib);
    }
    endShape();
  }

  pop();

  // Glowing plectrum/pick halo on strumming hand & fret glow on fretting hand
  noStroke();
  fill(red(accentCol), green(accentCol), blue(accentCol), 65);
  circle(strumHand.x, strumHand.y, 28 * gScale);
  fill(red(lineCol), green(lineCol), blue(lineCol), 230);
  circle(strumHand.x, strumHand.y, 9 * gScale);

  fill(red(glowCol), green(glowCol), blue(glowCol), 55);
  circle(fretHand.x, fretHand.y, 22 * gScale);

  // Electric sparks from plucked strings
  for (let i = sparks.length - 1; i >= 0; i--) {
    const sp = sparks[i];
    sp.age += dt;
    if (sp.age >= sp.life) { sparks.splice(i, 1); continue; }
    const u = sp.age / sp.life;
    sp.vx *= 0.94;
    sp.vy = sp.vy * 0.94 + 140 * dt;
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    const sc = color(sp.col);
    const a = (1 - u) * 240;
    fill(red(sc), green(sc), blue(sc), a * 0.35);
    circle(sp.x, sp.y, sp.sz * 2.4);
    fill(255, 255, 255, a);
    circle(sp.x, sp.y, sp.sz * (1 - u * 0.5));
  }

  blendMode(BLEND);

  // Chord HUD badge near headstock
  if (SHOW_CHORD_HUD) {
    const headWorld = localToWorld(headstockEndX + 18 * gScale, -22 * gScale);
    const hx = constrain(headWorld.x, 54, width - 54);
    const hy = constrain(headWorld.y, 58, height - 64);
    noStroke();
    fill(14, 16, 22, 190);
    rectMode(CENTER);
    rect(hx, hy, RIFF_MODE ? 92 : 56, 30, 6);
    fill(red(accentCol), green(accentCol), blue(accentCol), 245);
    textAlign(CENTER, CENTER);
    textSize(14);
    textStyle(BOLD);
    const isFlashing = performance.now() - resetFlashMs < 700;
    const label = isFlashing ? 'RESET 1/12' : (RIFF_MODE ? `${activeChord.name} (${riffStep + 1}/12)` : activeChord.name);
    text(label, hx, hy + 1);
    textStyle(NORMAL);
  }

  // Centered fading on-screen reset indicator
  const resetElapsed = performance.now() - resetFlashMs;
  if (resetElapsed >= 0 && resetElapsed < 1100) {
    const fade = 1 - resetElapsed / 1100;
    noStroke();
    fill(14, 16, 22, 200 * fade);
    rectMode(CENTER);
    rect(width * 0.5, height * 0.16, 190, 40, 8);
    fill(red(accentCol), green(accentCol), blue(accentCol), 255 * fade);
    textAlign(CENTER, CENTER);
    textSize(16);
    textStyle(BOLD);
    text('RIFF RESET  1/12', width * 0.5, height * 0.16 + 1);
    textStyle(NORMAL);
  }

  if (SAVE_FRAMES) {
    saveCanvas(`frame-${nf(frameCount, 4)}`, 'png');
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}
