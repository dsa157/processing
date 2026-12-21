/*
 * Sketch 1-21: Markov Chain Doodle Margin
 * Genuary 01 2027 — "no AI could do this"
 * Ballpoint-pen agent driven by a Markov transition table of idle phone-call
 * margin doodles—spirals, cubes, stars, hatch fills, arrows, and scratch-outs.
 * Version: 2026.12.19.19.01.21
 */

// --- Parameters (with original suggested defaults) ---
const SEED = 202721;               // Default: 202721
const MAX_WIDTH = 800;             // Default: 800
const MAX_HEIGHT = 800;            // Default: 800
const PADDING = 40;                // Default: 40
const INVERT_BG = false;           // Default: false
const MAX_FRAMES = 900;            // Default: 900
const SAVE_FRAMES = false;         // Default: false
const ANIMATION_SPEED = 30;        // Default: 30
let PALETTE_INDEX = 2;             // Default: 2 (Botanical Cyanotype)
const SHOW_GRID = false;           // Default: false

const DOODLE_INTERVAL = 24;        // Default: 24 (frames)
const MAX_DOODLES = 64;            // Default: 64
const GRID_CELLS = 6;              // Default: 6

// 7 Color Palettes:
// 0: Warm Letterpress (Adobe Kuler-inspired)
// 1: Terracotta Studio (Adobe Kuler-inspired)
// 2: Botanical Cyanotype (Adobe Kuler-inspired)
// 3: Sepia Sketchbook (Adobe Kuler-inspired)
// 4: Risograph Dusk (Adobe Kuler-inspired)
// 5: Grayscale Rag
// 6: Pure Black & White
const PALETTES = [
  ["#F4EFE6", "#D95D39", "#2E5266", "#E2A03F", "#3A2E2A"],
  ["#F7F1E8", "#C85A32", "#6E7F5E", "#D9A441", "#2B211E"],
  ["#F2EFE9", "#1E3F5A", "#4A7C8C", "#A8C5C8", "#232B32"],
  ["#F3ECDE", "#8C5E3C", "#B88B65", "#5C4033", "#2A1F1A"],
  ["#F5EFE4", "#D1495B", "#00798C", "#EDAE49", "#2F2A38"],
  ["#F2F2F0", "#C8C8C4", "#8C8C88", "#50504E", "#1E1E1D"],
  ["#FFFFFF", "#FFFFFF", "#000000", "#000000", "#000000"],
];

const DOODLE_TYPES = ["spiral", "cube", "star", "hatch", "arrow", "scratch"];
const MARKOV = {
  spiral:  ["hatch", "spiral", "arrow", "star"],
  cube:    ["cube", "hatch", "arrow", "scratch"],
  star:    ["spiral", "star", "arrow", "hatch"],
  hatch:   ["scratch", "cube", "spiral", "star"],
  arrow:   ["cube", "star", "spiral", "hatch"],
  scratch: ["spiral", "cube", "arrow", "star"],
};

let canvasW, canvasH, workX, workY, workW, workH;
let noteGfx;
let curX, curY, curState;
let doodleCount = 0;

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  createCanvas(canvasW, canvasH);
  workX = PADDING;
  workY = PADDING;
  workW = canvasW - PADDING * 2;
  workH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);
  resetNotebook();
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  return {
    bgHex: INVERT_BG ? pal[pal.length - 1] : pal[0],
    inkHex: INVERT_BG ? pal[0] : pal[1],
    ruleHex: pal[3],
    marginHex: pal[1],
  };
}

function resetNotebook() {
  randomSeed(SEED + PALETTE_INDEX * 17);
  noiseSeed(SEED);
  const cols = getActiveColors();
  noteGfx = createGraphics(canvasW, canvasH);
  noteGfx.background(cols.bgHex);

  // Notebook ruled lines + vertical margin line
  noteGfx.stroke(cols.ruleHex);
  noteGfx.strokeWeight(0.6);
  noteGfx.drawingContext.globalAlpha = 0.25;
  for (let y = workY + 24; y < workY + workH; y += 26) {
    noteGfx.line(workX, y, workX + workW, y);
  }
  noteGfx.stroke(cols.marginHex);
  noteGfx.drawingContext.globalAlpha = 0.28;
  noteGfx.line(workX + 74, workY, workX + 74, workY + workH);
  noteGfx.drawingContext.globalAlpha = 1;

  curX = workX + 120;
  curY = workY + 120;
  curState = "spiral";
  doodleCount = 0;
  drawDoodle(curState, curX, curY);
}

function jitterLine(x1, y1, x2, y2) {
  const mx = (x1 + x2) * 0.5 + random(-1.8, 1.8);
  const my = (y1 + y2) * 0.5 + random(-1.8, 1.8);
  noteGfx.noFill();
  noteGfx.beginShape();
  noteGfx.vertex(x1 + random(-1, 1), y1 + random(-1, 1));
  noteGfx.quadraticVertex(mx, my, x2 + random(-1, 1), y2 + random(-1, 1));
  noteGfx.endShape();
}

