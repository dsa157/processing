/*
 * Sketch 1-9: Rigid-Body Stamp Tumbling
 * Genuary 01 2027 — "no AI could do this"
 * Live physics-tumbling carved linocut blocks with brayer streaks and chipped
 * wooden edges. Move the mouse across the table to nudge and spin blocks;
 * hard bounces stamp faint double-impressions onto the rag paper below.
 * Version: 2026.12.19.19.27.30
 */

// --- Parameters (with original suggested defaults) ---
const SEED = 202709;               // Default: 202709
const MAX_WIDTH = 800;             // Default: 800
const MAX_HEIGHT = 800;            // Default: 800
const PADDING = 40;                // Default: 40
const INVERT_BG = false;           // Default: false
const MAX_FRAMES = 900;            // Default: 900
const SAVE_FRAMES = false;         // Default: false
const ANIMATION_SPEED = 30;        // Default: 30
let PALETTE_INDEX = 0;             // Default: 0 (Warm Letterpress)
const SHOW_GRID = false;           // Default: false
let SHOW_HELP = false;             // Default: false (toggle with H)

const BLOCK_COUNT = 22;            // Default: 22
const BRAYER_STREAKS = 18;         // Default: 18
const DAMPING = 0.94;              // Default: 0.94
const ANG_DAMPING = 0.92;          // Default: 0.92
const RESTITUTION = 0.55;          // Default: 0.55
const MOUSE_PUSH_RADIUS = 110;     // Default: 110
const MOUSE_PUSH_STRENGTH = 0.42;  // Default: 0.42
const STAMP_SPEED_THRESH = 2.6;    // Default: 2.6 (stamp ghost on hard bump)
const GHOST_ALPHA = 38;            // Default: 38
const AMBIENT_BUMP_INTERVAL = 95;  // Default: 95 (frames between gentle jostles)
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
let blocks = [];

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  createCanvas(canvasW, canvasH);
  workX = PADDING;
  workY = PADDING;
  workW = canvasW - PADDING * 2;
  workH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);
  resetTable();
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  return {
    bgHex: INVERT_BG ? pal[pal.length - 1] : pal[0],
    inkHex: INVERT_BG ? pal[0] : pal[pal.length - 1],
    inks: [pal[1], pal[2], pal[3], pal[pal.length - 1]],
  };
}

function initPaper() {
  const cols = getActiveColors();
  paperGfx = createGraphics(canvasW, canvasH);
  paperGfx.background(cols.bgHex);

  const gv = INVERT_BG ? 255 : 44;
  paperGfx.noStroke();
  for (let i = 0; i < 4200; i++) {
    paperGfx.fill(gv, random(3, 12));
    paperGfx.circle(random(canvasW), random(canvasH), random(0.6, 1.8));
  }
}

function createBlockSprite(w, h, motif, inkHex, bgHex) {
  const pad = 6;
  const g = createGraphics(ceil(w + pad * 2), ceil(h + pad * 2));
  g.clear();
  g.push();
  g.translate(g.width * 0.5, g.height * 0.5);
  const c = color(inkHex);
  const bg = color(bgHex);
  g.noStroke();
  g.fill(red(c), green(c), blue(c), 232);
  g.rect(-w * 0.5, -h * 0.5, w, h, 3);

  // Carved relief motif in background tone
  g.stroke(red(bg), green(bg), blue(bg), 220);
  g.fill(red(bg), green(bg), blue(bg), 220);
  if (motif === 0) {
    g.noFill();
    g.strokeWeight(3.0);
    for (let y = -h * 0.35; y <= h * 0.35; y += 12) {
      g.line(-w * 0.38, y + 6, 0, y - 6);
      g.line(0, y - 6, w * 0.38, y + 6);
    }
  } else if (motif === 1) {
    g.noFill();
    g.strokeWeight(2.7);
    const maxR = min(w, h) * 0.72;
    for (let r = maxR; r > 10; r -= 12) {
      g.circle(random(-1, 1), random(-1, 1), r);
    }
  } else if (motif === 2) {
    g.strokeWeight(2.5);
    for (let x = -w * 0.38; x <= w * 0.38; x += 9) {
      g.line(x, -h * 0.38, x + random(-1.5, 1.5), h * 0.38);
    }
  } else if (motif === 3) {
    g.strokeWeight(2.4);
    for (let a = 0; a < TWO_PI; a += PI / 6) {
      g.line(0, 0, cos(a) * w * 0.42, sin(a) * h * 0.42);
    }
    g.circle(0, 0, min(w, h) * 0.24);
  } else {
    g.noFill();
    g.strokeWeight(2.7);
    g.quad(0, -h * 0.36, w * 0.36, 0, 0, h * 0.36, -w * 0.36, 0);
    g.line(-w * 0.36, 0, w * 0.36, 0);
    g.line(0, -h * 0.36, 0, h * 0.36);
  }

  // Subtle uneven brayer streaks across block face
  g.noStroke();
  for (let s = 0; s < BRAYER_STREAKS; s++) {
    g.fill(red(bg), green(bg), blue(bg), random(8, 28));
    g.rect(-w * 0.5, random(-h * 0.48, h * 0.48), w, random(0.8, 2.6));
  }
  g.pop();
  return g;
}

