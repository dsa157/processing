/*
 * Sketch 1-8: Watercolor Threads
 * Genuary 01 2027 — "no AI could do this"
 * Dangling threads dipped in translucent watercolor
 * dragging softly across textured paper with frayed ribbon marks.
 * Version: 2026.12.23.11.48.10
 */

// --- Parameters (with original suggested defaults) ---
const SEED = 202708;               // Default: 202708
const MAX_WIDTH = 800;             // Default: 800
const MAX_HEIGHT = 800;            // Default: 800
const MOBILE_WIDTH = 480;          // Default: 480
const MOBILE_HEIGHT = 800;         // Default: 800
const PADDING = 0;                // Default: 40
const INVERT_BG = false;           // Default: false
const MAX_FRAMES = 900;            // Default: 900
const SAVE_FRAMES = false;         // Default: false
const ANIMATION_SPEED = 30;        // Default: 30
let PALETTE_INDEX = 1;             // Default: 1 (Terracotta Studio)
const SHOW_GRID = false;           // Default: false
let SHOW_HELP = false;             // Default: false (toggle with H)

const THREAD_COUNT = 5;            // Default: 5
const THREAD_COUNT_MAX_MULT = 3;   // Default: 3 (C shortcut caps at THREAD_COUNT * 3)
const NODES_PER_THREAD = 18;       // Default: 18
const NODES_MIN = 8;               // Default: 8
const NODES_MAX = 32;              // Default: 32
const NODES_STEP = 4;              // Default: 4
const SEG_LEN = 24;                // Default: 24
const SEG_LEN_MIN = 10;            // Default: 10
const SEG_LEN_MAX = 38;            // Default: 38
const SEG_LEN_STEP = 4;            // Default: 4
const GRAVITY = 0.28;              // Default: 0.28
const DAMP = 0.985;                // Default: 0.985
const CONSTRAINT_ITERS = 6;        // Default: 6
const MOUSE_KICK_RADIUS = 95;      // Default: 95
const MOUSE_KICK_STRENGTH = 0.55;  // Default: 0.55
const MOUSE_CHAOS_BURST = 4.5;     // Default: 4.5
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

let canvasW, canvasH, workX, workY, workW, workH;
let paperGfx;
let threads = [];
let activeThreadCount = THREAD_COUNT;
let activeNodesPerThread = NODES_PER_THREAD;
let activeSegLen = SEG_LEN;

function getTargetSize() {
  const isMobile = typeof document !== "undefined" && document.body.classList.contains("mobile-view");
  if (isMobile) {
    return { w: MOBILE_WIDTH, h: MOBILE_HEIGHT };
  }
  return { w: min(windowWidth, MAX_WIDTH), h: min(windowHeight, MAX_HEIGHT) };
}

function applyCanvasSize() {
  const sz = getTargetSize();
  canvasW = sz.w;
  canvasH = sz.h;
  resizeCanvas(canvasW, canvasH);
  workX = PADDING;
  workY = PADDING;
  workW = canvasW - PADDING * 2;
  workH = canvasH - PADDING * 2;
  resetThreads();
}

function setup() {
  const sz = getTargetSize();
  canvasW = sz.w;
  canvasH = sz.h;
  createCanvas(canvasW, canvasH);
  workX = PADDING;
  workY = PADDING;
  workW = canvasW - PADDING * 2;
  workH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);
  resetThreads();
  window.addEventListener("mobileviewchange", applyCanvasSize);
}

function windowResized() {
  applyCanvasSize();
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  return {
    bgHex: INVERT_BG ? pal[pal.length - 1] : pal[0],
    inkHex: INVERT_BG ? pal[0] : pal[pal.length - 1],
    dyes: [pal[1], pal[2], pal[3]],
  };
}

function resetThreads() {
  randomSeed(SEED + PALETTE_INDEX * 29);
  noiseSeed(SEED);
  const cols = getActiveColors();
  paperGfx = createGraphics(canvasW, canvasH);
  paperGfx.background(cols.bgHex);

  const gv = INVERT_BG ? 255 : 46;
  paperGfx.noStroke();
  for (let i = 0; i < 4200; i++) {
    paperGfx.fill(gv, random(3, 12));
    paperGfx.circle(random(canvasW), random(canvasH), random(0.6, 1.8));
  }

  threads = [];
  for (let i = 0; i < activeThreadCount; i++) {
    const ax = activeThreadCount === 1
      ? workX + workW * 0.5
      : workX + workW * map(i, 0, activeThreadCount - 1, 0.16, 0.84);
    const ay = canvasH / 3 + random(-6, 6);
    const nodes = [];
    for (let n = 0; n < activeNodesPerThread; n++) {
      const x = ax + random(-3, 3) + n * random(-4, 4);
      const y = ay + n * activeSegLen * 0.85;
      nodes.push({ x, y, ox: x, oy: y });
    }
    threads.push({
      nodes,
      baseAx: ax,
      baseAy: ay,
      phase: random(TWO_PI),
      speed: random(0.012, 0.025),
      swayAmp: random(48, 120),
      dyeHex: cols.dyes[i % cols.dyes.length],
    });
  }
}

