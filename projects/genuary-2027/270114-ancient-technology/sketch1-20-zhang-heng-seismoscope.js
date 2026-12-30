/**
 * Sketch 1-20: Chinese Seismoscope (Zhang Heng) Pendulum Trigger
 * Interactive radial seismic wave interference triggering a 2D inverted
 * pendulum array. Eight taut radial tension spokes represent the bronze
 * dragon directions (N..NW). Multiple concurrent P-waves (fast compression)
 * and S-waves (slower shear) superimpose with mezzotint grain halos, pluck
 * the spokes, deflect the 2D pendulum (leaving a faint inner ink trace),
 * drive a live bottom seismogram strip, and release individual bronze balls
 * into their outer toad receptacles with landing ripples.
 *
 * Version: 2026.12.30.13.32.00
 */

// --- Global Parameters ---
let SEED = 132; // default: 132
let MAX_WIDTH = 800; // default: 800
let MAX_HEIGHT = 800; // default: 800
let PADDING = 40; // default: 40
let INVERT_BG = false; // default: false
let MAX_FRAMES = 900; // default: 900
let SAVE_FRAMES = false; // default: false
let RECORD_VIDEO = false; // default: false
let ANIMATION_SPEED = 30; // default: 30
let PALETTE_INDEX = 0; // default: 0
let SHOW_GRID = false; // default: false
let SHOW_HELP = false; // default: false (toggle with ? or H)
const TECH_SUMMARY = "Zhang Heng's 132 AD bronze seismoscope used an inverted pendulum to release a ball showing a distant quake's direction."; // brief explanation shown in help menu

