/*
 * Sketch 4-19: IP Address Scramble
 * Genuary 2027 - Day 2: Y2K Bug
 * A 3D wireframe globe displays glowing network arcs; orbiting beetles chew
 * on the arcs, scrambling city IP labels into random numbers.
 * Version: 2026.12.22.06.22.19
 */

const SEED = 419; // Default: 419
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
let PALETTE_INDEX = 0; // Default: 0

const CITIES = ["NYC", "LON", "TYO", "SYD", "SFO", "BER"];

// Palettes:
// 0: Orbital Cyan & Alert Red (Kuler)
// 1: Phosphor Globe (Kuler)
// 2: Acid Satellite (Kuler)
// 3: Amber Telemetry (Kuler)
// 4: Slate Geodesic (Kuler)
// 5: Grayscale
// 6: Pure Black & White
const PALETTES = [
  ["#060A12", "#00E5FF", "#FF2A44", "#FFE600", "#162030"],
  ["#050C08", "#00FF66", "#FF1E42", "#B8FF00", "#122418"],
  ["#0A0D08", "#CCFF00", "#FF0055", "#00F0FF", "#1C2418"],
  ["#100B06", "#FFB000", "#FF2A2A", "#FFF3D6", "#261A10"],
  ["#0E121A", "#38BDF8", "#F43F5E", "#FACC15", "#1E293B"],
  ["#111111", "#FFFFFF", "#888888", "#CCCCCC", "#2A2A2A"],
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#000000"]
];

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
  const R = Math.min(width, height) * 0.34;
  const rot = frameCount * 0.015;

  // Wireframe globe meridians & parallels
  noFill();
  stroke(pal[4]);
  strokeWeight(1.2);
  ellipse(cx, cy, R * 2, R * 2);
  for (let i = 0; i < 6; i++) {
    const w = Math.abs(Math.cos(rot + (i * PI) / 6)) * R * 2;
    ellipse(cx, cy, w, R * 2);
  }
  for (let j = -2; j <= 2; j++) {
    const y = cy + j * (R * 0.32);
    const hw = Math.sqrt(Math.max(0, R * R - Math.pow(y - cy, 2)));
    line(cx - hw, y, cx + hw, y);
  }

  // City hubs & glowing arcs
  const pts = CITIES.map((name, i) => {
    const a = rot + (i / CITIES.length) * TWO_PI;
    const x = cx + Math.cos(a) * R * 0.72;
    const y = cy + Math.sin(a * 1.3) * R * 0.5;
    return { name, x, y, scrambled: (frameCount + i * 25) % 90 < 35 };
  });

  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    stroke(a.scrambled ? pal[2] : pal[1]);
    strokeWeight(1.4);
    noFill();
    bezier(a.x, a.y, cx, cy - R * 0.5, cx, cy - R * 0.5, b.x, b.y);

    noStroke();
    fill(a.scrambled ? pal[2] : pal[3]);
    ellipse(a.x, a.y, 10, 10);
    textSize(11);
    const label = a.scrambled
      ? floor(random(100, 255)) + "." + floor(random(0, 99))
      : a.name + " 192.0";
    text(label, a.x, a.y - 16);
  }

  // Orbiting beetles
  for (let b = 0; b < 3; b++) {
    const a = -frameCount * 0.04 + (b * TWO_PI) / 3;
    fill(pal[2]);
    ellipse(cx + Math.cos(a) * (R + 24), cy + Math.sin(a) * (R * 0.45), 14, 14);
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch4-19_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}
