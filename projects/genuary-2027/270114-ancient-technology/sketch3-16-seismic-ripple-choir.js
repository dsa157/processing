/**
 * Sketch 3-16: Seismic Ripple Choir
 * Contemporary glowing abstract artwork inspired by Zhang Heng's ancient
 * seismoscope. Superimposing fast cyan P-waves and slower rippling amber
 * S-waves cross and pluck eight taut radial light strings around a floating
 * luminous pendulum core, launching incandescent orb flares and concentric
 * ripple bursts along matching cardinal rays.
 *
 * Version: 2026.12.30.13.58.16
 */

// --- Global Parameters ---
const SEED = 20270316; // default: 20270316
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
let INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const RECORD_VIDEO = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
let PALETTE_INDEX = 0; // default: 0
const SHOW_GRID = false; // default: false
let SHOW_HELP = false; // default: false
const TECH_SUMMARY = "Zhang Heng's seismoscope used an internal inverted pendulum to detect distant earthquakes and indicate their cardinal direction."; // default: brief ancient tech explanation

// Seismoscope choir parameters
const RAY_COUNT = 8; // default: 8
const RING_SAMPLES = 128; // default: 128
const AUTO_QUAKE_INTERVAL = 115; // default: 115
const P_WAVE_SPEED = 4.6; // default: 4.6
const S_WAVE_SPEED = 2.35; // default: 2.35
const S_WAVE_RIPPLE_FREQ = 11; // default: 11
const MOTE_COUNT = 78; // default: 78
const GLOW_LEVELS = [0.65, 1.0, 1.45]; // default: [0.65, 1.0, 1.45]
let GLOW_INDEX = 1; // default: 1
let IS_PAUSED = false; // default: false
let PULSE_RATE = 1.0; // default: 1.0

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, coreA, coreB, glowAccent, highlight]
const PALETTES = [
  // 0: Obsidian Cyan & Seismic Amber
  ["#04070D", "#3DF2FF", "#165A8A", "#FF9F43", "#F4FFFF"],
  // 1: Midnight Plum & Molten Gold
  ["#08040C", "#7B68FF", "#C93B8B", "#FFD166", "#FFF5D6"],
  // 2: Abyssal Teal & Coral Shock
  ["#040A0B", "#4BFFCA", "#0F7A70", "#FF6B6B", "#E6FFF7"],
  // 3: Deep Slate & Electric Vermilion
  ["#06070B", "#6BB8FF", "#2D4285", "#FF5E3A", "#FFE8E0"],
  // 4: Void Indigo & Glacier Rose
  ["#05050F", "#9EE8FF", "#3A49B8", "#FF85B3", "#FFFFFF"],
  // 5: Grayscale
  ["#090909", "#DCDCDC", "#707070", "#FFFFFF", "#F5F5F5"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let waves = [];
let rayStates = [];
let orbs = [];
let bursts = [];
let motes = [];
let coreTiltX = 0;
let coreTiltY = 0;
let coreVelX = 0;
let coreVelY = 0;
let simTick = 0;
let mediaRecorder = null;
let recordedChunks = [];

function getTargetSize() {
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

function getPal() {
  const raw = PALETTES[PALETTE_INDEX % PALETTES.length];
  return {
    bg: INVERT_BG ? raw[4] : raw[0],
    a: INVERT_BG ? raw[2] : raw[1],
    b: INVERT_BG ? raw[0] : raw[2],
    acc: INVERT_BG ? raw[3] : raw[3],
    hi: INVERT_BG ? raw[0] : raw[4]
  };
}

function hexRgb(hexStr) {
  const clean = hexStr.replace("#", "");
  return [
    parseInt(clean.substring(0, 2), 16),
    parseInt(clean.substring(2, 4), 16),
    parseInt(clean.substring(4, 6), 16)
  ];
}

function initState() {
  waves = [];
  rayStates = [];
  orbs = [];
  bursts = [];
  motes = [];
  coreTiltX = 0;
  coreTiltY = 0;
  coreVelX = 0;
  coreVelY = 0;
  simTick = 0;

  for (let i = 0; i < RAY_COUNT; i++) {
    rayStates.push({
      angle: (i / RAY_COUNT) * TWO_PI - HALF_PI,
      amp: 0,
      vel: 0,
      energy: 0,
      freq: 0.22 + (i % 3) * 0.04
    });
  }

  for (let m = 0; m < MOTE_COUNT; m++) {
    motes.push({
      ang: random(TWO_PI),
      distNorm: random(0.14, 0.92),
      size: random(1.1, 3.3),
      drift: random(0.0007, 0.0024) * (random() < 0.5 ? 1 : -1),
      phaseOff: random(TWO_PI),
      slot: random() < 0.38 ? 1 : 0
    });
  }

  spawnSeismicEvent(random(TWO_PI), 1.0);
}

function spawnSeismicEvent(angle, strength) {
  const dirX = cos(angle);
  const dirY = sin(angle);
  // Launch crisp fast P-wave
  waves.push({
    kind: "P",
    radius: 14,
    speed: P_WAVE_SPEED * (0.92 + 0.16 * random()),
    strength: strength,
    maxR: Math.max(width, height) * 0.72,
    phaseOff: random(TWO_PI),
    originAng: angle,
    plucked: new Array(RAY_COUNT).fill(false)
  });
  // Launch slower shimmering S-wave slightly trailing
  waves.push({
    kind: "S",
    radius: 4,
    speed: S_WAVE_SPEED * (0.94 + 0.12 * random()),
    strength: strength * 1.15,
    maxR: Math.max(width, height) * 0.68,
    phaseOff: random(TWO_PI),
    originAng: angle,
    plucked: new Array(RAY_COUNT).fill(false)
  });
  // Impulse on central inverted pendulum core
  coreVelX += dirX * 4.4 * strength;
  coreVelY += dirY * 4.4 * strength;
}

function startRecorder() {
  if (!RECORD_VIDEO) return;
  try {
    const cnv = document.querySelector("canvas");
    if (!cnv || typeof cnv.captureStream !== "function" || typeof MediaRecorder === "undefined") return;
    const stream = cnv.captureStream(ANIMATION_SPEED);
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = function (ev) {
      if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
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

  const sz = getTargetSize();
  createCanvas(sz.w, sz.h);
  frameRate(ANIMATION_SPEED);

  initState();
  startRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    redraw();
  });
}

function windowResized() {
  const sz = getTargetSize();
  resizeCanvas(sz.w, sz.h);
  redraw();
}

function isOnCanvas(ev) {
  const inside = mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  if (!ev || !ev.target) return inside;
  return ev.target.tagName === "CANVAS" && inside;
}

function mousePressed(event) {
  if (!isOnCanvas(event)) return;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const clickAng = atan2(mouseY - cy, mouseX - cx);
  spawnSeismicEvent(clickAng, 1.15);
}

function updateSimulation() {
  simTick += PULSE_RATE;
  const minDim = min(width, height);
  const raySpan = minDim * 0.43;

  if (Math.floor(simTick) % AUTO_QUAKE_INTERVAL === 0 && Math.floor(simTick - PULSE_RATE) % AUTO_QUAKE_INTERVAL !== 0) {
    const chosenAng = (Math.floor(random(RAY_COUNT)) / RAY_COUNT) * TWO_PI - HALF_PI + random(-0.22, 0.22);
    spawnSeismicEvent(chosenAng, random(0.85, 1.25));
  }

  // Spring-damper central pendulum core
  coreVelX += -coreTiltX * 0.14;
  coreVelY += -coreTiltY * 0.14;
  coreVelX *= 0.9;
  coreVelY *= 0.9;
  coreTiltX += coreVelX;
  coreTiltY += coreVelY;

  // Propagate P and S waves
  for (let i = waves.length - 1; i >= 0; i--) {
    const wv = waves[i];
    wv.radius += wv.speed * PULSE_RATE;

    // Pluck matching radial strings as wave sweeps through mid-ring
    const pluckZone = wv.kind === "P" ? raySpan * 0.38 : raySpan * 0.62;
    if (wv.radius >= pluckZone && wv.radius <= pluckZone + 26) {
      for (let rIdx = 0; rIdx < RAY_COUNT; rIdx++) {
        if (wv.plucked[rIdx]) continue;
        const rs = rayStates[rIdx];
        const align = cos(rs.angle - wv.originAng);
        const threshold = wv.kind === "P" ? 0.55 : 0.2;
        if (align > threshold) {
          wv.plucked[rIdx] = true;
          const boost = map(align, threshold, 1.0, 0.35, 1.0) * wv.strength;
          rs.vel += (wv.kind === "P" ? 9.5 : 13.5) * boost * (random() < 0.5 ? 1 : -1);
          rs.energy = min(1.4, rs.energy + 0.72 * boost);

          if (align > 0.72 || wv.kind === "S") {
            orbs.push({
              rayIdx: rIdx,
              dist: 24,
              speed: (wv.kind === "P" ? 5.6 : 3.9) * (0.9 + 0.2 * random()),
              life: 1.0,
              size: (wv.kind === "P" ? 9 : 13) * boost,
              kind: wv.kind
            });
          }
        }
      }
    }

    if (wv.radius > wv.maxR) {
      waves.splice(i, 1);
    }
  }

  // Oscillate taut radial strings
  for (let rIdx = 0; rIdx < RAY_COUNT; rIdx++) {
    const rs = rayStates[rIdx];
    rs.vel += -rs.amp * rs.freq;
    rs.vel *= 0.89;
    rs.amp += rs.vel;
    rs.energy *= 0.945;
  }

  // Advance glowing flare orbs outward along cardinal rays
  for (let i = orbs.length - 1; i >= 0; i--) {
    const ob = orbs[i];
    ob.dist += ob.speed * PULSE_RATE;
    ob.life -= 0.012 * PULSE_RATE;
    if (ob.dist >= raySpan * 0.96 || ob.life <= 0) {
      const rs = rayStates[ob.rayIdx];
      bursts.push({
        x: cos(rs.angle) * min(ob.dist, raySpan * 0.96),
        y: sin(rs.angle) * min(ob.dist, raySpan * 0.96),
        r: 4,
        maxR: minDim * (ob.kind === "S" ? 0.14 : 0.1),
        life: 1.0,
        kind: ob.kind
      });
      orbs.splice(i, 1);
    }
  }

  // Expand terminal ripple bursts
  for (let i = bursts.length - 1; i >= 0; i--) {
    const bItem = bursts[i];
    bItem.r += 2.6 * PULSE_RATE;
    bItem.life = max(0, 1 - bItem.r / bItem.maxR);
    if (bItem.life <= 0.01) {
      bursts.splice(i, 1);
    }
  }
}

function drawBackdrop(pal, glow) {
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  background(bgRgb[0], bgRgb[1], bgRgb[2]);
  if (isPureBW) return;

  const ctx = drawingContext;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxDim = max(width, height);

  ctx.save();
  ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";

  const gMain = ctx.createRadialGradient(cx, cy, 8, cx, cy, maxDim * 0.52);
  gMain.addColorStop(0, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.34 * glow) + ")");
  gMain.addColorStop(0.45, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.08 * glow) + ")");
  gMain.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gMain;
  ctx.fillRect(0, 0, width, height);

  const gCore = ctx.createRadialGradient(cx + coreTiltX * 0.8, cy + coreTiltY * 0.8, 2, cx, cy, min(width, height) * 0.24);
  gCore.addColorStop(0, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + (0.16 * glow) + ")");
  gCore.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gCore;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function drawWaves(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noFill();
  for (let i = 0; i < waves.length; i++) {
    const wv = waves[i];
    const progress = wv.radius / wv.maxR;
    const fade = pow(1 - constrain(progress, 0, 1), 1.35) * wv.strength;
    if (fade <= 0.02) continue;

    if (wv.kind === "P") {
      // Fast crisp cyan ring (3-pass bloom)
      if (!isPureBW) {
        stroke(aRgb[0], aRgb[1], aRgb[2], constrain(36 * fade * glow, 0, 255));
        strokeWeight(12);
        ellipse(0, 0, wv.radius * 2, wv.radius * 2);

        stroke(aRgb[0], aRgb[1], aRgb[2], constrain(110 * fade * glow, 0, 255));
        strokeWeight(4.2);
        ellipse(0, 0, wv.radius * 2, wv.radius * 2);
      }
      stroke(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], constrain(210 * fade * glow, 0, 255));
      strokeWeight(1.4);
      ellipse(0, 0, wv.radius * 2, wv.radius * 2);
    } else {
      // Slower rippling amber S-wave halo
      const passes = isPureBW ? [1] : [0, 1, 2];
      for (let p = 0; p < passes.length; p++) {
        const mode = passes[p];
        if (mode === 0) {
          stroke(accRgb[0], accRgb[1], accRgb[2], constrain(28 * fade * glow, 0, 255));
          strokeWeight(15);
        } else if (mode === 1) {
          stroke(accRgb[0], accRgb[1], accRgb[2], constrain(105 * fade * glow, 0, 255));
          strokeWeight(4.6);
        } else {
          stroke(hiRgb[0], hiRgb[1], hiRgb[2], constrain(185 * fade * glow, 0, 255));
          strokeWeight(1.5);
        }
        beginShape();
        for (let s = 0; s <= RING_SAMPLES; s++) {
          const ang = (s / RING_SAMPLES) * TWO_PI;
          const ripple = sin(ang * S_WAVE_RIPPLE_FREQ - simTick * 0.12 + wv.phaseOff) * (7.5 + 10 * progress) * fade;
          const rr = wv.radius + ripple;
          vertex(cos(ang) * rr, sin(ang) * rr);
        }
        endShape(CLOSE);
      }
    }
  }
}

function drawRadialStrings(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const raySpan = min(width, height) * 0.43;
  const innerStart = min(width, height) * 0.055;
  const segs = 34;

  noFill();
  for (let rIdx = 0; rIdx < RAY_COUNT; rIdx++) {
    const rs = rayStates[rIdx];
    const cosA = cos(rs.angle);
    const sinA = sin(rs.angle);
    const perpX = -sinA;
    const perpY = cosA;

    const e = constrain(rs.energy, 0, 1.3);
    const passes = isPureBW ? [2] : [0, 1, 2];

    for (let p = 0; p < passes.length; p++) {
      const mode = passes[p];
      if (mode === 0) {
        stroke(
          lerp(bRgb[0], accRgb[0], min(1, e)),
          lerp(bRgb[1], accRgb[1], min(1, e)),
          lerp(bRgb[2], accRgb[2], min(1, e)),
          constrain((28 + 62 * e) * glow, 0, 255)
        );
        strokeWeight(10 + 5 * e);
      } else if (mode === 1) {
        stroke(
          lerp(aRgb[0], accRgb[0], min(1, e * 0.7)),
          lerp(aRgb[1], accRgb[1], min(1, e * 0.7)),
          lerp(aRgb[2], accRgb[2], min(1, e * 0.7)),
          constrain((90 + 115 * e) * glow, 0, 255)
        );
        strokeWeight(3.0 + 1.4 * e);
      } else {
        stroke(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], constrain((115 + 140 * e) * glow, 0, 255));
        strokeWeight(1.1 + 0.55 * e);
      }

      beginShape();
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        const d = lerp(innerStart, raySpan, u);
        const env = sin(u * PI);
        const vib = rs.amp * env * sin(u * PI * (1 + Math.floor(e * 2)) + simTick * 0.25);
        vertex(cosA * d + perpX * vib, sinA * d + perpY * vib);
      }
      endShape();
    }
  }
}