function drawDoodle(kind, cx, cy) {
  const cols = getActiveColors();
  const c = color(cols.inkHex);
  noteGfx.stroke(red(c), green(c), blue(c), random(155, 225));
  noteGfx.strokeWeight(random(1.0, 1.6));
  noteGfx.noFill();
  const sz = random(20, 42);

  if (kind === "spiral") {
    noteGfx.beginShape();
    for (let a = 0; a < TWO_PI * 3.5; a += 0.24) {
      const r = a * (sz * 0.045);
      noteGfx.vertex(cx + cos(a) * r + random(-0.8, 0.8), cy + sin(a) * r + random(-0.8, 0.8));
    }
    noteGfx.endShape();
  } else if (kind === "cube") {
    const o = sz * 0.35;
    jitterLine(cx - sz * 0.4, cy - sz * 0.4, cx + sz * 0.4, cy - sz * 0.4);
    jitterLine(cx + sz * 0.4, cy - sz * 0.4, cx + sz * 0.4, cy + sz * 0.4);
    jitterLine(cx + sz * 0.4, cy + sz * 0.4, cx - sz * 0.4, cy + sz * 0.4);
    jitterLine(cx - sz * 0.4, cy + sz * 0.4, cx - sz * 0.4, cy - sz * 0.4);
    jitterLine(cx - sz * 0.4 + o, cy - sz * 0.4 - o, cx + sz * 0.4 + o, cy - sz * 0.4 - o);
    jitterLine(cx + sz * 0.4 + o, cy - sz * 0.4 - o, cx + sz * 0.4 + o, cy + sz * 0.4 - o);
    jitterLine(cx - sz * 0.4, cy - sz * 0.4, cx - sz * 0.4 + o, cy - sz * 0.4 - o);
    jitterLine(cx + sz * 0.4, cy - sz * 0.4, cx + sz * 0.4 + o, cy - sz * 0.4 - o);
    jitterLine(cx + sz * 0.4, cy + sz * 0.4, cx + sz * 0.4 + o, cy + sz * 0.4 - o);
  } else if (kind === "star") {
    noteGfx.beginShape();
    for (let i = 0; i <= 5; i++) {
      const a = -HALF_PI + (i * 2) * (TWO_PI / 5);
      noteGfx.vertex(cx + cos(a) * sz * 0.65 + random(-1.5, 1.5), cy + sin(a) * sz * 0.65 + random(-1.5, 1.5));
    }
    noteGfx.endShape();
  } else if (kind === "hatch") {
    for (let k = -sz * 0.5; k <= sz * 0.5; k += 5.5) {
      jitterLine(cx + k, cy - sz * 0.45, cx + k + 8, cy + sz * 0.45);
    }
  } else if (kind === "arrow") {
    const ang = random(TWO_PI);
    const ex = cx + cos(ang) * sz;
    const ey = cy + sin(ang) * sz;
    jitterLine(cx, cy, ex, ey);
    jitterLine(ex, ey, ex - cos(ang - 0.5) * 10, ey - sin(ang - 0.5) * 10);
    jitterLine(ex, ey, ex - cos(ang + 0.5) * 10, ey - sin(ang + 0.5) * 10);
  } else {
    // Impatient scratch-out scribble
    noteGfx.beginShape();
    for (let i = 0; i < 14; i++) {
      noteGfx.vertex(cx + map(i, 0, 13, -sz * 0.6, sz * 0.6), cy + (i % 2 === 0 ? -1 : 1) * random(5, 14));
    }
    noteGfx.endShape();
  }
  doodleCount++;
}

function draw() {
  if (frameCount > 0 && frameCount % DOODLE_INTERVAL === 0 && doodleCount < MAX_DOODLES) {
    const nextChoices = MARKOV[curState] || DOODLE_TYPES;
    curState = nextChoices[floor(random(nextChoices.length))];
    const ang = random(TWO_PI);
    const step = random(46, 118);
    curX = constrain(curX + cos(ang) * step, workX + 48, workX + workW - 48);
    curY = constrain(curY + sin(ang) * step, workY + 48, workY + workH - 48);
    drawDoodle(curState, curX, curY);
  }

  image(noteGfx, 0, 0);

  if (SHOW_GRID) {
    const cols = getActiveColors();
    push();
    stroke(cols.inkHex);
    strokeWeight(0.5);
    drawingContext.globalAlpha = 0.2;
    for (let i = 0; i <= GRID_CELLS; i++) {
      const gx = workX + (workW / GRID_CELLS) * i;
      const gy = workY + (workH / GRID_CELLS) * i;
      line(gx, workY, gx, workY + workH);
      line(workX, gy, workX + workW, gy);
    }
    pop();
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-21-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  resetNotebook();
}