function resetTable() {
  randomSeed(SEED + PALETTE_INDEX * 37);
  noiseSeed(SEED);
  const cols = getActiveColors();
  initPaper();

  blocks = [];
  for (let i = 0; i < BLOCK_COUNT; i++) {
    const w = random(56, 118);
    const h = random(42, 92);
    const motif = floor(random(5));
    const inkHex = cols.inks[i % cols.inks.length];
    const sprite = createBlockSprite(w, h, motif, inkHex, cols.bgHex);
    blocks.push({
      x: random(workX + w * 0.5, workX + workW - w * 0.5),
      y: random(workY + h * 0.5, workY + workH - h * 0.5),
      vx: random(-5.5, 5.5),
      vy: random(-5.5, 5.5),
      ang: random(-PI, PI),
      av: random(-0.08, 0.08),
      w,
      h,
      r: max(w, h) * 0.5,
      motif,
      inkHex,
      sprite,
      stampCooldown: floor(random(6, 20)),
      scalePop: 1.15,
    });
  }
}

function stampBlockGhost(b, alpha) {
  paperGfx.push();
  paperGfx.translate(b.x, b.y);
  paperGfx.rotate(b.ang);
  paperGfx.imageMode(CENTER);
  paperGfx.tint(255, alpha);
  paperGfx.image(b.sprite, 0, 0);
  paperGfx.pop();
}

function tossBlocks() {
  for (const b of blocks) {
    b.vx += random(-8.5, 8.5);
    b.vy += random(-8.5, 8.5);
    b.av += random(-0.14, 0.14);
    b.scalePop = 1.12;
  }
}

