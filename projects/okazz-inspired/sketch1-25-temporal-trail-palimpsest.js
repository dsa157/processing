/**
 * Sketch 1-25: Temporal Trail Palimpsest
 * Agents moving in 90-degree turns and arcs, leaving fading charcoal
 * and ochre trails that build layered texture over time.
 * Version: 2026.12.17.16.56.25
 */

// --- Parameters ---
const SEED = 2325; // Default: 2325
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 0; // Default: 0

const AGENT_COUNT = 22; // Default: 22
const AGENT_SPEED = 2.4; // Default: 2.4
const TURN_CHANCE = 0.04; // Default: 0.04
const FADE_ALPHA = 12; // Default: 12

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Charcoal & Ochre | 1: Indigo Ink | 2: Nocturnal Gold | 3: Sage & Clay | 4: Rose Slate | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F4EFE6", "#1F1E1C", "#C88A32", "#8B4513", "#4F6D7A"],
  ["#EFF3F6", "#14213D", "#3A5A6B", "#FCA311", "#D94E34"],
  ["#141619", "#EAE6DF", "#D4AF37", "#5C80BC", "#C84B31"],
  ["#F2F5F0", "#1E261F", "#4F772D", "#C86D51", "#8C9A7A"],
  ["#FAF3F0", "#2A2426", "#B56576", "#6D597A", "#E56B6F"],
  ["#F0F0F0", "#181818", "#505050", "#828282", "#B5B5B5"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let agents = [];
let bgCleared = false;

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  noiseSeed(SEED);
  initAgents();
}

function initAgents() {
  agents = [];
  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  for (let i = 0; i < AGENT_COUNT; i++) {
    agents.push({
      x: random(innerW * 0.1, innerW * 0.9),
      y: random(innerH * 0.1, innerH * 0.9),
      dir: floor(random(4)) * HALF_PI,
      colIdx: 2 + (i % 3),
      curving: false,
      curveTimer: 0,
      curveDir: 1
    });
  }
  bgCleared = false;
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bgHex = INVERT_BG ? pal[1] : pal[0];
  const fgHex = INVERT_BG ? pal[0] : pal[1];

  if (!bgCleared) {
    background(bgHex);
    bgCleared = true;
  } else {
    const fadeC = color(bgHex);
    fadeC.setAlpha(FADE_ALPHA);
    noStroke();
    fill(fadeC);
    rect(0, 0, width, height);
  }

  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const dt = 30 / max(ANIMATION_SPEED, 1);

  push();
  translate(PADDING, PADDING);

  for (let ag of agents) {
    const px = ag.x;
    const py = ag.y;

    if (ag.curving) {
      ag.dir += 0.08 * ag.curveDir * dt;
      ag.curveTimer--;
      if (ag.curveTimer <= 0) {
        ag.curving = false;
        ag.dir = round(ag.dir / HALF_PI) * HALF_PI;
      }
    } else if (random() < TURN_CHANCE) {
      if (random() < 0.5) {
        ag.dir += random([-HALF_PI, HALF_PI]);
      } else {
        ag.curving = true;
        ag.curveTimer = 18;
        ag.curveDir = random([-1, 1]);
      }
    }

    ag.x += cos(ag.dir) * AGENT_SPEED * dt;
    ag.y += sin(ag.dir) * AGENT_SPEED * dt;

    if (ag.x < 0 || ag.x > innerW || ag.y < 0 || ag.y > innerH) {
      ag.x = constrain(ag.x, 0, innerW);
      ag.y = constrain(ag.y, 0, innerH);
      ag.dir += PI;
    }

    stroke(pal[ag.colIdx]);
    strokeWeight(1.8);
    line(px, py, ag.x, ag.y);

    if (random() < 0.02) {
      fill(fgHex);
      noStroke();
      circle(ag.x, ag.y, 4);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-25-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
    bgCleared = false;
  }
}

function windowResized() {
  resizeCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  bgCleared = false;
}
