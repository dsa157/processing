/**
 * Sketch 2-3: Spanning-Tree Acoustic Chambers
 * Randomized Prim's spanning-tree maze chambers filled with a bouncing
 * 2D wave-equation pressure field rendered as soft ink washes.
 * Version: 2026.12.17.18.10.03
 */

// --- Parameters ---
const SEED = 203; // Default: 203
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 0; // Default: 0
const SHOW_GRID = false; // Default: false

const MAZE_N = 9; // Default: 9
const WAVE_DAMP = 0.96; // Default: 0.96

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Ink Wash & Woodcut | 1: Indigo Chambers | 2: Terracotta | 3: Moss Acoustic | 4: Nocturne | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F4EFE6", "#1C1B19", "#3A5A6B", "#C86D51", "#C89B3C"],
  ["#EFF3F6", "#14213D", "#4A6FA5", "#FCA311", "#D94E34"],
  ["#FAF0E6", "#261E19", "#B85D3B", "#798E87", "#D4A373"],
  ["#F0F4EF", "#1E261F", "#4A7C59", "#8FC0A9", "#C86D51"],
  ["#14161A", "#EAE6DF", "#5C80BC", "#E09F3E", "#9E2A2B"],
  ["#F0F0F0", "#181818", "#505050", "#828282", "#B5B5B5"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let cells = [];
let uCurr = [];
let uPrev = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  buildMaze();
}

function buildMaze() {
  cells = [];
  uCurr = [];
  uPrev = [];
  for (let r = 0; r < MAZE_N; r++) {
    cells[r] = [];
    uCurr[r] = Array(MAZE_N).fill(0);
    uPrev[r] = Array(MAZE_N).fill(0);
    for (let c = 0; c < MAZE_N; c++) {
      cells[r][c] = { visited: false, walls: [true, true, true, true] }; // T, R, B, L
    }
  }

  // Randomized DFS spanning tree
  const stack = [{ r: 0, c: 0 }];
  cells[0][0].visited = true;
  const dirs = [
    { dr: -1, dc: 0, w: 0, opp: 2 },
    { dr: 0, dc: 1, w: 1, opp: 3 },
    { dr: 1, dc: 0, w: 2, opp: 0 },
    { dr: 0, dc: -1, w: 3, opp: 1 }
  ];

  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const neighbors = [];
    for (let d of dirs) {
      const nr = cur.r + d.dr;
      const nc = cur.c + d.dc;
      if (nr >= 0 && nr < MAZE_N && nc >= 0 && nc < MAZE_N && !cells[nr][nc].visited) {
        neighbors.push({ nr, nc, w: d.w, opp: d.opp });
      }
    }
    if (neighbors.length > 0) {
      const pick = random(neighbors);
      cells[cur.r][cur.c].walls[pick.w] = false;
      cells[pick.nr][pick.nc].walls[pick.opp] = false;
      cells[pick.nr][pick.nc].visited = true;
      stack.push({ r: pick.nr, c: pick.nc });
    } else {
      stack.pop();
    }
  }
}

function stepWave() {
  const t = (frameCount / ANIMATION_SPEED) * 1.8;
  const mid = floor(MAZE_N / 2);
  uCurr[mid][mid] = sin(t) * 1.2;

  const uNext = Array.from({ length: MAZE_N }, () => Array(MAZE_N).fill(0));
  const dirs = [[-1, 0, 0], [0, 1, 1], [1, 0, 2], [0, -1, 3]];

  for (let r = 0; r < MAZE_N; r++) {
    for (let c = 0; c < MAZE_N; c++) {
      let sum = 0;
      let count = 0;
      for (let [dr, dc, w] of dirs) {
        if (!cells[r][c].walls[w]) {
          sum += uCurr[r + dr][c + dc];
          count++;
        }
      }
      const avg = count > 0 ? sum / count : uCurr[r][c];
      uNext[r][c] = (2 * avg - uPrev[r][c]) * WAVE_DAMP;
    }
  }
  uPrev = uCurr;
  uCurr = uNext;
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  stepWave();

  const side = min(width, height) - PADDING * 2;
  const ox = (width - side) * 0.5;
  const oy = (height - side) * 0.5;
  const cw = side / MAZE_N;

  push();
  translate(ox, oy);

  // Soft watercolor pressure wash per chamber
  noStroke();
  for (let r = 0; r < MAZE_N; r++) {
    for (let c = 0; c < MAZE_N; c++) {
      const p = constrain(abs(uCurr[r][c]), 0, 1);
      const wash = color(pal[uCurr[r][c] >= 0 ? 2 : 3]);
      wash.setAlpha(p * 185);
      fill(wash);
      rect(c * cw + 2, r * cw + 2, cw - 4, cw - 4, 4);
    }
  }

  // Woodcut chamber walls
  for (let r = 0; r < MAZE_N; r++) {
    for (let c = 0; c < MAZE_N; c++) {
      const x = c * cw;
      const y = r * cw;
      const w = cells[r][c].walls;
      if (SHOW_GRID) {
        stroke(fg);
        strokeWeight(0.2);
        noFill();
        rect(x, y, cw, cw);
      }
      stroke(fg);
      strokeWeight(3.2);
      if (w[0]) line(x, y, x + cw, y);
      if (w[1]) line(x + cw, y, x + cw, y + cw);
      if (w[2]) line(x, y + cw, x + cw, y + cw);
      if (w[3]) line(x, y, x, y + cw);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-3-" + nf(frameCount, 4), "png");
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
}