let SPOKE_COUNT = 8; // default: 8
let AUTO_QUAKE = true; // default: true (toggle with A)
let QUIET_FRAMES = 88; // default: 88
let VESSEL_RADIUS_RATIO = 0.23; // default: 0.23
let SPOKE_LEN_RATIO = 0.39; // default: 0.39
let P_WAVE_SPEED = 4.2; // default: 4.2
let S_WAVE_SPEED = 2.35; // default: 2.35
let WAVE_RING_COUNT = 12; // default: 12
let WAVE_DECAY = 0.986; // default: 0.986
let MAX_QUAKES = 6; // default: 6
let GRAIN_COUNT = 1600; // default: 1600
let GRAIN_SIZE = 1.4; // default: 1.4
let GRAIN_ALPHA = 38; // default: 38
let BALL_RADIUS_RATIO = 0.017; // default: 0.017
let PENDULUM_DAMP = 0.915; // default: 0.915
let PENDULUM_SPRING = 0.105; // default: 0.105
let DROP_THRESHOLD = 0.34; // default: 0.34
let TRACE_MAX_POINTS = 72; // default: 72
let SEISMOGRAM_SAMPLES = 180; // default: 180
let MAX_BALL_TRAVEL_RATIO = 0.105; // default: 0.105
let DRAG_QUAKE_INTERVAL = 10; // default: 10 (frames between drag pulses)
let MAGNITUDE_LEVELS = [0.65, 1.0, 1.45]; // default: Light, Moderate, Strong
let MAGNITUDE_LABELS = ["I · Light", "II · Moderate", "III · Strong"]; // default: labels
let MAGNITUDE_INDEX = 1; // default: 1 (Moderate)
let DIRECTION_LABELS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]; // default: 8 cardinal directions

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure Black & White
let PALETTES = [
  // 0: Aged Bronze & Mulberry (Kuler)
  ["#EAE5D9", "#1E1C1A", "#7A6242", "#3A4B4B", "#B54A35"],
  // 1: Imperial Slate & Gold (Kuler)
  ["#E9ECEF", "#1B2028", "#A68246", "#3D5166", "#8C3B32"],
  // 2: Verdigris Urn (Kuler)
  ["#F0ECE1", "#1F2624", "#4D7A70", "#9E7843", "#2C3531"],
  // 3: Celadon Mist (Kuler)
  ["#E6E8E2", "#202421", "#6D8376", "#8E6F4E", "#414842"],
  // 4: Inkstone & Vermilion (Kuler)
  ["#E4DFD4", "#181716", "#A63829", "#525558", "#7D6A4E"],
  // 5: Grayscale
  ["#E9E9E9", "#1A1A1A", "#555555", "#888888", "#333333"],
  // 6: Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

// --- Runtime State ---
let grainLayer = null;
let quakes = [];
let autoTimer = 30;
let pendX = 0;
let pendY = 0;
let pendVx = 0;
let pendVy = 0;
let pendTrace = [];
let seismogram = [];
let ballStates = [];
let spokeVib = [];
let spokeEnergy = [];
let lastSpokeHit = -1;
let shakeX = 0;
let shakeY = 0;
let mediaRecorder = null;
let recordedChunks = [];
let mobileListenerBound = false;

function getTargetDimensions() {
  let isMobile = false;
  try {
    isMobile = localStorage.getItem("cc_mobile_view") === "true" || window.__CC_MOBILE_VIEW === true;
  } catch (err) {
    isMobile = window.__CC_MOBILE_VIEW === true;
  }
  if (isMobile) {
    return { w: 450, h: 800 };
  }
  return {
    w: Math.min(windowWidth, MAX_WIDTH),
    h: Math.min(windowHeight, MAX_HEIGHT)
  };
}

function getPaletteColors() {
  let pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  return {
    bg: INVERT_BG ? pal[1] : pal[0],
    ink: INVERT_BG ? pal[0] : pal[1],
    bronze: pal[2],
    patina: pal[3],
    accent: pal[4]
  };
}

function hexToRgbArray(hexStr) {
  let clean = hexStr.replace("#", "");
  return [
    parseInt(clean.substring(0, 2), 16),
    parseInt(clean.substring(2, 4), 16),
    parseInt(clean.substring(4, 6), 16)
  ];
}

function initStateArrays() {
  ballStates = [];
  spokeVib = [];
  spokeEnergy = [];
  for (let i = 0; i < SPOKE_COUNT; i++) {
    ballStates.push({
      dropped: false,
      progress: 0,
      vel: 0,
      ripple: 0,
      hits: 0,
      resetFlash: 0
    });
    spokeVib.push(0);
    spokeEnergy.push(0);
  }
  pendTrace = [];
  seismogram = [];
  for (let j = 0; j < SEISMOGRAM_SAMPLES; j++) {
    seismogram.push(0);
  }
}

function resetInstrument() {
  quakes = [];
  pendX = 0;
  pendY = 0;
  pendVx = 0;
  pendVy = 0;
  lastSpokeHit = -1;
  autoTimer = 28;
  initStateArrays();
}

function rebuildGrainLayer() {
  grainLayer = createGraphics(width, height);
  grainLayer.clear();
  grainLayer.noStroke();
  let pal = getPaletteColors();
  let rgb = hexToRgbArray(pal.ink);
  grainLayer.fill(rgb[0], rgb[1], rgb[2], GRAIN_ALPHA);
  for (let i = 0; i < GRAIN_COUNT; i++) {
    let gx = random(width);
    let gy = random(height);
    let gs = random(GRAIN_SIZE * 0.5, GRAIN_SIZE * 1.4);
    grainLayer.rect(gx, gy, gs, gs);
  }
}

function spawnQuake(qx, qy, magScale) {
  let cx = width * 0.5;
  let cy = height * 0.5 - 12;
  let dx = cx - qx;
  let dy = cy - qy;
  let ang = atan2(dy, dx);
  let mag = (magScale !== undefined ? magScale : MAGNITUDE_LEVELS[MAGNITUDE_INDEX]);

  quakes.push({
    x: qx,
    y: qy,
    pRadius: 0,
    sRadius: 0,
    amp: mag,
    age: 0,
    pHitCenter: false,
    sHitCenter: false,
    dirAngle: ang
  });

  if (quakes.length > MAX_QUAKES) {
    quakes.shift();
  }
}

function spawnRandomQuake() {
  let spokeIdx = floor(random(SPOKE_COUNT));
  let angle = (TWO_PI / SPOKE_COUNT) * spokeIdx - HALF_PI + random(-0.24, 0.24);
  let distFromCore = min(width, height) * random(0.27, 0.44);
  let qx = width * 0.5 + cos(angle) * distFromCore;
  let qy = (height * 0.5 - 12) + sin(angle) * distFromCore;
  spawnQuake(qx, qy, MAGNITUDE_LEVELS[MAGNITUDE_INDEX] * random(0.85, 1.15));
}

function initRecorder() {
  if (!RECORD_VIDEO) return;
  try {
    let canvasEl = document.querySelector("canvas");
    if (!canvasEl || typeof canvasEl.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      return;
    }
    let stream = canvasEl.captureStream(ANIMATION_SPEED);
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = function (ev) {
      if (ev.data && ev.data.size > 0) {
        recordedChunks.push(ev.data);
      }
    };
    mediaRecorder.start();
  } catch (err) {
    mediaRecorder = null;
  }
}

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  let dims = getTargetDimensions();
  createCanvas(dims.w, dims.h);
  frameRate(ANIMATION_SPEED);

  initStateArrays();
  rebuildGrainLayer();
  initRecorder();

  // Launch an opening quake quickly so canvas feels alive right away
  spawnRandomQuake();

  if (!mobileListenerBound) {
    mobileListenerBound = true;
    window.addEventListener("mobileviewchange", function () {
      let nextDims = getTargetDimensions();
      resizeCanvas(nextDims.w, nextDims.h);
      rebuildGrainLayer();
      redraw();
    });
  }
}