function stepPhysics() {
  const mouseActive = mouseX > 0 && mouseX < canvasW && mouseY > 0 && mouseY < canvasH;
  const mdx = mouseX - pmouseX;
  const mdy = mouseY - pmouseY;
  const mSpd = sqrt(mdx * mdx + mdy * mdy);

  // Subtle ambient table jostle so blocks stay alive
  if (frameCount > 0 && frameCount % AMBIENT_BUMP_INTERVAL === 0) {
    const pick = blocks[floor(random(blocks.length))];
    pick.vx += random(-4.2, 4.2);
    pick.vy += random(-4.2, 4.2);
    pick.av += random(-0.08, 0.08);
    pick.scalePop = 1.09;
  }

  for (const b of blocks) {
    // Cursor sweep gently nudges and spins nearby blocks
    if (mouseActive && mSpd > 0.4) {
      const d = dist(b.x, b.y, mouseX, mouseY);
      if (d < MOUSE_PUSH_RADIUS) {
        const f = 1 - d / MOUSE_PUSH_RADIUS;
        b.vx += constrain(mdx * MOUSE_PUSH_STRENGTH * f, -9, 9);
        b.vy += constrain(mdy * MOUSE_PUSH_STRENGTH * f, -9, 9);
        b.av += constrain((mdx - mdy) * 0.004 * f, -0.09, 0.09);
      }
    }

    b.x += b.vx;
    b.y += b.vy;
    b.ang += b.av;
    b.vx *= DAMPING;
    b.vy *= DAMPING;
    b.av *= ANG_DAMPING;
    b.scalePop = lerp(b.scalePop, 1.0, 0.14);
    if (b.stampCooldown > 0) b.stampCooldown--;

    // Soft wall bounces
    const padX = b.w * 0.46;
    const padY = b.h * 0.46;
    if (b.x < workX + padX) {
      b.x = workX + padX;
      b.vx = abs(b.vx) * RESTITUTION;
      b.av += random(-0.04, 0.04);
    } else if (b.x > workX + workW - padX) {
      b.x = workX + workW - padX;
      b.vx = -abs(b.vx) * RESTITUTION;
      b.av += random(-0.04, 0.04);
    }
    if (b.y < workY + padY) {
      b.y = workY + padY;
      b.vy = abs(b.vy) * RESTITUTION;
      b.av += random(-0.04, 0.04);
    } else if (b.y > workY + workH - padY) {
      b.y = workY + workH - padY;
      b.vy = -abs(b.vy) * RESTITUTION;
      b.av += random(-0.04, 0.04);
    }
  }

  // Pairwise block collisions + ink ghost impressions on firm impacts
  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i];
      const b = blocks[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = max(0.01, sqrt(dx * dx + dy * dy));
      const minD = (a.r + b.r) * 0.88;
      if (d < minD) {
        const nx = dx / d;
        const ny = dy / d;
        const overlap = (minD - d) * 0.5;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const velAlongNormal = rvx * nx + rvy * ny;
        if (velAlongNormal < 0) {
          const imp = -(1 + RESTITUTION) * velAlongNormal * 0.5;
          a.vx -= imp * nx;
          a.vy -= imp * ny;
          b.vx += imp * nx;
          b.vy += imp * ny;
          a.av += (nx * rvy - ny * rvx) * 0.0025;
          b.av -= (nx * rvy - ny * rvx) * 0.0025;

          const impact = abs(velAlongNormal);
          if (impact > STAMP_SPEED_THRESH) {
            if (a.stampCooldown === 0) {
              stampBlockGhost(a, GHOST_ALPHA);
              a.stampCooldown = 26;
              a.scalePop = 1.07;
            }
            if (b.stampCooldown === 0) {
              stampBlockGhost(b, GHOST_ALPHA);
              b.stampCooldown = 26;
              b.scalePop = 1.07;
            }
          }
        }
      }
    }
  }
}

function draw() {
  const cols = getActiveColors();
  stepPhysics();

  image(paperGfx, 0, 0);

  // Draw live carved blocks with gentle workbench shadow
  for (const b of blocks) {
    push();
    translate(b.x, b.y);
    rotate(b.ang);
    scale(b.scalePop);
    imageMode(CENTER);
    drawingContext.shadowColor = INVERT_BG ? "rgba(255,255,255,0.14)" : "rgba(42,31,26,0.22)";
    drawingContext.shadowBlur = 10;
    drawingContext.shadowOffsetX = 3;
    drawingContext.shadowOffsetY = 5;
    image(b.sprite, 0, 0);
    pop();
  }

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
    saveCanvas("sketch1-9-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function drawHelpMenu(cols) {
  const lines = [
    "Rigid-Body Stamp Tumbling",
    "-------------------------",
    "Move mouse : nudge & spin",
    "Click      : cycle palette (" + PALETTE_INDEX + ")",
    "B          : burst / toss blocks",
    "S          : stamp all impressions",
    "C          : clear ink ghosts",
    "R          : reset table",
    "H          : toggle help",
  ];
  const boxW = 265;
  const lineH = 18;
  const pad = 14;
  const boxH = lines.length * lineH + pad * 2;

  push();
  const bgC = color(cols.bgHex);
  const inkC = color(cols.inkHex);
  fill(red(bgC), green(bgC), blue(bgC), 225);
  stroke(red(inkC), green(inkC), blue(inkC), 90);
  strokeWeight(1);
  rect(workX, workY, boxW, boxH, 4);

  noStroke();
  fill(cols.inkHex);
  textFont("monospace");
  textSize(12);
  textAlign(LEFT, TOP);
  for (let i = 0; i < lines.length; i++) {
    text(lines[i], workX + pad, workY + pad + i * lineH);
  }
  pop();
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  resetTable();
}

function keyPressed() {
  const k = key.toLowerCase();
  if (k === "h") {
    SHOW_HELP = !SHOW_HELP;
  } else if (k === "b") {
    tossBlocks();
  } else if (k === "s") {
    for (const b of blocks) stampBlockGhost(b, GHOST_ALPHA * 1.4);
  } else if (k === "c") {
    initPaper();
  } else if (k === "r") {
    resetTable();
  }
}
