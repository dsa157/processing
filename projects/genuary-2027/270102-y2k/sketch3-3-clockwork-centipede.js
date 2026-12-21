/*
 * Sketch 3-3: Clockwork Centipede
 * Genuary 2027 - Day 2: Y2K Bug
 * A circular grid of binary digits arranged like a clock face; a glowing worm
 * eats inward along a spiral, resetting the center to 1900 upon arrival.
 * Version: 2026.12.22.05.42.00
 */

const SEED = 303; // Default: 303
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const SHOW_GRID = false; // Default: false
let PALETTE_INDEX = 0; // Default: 0

const RINGS = 9; // Default: 9
const SECTORS = 24; // Default: 24
const SPIRAL_FRAMES = 220; // Default: 220
const EXPLOSION_FRAMES = 140; // Default: 140
const CENTIPEDE_SEGMENTS = 16; // Default: 16
const FOUNTAIN_RATE = 8; // Default: 8
const FOUNTAIN_GRAVITY = 0.22; // Default: 0.22

// Palettes:
// 0: Clockwork Cyan & Amber (Kuler)
// 1: Phosphor Chronometer (Kuler)
// 2: Acid Spiral (Kuler)
// 3: Crimson Rollover (Kuler)
// 4: Slate Dial (Kuler)
// 5: Grayscale
// 6: Pure Black & White
const PALETTES = [
  ["#090C12", "#00E5FF", "#FFB000", "#FF2A44", "#1A2230"],
  ["#070D09", "#00FF66", "#B8FF00", "#FF1E42", "#14261A"],
  ["#0B0E09", "#CCFF00", "#00F0FF", "#FF0055", "#1C2418"],
  ["#14080C", "#FF3366", "#FFE600", "#00E5FF", "#2A121A"],
  ["#10141C", "#38BDF8", "#FACC15", "#F43F5E", "#1E293B"],
  ["#111111", "#FFFFFF", "#BBBBBB", "#777777", "#333333"],
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#000000"]
];

let particles = [];

function setup() {
  const w = Math.min(windowWidth, MAX_WIDTH);
  const h = Math.min(windowHeight, MAX_HEIGHT);
  createCanvas(w, h);
  frameRate(ANIMATION_SPEED);
  randomSeed(SEED);
  noiseSeed(SEED);
  textFont("monospace");
  textAlign(CENTER, CENTER);
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  background(INVERT_BG ? pal[1] : pal[0]);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxR = Math.min(width, height) * 0.5 - PADDING;
  const minR = 58;

  const totalCycle = SPIRAL_FRAMES + EXPLOSION_FRAMES;
  const cycleFrame = frameCount % totalCycle;
  const isExploding = cycleFrame >= SPIRAL_FRAMES;
  const totalDigits = RINGS * SECTORS;
  const segLag = 0.008;
  const diveFrac = 0.08; // final inward dive from innermost ring to center r = 0
  const maxProg = 1 + CENTIPEDE_SEGMENTS * segLag;
  const prog = isExploding ? maxProg : (cycleFrame / SPIRAL_FRAMES) * maxProg;
  const headSpiralPos = Math.min(1, prog / (1 - diveFrac)) * totalDigits;

  if (cycleFrame === 0) {
    particles = [];
  }

  function spiralPoint(p) {
    const spiralEnd = 1 - diveFrac;
    if (p <= spiralEnd) {
      const f = p / spiralEnd; // 0 (outermost) -> 1 (innermost)
      const rad = lerp(maxR, minR + 24, f);
      const a = f * RINGS * TWO_PI;
      return { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad };
    } else {
      const f = Math.min(1, (p - spiralEnd) / diveFrac);
      const rad = lerp(minR + 24, 0, f);
      const a = RINGS * TWO_PI + f * HALF_PI;
      return { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad };
    }
  }

  // Circular binary clock face aligned directly along the centipede's spiral path
  noStroke();
  textSize(12);
  if (SHOW_GRID) {
    noFill();
    stroke(pal[4]);
    for (let r = 0; r < RINGS; r++) {
      const rad = lerp(minR + 24, maxR, r / (RINGS - 1));
      ellipse(cx, cy, rad * 2, rad * 2);
    }
    noStroke();
  }

  const armAlpha = isExploding
    ? map(cycleFrame - SPIRAL_FRAMES, 0, EXPLOSION_FRAMES * 0.45, 255, 0, true)
    : 255;

  if (armAlpha > 0) {
    for (let idx = 0; idx < totalDigits; idx++) {
      const f = idx / totalDigits;
      const rad = lerp(maxR, minR + 24, f);
      const a = f * RINGS * TWO_PI;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      const eaten = isExploding || idx <= headSpiralPos;
      const digitCol = color(eaten ? pal[3] : pal[1]);
      digitCol.setAlpha(armAlpha);
      fill(digitCol);
      text(eaten ? "0" : (idx % 2 === 0 ? "1" : "0"), x, y);
    }
  }

  // Glowing spiral centipede segments tracing directly over the digits into center r = 0
  if (!isExploding) {
    for (let i = 0; i < CENTIPEDE_SEGMENTS; i++) {
      const p = prog - i * segLag;
      if (p < 0 || p > 1) continue;
      const pt = spiralPoint(p);
      fill(i === 0 ? pal[3] : pal[2]);
      noStroke();
      ellipse(pt.x, pt.y, 14 - i * 0.4, 14 - i * 0.4);
    }
  }

  // Center clock readout resets to 1900 upon complete arrival & triggers explosion
  const pulse = isExploding ? 1 + Math.sin((cycleFrame - SPIRAL_FRAMES) * 0.35) * 0.08 : 1;
  stroke(isExploding ? pal[3] : pal[1]);
  strokeWeight(2);
  fill(pal[0]);
  ellipse(cx, cy, minR * 1.8 * pulse, minR * 1.8 * pulse);
  noStroke();
  fill(isExploding ? pal[3] : pal[2]);
  textSize(14);
  textLeading(18);
  text(isExploding ? "Jan 1\n2000" : "Dec 31,\n1999", cx, cy);

  // Particle fountain of 1s and 0s erupting from center
  if (isExploding && cycleFrame < SPIRAL_FRAMES + EXPLOSION_FRAMES - 35) {
    for (let k = 0; k < FOUNTAIN_RATE; k++) {
      const angle = random(-PI * 0.85, -PI * 0.15) + random(-0.25, 0.25);
      const spd = random(4.5, 11.5);
      particles.push({
        x: cx + random(-10, 10),
        y: cy + random(-10, 10),
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        bit: random() < 0.5 ? "1" : "0",
        life: 255,
        colIdx: random([1, 2, 3]),
        sz: random(11, 18)
      });
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vy += FOUNTAIN_GRAVITY;
    pt.life -= 4;
    if (pt.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    const c = color(pal[pt.colIdx]);
    c.setAlpha(pt.life);
    fill(c);
    textSize(pt.sz);
    text(pt.bit, pt.x, pt.y);
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-3_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}