function windowResized() {
  let dims = getTargetDimensions();
  resizeCanvas(dims.w, dims.h);
  rebuildGrainLayer();
  redraw();
}

function isPointerOnCanvas(ev) {
  let inside = mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  if (!ev || !ev.target) return inside;
  return ev.target.tagName === "CANVAS" && inside;
}

function mousePressed(event) {
  if (!isPointerOnCanvas(event)) return;
  spawnQuake(mouseX, mouseY, MAGNITUDE_LEVELS[MAGNITUDE_INDEX]);
  autoTimer = QUIET_FRAMES;
}

function mouseDragged(event) {
  if (!isPointerOnCanvas(event)) return;
  if (frameCount % DRAG_QUAKE_INTERVAL === 0) {
    spawnQuake(mouseX, mouseY, MAGNITUDE_LEVELS[MAGNITUDE_INDEX] * 0.55);
    autoTimer = QUIET_FRAMES;
  }
}

function updateSimulation() {
  let cx = width * 0.5;
  let cy = height * 0.5 - 12;
  let minDim = min(width, height);
  let spokeR = minDim * SPOKE_LEN_RATIO;

  if (AUTO_QUAKE) {
    autoTimer--;
    if (autoTimer <= 0) {
      spawnRandomQuake();
      autoTimer = QUIET_FRAMES + floor(random(-18, 28));
    }
  }

  // Decay spoke vibrations and camera micro-shake
  for (let s = 0; s < SPOKE_COUNT; s++) {
    spokeVib[s] *= 0.88;
    spokeEnergy[s] *= 0.96;
    if (ballStates[s].resetFlash > 0) {
      ballStates[s].resetFlash = max(0, ballStates[s].resetFlash - 0.04);
    }
  }

  let totalWaveEnergy = 0;

  for (let i = quakes.length - 1; i >= 0; i--) {
    let q = quakes[i];
    q.age++;
    q.pRadius += P_WAVE_SPEED;
    q.sRadius += S_WAVE_SPEED;
    q.amp *= WAVE_DECAY;
    totalWaveEnergy += q.amp;

    let dCore = dist(q.x, q.y, cx, cy);
    let pushX = (cx - q.x) / max(1, dCore);
    let pushY = (cy - q.y) / max(1, dCore);

    // P-wave reaches vessel center (sharp longitudinal kick)
    if (!q.pHitCenter && q.pRadius >= dCore) {
      q.pHitCenter = true;
      let kick = 0.24 * q.amp;
      pendVx += pushX * kick;
      pendVy += pushY * kick;
    }

    // S-wave reaches vessel center (stronger transverse shear jolt)
    if (!q.sHitCenter && q.sRadius >= dCore) {
      q.sHitCenter = true;
      let shear = 0.31 * q.amp;
      pendVx += (-pushY * 0.72 + pushX * 0.68) * shear;
      pendVy += (pushX * 0.72 + pushY * 0.68) * shear;
    }

    // Pluck each spoke mid-point when wave fronts sweep across it
    for (let s = 0; s < SPOKE_COUNT; s++) {
      let ang = (TWO_PI / SPOKE_COUNT) * s - HALF_PI;
      let sx = cx + cos(ang) * (spokeR * 0.65);
      let sy = cy + sin(ang) * (spokeR * 0.65);
      let ds = dist(q.x, q.y, sx, sy);
      if (abs(q.pRadius - ds) < P_WAVE_SPEED * 0.9) {
        spokeVib[s] += q.amp * 0.55;
        spokeEnergy[s] = min(1.0, spokeEnergy[s] + q.amp * 0.5);
      }
      if (abs(q.sRadius - ds) < S_WAVE_SPEED * 1.1) {
        spokeVib[s] += q.amp * 0.95;
        spokeEnergy[s] = min(1.0, spokeEnergy[s] + q.amp * 0.7);
      }
    }

    if (q.amp < 0.025 || q.sRadius > max(width, height) * 1.5) {
      quakes.splice(i, 1);
    }
  }

  // Subtle ambient earth-hum micro-motion
  let hum = sin(frameCount * 0.05) * 0.0025;
  pendVx += hum * cos(frameCount * 0.021);
  pendVy += hum * sin(frameCount * 0.017);

  // 2D damped inverted pendulum physics
  let ax = -PENDULUM_SPRING * pendX;
  let ay = -PENDULUM_SPRING * pendY;
  pendVx = (pendVx + ax) * PENDULUM_DAMP;
  pendVy = (pendVy + ay) * PENDULUM_DAMP;
  pendX = constrain(pendX + pendVx, -1.25, 1.25);
  pendY = constrain(pendY + pendVy, -1.25, 1.25);

  let pendMag = sqrt(pendX * pendX + pendY * pendY);

  // Record inner pendulum trace
  pendTrace.push({ x: pendX, y: pendY });
  if (pendTrace.length > TRACE_MAX_POINTS) {
    pendTrace.shift();
  }

  // Record live seismogram waveform sample
  let seismoVal = pendX * 0.65 + pendY * 0.65 + sin(frameCount * 0.9) * totalWaveEnergy * 0.14;
  seismogram.push(constrain(seismoVal, -1.2, 1.2));
  if (seismogram.length > SEISMOGRAM_SAMPLES) {
    seismogram.shift();
  }

  // Micro-shake proportional to pendulum velocity
  let velMag = sqrt(pendVx * pendVx + pendVy * pendVy);
  let shakeAmt = min(4.5, velMag * 12.0);
  shakeX = random(-shakeAmt, shakeAmt);
  shakeY = random(-shakeAmt, shakeAmt);

  // Release bronze ball along the direction the pendulum tips past threshold
  if (pendMag > DROP_THRESHOLD) {
    let tipAng = atan2(pendY, pendX);
    let normAng = (tipAng + HALF_PI + TWO_PI) % TWO_PI;
    let spokeIdx = floor((normAng + TWO_PI / (SPOKE_COUNT * 2)) / (TWO_PI / SPOKE_COUNT)) % SPOKE_COUNT;
    let bs = ballStates[spokeIdx];
    if (!bs.dropped) {
      bs.dropped = true;
      bs.vel = 0.03 + pendMag * 0.035;
      bs.hits++;
      lastSpokeHit = spokeIdx;
    }
  }

  // Animate dropped balls falling & bouncing into toad receptacles
  for (let s = 0; s < SPOKE_COUNT; s++) {
    let bs = ballStates[s];
    if (bs.dropped && bs.progress < 1.0) {
      bs.vel += 0.014;
      bs.progress += bs.vel;
      if (bs.progress >= 1.0) {
        bs.progress = 1.0;
        bs.ripple = 1.0;
      }
    }
    if (bs.ripple > 0.01) {
      bs.ripple *= 0.93;
    } else {
      bs.ripple = 0;
    }
  }
}