function draw() {
  const cols = getActiveColors();
  const mouseActive = mouseX > 0 && mouseX < canvasW && mouseY > 0 && mouseY < canvasH;
  const mdx = mouseX - pmouseX;
  const mdy = mouseY - pmouseY;
  const mSpd = sqrt(mdx * mdx + mdy * mdy);

  // Gentle breeze + pendulum anchor sway
  for (let i = 0; i < threads.length; i++) {
    const th = threads[i];
    const nodes = th.nodes;
    nodes[0].x = th.baseAx + sin(frameCount * th.speed + th.phase) * th.swayAmp;
    nodes[0].y = th.baseAy + cos(frameCount * th.speed * 0.7 + th.phase) * 14;

    const wind = sin(frameCount * 0.022 + i * 1.4) * 0.16;
    for (let n = 1; n < nodes.length; n++) {
      const p = nodes[n];
      const vx = (p.x - p.ox) * DAMP;
      const vy = (p.y - p.oy) * DAMP;
      p.ox = p.x;
      p.oy = p.y;
      p.x += vx + wind + (noise(n * 0.3, frameCount * 0.02 + i) - 0.5) * 0.25;
      p.y += vy + GRAVITY;

      // Mouse sweep kicks nearby nodes into chaotic whip-like momentum
      if (mouseActive && mSpd > 0.5) {
        const d = dist(p.x, p.y, mouseX, mouseY);
        if (d < MOUSE_KICK_RADIUS) {
          const f = 1 - d / MOUSE_KICK_RADIUS;
          const kickX = constrain(mdx * MOUSE_KICK_STRENGTH * f, -12, 12) + random(-MOUSE_CHAOS_BURST, MOUSE_CHAOS_BURST) * f;
          const kickY = constrain(mdy * MOUSE_KICK_STRENGTH * f, -12, 12) + random(-MOUSE_CHAOS_BURST, MOUSE_CHAOS_BURST) * f;
          p.x += kickX;
          p.y += kickY;
        }
      }
    }

    // Distance constraints
    for (let it = 0; it < CONSTRAINT_ITERS; it++) {
      for (let n = 0; n < nodes.length - 1; n++) {
        const a = nodes[n];
        const b = nodes[n + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = max(0.001, sqrt(dx * dx + dy * dy));
        const diff = (activeSegLen - d) / d;
        if (n === 0) {
          b.x += dx * diff;
          b.y += dy * diff;
        } else {
          a.x -= dx * diff * 0.5;
          a.y -= dy * diff * 0.5;
          b.x += dx * diff * 0.5;
          b.y += dy * diff * 0.5;
        }
      }
    }

    // Stamp translucent frayed gouache ribbon
    const c = color(th.dyeHex);
    paperGfx.noFill();
    for (let n = 1; n < nodes.length; n++) {
      const t = n / nodes.length;
      const ribbonAlpha = map(t, 0, 1, 18, 6);
      paperGfx.stroke(red(c), green(c), blue(c), ribbonAlpha);
      paperGfx.strokeWeight(map(t, 0, 1, 6.2, 1.4));
      paperGfx.line(nodes[n - 1].x, nodes[n - 1].y, nodes[n].x, nodes[n].y);
    }
  }

  image(paperGfx, 0, 0);

  // Draw live cotton threads on top
  push();
  for (let i = 0; i < threads.length; i++) {
    const th = threads[i];
    stroke(th.dyeHex);
    strokeWeight(1.8);
    noFill();
    beginShape();
    for (let n = 0; n < th.nodes.length; n++) {
      vertex(th.nodes[n].x, th.nodes[n].y);
    }
    endShape();
  }
  pop();

  if (SHOW_GRID) {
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

  if (SHOW_HELP) {
    drawHelpMenu(cols);
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-8-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  resetThreads();
}

function drawHelpMenu(cols) {
  const lines = [
    "Verlet Thread Overprint",
    "-----------------------",
    "Move mouse : brush threads",
    "Click      : cycle palette (" + PALETTE_INDEX + ")",
    "C          : threads (" + activeThreadCount + ")",
    "N          : nodes (" + activeNodesPerThread + ")",
    "L          : length (" + activeSegLen + ")",
    "R          : reset defaults",
    "H          : toggle help",
  ];
  const boxW = 240;
  const lineH = 18;
  const pad = 14;
  const boxH = lines.length * lineH + pad * 2;
  const bx = workX;
  const by = workY;

  push();
  const bgC = color(cols.bgHex);
  const inkC = color(cols.inkHex);
  fill(red(bgC), green(bgC), blue(bgC), 225);
  stroke(red(inkC), green(inkC), blue(inkC), 90);
  strokeWeight(1);
  rect(bx, by, boxW, boxH, 4);

  noStroke();
  fill(cols.inkHex);
  textFont("monospace");
  textSize(12);
  textAlign(LEFT, TOP);
  for (let i = 0; i < lines.length; i++) {
    text(lines[i], bx + pad, by + pad + i * lineH);
  }
  pop();
}

function keyPressed() {
  const k = key.toLowerCase();
  if (k === "h") {
    SHOW_HELP = !SHOW_HELP;
  } else if (k === "c") {
    activeThreadCount++;
    if (activeThreadCount > THREAD_COUNT * THREAD_COUNT_MAX_MULT) {
      activeThreadCount = THREAD_COUNT;
    }
    resetThreads();
  } else if (k === "n") {
    activeNodesPerThread += NODES_STEP;
    if (activeNodesPerThread > NODES_MAX) {
      activeNodesPerThread = NODES_MIN;
    }
    resetThreads();
  } else if (k === "r") {
    activeThreadCount = THREAD_COUNT;
    activeNodesPerThread = NODES_PER_THREAD;
    activeSegLen = SEG_LEN;
    resetThreads();
  } else if (k === "l") {
    activeSegLen += SEG_LEN_STEP;
    if (activeSegLen > SEG_LEN_MAX) {
      activeSegLen = SEG_LEN_MIN;
    }
    resetThreads();
  }
}
