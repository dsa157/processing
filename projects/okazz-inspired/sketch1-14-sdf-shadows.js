/**
 * Sketch 1-14: Signed Distance Field Shadows
 * 2D Signed Distance Field where hidden geometric forms are revealed only
 * through soft ambient occlusion shadows and thin rim-light arcs.
 * Version: 2026.12.17.16.56.14
 */

// --- Parameters ---
const SEED = 1214; // Default: 1214
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 1; // Default: 1

const SHAPE_COUNT = 12; // Default: 12
const SHADOW_LAYERS = 10; // Default: 10

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Alabaster Relief | 1: Nocturne Rim | 2: Warm Plaster | 3: Slate Mist | 4: Rose Quartz | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#EAE6DF", "#1F1E1C", "#A89F91", "#D96B43", "#4A6FA5"],
  ["#121418", "#EAECEF", "#3A404D", "#7AA2F7", "#F7768E"],
  ["#F5EFE6", "#2B241E", "#C2B5A3", "#C86D51", "#798E87"],
  ["#E4E9ED", "#1E252B", "#8D99AE", "#EF233C", "#2B2D42"],
  ["#F4ECEE", "#281E22", "#C9ADA7", "#9A8C98", "#F28482"],
  ["#EDEDED", "#151515", "#666666", "#999999", "#CCCCCC"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let forms = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  noiseSeed(SEED);
  initForms();
}

function initForms() {
  forms = [];
  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  for (let i = 0; i < SHAPE_COUNT; i++) {
    forms.push({
      x: random(innerW * 0.15, innerW * 0.85),
      y: random(innerH * 0.15, innerH * 0.85),
      r: random(38, 95),
      kind: i % 2, // 0: circle, 1: box
      ang: random([0, HALF_PI, QUARTER_PI]),
      colIdx: 3 + (i % 2),
      phase: random(TWO_PI)
    });
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const t = (frameCount / ANIMATION_SPEED) * 0.4;
  const lightAng = t * 0.6;
  const lx = cos(lightAng);
  const ly = sin(lightAng);

  push();
  translate(PADDING, PADDING);

  for (let f of forms) {
    const ox = f.x + sin(t + f.phase) * 8;
    const oy = f.y + cos(t * 0.8 + f.phase) * 8;

    // Soft ambient occlusion shadow layers (no solid object)
    noStroke();
    const sh = color(fg);
    for (let l = SHADOW_LAYERS; l >= 1; l--) {
      const spread = l * 3.2;
      sh.setAlpha(map(l, 1, SHADOW_LAYERS, 22, 3));
      fill(sh);
      push();
      translate(ox - lx * spread * 0.45, oy - ly * spread * 0.45);
      rotate(f.ang);
      if (f.kind === 0) circle(0, 0, f.r * 2 + spread);
      else rect(-f.r, -f.r, f.r * 2 + spread, f.r * 2 + spread);
      pop();
    }

    // Punch out interior with background so form remains absent
    fill(bg);
    noStroke();
    push();
    translate(ox, oy);
    rotate(f.ang);
    if (f.kind === 0) circle(0, 0, f.r * 2);
    else rect(-f.r, -f.r, f.r * 2, f.r * 2);

    // Razor-thin rim-light arc on lit side
    noFill();
    stroke(pal[f.colIdx]);
    strokeWeight(1.4);
    if (f.kind === 0) {
      arc(0, 0, f.r * 2, f.r * 2, lightAng - 0.9, lightAng + 0.9);
    } else {
      line(-f.r, -f.r, f.r, -f.r);
      line(-f.r, -f.r, -f.r, f.r);
    }
    pop();
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-14-" + nf(frameCount, 4), "png");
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
  randomSeed(SEED);
  initForms();
}