function drawOrbsAndBursts(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const ctx = drawingContext;

  for (let i = 0; i < orbs.length; i++) {
    const ob = orbs[i];
    const rs = rayStates[ob.rayIdx];
    const ox = cos(rs.angle) * ob.dist;
    const oy = sin(rs.angle) * ob.dist;
    const rgb = ob.kind === "P" ? aRgb : accRgb;

    if (isPureBW) {
      noStroke();
      fill(255, 255, 255, 235 * ob.life);
      ellipse(ox, oy, ob.size * 0.85, ob.size * 0.85);
      continue;
    }

    const rBloom = ob.size * 3.1;
    const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, rBloom);
    grad.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + constrain(0.92 * ob.life * glow, 0, 1) + ")");
    grad.addColorStop(0.28, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + constrain(0.55 * ob.life * glow, 0, 1) + ")");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ox, oy, rBloom, 0, TWO_PI);
    ctx.fill();
  }

  noFill();
  for (let i = 0; i < bursts.length; i++) {
    const bItem = bursts[i];
    const rgb = bItem.kind === "P" ? aRgb : accRgb;
    if (!isPureBW) {
      stroke(rgb[0], rgb[1], rgb[2], constrain(65 * bItem.life * glow, 0, 255));
      strokeWeight(7.5 * bItem.life);
      ellipse(bItem.x, bItem.y, bItem.r * 2, bItem.r * 2);
    }
    stroke(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], constrain(210 * bItem.life * glow, 0, 255));
    strokeWeight(1.4);
    ellipse(bItem.x, bItem.y, bItem.r * 2, bItem.r * 2);
  }
}

