/**
 * Sketch 2-2: Escapement Wheel Moiré
 * Counter-rotating spoked escapement wheels with prime-number tooth ratios
 * producing copperplate moiré interference.
 * Version: 2026.12.17.18.10.02
 */

// --- Parameters ---
const SEED = 202; // Default: 202
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 1; // Default: 1

const WHEEL_COUNT = 5; // Default: 5
const SPOKE_COUNTS = [29, 37, 43, 53, 61]; // Default: [29, 37, 43, 53, 61]

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Copperplate | 1: Warm Etching | 2: Midnight Brass | 3: Indigo Clockwork | 4: Sage Steel | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F6F1E9", "#1E1B18", "#B85D3B", "#4F6D7A", "#C9A255"],
  ["#FAF4EC", "#261E19", "#A44A3F", "#3D5A80", "#E09F3E"],
  ["#121418", "#EAE6DF", "#D4AF37", "#5C80BC", "#C84B31"],
  ["#EFF3F6", "#14213D", "#3A5A6B", "#FCA311", "#D94E34"],
  ["#F0F4EF", "#1E261F", "#4A7C59", "#798E87", "#C86D51"],
  ["#F0F0F0", "#161616", "#4E4E4E", "#808080", "#B2B2B2"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let wheels = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  initWheels();
}

function initWheels() {
  wheels = [];
  const side = min(width, height) - PADDING * 2;
  const cx = width * 0.5;
  const cy = height * 0.5;

  for (let i = 0; i < WHEEL_COUNT; i++) {
    const ang = (i / WHEEL_COUNT) * TWO_PI;
    const off = i === 0 ? 0 : side * 0.16;
    wheels.push({
      x: cx + cos(ang) * off,
      y: cy + sin(ang) * off,
      r: side * (i === 0 ? 0.42 : 0.31),
      spokes: SPOKE_COUNTS[i % SPOKE_COUNTS.length],
      dir: i % 2 === 0 ? 1 : -1,
      speed: 0.18 + i * 0.05,
      colIdx: 1 + (i % 4)
    });
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const t = (frameCount / ANIMATION_SPEED) * 0.45;
  noFill();

  for (let w of wheels) {
    push();
    translate(w.x, w.y);
    rotate(t * w.dir * w.speed);

    const col = color(w.colIdx === 1 ? fg : pal[w.colIdx]);
    col.setAlpha(155);
    stroke(col);
    strokeWeight(0.85);

    circle(0, 0, w.r * 2);
    circle(0, 0, w.r * 1.45);
    circle(0, 0, w.r * 0.32);

    for (let s = 0; s < w.spokes; s++) {
      const a = (s / w.spokes) * TWO_PI;
      const rIn = w.r * 0.16;
      const rOut = w.r;
      line(cos(a) * rIn, sin(a) * rIn, cos(a) * rOut, sin(a) * rOut);
      // Escapement tooth notch
      const aNext = a + 0.035;
      line(cos(a) * rOut, sin(a) * rOut, cos(aNext) * (rOut + 6), sin(aNext) * (rOut + 6));
    }
    pop();
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-2-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
  }
}

function windowResized() {
  resizeCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  initWheels();
}