function drawSeismicWaves(pal) {
  let pRgb = hexToRgbArray(pal.patina);
  let sRgb = hexToRgbArray(pal.bronze);
  let aRgb = hexToRgbArray(pal.accent);

  noFill();
  for (let qIdx = 0; qIdx < quakes.length; qIdx++) {
    let q = quakes[qIdx];
    if (q.amp < 0.02) continue;

    // P-wave rings (crisp fast compression)
    for (let i = 0; i < WAVE_RING_COUNT; i++) {
      let r = q.pRadius - i * 16;
      if (r > 0 && r < max(width, height) * 1.45) {
        let fade = (1.0 - i / WAVE_RING_COUNT) * min(1.0, q.amp);
        stroke(pRgb[0], pRgb[1], pRgb[2], fade * 155);
        strokeWeight(i % 2 === 0 ? 1.5 : 0.7);
        ellipse(q.x, q.y, r * 2, r * 2);
      }
    }

    // S-wave rings (denser shuddering shear halos)
    for (let i = 0; i < WAVE_RING_COUNT - 2; i++) {
      let r = q.sRadius - i * 12;
      if (r > 0 && r < max(width, height) * 1.35) {
        let fade = (1.0 - i / (WAVE_RING_COUNT - 2)) * min(1.0, q.amp);
        stroke(sRgb[0], sRgb[1], sRgb[2], fade * 190);
        strokeWeight(i % 3 === 0 ? 2.0 : 0.85);
        let jitter = sin(frameCount * 0.72 + i * 1.4 + qIdx) * q.amp * 2.2;
        ellipse(q.x, q.y, (r + jitter) * 2, (r - jitter) * 2);
      }
    }

    // Epicenter cross & expanding pulse ring
    let crossFade = min(1.0, q.amp) * 230;
    stroke(aRgb[0], aRgb[1], aRgb[2], crossFade);
    strokeWeight(1.4);
    line(q.x - 8, q.y, q.x + 8, q.y);
    line(q.x, q.y - 8, q.x, q.y + 8);
    if (q.age < 18) {
      let er = map(q.age, 0, 18, 4, 28);
      strokeWeight(1.1);
      ellipse(q.x, q.y, er * 2, er * 2);
    }
  }
}