function drawPendulumCore(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const minDim = min(width, height);
  const coreR = minDim * 0.042;
  const px = coreTiltX * 1.4;
  const py = coreTiltY * 1.4;

  if (isPureBW) {
    noFill();
    stroke(255);
    strokeWeight(1.8);
    ellipse(px, py, coreR * 2, coreR * 2);
    fill(255);
    ellipse(px, py, coreR * 0.65, coreR * 0.65);
    return;
  }

  const ctx = drawingContext;
  const outer = ctx.createRadialGradient(px, py, 0, px, py, coreR * 4.2);
  outer.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + constrain(0.9 * glow, 0, 1) + ")");
  outer.addColorStop(0.22, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + constrain(0.5 * glow, 0, 1) + ")");
  outer.addColorStop(0.52, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + constrain(0.18 * glow, 0, 1) + ")");
  outer.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(px, py, coreR * 4.2, 0, TWO_PI);
  ctx.fill();

  noFill();
  stroke(hiRgb[0], hiRgb[1], hiRgb[2], constrain(210 * glow, 0, 255));
  strokeWeight(1.6);
  ellipse(px, py, coreR * 1.45, coreR * 1.45);
}

function drawMotes(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const maxR = min(width, height) * 0.48;

  noStroke();
  for (let i = 0; i < motes.length; i++) {
    const mt = motes[i];
    if (!IS_PAUSED) mt.ang += mt.drift * PULSE_RATE;
    const rad = mt.distNorm * maxR + sin(simTick * 0.02 + mt.phaseOff) * 5;
    const twinkle = 0.4 + 0.6 * sin(frameCount * 0.055 + mt.phaseOff);
    const rgb = mt.slot === 0 ? aRgb : accRgb;
    fill(
      isPureBW ? 255 : rgb[0],
      isPureBW ? 255 : rgb[1],
      isPureBW ? 255 : rgb[2],
      constrain(twinkle * 125 * glow, 0, 255)
    );
    ellipse(cos(mt.ang) * rad, sin(mt.ang) * rad, mt.size, mt.size);
  }
}

