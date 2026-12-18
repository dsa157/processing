/**
 * 1-8. 3D Buoyancy Archimedes Tank
 * Twenty-four translucent 3D polyhedra suspended in a fluid column rise or sink
 * to equilibrium depths proportional to proximity to the current hour, while rising
 * micro-spheres count off the 60 seconds.
 * Version: 2026.12.17.19.42.00
 */

const SEED = 808; // default: 808
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
const SHOW_GRID = false; // default: false
const SHOW_SECONDS = true; // default: true
const USE_24H = true; // default: true

const HOUR_POLYHEDRA = 24; // default: 24
const BUBBLE_COUNT = 60; // default: 60

// Palettes: 0: Bauhaus Warm, 1: Nordic Slate, 2: Terracotta Ink, 3: Deep Abyss, 4: Sage Brass, 5: Grayscale, 6: Pure B&W
const PALETTES = [
  ["#F4F1EA", "#1E1E24", "#D95D39", "#2B59C3", "#E6AF2E"], // Bauhaus Warm
  ["#141821", "#E5E9F0", "#88C0D0", "#5E81AC", "#EBCB8B"], // Nordic Slate
  ["#FBF7F0", "#2A1F1D", "#C84B31", "#346751", "#ECDBBA"], // Terracotta Ink
  ["#0B101B", "#DCE4F2", "#38BDF8", "#818CF8", "#F472B6"], // Deep Abyss
  ["#EFECE6", "#252A26", "#4A6B53", "#B5835A", "#8FA998"], // Sage Brass
  ["#F2F2F2", "#1A1A1A", "#555555", "#888888", "#CCCCCC"], // Grayscale
  ["#FFFFFF", "#000000", "#000000", "#000000", "#FFFFFF"]  // Pure B&W
];
let PALETTE_INDEX = 3; // default: 3

let floaters = [];
let bubbles = [];
let canvasW = 800;
let canvasH = 800;

function initTank() {
  randomSeed(SEED);
  floaters = [];
  bubbles = [];
  const tankW = (canvasW - PADDING * 2) * 0.65;
  for (let i = 0; i < HOUR_POLYHEDRA; i++) {
    floaters.push({
      x: map(i, 0, HOUR_POLYHEDRA - 1, -tankW * 0.45, tankW * 0.45),
      z: random(-90, 90),
      y: 0,
      rotSpd: random(0.005, 0.015),
      kind: i % 3
    });
  }
  for (let i = 0; i < BUBBLE_COUNT; i++) {
    bubbles.push({
      x: random(-tankW * 0.45, tankW * 0.45),
      z: random(-80, 80),
      phase: random(1)
    });
  }
}

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  const cnv = createCanvas(canvasW, canvasH, WEBGL);
  cnv.parent("canvas-host");
  frameRate(ANIMATION_SPEED);
  initTank();
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  const bgHex = INVERT_BG ? pal[1] : pal[0];
  const fgHex = INVERT_BG ? pal[0] : pal[1];
  const accentA = pal[2];
  const accentB = pal[3];
  const accentC = pal[4];

  background(bgHex);
  ambientLight(150);
  directionalLight(255, 255, 255, 0.4, 0.8, -0.5);

  const tankH = canvasH - PADDING * 2;
  const tankW = (canvasW - PADDING * 2) * 0.65;

  rotateY(sin(frameCount * 0.008) * 0.25);

  // Tank wireframe enclosure
  noFill();
  stroke(fgHex + "44");
  strokeWeight(1);
  box(tankW, tankH, 200);

  const now = new Date();
  const polyCount = USE_24H ? HOUR_POLYHEDRA : 12;
  const rawHr = USE_24H ? now.getHours() : now.getHours() % 12;
  const hr = rawHr + now.getMinutes() / 60.0;
  const sc = now.getSeconds() + now.getMilliseconds() / 1000.0;

  // Hour polyhedra
  for (let i = 0; i < polyCount; i++) {
    const f = floaters[i];
    const diff = abs(i - hr);
    const wrappedDiff = min(diff, polyCount - diff);
    const targetY = map(wrappedDiff, 0, polyCount * 0.5, -tankH * 0.38, tankH * 0.38);
    f.y = lerp(f.y, targetY + sin(frameCount * 0.03 + i) * 6, 0.08);

    const isCurrent = floor(hr) === i;
    push();
    translate(f.x, f.y, f.z);
    rotateX(frameCount * f.rotSpd);
    rotateY(frameCount * f.rotSpd * 1.3);

    const c = color(isCurrent ? accentA : i % 2 === 0 ? accentB : accentC);
    c.setAlpha(isCurrent ? 220 : 120);
    fill(c);
    stroke(fgHex + "66");
    strokeWeight(isCurrent ? 1.4 : 0.7);

    const sz = isCurrent ? 26 : 16;
    if (f.kind === 0) box(sz);
    else if (f.kind === 1) octahedron(sz * 0.75);
    else icosahedron(sz * 0.7);
    pop();
  }

  // Rising second bubbles
  if (SHOW_SECONDS) {
    noStroke();
    const activeBubbles = floor(sc) + 1;
    for (let i = 0; i < activeBubbles; i++) {
      const b = bubbles[i];
      const prog = (b.phase + frameCount * 0.006) % 1.0;
      const by = map(prog, 0, 1, tankH * 0.45, -tankH * 0.45);
      push();
      translate(b.x, by, b.z);
      fill(i === activeBubbles - 1 ? accentA : fgHex + "AA");
      sphere(i === activeBubbles - 1 ? 5 : 2.8);
      pop();
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("buoyancy-tank-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function octahedron(r) {
  beginShape(TRIANGLES);
  const v = [
    [0, -r, 0], [r, 0, 0], [0, 0, r],
    [0, -r, 0], [0, 0, r], [-r, 0, 0],
    [0, -r, 0], [-r, 0, 0], [0, 0, -r],
    [0, -r, 0], [0, 0, -r], [r, 0, 0],
    [0, r, 0], [0, 0, r], [r, 0, 0],
    [0, r, 0], [-r, 0, 0], [0, 0, r],
    [0, r, 0], [0, 0, -r], [-r, 0, 0],
    [0, r, 0], [r, 0, 0], [0, 0, -r]
  ];
  for (let i = 0; i < v.length; i++) vertex(v[i][0], v[i][1], v[i][2]);
  endShape();
}

function icosahedron(r) {
  box(r * 1.15, r * 1.15, r * 1.15);
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}

function windowResized() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
  initTank();
}