function drawVesselAndSpokes(pal) {
  let cx = width * 0.5;
  let cy = height * 0.5 - 12;
  let minDim = min(width, height);
  let vesselR = minDim * VESSEL_RADIUS_RATIO;
  let spokeR = minDim * SPOKE_LEN_RATIO;
  let ballR = minDim * BALL_RADIUS_RATIO;
  let maxDrop = minDim * MAX_BALL_TRAVEL_RATIO;
  let inkRgb = hexToRgbArray(pal.ink);
  let accRgb = hexToRgbArray(pal.accent);

  // Fine Op-Art concentric vessel calibration halos with gentle breathing
  noFill();
  let breathe = sin(frameCount * 0.04) * 1.4;
  for (let ring = 0; ring < 6; ring++) {
    let rr = vesselR * (0.56 + ring * 0.145) + (ring % 2 === 0 ? breathe : -breathe * 0.5);
    let vib = (abs(pendVx) + abs(pendVy)) * 5.0 * sin(frameCount * 0.6 + ring * 1.9);
    stroke(inkRgb[0], inkRgb[1], inkRgb[2], ring === 3 ? 210 : 72);
    strokeWeight(ring === 3 ? 1.8 : 0.75);
    ellipse(cx, cy, (rr + vib) * 2, (rr + vib) * 2);
  }

  // Eight taut radial tension spokes with plucked-string vibration
  textAlign(CENTER, CENTER);
  textFont("monospace");
  textSize(max(9, minDim * 0.016));

  for (let s = 0; s < SPOKE_COUNT; s++) {
    let ang = (TWO_PI / SPOKE_COUNT) * s - HALF_PI;
    let bs = ballStates[s];
    let isLast = s === lastSpokeHit;
    let x1 = cx + cos(ang) * (vesselR * 0.22);
    let y1 = cy + sin(ang) * (vesselR * 0.22);
    let x2 = cx + cos(ang) * spokeR;
    let y2 = cy + sin(ang) * spokeR;
    let nx = -sin(ang);
    let ny = cos(ang);

    let activeCol = bs.dropped || spokeEnergy[s] > 0.28 || isLast ? pal.accent : pal.ink;
    stroke(activeCol);
    strokeWeight(bs.dropped || isLast ? 2.0 : 1.0);

    // Draw vibrating spoke as subtle 3-point curve when energized
    let vibOffset = spokeVib[s] * 5.5 * sin(frameCount * 1.45 + s * 2.1);
    if (abs(vibOffset) > 0.2) {
      let mx = (x1 + x2) * 0.5 + nx * vibOffset;
      let my = (y1 + y2) * 0.5 + ny * vibOffset;
      noFill();
      beginShape();
      vertex(x1, y1);
      quadraticVertex(mx, my, x2, y2);
      endShape();
    } else {
      line(x1, y1, x2, y2);
    }

    // Outer bronze toad receptacle
    let rx = cx + cos(ang) * (vesselR + maxDrop * 0.8);
    let ry = cy + sin(ang) * (vesselR + maxDrop * 0.8);
    noFill();
    stroke(bs.dropped ? pal.accent : pal.bronze);
    strokeWeight(bs.dropped ? 1.5 : 1.15);
    ellipse(rx, ry, ballR * 2.45, ballR * 2.45);

    // Expanding landing ripple when bronze ball strikes toad
    if (bs.ripple > 0.01) {
      let ripR = ballR * (1.4 + (1.0 - bs.ripple) * 3.8);
      stroke(accRgb[0], accRgb[1], accRgb[2], bs.ripple * 220);
      strokeWeight(1.2);
      ellipse(rx, ry, ripR * 2, ripR * 2);
    }

    // Dragon jaw mouth node on vessel rim
    let jx = cx + cos(ang) * vesselR;
    let jy = cy + sin(ang) * vesselR;
    fill(bs.dropped ? pal.accent : pal.bronze);
    noStroke();
    ellipse(jx, jy, ballR * 1.15, ballR * 1.15);

    // Seated or dropped bronze ball
    let dropDist = bs.dropped ? bs.progress * (maxDrop * 0.8) : 0;
    let bx = cx + cos(ang) * (vesselR + dropDist);
    let by = cy + sin(ang) * (vesselR + dropDist);
    fill(bs.dropped ? pal.accent : pal.ink);
    stroke(pal.bg);
    strokeWeight(1.0);
    ellipse(bx, by, ballR * 1.75, ballR * 1.75);

    // Direction label outside spoke tip
    let lx = cx + cos(ang) * (spokeR + 18);
    let ly = cy + sin(ang) * (spokeR + 18);
    noStroke();
    fill(bs.dropped || isLast ? pal.accent : pal.ink);
    text(DIRECTION_LABELS[s], lx, ly);
  }

  // Faint inner pendulum ink trace
  if (pendTrace.length > 1) {
    noFill();
    for (let i = 1; i < pendTrace.length; i++) {
      let fade = (i / pendTrace.length) * 165;
      stroke(accRgb[0], accRgb[1], accRgb[2], fade);
      strokeWeight(map(i, 1, pendTrace.length, 0.5, 1.5));
      let t1 = pendTrace[i - 1];
      let t2 = pendTrace[i];
      line(
        cx + t1.x * vesselR * 0.48,
        cy + t1.y * vesselR * 0.48,
        cx + t2.x * vesselR * 0.48,
        cy + t2.y * vesselR * 0.48
      );
    }
  }

  // 2D inverted pendulum indicator rod inside the core
  let px = cx + pendX * vesselR * 0.48;
  let py = cy + pendY * vesselR * 0.48;

  stroke(pal.ink);
  strokeWeight(2.5);
  line(cx, cy, px, py);

  fill(pal.bg);
  stroke(pal.ink);
  strokeWeight(1.6);
  ellipse(cx, cy, ballR * 2.1, ballR * 2.1);

  fill(pal.accent);
  noStroke();
  ellipse(px, py, ballR * 1.55, ballR * 1.55);
}