function draw() {
  if (!IS_PAUSED) {
    updateSimulation();
  }

  const pal = getPal();
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  drawBackdrop(pal, glow);

  push();
  translate(width * 0.5, height * 0.5);
  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }

  drawMotes(pal, glow);
  drawWaves(pal, glow);
  drawRadialStrings(pal, glow);
  drawOrbsAndBursts(pal, glow);
  drawPendulumCore(pal, glow);

  blendMode(BLEND);
  pop();

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-16-seismic-ripple-choir-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click canvas    : Trigger seismic pulse",
    "Space           : Pause / resume",
    "F               : Pulse tempo (slow/mid/fast)",
    "B               : Glow level (low/mid/high)",
    "C               : Cycle 7 palettes",
    "I               : Invert background",
    "R               : Reset simulation",
    "? or H / Esc    : Toggle / close help"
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
  fill(16, 18, 22, 240);
  rect(boxX, boxY, boxW, boxH, 6);
  noFill();
  stroke(90, 225, 245, 210);
  strokeWeight(1.2);
  rect(boxX, boxY, boxW, boxH, 6);

  let yPos = boxY + padY;
  noStroke();
  fill(90, 225, 245);
  textSize(13);
  text("Canvas & Keyboard Controls", boxX + padX, yPos);
  yPos += titleH + 4;

  if (descLines.length > 0) {
    fill(206, 212, 220);
    textSize(10.5);
    for (let i = 0; i < descLines.length; i++) {
      text(descLines[i], boxX + padX, yPos);
      yPos += descLineH;
    }
    yPos += 6;
  }

  stroke(90, 225, 245, 80);
  strokeWeight(0.9);
  line(boxX + padX, yPos, boxX + boxW - padX, yPos);
  yPos += 10;

  noStroke();
  fill(238, 240, 244);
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
    IS_PAUSED = !IS_PAUSED;
    return false;
  } else if (key === "f" || key === "F") {
    PULSE_RATE = PULSE_RATE < 0.85 ? 1.0 : (PULSE_RATE < 1.3 ? 1.45 : 0.6);
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    randomSeed(SEED);
    noiseSeed(SEED);
    PULSE_RATE = 1.0;
    GLOW_INDEX = 1;
    IS_PAUSED = false;
    initState();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