function drawSeismogramStrip(pal) {
  let leftX = PADDING + 16;
  let rightX = width - PADDING - 16;
  let stripW = rightX - leftX;
  let baseY = height - PADDING - 26;
  let ampH = 16;
  let inkRgb = hexToRgbArray(pal.ink);

  // Subtle baseline rule
  stroke(inkRgb[0], inkRgb[1], inkRgb[2], 70);
  strokeWeight(0.8);
  line(leftX, baseY, rightX, baseY);

  // Live waveform
  noFill();
  stroke(pal.accent);
  strokeWeight(1.25);
  beginShape();
  for (let i = 0; i < seismogram.length; i++) {
    let sx = leftX + (i / (seismogram.length - 1)) * stripW;
    let sy = baseY - seismogram[i] * ampH;
    vertex(sx, sy);
  }
  endShape();

  // Compact minimalist status ticks inside frame corners
  noStroke();
  fill(inkRgb[0], inkRgb[1], inkRgb[2], 185);
  textFont("monospace");
  textSize(10);
  textAlign(LEFT, TOP);
  let droppedCount = 0;
  for (let s = 0; s < SPOKE_COUNT; s++) {
    if (ballStates[s].dropped) droppedCount++;
  }
  text(
    MAGNITUDE_LABELS[MAGNITUDE_INDEX] + "  ·  AUTO: " + (AUTO_QUAKE ? "ON" : "OFF") + "  ·  DROPPED: " + droppedCount + "/" + SPOKE_COUNT,
    PADDING + 12,
    PADDING + 10
  );
  textAlign(RIGHT, TOP);
  text("? HELP", width - PADDING - 12, PADDING + 10);
}

function drawHoverReticle(pal) {
  if (SHOW_HELP) return;
  if (mouseX < PADDING || mouseX > width - PADDING || mouseY < PADDING || mouseY > height - PADDING) return;
  let cx = width * 0.5;
  let cy = height * 0.5 - 12;
  let inkRgb = hexToRgbArray(pal.ink);
  let ang = (atan2(mouseY - cy, mouseX - cx) + HALF_PI + TWO_PI) % TWO_PI;
  let deg = floor(degrees(ang));
  let idx = floor((ang + TWO_PI / (SPOKE_COUNT * 2)) / (TWO_PI / SPOKE_COUNT)) % SPOKE_COUNT;

  stroke(inkRgb[0], inkRgb[1], inkRgb[2], 80);
  strokeWeight(0.8);
  noFill();
  ellipse(mouseX, mouseY, 18, 18);
  line(mouseX - 13, mouseY, mouseX + 13, mouseY);
  line(mouseX, mouseY - 13, mouseX, mouseY + 13);

  noStroke();
  fill(inkRgb[0], inkRgb[1], inkRgb[2], 160);
  textFont("monospace");
  textSize(9);
  textAlign(LEFT, CENTER);
  text(DIRECTION_LABELS[idx] + " " + deg + "°", mouseX + 14, mouseY - 10);
}

function drawOptionalGrid(pal) {
  if (!SHOW_GRID) return;
  stroke(pal.accent);
  strokeWeight(0.8);
  noFill();
  line(PADDING, 0, PADDING, height);
  line(width - PADDING, 0, width - PADDING, height);
  line(0, PADDING, width, PADDING);
  line(0, height - PADDING, width, height - PADDING);
  line(width * 0.5, 0, width * 0.5, height);
  line(0, height * 0.5, width, height * 0.5);
}

function draw() {
  let pal = getPaletteColors();
  background(pal.bg);

  updateSimulation();

  push();
  translate(shakeX, shakeY);
  drawSeismicWaves(pal);
  drawVesselAndSpokes(pal);
  pop();

  drawSeismogramStrip(pal);
  drawHoverReticle(pal);

  if (grainLayer) {
    image(grainLayer, 0, 0);
  }

  // Quiet hairline frame border inside padding
  noFill();
  stroke(pal.ink);
  strokeWeight(0.9);
  rect(PADDING, PADDING, width - PADDING * 2, height - PADDING * 2);

  drawOptionalGrid(pal);
  drawStandaloneHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-20-zhang-heng-seismoscope-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawStandaloneHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click canvas : Trigger quake at cursor",
    "Drag canvas  : Continuous tremor trail",
    "Space        : Trigger random quake",
    "C            : Cycle 7 palettes",
    "I            : Invert background",
    "M            : Magnitude (I / II / III)",
    "A            : Toggle auto-quakes",
    "R            : Reset balls & trace",
    "? or H       : Toggle help menu",
    "Esc          : Close help menu"
  ];
  push();
  resetMatrix();
  blendMode(BLEND);
  rectMode(CORNER);
  textAlign(LEFT, TOP);
  textFont("monospace");
  textStyle(NORMAL);
  if (typeof drawingContext !== "undefined" && drawingContext && typeof drawingContext.setLineDash === "function") {
    drawingContext.setLineDash([]);
  }

  const padX = 16;
  const padY = 14;
  const boxW = Math.min(390, Math.max(240, width - 36));
  const innerW = boxW - padX * 2;
  const titleH = 20;
  const descLineH = 15;
  const ctrlLineH = 19;

  // Word-wrap TECH_SUMMARY using live canvas font metrics
  textSize(10.5);
  const descWords = (typeof TECH_SUMMARY === "string" ? TECH_SUMMARY : "").split(/\s+/).filter(Boolean);
  const descLines = [];
  let curLine = "";
  for (let i = 0; i < descWords.length; i++) {
    const test = curLine ? curLine + " " + descWords[i] : descWords[i];
    if (textWidth(test) > innerW && curLine) {
      descLines.push(curLine);
      curLine = descWords[i];
    } else {
      curLine = test;
    }
  }
  if (curLine) descLines.push(curLine);

  const descBlockH = descLines.length > 0 ? descLines.length * descLineH + 10 : 0;
  const boxH = padY * 2 + titleH + 6 + descBlockH + 8 + ctrlLines.length * ctrlLineH;
  const boxX = (width - boxW) * 0.5;
  const boxY = Math.max(12, (height - boxH) * 0.5);

  noStroke();
  fill(18, 18, 16, 238);
  rect(boxX, boxY, boxW, boxH, 6);
  noFill();
  stroke(201, 162, 95, 215);
  strokeWeight(1.2);
  rect(boxX, boxY, boxW, boxH, 6);

  let yPos = boxY + padY;
  noStroke();
  fill(201, 162, 95);
  textSize(13);
  text("Canvas & Keyboard Controls", boxX + padX, yPos);
  yPos += titleH + 4;

  if (descLines.length > 0) {
    fill(204, 198, 184);
    textSize(10.5);
    for (let i = 0; i < descLines.length; i++) {
      text(descLines[i], boxX + padX, yPos);
      yPos += descLineH;
    }
    yPos += 6;
  }

  stroke(201, 162, 95, 75);
  strokeWeight(0.9);
  line(boxX + padX, yPos, boxX + boxW - padX, yPos);
  yPos += 10;

  noStroke();
  fill(236, 232, 224);
  textSize(11);
  for (let i = 0; i < ctrlLines.length; i++) {
    text(ctrlLines[i], boxX + padX, yPos);
    yPos += ctrlLineH;
  }
  pop();
}

function keyPressed() {
  const activeTag = document.activeElement && document.activeElement.tagName
    ? document.activeElement.tagName.toLowerCase()
    : "";
  if (activeTag === "input" || activeTag === "select" || activeTag === "textarea") return;

  if (key === "?" || key === "h" || key === "H") {
    SHOW_HELP = !SHOW_HELP;
  } else if (keyCode === ESCAPE && SHOW_HELP) {
    SHOW_HELP = false;
  } else if (key === " ") {
    spawnRandomQuake();
    autoTimer = QUIET_FRAMES;
    return false;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    rebuildGrainLayer();
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
    rebuildGrainLayer();
  } else if (key === "m" || key === "M") {
    MAGNITUDE_INDEX = (MAGNITUDE_INDEX + 1) % MAGNITUDE_LEVELS.length;
  } else if (key === "a" || key === "A") {
    AUTO_QUAKE = !AUTO_QUAKE;
    if (AUTO_QUAKE) autoTimer = 20;
  } else if (key === "r" || key === "R") {
    resetInstrument();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
